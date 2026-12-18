const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');
const { verifyToken } = require('../middleware/auth');
const {
  PERMISSIONS,
  mapPermissionsToLegacyFlags,
  syncModulesAndPermissionsCatalog,
} = require('../constants/permissions');

// Middleware por acción para Roles y Permisos (crear / editar / eliminar)
const requireRolesAction = (actionPerm) => (req, res, next) => {
  if (!req.fullUser) {
    return res.status(401).json({ error: 'No autenticado. Por favor inicia sesión.' });
  }

  if (req.isAdmin || req.hasPermission(actionPerm)) {
    return next();
  }

  return res.status(403).json({
    error: `Acceso restringido. Requiere el permiso "${actionPerm}" o Administrador.`,
  });
};

// =====================================================================
// 1. RUTAS DE ROLES MAESTROS
// =====================================================================

// GET all roles (con sus permisos, usuarios y conteos)
router.get('/roles', verifyToken, async (req, res) => {
  try {
    const roles = await prisma.role.findMany({
      include: {
        _count: { select: { users: true, permisos: true } },
        permisos: {
          select: { id: true, codigo: true, nombre: true, descripcion: true, moduloId: true },
          orderBy: { codigo: 'asc' },
        },
        users: {
          select: { id: true, name: true, customId: true, email: true },
        },
      },
      orderBy: { name: 'asc' },
    });
    res.json(roles);
  } catch (error) {
    console.error('Error fetching roles:', error);
    res.status(500).json({ error: 'Error al obtener roles', details: error.message });
  }
});

// POST crear nuevo rol maestro
router.post('/roles', verifyToken, requireRolesAction(PERMISSIONS.SISTEMAS.ROLES_CREAR), async (req, res) => {
  try {
    const { name, description, isSystem, permisoIds, userIds } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'El nombre del rol es obligatorio.' });
    }

    const cleanName = name.trim().toUpperCase();
    const existing = await prisma.role.findUnique({ where: { name: cleanName } });
    if (existing) {
      return res.status(400).json({ error: `Ya existe un rol con el nombre "${cleanName}".` });
    }

    let foundPerms = [];
    if (Array.isArray(permisoIds) && permisoIds.length > 0) {
      foundPerms = await prisma.permiso.findMany({
        where: {
          OR: [{ id: { in: permisoIds } }, { codigo: { in: permisoIds } }],
        },
        select: { id: true, codigo: true },
      });
    }

    const legacyFlags = mapPermissionsToLegacyFlags(foundPerms.map((p) => p.codigo));

    const data = {
      name: cleanName,
      description: description || null,
      isSystem: !!isSystem,
      ...legacyFlags,
    };

    if (foundPerms.length > 0) {
      data.permisos = {
        connect: foundPerms.map((p) => ({ id: p.id })),
      };
    }

    if (Array.isArray(userIds) && userIds.length > 0) {
      data.users = {
        connect: userIds.map((id) => ({ id })),
      };
    }

    const newRole = await prisma.role.create({
      data,
      include: {
        _count: { select: { users: true, permisos: true } },
        permisos: true,
        users: { select: { id: true, name: true, customId: true, email: true } },
      },
    });

    res.status(201).json(newRole);
  } catch (error) {
    console.error('Error al crear el rol:', error);
    res.status(500).json({ error: error.message || 'Error al crear el rol' });
  }
});

// PUT actualizar estructura, permisos y colaboradores del rol
router.put('/roles/:id', verifyToken, requireRolesAction(PERMISSIONS.SISTEMAS.ROLES_EDITAR), async (req, res) => {
  try {
    const { id: roleIdParam } = req.params;
    const { name, description, userIds, permisoIds } = req.body;

    const existingRole = await prisma.role.findUnique({ where: { id: roleIdParam } });
    if (!existingRole) {
      return res.status(404).json({ error: 'Rol no encontrado.' });
    }

    const updateData = {
      description: description !== undefined ? description : undefined,
    };

    // No renombrar roles del sistema
    if (name && (!existingRole.isSystem || existingRole.name === name)) {
      updateData.name = name.trim().toUpperCase();
    }

    // Actualizar permisos vinculados y sincronizar banderas legacy para evitar residuos
    if (Array.isArray(permisoIds)) {
      const foundPerms = await prisma.permiso.findMany({
        where: {
          OR: [{ id: { in: permisoIds } }, { codigo: { in: permisoIds } }],
        },
        select: { id: true, codigo: true },
      });

      const legacyFlags = mapPermissionsToLegacyFlags(foundPerms.map((p) => p.codigo));
      Object.assign(updateData, legacyFlags);

      updateData.permisos = {
        set: foundPerms.map((p) => ({ id: p.id })),
      };
    }

    // Actualizar usuarios vinculados
    if (Array.isArray(userIds)) {
      updateData.users = {
        set: userIds.map((uid) => ({ id: uid })),
      };
    }

    Object.keys(updateData).forEach((key) => updateData[key] === undefined && delete updateData[key]);

    const updatedRole = await prisma.role.update({
      where: { id: roleIdParam },
      data: updateData,
      include: {
        _count: { select: { users: true, permisos: true } },
        permisos: true,
        users: { select: { id: true, name: true, customId: true, email: true } },
      },
    });

    res.json(updatedRole);
  } catch (error) {
    console.error('Error al actualizar el rol:', error);
    res.status(500).json({ error: error.message || 'Error al actualizar el rol' });
  }
});

// DELETE eliminar rol
router.delete('/roles/:id', verifyToken, requireRolesAction(PERMISSIONS.SISTEMAS.ROLES_ELIMINAR), async (req, res) => {
  try {
    const role = await prisma.role.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { users: true } } },
    });

    if (!role) return res.status(404).json({ error: 'Rol no encontrado.' });
    if (role.isSystem) return res.status(400).json({ error: 'No se pueden eliminar roles nativos del sistema.' });
    if (role._count.users > 0) {
      return res.status(400).json({
        error: `No se puede eliminar el rol porque tiene ${role._count.users} colaborador(es) asignado(s). Reasígnalos primero.`,
      });
    }

    await prisma.role.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    console.error('Error al eliminar rol:', error);
    res.status(500).json({ error: 'Error al eliminar rol', details: error.message });
  }
});

// =====================================================================
// 2. RUTAS DE MÓDULOS Y PERMISOS (ARQUITECTURA PLANA SIN SUBMÓDULOS)
// =====================================================================

// GET todos los módulos con sus permisos directos
router.get('/modules', verifyToken, async (req, res) => {
  try {
    const modules = await prisma.modulo.findMany({
      orderBy: [{ orden: 'asc' }, { nombre: 'asc' }],
      include: {
        permisos: {
          orderBy: { codigo: 'asc' },
        },
      },
    });
    res.json(modules);
  } catch (error) {
    console.error('Error fetching modules:', error);
    res.status(500).json({ error: 'Error al obtener módulos y permisos', details: error.message });
  }
});

// POST sincronizar catálogo oficial de 11 módulos y sus permisos en la BD (idempotente)
router.post('/modules/sync-catalog', verifyToken, requireRolesAction(PERMISSIONS.SISTEMAS.ROLES_CREAR), async (req, res) => {
  try {
    const summary = await syncModulesAndPermissionsCatalog(prisma);
    const modules = await prisma.modulo.findMany({
      orderBy: [{ orden: 'asc' }, { nombre: 'asc' }],
      include: { permisos: { orderBy: { codigo: 'asc' } } },
    });
    res.json({
      message: 'Catálogo de módulos y permisos sincronizado correctamente.',
      summary,
      modules,
    });
  } catch (error) {
    console.error('Error al sincronizar catálogo:', error);
    res.status(500).json({ error: error.message || 'Error al sincronizar catálogo' });
  }
});

// POST crear un nuevo módulo y su permiso base automático "<codigo>.acceso"
router.post('/modules', verifyToken, requireRolesAction(PERMISSIONS.SISTEMAS.ROLES_CREAR), async (req, res) => {
  try {
    const { codigo, nombre, icono, orden, activo } = req.body;
    if (!nombre || !codigo) {
      return res.status(400).json({ error: 'Nombre y código son obligatorios.' });
    }

    const cleanCodigo = codigo.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!cleanCodigo) {
      return res.status(400).json({ error: 'El código debe contener letras o números.' });
    }

    const existing = await prisma.modulo.findUnique({ where: { codigo: cleanCodigo } });
    if (existing) {
      return res.status(400).json({ error: `Ya existe un módulo con el código "${cleanCodigo}".` });
    }

    const newModule = await prisma.modulo.create({
      data: {
        codigo: cleanCodigo,
        nombre: nombre.trim(),
        icono: icono?.trim() || 'folder',
        orden: orden !== undefined ? parseInt(orden, 10) : 99,
        activo: activo !== undefined ? !!activo : true,
      },
    });

    // Auto-generar permiso raíz del módulo: "<codigo>.acceso"
    const permCodigo = `${cleanCodigo}.acceso`;
    const existingPerm = await prisma.permiso.findUnique({ where: { codigo: permCodigo } });
    if (!existingPerm) {
      await prisma.permiso.create({
        data: {
          codigo: permCodigo,
          nombre: `Acceso al módulo ${newModule.nombre}`,
          descripcion: `Habilita el módulo ${newModule.nombre} en el menú lateral.`,
          moduloId: newModule.id,
          submoduloId: null,
        },
      });
    }

    const completeModule = await prisma.modulo.findUnique({
      where: { id: newModule.id },
      include: { permisos: { orderBy: { codigo: 'asc' } } },
    });

    res.status(201).json(completeModule);
  } catch (error) {
    console.error('Error al crear módulo:', error);
    res.status(500).json({ error: error.message || 'Error al crear módulo' });
  }
});

// PUT actualizar módulo (incluyendo activar/desactivar en sidebar)
router.put('/modules/:id', verifyToken, requireRolesAction(PERMISSIONS.SISTEMAS.ROLES_EDITAR), async (req, res) => {
  try {
    const { nombre, icono, orden, activo } = req.body;
    const updated = await prisma.modulo.update({
      where: { id: req.params.id },
      data: {
        nombre: nombre ? nombre.trim() : undefined,
        icono: icono ? icono.trim() : undefined,
        orden: orden !== undefined ? parseInt(orden, 10) : undefined,
        activo: activo !== undefined ? !!activo : undefined,
      },
      include: {
        permisos: { orderBy: { codigo: 'asc' } },
      },
    });
    res.json(updated);
  } catch (error) {
    console.error('Error al actualizar módulo:', error);
    res.status(500).json({ error: error.message || 'Error al actualizar módulo' });
  }
});

// DELETE eliminar módulo (y sus permisos asociados en cascada)
router.delete('/modules/:id', verifyToken, requireRolesAction(PERMISSIONS.SISTEMAS.ROLES_ELIMINAR), async (req, res) => {
  try {
    await prisma.modulo.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    console.error('Error al eliminar módulo:', error);
    res.status(500).json({ error: 'Error al eliminar módulo', details: error.message });
  }
});

// GET todos los permisos disponibles
router.get('/permissions', verifyToken, async (req, res) => {
  try {
    const permissions = await prisma.permiso.findMany({
      orderBy: { codigo: 'asc' },
      include: {
        modulo: { select: { id: true, nombre: true, codigo: true, icono: true } },
      },
    });
    res.json(permissions);
  } catch (error) {
    console.error('Error fetching permissions:', error);
    res.status(500).json({ error: 'Error al obtener permisos' });
  }
});

// POST crear un permiso asociado directamente a un módulo
router.post('/permissions', verifyToken, requireRolesAction(PERMISSIONS.SISTEMAS.ROLES_CREAR), async (req, res) => {
  try {
    const { codigo, nombre, descripcion, moduloId } = req.body;
    if (!codigo || !nombre) {
      return res.status(400).json({ error: 'Código y nombre del permiso son requeridos.' });
    }
    if (!moduloId) {
      return res.status(400).json({ error: 'Debes seleccionar el módulo al que pertenece el permiso.' });
    }

    const cleanCodigo = codigo.trim().toLowerCase().replace(/\s+/g, '.');
    const existing = await prisma.permiso.findUnique({ where: { codigo: cleanCodigo } });
    if (existing) {
      return res.status(400).json({ error: `Ya existe un permiso con el código "${cleanCodigo}".` });
    }

    const newPermiso = await prisma.permiso.create({
      data: {
        codigo: cleanCodigo,
        nombre: nombre.trim(),
        descripcion: descripcion?.trim() || null,
        moduloId,
        submoduloId: null,
      },
      include: {
        modulo: true,
      },
    });

    res.status(201).json(newPermiso);
  } catch (error) {
    console.error('Error al crear permiso:', error);
    res.status(500).json({ error: error.message || 'Error al crear permiso' });
  }
});

// PUT actualizar un permiso
router.put('/permissions/:id', verifyToken, requireRolesAction(PERMISSIONS.SISTEMAS.ROLES_EDITAR), async (req, res) => {
  try {
    const { nombre, descripcion, moduloId } = req.body;
    const updated = await prisma.permiso.update({
      where: { id: req.params.id },
      data: {
        nombre: nombre ? nombre.trim() : undefined,
        descripcion: descripcion !== undefined ? (descripcion?.trim() || null) : undefined,
        moduloId: moduloId || undefined,
        submoduloId: null,
      },
      include: { modulo: true },
    });
    res.json(updated);
  } catch (error) {
    console.error('Error al actualizar permiso:', error);
    res.status(500).json({ error: error.message || 'Error al actualizar permiso' });
  }
});

// DELETE eliminar un permiso
router.delete('/permissions/:id', verifyToken, requireRolesAction(PERMISSIONS.SISTEMAS.ROLES_ELIMINAR), async (req, res) => {
  try {
    await prisma.permiso.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    console.error('Error al eliminar permiso:', error);
    res.status(500).json({ error: 'Error al eliminar permiso' });
  }
});

// =====================================================================
// 3. ASIGNACIÓN DE ROLES Y PERMISOS DIRECTOS A COLABORADORES
// =====================================================================

// GET todos los colaboradores para asignación de roles/permisos
router.get('/collaborators', verifyToken, async (req, res) => {
  try {
    const collaborators = await prisma.user.findMany({
      where: {
        OR: [{ type: 'COLABORADOR' }, { role: { not: 'CLIENTE' } }],
      },
      select: {
        id: true,
        customId: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        type: true,
        store: { select: { id: true, name: true } },
        empleado: { select: { id: true, puesto: true } },
        roles: {
          include: {
            permisos: {
              select: { id: true, codigo: true, nombre: true, moduloId: true },
            },
          },
        },
        permisos: {
          select: { id: true, codigo: true, nombre: true, moduloId: true },
        },
      },
      orderBy: { name: 'asc' },
    });
    res.json(collaborators);
  } catch (error) {
    console.error('Error fetching collaborators:', error);
    res.status(500).json({ error: 'Error al obtener colaboradores' });
  }
});

// PUT actualizar roles y permisos directos asignados a un colaborador
router.put('/users/:id/roles', verifyToken, requireRolesAction(PERMISSIONS.SISTEMAS.ROLES_EDITAR), async (req, res) => {
  try {
    const { id } = req.params;
    const { roleIds, permisoIds } = req.body;

    const updateData = {};

    if (Array.isArray(roleIds)) {
      updateData.roles = {
        set: roleIds.map((rid) => ({ id: rid })),
      };
    }

    if (Array.isArray(permisoIds)) {
      const foundPerms = await prisma.permiso.findMany({
        where: {
          OR: [{ id: { in: permisoIds } }, { codigo: { in: permisoIds } }],
        },
        select: { id: true },
      });
      updateData.permisos = {
        set: foundPerms.map((p) => ({ id: p.id })),
      };
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        customId: true,
        name: true,
        email: true,
        role: true,
        roles: {
          include: {
            permisos: { select: { id: true, codigo: true, nombre: true } },
          },
        },
        permisos: { select: { id: true, codigo: true, nombre: true } },
      },
    });

    res.json(updatedUser);
  } catch (error) {
    console.error('Error al actualizar roles y permisos de usuario:', error);
    res.status(500).json({ error: error.message || 'Error al actualizar roles del colaborador' });
  }
});

// PUT actualizar exclusivamente permisos directos de un colaborador
router.put('/users/:id/permissions', verifyToken, requireRolesAction(PERMISSIONS.SISTEMAS.ROLES_EDITAR), async (req, res) => {
  try {
    const { id } = req.params;
    const { permisoIds } = req.body;

    if (!Array.isArray(permisoIds)) {
      return res.status(400).json({ error: 'permisoIds debe ser un arreglo de IDs o códigos de permisos.' });
    }

    const foundPerms = await prisma.permiso.findMany({
      where: {
        OR: [{ id: { in: permisoIds } }, { codigo: { in: permisoIds } }],
      },
      select: { id: true },
    });

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        permisos: {
          set: foundPerms.map((p) => ({ id: p.id })),
        },
      },
      select: {
        id: true,
        customId: true,
        name: true,
        email: true,
        role: true,
        roles: {
          include: {
            permisos: { select: { id: true, codigo: true, nombre: true } },
          },
        },
        permisos: { select: { id: true, codigo: true, nombre: true } },
      },
    });

    res.json(updatedUser);
  } catch (error) {
    console.error('Error al actualizar permisos directos del colaborador:', error);
    res.status(500).json({ error: error.message || 'Error al actualizar permisos del colaborador' });
  }
});

module.exports = router;
