import React, { useState, useEffect, useMemo } from 'react';
import DraggableBottomSheet from '../../components/common/DraggableBottomSheet';
import { useAuth } from '../../context/AuthContext';
import { useGestion } from './context/GestionContext';
import { PERMISSIONS } from '../../constants/permissions';
import { findModuleConfig } from '../../config/modulesConfig';
import apiClient, {
  fetchRoles,
  createRole,
  updateRole,
  deleteRole,
  fetchModules,
  syncModulesCatalog,
  createModule,
  updateModule,
  deleteModule,
  createPermission,
  deletePermission,
  fetchCollaborators,
  updateCollaboratorRoles,
} from '@/api/apiClient';
import Swal from 'sweetalert2';
import { toast } from 'sonner';

// Clasificador visual para cada permiso (Módulo, Ver, Crear, Editar, Eliminar, Especial)
const getPermissionKind = (codigo = '') => {
  const parts = String(codigo).split('.');
  const last = parts[parts.length - 1];

  if (parts.length === 2 && last === 'acceso') {
    return {
      action: 'modulo',
      label: 'Módulo',
      shortLabel: 'Módulo',
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800',
    };
  }
  if (last === 'crear') {
    return {
      action: 'crear',
      label: 'Crear',
      shortLabel: 'Crear',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800',
    };
  }
  if (last === 'editar') {
    return {
      action: 'editar',
      label: 'Editar',
      shortLabel: 'Editar',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800',
    };
  }
  if (last === 'eliminar') {
    return {
      action: 'eliminar',
      label: 'Eliminar',
      shortLabel: 'Eliminar',
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800',
    };
  }
  if (last === 'jefe' || last === 'colaborador' || last === 'fondo') {
    return {
      action: last,
      label: last === 'jefe' ? 'Nivel Jefe' : last === 'colaborador' ? 'Colaborador' : 'Apariencia',
      shortLabel: last === 'jefe' ? 'Jefe' : last === 'colaborador' ? 'Colab.' : 'Fondo',
      badgeClass: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800',
    };
  }
  return {
    action: 'acceso',
    label: 'Ver / Acceder',
    shortLabel: 'Ver',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800',
  };
};

// Agrupa los permisos planos de un módulo por pantalla/recurso para mostrar una matriz CRUD clara
const groupModulePermissions = (permisos = []) => {
  const rootPerms = [];
  const groupsMap = new Map();

  for (const perm of permisos) {
    const code = String(perm.codigo || '');
    const parts = code.split('.');

    // Permiso raíz del módulo (ej. "cotizadores.acceso")
    if (parts.length === 2 && parts[1] === 'acceso') {
      rootPerms.push(perm);
      continue;
    }

    // Permisos granulares de pantalla (ej. "cotizadores.distribucion.crear")
    const isGranular = parts.length >= 3 && !code.startsWith('acceso.');
    const groupKey = isGranular ? `${parts[0]}.${parts[1]}` : code;
    const cleanTitle = (perm.nombre || code).split('—')[0].trim();

    if (!groupsMap.has(groupKey)) {
      groupsMap.set(groupKey, {
        key: groupKey,
        title: cleanTitle,
        crud: {}, // acceso, crear, editar, eliminar
        extras: [],
      });
    }

    const grp = groupsMap.get(groupKey);
    const kind = getPermissionKind(code);
    if (['acceso', 'crear', 'editar', 'eliminar'].includes(kind.action) && isGranular) {
      grp.crud[kind.action] = perm;
      if (kind.action === 'acceso') grp.title = cleanTitle;
    } else {
      grp.extras.push({ perm, kind });
    }
  }

  return { rootPerms, rows: Array.from(groupsMap.values()) };
};

// Iconos sugeridos para módulos (Material Symbols)
const SUGGESTED_ICONS = [
  'dashboard', 'request_quote', 'storefront', 'engineering', 'terminal',
  'campaign', 'auto_stories', 'account_balance_wallet', 'gavel',
  'settings_suggest', 'swap_horiz', 'folder', 'inventory_2', 'security',
  'analytics', 'people', 'receipt_long', 'local_shipping',
];

const Roles = () => {
  const { user, isAdmin, hasPermission, refreshUser } = useAuth();
  const { refreshCollection } = useGestion();

  const canAccessSection = useMemo(() => {
    if (!user) return false;
    return isAdmin || hasPermission([
      PERMISSIONS.SISTEMAS.ROLES,
      PERMISSIONS.SISTEMAS.ROLES_CREAR,
      PERMISSIONS.SISTEMAS.ROLES_EDITAR,
      PERMISSIONS.SISTEMAS.ROLES_ELIMINAR,
      PERMISSIONS.SISTEMAS.ACCESO,
    ]);
  }, [user, isAdmin, hasPermission]);

  const canCreateRoles = isAdmin || hasPermission(PERMISSIONS.SISTEMAS.ROLES_CREAR);
  const canEditRoles = isAdmin || hasPermission(PERMISSIONS.SISTEMAS.ROLES_EDITAR);
  const canDeleteRoles = isAdmin || hasPermission(PERMISSIONS.SISTEMAS.ROLES_ELIMINAR);

  // Pestaña activa: 'roles' | 'colaboradores' | 'modulos'
  const [activeTab, setActiveTab] = useState('roles');

  // Datos de BD
  const [roles, setRoles] = useState([]);
  const [modules, setModules] = useState([]);
  const [collaborators, setCollaborators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncingCatalog, setSyncingCatalog] = useState(false);

  // Filtros
  const [searchRoles, setSearchRoles] = useState('');
  const [searchCollabs, setSearchCollabs] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [searchModules, setSearchModules] = useState('');
  const [expandedModules, setExpandedModules] = useState({});

  // Modales
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isRoleUsersModalOpen, setIsRoleUsersModalOpen] = useState(false);
  const [isCollabModalOpen, setIsCollabModalOpen] = useState(false);
  const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);
  const [isPermisoModalOpen, setIsPermisoModalOpen] = useState(false);

  // Ediciones activas
  const [editingRole, setEditingRole] = useState(null);
  const [editingCollab, setEditingCollab] = useState(null);
  const [editingModule, setEditingModule] = useState(null);

  // Formularios
  const [roleForm, setRoleForm] = useState({ name: '', description: '', permisoIds: [] });
  const [rolePermSearch, setRolePermSearch] = useState('');
  const [selectedRoleUserIds, setSelectedRoleUserIds] = useState([]);
  const [roleUsersSearch, setRoleUsersSearch] = useState('');

  const [collabRoleIds, setCollabRoleIds] = useState([]);
  const [collabPermIds, setCollabPermIds] = useState([]);
  const [collabModalTab, setCollabModalTab] = useState('roles');
  const [collabPermSearch, setCollabPermSearch] = useState('');

  const [moduleForm, setModuleForm] = useState({
    codigo: '',
    nombre: '',
    icono: 'folder',
    orden: 12,
    activo: true,
  });

  const [permisoForm, setPermisoForm] = useState({
    moduloId: '',
    codigo: '',
    nombre: '',
    descripcion: '',
  });

  // =====================================================================
  // CARGA DE DATOS DESDE BD
  // =====================================================================
  const loadAllData = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const [rolesRes, modulesRes, collabsRes] = await Promise.allSettled([
        fetchRoles(),
        fetchModules(),
        fetchCollaborators(),
      ]);

      if (rolesRes.status === 'fulfilled') {
        setRoles(rolesRes.value || []);
      } else {
        toast.error('No se pudieron cargar los roles del servidor.');
      }

      if (modulesRes.status === 'fulfilled') {
        // Aplanar cualquier permiso que aún venga dentro de mod.submodulos (compatibilidad con backend anterior en Vercel)
        const mods = (modulesRes.value || []).map((mod) => {
          const permMap = new Map();
          (mod.permisos || []).forEach((p) => permMap.set(p.id || p.codigo, p));
          (mod.submodulos || []).forEach((sub) => {
            (sub.permisos || []).forEach((p) => {
              if (!permMap.has(p.id || p.codigo)) {
                permMap.set(p.id || p.codigo, p);
              }
            });
          });
          return {
            ...mod,
            permisos: Array.from(permMap.values()).sort((a, b) =>
              (a.codigo || '').localeCompare(b.codigo || '')
            ),
          };
        });
        setModules(mods);
        setExpandedModules((prev) => {
          const next = { ...prev };
          mods.forEach((m) => {
            if (next[m.id] === undefined) next[m.id] = true;
          });
          return next;
        });
      } else {
        toast.error('No se pudieron cargar los módulos de la base de datos.');
      }

      if (collabsRes.status === 'fulfilled') {
        setCollaborators(collabsRes.value || []);
      } else {
        // Fallback ligero a /users
        try {
          const res = await apiClient.get('/users');
          const filtered = (res.data || []).filter((u) => u.type === 'COLABORADOR' || u.role !== 'CLIENTE');
          setCollaborators(filtered);
        } catch {
          setCollaborators([]);
        }
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (canAccessSection) {
      loadAllData();
    }
  }, [canAccessSection]);

  // Lista plana de todos los permisos reales en BD
  const allPermissions = useMemo(() => {
    const list = [];
    (modules || []).forEach((mod) => {
      (mod.permisos || []).forEach((p) => {
        list.push({
          ...p,
          moduloId: mod.id,
          moduloCodigo: mod.codigo,
          moduloNombre: mod.nombre,
          moduloIcono: mod.icono,
        });
      });
    });
    return list;
  }, [modules]);

  const totalActiveModules = useMemo(
    () => modules.filter((m) => m.activo !== false).length,
    [modules]
  );

  // =====================================================================
  // SINCRONIZAR CATÁLOGO BASE (11 MÓDULOS + PERMISOS OFICIALES)
  // =====================================================================
  const handleSyncCatalog = async () => {
    try {
      setSyncingCatalog(true);
      const res = await syncModulesCatalog();
      const s = res?.summary;
      toast.success(
        s
          ? `Catálogo sincronizado: +${s.modulesCreated} módulos, +${s.permissionsCreated} permisos nuevos.`
          : 'Catálogo de módulos y permisos sincronizado.'
      );
      await loadAllData({ silent: true });
      if (refreshUser) await refreshUser();
    } catch (error) {
      toast.error(error.message || 'No se pudo sincronizar el catálogo.');
    } finally {
      setSyncingCatalog(false);
    }
  };

  // =====================================================================
  // ACCIONES: ROLES
  // =====================================================================
  const handleOpenRoleModal = (role = null) => {
    setRolePermSearch('');
    if (role) {
      setEditingRole(role);
      setRoleForm({
        name: role.name || '',
        description: role.description || '',
        permisoIds: (role.permisos || []).map((p) => p.id),
      });
    } else {
      setEditingRole(null);
      setRoleForm({ name: '', description: '', permisoIds: [] });
    }
    setIsRoleModalOpen(true);
  };

  const handleTogglePermisoInRole = (permiso, mod) => {
    setRoleForm((prev) => {
      const exists = prev.permisoIds.includes(permiso.id);
      if (exists) {
        return {
          ...prev,
          permisoIds: prev.permisoIds.filter((id) => id !== permiso.id),
        };
      }
      // Al marcar Crear/Editar/Eliminar o Especial, marcar automáticamente el permiso Ver (.acceso) de esa pantalla y del módulo
      const nextIds = new Set([...prev.permisoIds, permiso.id]);
      const parts = String(permiso.codigo || '').split('.');
      if (parts.length >= 3) {
        const screenAccessCode = `${parts[0]}.${parts[1]}.acceso`;
        const screenAccessPerm = (mod?.permisos || []).find((p) => p.codigo === screenAccessCode);
        if (screenAccessPerm) nextIds.add(screenAccessPerm.id);
      }
      const moduleRootPerm = (mod?.permisos || []).find(
        (p) => p.codigo.split('.').length === 2 && p.codigo.endsWith('.acceso')
      );
      if (moduleRootPerm) {
        nextIds.add(moduleRootPerm.id);
      }
      return { ...prev, permisoIds: Array.from(nextIds) };
    });
  };

  const handleSelectReadOnlyModuleInRole = (mod) => {
    const readIds = (mod.permisos || [])
      .filter((p) => String(p.codigo || '').endsWith('.acceso'))
      .map((p) => p.id);
    const modWriteIds = (mod.permisos || [])
      .filter((p) => !String(p.codigo || '').endsWith('.acceso'))
      .map((p) => p.id);

    setRoleForm((prev) => {
      const withoutWrites = prev.permisoIds.filter((id) => !modWriteIds.includes(id));
      return {
        ...prev,
        permisoIds: Array.from(new Set([...withoutWrites, ...readIds])),
      };
    });
  };

  const handleToggleAllModulePermsInRole = (mod) => {
    const modIds = (mod.permisos || []).map((p) => p.id);
    if (modIds.length === 0) return;

    const allSelected = modIds.every((id) => roleForm.permisoIds.includes(id));
    setRoleForm((prev) => ({
      ...prev,
      permisoIds: allSelected
        ? prev.permisoIds.filter((id) => !modIds.includes(id))
        : Array.from(new Set([...prev.permisoIds, ...modIds])),
    }));
  };

  const handleSaveRole = async (e) => {
    e.preventDefault();
    if (!roleForm.name.trim()) {
      toast.error('Escribe un nombre para el rol.');
      return;
    }

    try {
      const payload = {
        name: roleForm.name.trim(),
        description: roleForm.description.trim(),
        permisoIds: roleForm.permisoIds,
      };

      const selectedPermisos = allPermissions.filter((p) => roleForm.permisoIds.includes(p.id));

      if (editingRole) {
        const saved = await updateRole(editingRole.id, payload);
        setRoles((prev) =>
          prev.map((r) =>
            r.id === editingRole.id
              ? { ...r, ...saved, permisos: saved?.permisos || selectedPermisos }
              : r
          )
        );
        toast.success(`Rol "${roleForm.name.toUpperCase()}" actualizado.`);
      } else {
        const created = await createRole(payload);
        if (created?.id) {
          setRoles((prev) => [
            { ...created, permisos: created.permisos || selectedPermisos, users: created.users || [] },
            ...prev,
          ]);
        } else {
          await loadAllData({ silent: true });
        }
        toast.success(`Rol "${roleForm.name.toUpperCase()}" creado.`);
      }

      setIsRoleModalOpen(false);
      setEditingRole(null);
      if (refreshCollection) refreshCollection('roles');
      if (refreshUser) refreshUser();
    } catch (error) {
      toast.error(error.message || 'Error al guardar el rol.');
    }
  };

  const handleDeleteRole = async (role) => {
    if (role.isSystem) {
      Swal.fire({
        title: 'Rol protegido',
        text: 'Los roles nativos del sistema no se pueden eliminar.',
        icon: 'info',
      });
      return;
    }

    const confirm = await Swal.fire({
      title: `¿Eliminar rol "${role.name}"?`,
      text: 'Esta acción no se puede deshacer y requiere que no haya colaboradores asignados a este rol.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (confirm.isConfirmed) {
      try {
        await deleteRole(role.id);
        setRoles((prev) => prev.filter((r) => r.id !== role.id));
        if (refreshCollection) refreshCollection('roles');
        toast.success(`Rol "${role.name}" eliminado.`);
      } catch (error) {
        toast.error(error.message || 'No se pudo eliminar el rol.');
      }
    }
  };

  // Asignar colaboradores desde un rol
  const handleOpenRoleUsersModal = (role) => {
    setEditingRole(role);
    setRoleUsersSearch('');
    const assignedIds = collaborators
      .filter((c) => (c.roles || []).some((r) => r.id === role.id))
      .map((c) => c.id);
    setSelectedRoleUserIds(assignedIds);
    setIsRoleUsersModalOpen(true);
  };

  const handleSaveRoleUsers = async () => {
    try {
      const targetRole = editingRole;
      const saved = await updateRole(targetRole.id, {
        name: targetRole.name,
        description: targetRole.description,
        userIds: selectedRoleUserIds,
      });
      const selectedSet = new Set(selectedRoleUserIds);
      setCollaborators((prev) =>
        prev.map((c) => {
          const hasRole = (c.roles || []).some((r) => r.id === targetRole.id);
          const shouldHave = selectedSet.has(c.id);
          if (hasRole === shouldHave) return c;
          return {
            ...c,
            roles: shouldHave
              ? [...(c.roles || []), { id: targetRole.id, name: targetRole.name }]
              : (c.roles || []).filter((r) => r.id !== targetRole.id),
          };
        })
      );
      setRoles((prev) =>
        prev.map((r) =>
          r.id === targetRole.id
            ? {
                ...r,
                ...(saved || {}),
                _count: { ...(r._count || {}), users: selectedRoleUserIds.length },
              }
            : r
        )
      );
      toast.success(`Personal de "${targetRole.name}" actualizado (${selectedRoleUserIds.length}).`);
      setIsRoleUsersModalOpen(false);
      setEditingRole(null);
      if (refreshUser) refreshUser();
    } catch (error) {
      toast.error(error.message || 'Error al actualizar el personal del rol.');
    }
  };

  // =====================================================================
  // ACCIONES: COLABORADORES (ROLES + PERMISOS DIRECTOS)
  // =====================================================================
  const handleOpenCollabModal = (collab) => {
    setEditingCollab(collab);
    setCollabRoleIds((collab.roles || []).map((r) => r.id));
    setCollabPermIds((collab.permisos || []).map((p) => p.id));
    setCollabModalTab('roles');
    setCollabPermSearch('');
    setIsCollabModalOpen(true);
  };

  // Mapa permisoId -> nombre del rol del que se hereda
  const inheritedPermsMap = useMemo(() => {
    const map = new Map();
    collabRoleIds.forEach((rid) => {
      const roleObj = roles.find((r) => r.id === rid);
      if (!roleObj) return;
      (roleObj.permisos || []).forEach((p) => {
        if (!map.has(p.id)) map.set(p.id, roleObj.name);
      });
    });
    return map;
  }, [collabRoleIds, roles]);

  const handleToggleDirectPermInCollab = (permiso, mod) => {
    setCollabPermIds((prev) => {
      const exists = prev.includes(permiso.id);
      if (exists) {
        return prev.filter((id) => id !== permiso.id);
      }
      const next = new Set([...prev, permiso.id]);
      const parts = String(permiso.codigo || '').split('.');
      if (parts.length >= 3) {
        const screenAccessCode = `${parts[0]}.${parts[1]}.acceso`;
        const screenAccessPerm = (mod?.permisos || []).find((p) => p.codigo === screenAccessCode);
        if (screenAccessPerm && !inheritedPermsMap.has(screenAccessPerm.id)) {
          next.add(screenAccessPerm.id);
        }
      }
      const moduleRootPerm = (mod?.permisos || []).find(
        (p) => p.codigo.split('.').length === 2 && p.codigo.endsWith('.acceso')
      );
      if (moduleRootPerm && !inheritedPermsMap.has(moduleRootPerm.id)) {
        next.add(moduleRootPerm.id);
      }
      return Array.from(next);
    });
  };

  const handleSaveCollabAccess = async () => {
    try {
      const targetCollab = editingCollab;
      const saved = await updateCollaboratorRoles(targetCollab.id, collabRoleIds, collabPermIds);
      const nextRoles = roles.filter((r) => collabRoleIds.includes(r.id));
      const nextPerms = allPermissions.filter((p) => collabPermIds.includes(p.id));
      setCollaborators((prev) =>
        prev.map((c) =>
          c.id === targetCollab.id
            ? {
                ...c,
                ...(saved || {}),
                roles: saved?.roles || nextRoles,
                permisos: saved?.permisos || nextPerms,
              }
            : c
        )
      );
      toast.success(`Accesos actualizados para ${targetCollab.name}.`);
      setIsCollabModalOpen(false);
      setEditingCollab(null);
      if (refreshUser) refreshUser();
    } catch (error) {
      toast.error(error.message || 'Error al guardar accesos del colaborador.');
    }
  };

  // =====================================================================
  // ACCIONES: MÓDULOS Y PERMISOS EN BD
  // =====================================================================
  const handleOpenModuleModal = (mod = null) => {
    if (mod) {
      setEditingModule(mod);
      setModuleForm({
        codigo: mod.codigo || '',
        nombre: mod.nombre || '',
        icono: mod.icono || 'folder',
        orden: mod.orden ?? 10,
        activo: mod.activo !== false,
      });
    } else {
      setEditingModule(null);
      setModuleForm({
        codigo: '',
        nombre: '',
        icono: 'folder',
        orden: modules.length + 1,
        activo: true,
      });
    }
    setIsModuleModalOpen(true);
  };

  const handleSaveModule = async (e) => {
    e.preventDefault();
    try {
      if (editingModule) {
        const saved = await updateModule(editingModule.id, {
          nombre: moduleForm.nombre,
          icono: moduleForm.icono,
          orden: moduleForm.orden,
          activo: moduleForm.activo,
        });
        setModules((prev) =>
          prev
            .map((m) => (m.id === editingModule.id ? { ...m, ...(saved || moduleForm) } : m))
            .sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99))
        );
        toast.success(`Módulo "${moduleForm.nombre}" actualizado.`);
      } else {
        const created = await createModule(moduleForm);
        if (created?.id) {
          setModules((prev) =>
            [...prev, { ...created, permisos: created.permisos || [] }].sort(
              (a, b) => (a.orden ?? 99) - (b.orden ?? 99)
            )
          );
          setExpandedModules((prev) => ({ ...prev, [created.id]: true }));
        } else {
          await loadAllData({ silent: true });
        }
        toast.success(`Módulo "${moduleForm.nombre}" creado en BD.`);
      }
      setIsModuleModalOpen(false);
      setEditingModule(null);
      if (refreshUser) refreshUser();
    } catch (error) {
      toast.error(error.message || 'Error al guardar el módulo.');
    }
  };

  const handleToggleModuleActivo = async (mod) => {
    const nextActivo = mod.activo === false;
    setModules((prev) => prev.map((m) => (m.id === mod.id ? { ...m, activo: nextActivo } : m)));
    try {
      await updateModule(mod.id, { activo: nextActivo });
      toast.success(
        nextActivo
          ? `Módulo "${mod.nombre}" activado en el menú lateral.`
          : `Módulo "${mod.nombre}" ocultado del menú lateral.`
      );
      if (refreshUser) refreshUser();
    } catch (error) {
      setModules((prev) => prev.map((m) => (m.id === mod.id ? { ...m, activo: !nextActivo } : m)));
      toast.error(error.message || 'No se pudo cambiar el estado del módulo.');
    }
  };

  const handleDeleteModule = async (mod) => {
    const confirm = await Swal.fire({
      title: `¿Eliminar módulo "${mod.nombre}"?`,
      text: 'Se eliminará de la base de datos junto con sus permisos asociados y desaparecerá del menú lateral.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (confirm.isConfirmed) {
      try {
        await deleteModule(mod.id);
        setModules((prev) => prev.filter((m) => m.id !== mod.id));
        toast.success(`Módulo "${mod.nombre}" eliminado.`);
        if (refreshUser) refreshUser();
      } catch (error) {
        toast.error(error.message || 'No se pudo eliminar el módulo.');
      }
    }
  };

  const handleOpenPermisoModal = (moduloId = '') => {
    const selectedMod = modules.find((m) => m.id === moduloId) || modules[0];
    setPermisoForm({
      moduloId: selectedMod?.id || '',
      codigo: selectedMod ? `${selectedMod.codigo}.` : '',
      nombre: '',
      descripcion: '',
    });
    setIsPermisoModalOpen(true);
  };

  const handleSavePermiso = async (e) => {
    e.preventDefault();
    try {
      const created = await createPermission(permisoForm);
      if (created?.id) {
        setModules((prev) =>
          prev.map((m) =>
            m.id === (created.moduloId || permisoForm.moduloId)
              ? {
                  ...m,
                  permisos: [...(m.permisos || []), created].sort((a, b) =>
                    (a.codigo || '').localeCompare(b.codigo || '')
                  ),
                }
              : m
          )
        );
      } else {
        await loadAllData({ silent: true });
      }
      toast.success(`Permiso "${permisoForm.codigo}" creado.`);
      setIsPermisoModalOpen(false);
      if (refreshUser) refreshUser();
    } catch (error) {
      toast.error(error.message || 'Error al crear el permiso.');
    }
  };

  const handleDeletePermiso = async (perm) => {
    const confirm = await Swal.fire({
      title: `¿Eliminar permiso "${perm.codigo}"?`,
      text: 'Se revocará automáticamente de cualquier rol o colaborador que lo tenga.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (confirm.isConfirmed) {
      try {
        await deletePermission(perm.id);
        setModules((prev) =>
          prev.map((m) => ({
            ...m,
            permisos: (m.permisos || []).filter((p) => p.id !== perm.id),
          }))
        );
        setRoles((prev) =>
          prev.map((r) => ({
            ...r,
            permisos: (r.permisos || []).filter((p) => p.id !== perm.id),
          }))
        );
        toast.success('Permiso eliminado.');
        if (refreshUser) refreshUser();
      } catch (error) {
        toast.error(error.message || 'No se pudo eliminar el permiso.');
      }
    }
  };

  // =====================================================================
  // FILTROS
  // =====================================================================
  const filteredRoles = useMemo(() => {
    const q = searchRoles.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter(
      (r) =>
        (r.name || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q)
    );
  }, [roles, searchRoles]);

  const filteredCollabs = useMemo(() => {
    const q = searchCollabs.trim().toLowerCase();
    return collaborators.filter((c) => {
      const matchesText =
        !q ||
        (c.name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.customId || '').toLowerCase().includes(q);
      const matchesRole = !roleFilter || (c.roles || []).some((r) => r.id === roleFilter);
      return matchesText && matchesRole;
    });
  }, [collaborators, searchCollabs, roleFilter]);

  const filteredModules = useMemo(() => {
    const q = searchModules.trim().toLowerCase();
    if (!q) return modules;
    return modules.filter(
      (m) =>
        (m.nombre || '').toLowerCase().includes(q) ||
        (m.codigo || '').toLowerCase().includes(q) ||
        (m.permisos || []).some(
          (p) =>
            (p.nombre || '').toLowerCase().includes(q) ||
            (p.codigo || '').toLowerCase().includes(q)
        )
    );
  }, [modules, searchModules]);

  // Helper para resumir qué módulos toca un rol
  const getRoleModuleNames = (role) => {
    const permModIds = new Set((role.permisos || []).map((p) => p.moduloId).filter(Boolean));
    return modules.filter((m) => permModIds.has(m.id)).map((m) => m.nombre);
  };

  if (!canAccessSection) {
    return (
      <div className="p-8 text-center bg-white/90 dark:bg-gray-800/90 rounded-3xl border border-gray-200 dark:border-gray-700">
        <span className="material-symbols-outlined text-5xl text-rose-500 mb-2">lock</span>
        <h2 className="text-xl font-black text-gray-900 dark:text-white">Acceso Restringido</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Necesitas el permiso <code className="font-mono font-bold">sistemas.roles.acceso</code> o rol Administrador.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Encabezado Principal */}
      <div className="p-5 sm:p-7 bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl rounded-3xl shadow-xs border border-gray-100 dark:border-gray-700/80">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary dark:bg-blue-900/40 dark:text-blue-300 flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl">security</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white">
                Roles y Permisos
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-2xl">
              Control centralizado por <strong>Módulos y Permisos</strong>. Los módulos activos en BD definen el menú lateral; los permisos controlan cada pantalla y nivel de acceso.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canCreateRoles && (
              <button
                type="button"
                onClick={handleSyncCatalog}
                disabled={syncingCatalog}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 transition-colors cursor-pointer disabled:opacity-50"
                title="Asegura que los 11 módulos oficiales y todos sus permisos (Ver, Crear, Editar, Eliminar) existan en la base de datos"
              >
                <span className={`material-symbols-outlined text-base ${syncingCatalog ? 'animate-spin' : ''}`}>
                  sync
                </span>
                <span>{syncingCatalog ? 'Sincronizando...' : 'Sincronizar Catálogo Base'}</span>
              </button>
            )}

            {activeTab === 'roles' && canCreateRoles && (
              <button
                type="button"
                onClick={() => handleOpenRoleModal(null)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold bg-primary hover:bg-primary-dark text-white shadow-sm shadow-primary/25 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">add</span>
                <span>Nuevo Rol</span>
              </button>
            )}

            {activeTab === 'modulos' && canCreateRoles && (
              <>
                <button
                  type="button"
                  onClick={() => handleOpenPermisoModal()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">key</span>
                  <span>Nuevo Permiso</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenModuleModal(null)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold bg-primary hover:bg-primary-dark text-white shadow-sm shadow-primary/25 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">add_box</span>
                  <span>Nuevo Módulo</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Métricas rápidas */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5 pt-5 border-t border-gray-100 dark:border-gray-700/60">
          <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-700/60">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Roles</p>
            <p className="text-2xl font-black text-gray-900 dark:text-white mt-0.5">{roles.length}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-700/60">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Colaboradores</p>
            <p className="text-2xl font-black text-gray-900 dark:text-white mt-0.5">{collaborators.length}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-700/60">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Módulos Activos</p>
            <p className="text-2xl font-black text-primary dark:text-blue-400 mt-0.5">
              {totalActiveModules} <span className="text-xs font-bold text-gray-400">/ {modules.length}</span>
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-700/60">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Permisos en BD</p>
            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{allPermissions.length}</p>
          </div>
        </div>
      </div>

      {/* Aviso si aún no hay módulos cargados en BD */}
      {!loading && modules.length === 0 && (
        <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-2xl text-amber-600 dark:text-amber-400">warning</span>
            <div>
              <h3 className="text-sm font-black text-amber-900 dark:text-amber-200">
                La tabla de Módulos está vacía en tu base de datos
              </h3>
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                Haz clic en <strong>Sincronizar Catálogo Base</strong> para crear automáticamente los 11 módulos del sidebar y todos sus permisos.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSyncCatalog}
            disabled={syncingCatalog}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white whitespace-nowrap cursor-pointer"
          >
            Sincronizar ahora
          </button>
        </div>
      )}

      {/* Navegación por Pestañas */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'roles', label: 'Roles (Paquetes)', icon: 'badge', count: roles.length },
          { id: 'colaboradores', label: 'Colaboradores', icon: 'group', count: collaborators.length },
          { id: 'modulos', label: 'Módulos y Permisos (BD)', icon: 'view_module', count: modules.length },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-primary text-white shadow-md shadow-primary/20'
                : 'bg-white/85 dark:bg-gray-800/85 text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-800 border border-gray-200/70 dark:border-gray-700/70'
            }`}
          >
            <span className="material-symbols-outlined text-lg">{tab.icon}</span>
            <span>{tab.label}</span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                activeTab === tab.id
                  ? 'bg-white/20 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: ROLES                                                      */}
      {/* ================================================================= */}
      {activeTab === 'roles' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white/90 dark:bg-gray-800/90 p-4 rounded-2xl border border-gray-100 dark:border-gray-700/80">
            <div className="relative flex-1 max-w-md">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">
                search
              </span>
              <input
                type="text"
                value={searchRoles}
                onChange={(e) => setSearchRoles(e.target.value)}
                placeholder="Buscar rol por nombre o descripción..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-gray-50 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-700 text-xs sm:text-sm text-gray-900 dark:text-white outline-none focus:border-primary"
              />
            </div>
            <p className="text-xs text-gray-400 font-medium">
              Mostrando {filteredRoles.length} de {roles.length} roles
            </p>
          </div>

          {loading ? (
            <div className="py-16 flex justify-center">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredRoles.map((role) => {
                const isAdminRole = role.name?.toUpperCase() === 'ADMIN';
                const modNames = getRoleModuleNames(role);
                const permCount = role.permisos?.length ?? role._count?.permisos ?? 0;
                const userCount = role._count?.users ?? role.users?.length ?? 0;

                return (
                  <div
                    key={role.id}
                    className="p-5 bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl rounded-3xl border border-gray-100 dark:border-gray-700/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-black text-gray-900 dark:text-white truncate">
                              {role.name}
                            </h3>
                            {role.isSystem && (
                              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800">
                                Sistema
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                            {role.description || 'Sin descripción configurada.'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs font-bold">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-900/25 text-blue-700 dark:text-blue-300">
                          <span className="material-symbols-outlined text-sm">key</span>
                          {isAdminRole ? 'Acceso Total' : `${permCount} permisos`}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gray-100 dark:bg-gray-700/70 text-gray-700 dark:text-gray-200">
                          <span className="material-symbols-outlined text-sm">group</span>
                          {userCount} {userCount === 1 ? 'usuario' : 'usuarios'}
                        </span>
                      </div>

                      {/* Vista previa de módulos que cubre este rol */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {isAdminRole ? (
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                            Todos los módulos activos
                          </span>
                        ) : modNames.length > 0 ? (
                          modNames.slice(0, 5).map((name) => (
                            <span
                              key={name}
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-gray-700/80 text-gray-600 dark:text-gray-300"
                            >
                              {name}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] italic text-gray-400">
                            Sin permisos asignados todavía
                          </span>
                        )}
                        {!isAdminRole && modNames.length > 5 && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-primary/10 text-primary dark:text-blue-300">
                            +{modNames.length - 5} más
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Acciones del Rol */}
                    <div className="flex items-center gap-2 pt-3 border-t border-gray-100 dark:border-gray-700/60">
                      {canEditRoles && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenRoleModal(role)}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold bg-primary/10 hover:bg-primary hover:text-white text-primary dark:text-blue-300 transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-base">tune</span>
                            <span>Permisos</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenRoleUsersModal(role)}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-base">person_add</span>
                            <span>Personal</span>
                          </button>
                        </>
                      )}

                      {!role.isSystem && canDeleteRoles && (
                        <button
                          type="button"
                          onClick={() => handleDeleteRole(role)}
                          className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title="Eliminar rol"
                        >
                          <span className="material-symbols-outlined text-lg">delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: COLABORADORES                                              */}
      {/* ================================================================= */}
      {activeTab === 'colaboradores' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white/90 dark:bg-gray-800/90 p-4 rounded-2xl border border-gray-100 dark:border-gray-700/80">
            <div className="relative flex-1 max-w-md">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">
                search
              </span>
              <input
                type="text"
                value={searchCollabs}
                onChange={(e) => setSearchCollabs(e.target.value)}
                placeholder="Buscar colaborador por nombre, correo o ID..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-gray-50 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-700 text-xs sm:text-sm text-gray-900 dark:text-white outline-none focus:border-primary"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-700 text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-200 outline-none focus:border-primary"
            >
              <option value="">Todos los roles</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredCollabs.map((collab) => {
              const directCount = (collab.permisos || []).length;
              const rolePermsCount = new Set(
                (collab.roles || []).flatMap((r) => (r.permisos || []).map((p) => p.codigo))
              ).size;
              const isCollabAdmin =
                collab.role === 'ADMIN' ||
                (collab.roles || []).some((r) => r.name?.toUpperCase() === 'ADMIN');

              return (
                <div
                  key={collab.id}
                  className="p-4 sm:p-5 bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl rounded-3xl border border-gray-100 dark:border-gray-700/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-primary to-blue-500 text-white font-black text-sm flex items-center justify-center flex-shrink-0">
                      {(collab.name || 'U')[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-black text-gray-900 dark:text-white truncate">
                          {collab.name}
                        </h3>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300">
                          {collab.customId}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                        {collab.email || 'Sin correo'} {collab.store?.name ? `· ${collab.store.name}` : ''}
                      </p>

                      {/* Badges de roles y permisos */}
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {(collab.roles || []).length > 0 ? (
                          collab.roles.map((r) => (
                            <span
                              key={r.id}
                              className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800"
                            >
                              {r.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400">
                            Sin rol
                          </span>
                        )}

                        {isCollabAdmin ? (
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                            Superusuario
                          </span>
                        ) : (
                          <>
                            {rolePermsCount > 0 && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-gray-700 dark:text-gray-300">
                                {rolePermsCount} por rol
                              </span>
                            )}
                            {directCount > 0 && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800">
                                +{directCount} directos
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenCollabModal(collab)}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold bg-primary/10 hover:bg-primary text-primary hover:text-white dark:text-blue-300 transition-colors flex-shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">admin_panel_settings</span>
                    <span>Accesos</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: MÓDULOS Y PERMISOS (BD)                                    */}
      {/* ================================================================= */}
      {activeTab === 'modulos' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-800/60 flex items-start gap-3">
            <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 text-xl mt-0.5">
              info
            </span>
            <p className="text-xs text-blue-900 dark:text-blue-200 leading-relaxed">
              <strong>Cómo funciona el sidebar dinámico:</strong> Solo los módulos registrados aquí con estado{' '}
              <strong>Activo</strong> se muestran en el menú lateral. Si desactivas un módulo, desaparece del sidebar
              para todos al instante sin tocar código. Dentro de cada módulo agregas los permisos que necesites.
            </p>
          </div>

          <div className="bg-white/90 dark:bg-gray-800/90 p-4 rounded-2xl border border-gray-100 dark:border-gray-700/80">
            <div className="relative max-w-md">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">
                search
              </span>
              <input
                type="text"
                value={searchModules}
                onChange={(e) => setSearchModules(e.target.value)}
                placeholder="Buscar módulo o código de permiso..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-gray-50 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-700 text-xs sm:text-sm text-gray-900 dark:text-white outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredModules.map((mod) => {
              const isExpanded = !!expandedModules[mod.id];
              const isLinkedInCode = !!findModuleConfig(mod);
              const isActive = mod.activo !== false;

              return (
                <div
                  key={mod.id}
                  className={`bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl rounded-3xl border transition-all overflow-hidden ${
                    isActive
                      ? 'border-gray-100 dark:border-gray-700/80'
                      : 'border-dashed border-gray-300 dark:border-gray-700 opacity-75'
                  }`}
                >
                  {/* Cabecera del Módulo */}
                  <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setExpandedModules((p) => ({ ...p, [mod.id]: !p[mod.id] }))}
                      className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                          isActive
                            ? 'bg-primary/10 text-primary dark:bg-blue-900/40 dark:text-blue-300'
                            : 'bg-gray-100 text-gray-400 dark:bg-gray-700'
                        }`}
                      >
                        <span className="material-symbols-outlined text-2xl">{mod.icono || 'folder'}</span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm sm:text-base font-black text-gray-900 dark:text-white">
                            {mod.nombre}
                          </h3>
                          <code className="text-[11px] font-mono px-2 py-0.5 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                            {mod.codigo}
                          </code>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300">
                            Orden #{mod.orden}
                          </span>
                          {isLinkedInCode ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800">
                              Vinculado en Sidebar
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800">
                              Solo en BD
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {(mod.permisos || []).length} {(mod.permisos || []).length === 1 ? 'permiso' : 'permisos'} configurados
                        </p>
                      </div>
                    </button>

                    {/* Controles del Módulo */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleToggleModuleActivo(mod)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900/25 dark:text-emerald-300 dark:border-emerald-800'
                            : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600'
                        }`}
                        title={isActive ? 'Ocultar este módulo del sidebar' : 'Activar este módulo en el sidebar'}
                      >
                        <span className="material-symbols-outlined text-base">
                          {isActive ? 'visibility' : 'visibility_off'}
                        </span>
                        <span>{isActive ? 'Activo' : 'Oculto'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenPermisoModal(mod.id)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-primary/10 text-primary hover:bg-primary hover:text-white dark:text-blue-300 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-sm">add</span>
                        <span>Permiso</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenModuleModal(mod)}
                        className="p-2 rounded-xl text-gray-500 hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                        title="Editar módulo"
                      >
                        <span className="material-symbols-outlined text-lg">edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteModule(mod)}
                        className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        title="Eliminar módulo"
                      >
                        <span className="material-symbols-outlined text-lg">delete</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedModules((p) => ({ ...p, [mod.id]: !p[mod.id] }))}
                        className="p-2 rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                      >
                        <span
                          className={`material-symbols-outlined text-lg transition-transform ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        >
                          expand_more
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Lista de Permisos del Módulo */}
                  {isExpanded && (
                    <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-2 border-t border-gray-100 dark:border-gray-700/60 bg-slate-50/60 dark:bg-gray-900/30">
                      {(mod.permisos || []).length === 0 ? (
                        <p className="text-xs text-gray-400 italic py-3">
                          Este módulo aún no tiene permisos registrados.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2">
                          {mod.permisos.map((perm) => {
                            const kind = getPermissionKind(perm.codigo);
                            return (
                              <div
                                key={perm.id}
                                className="p-3 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700/80 flex items-start justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-bold text-gray-900 dark:text-white">
                                      {perm.nombre}
                                    </span>
                                    <span
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${kind.badgeClass}`}
                                    >
                                      {kind.label}
                                    </span>
                                  </div>
                                  <code className="block text-[11px] font-mono text-primary dark:text-blue-400 mt-1">
                                    {perm.codigo}
                                  </code>
                                  {perm.descripcion && (
                                    <p className="text-[11px] text-gray-400 mt-1">{perm.descripcion}</p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeletePermiso(perm)}
                                  className="p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer flex-shrink-0"
                                  title="Eliminar permiso"
                                >
                                  <span className="material-symbols-outlined text-base">delete</span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 1: CREAR / EDITAR ROL (Draggable Bottom Sheet)              */}
      {/* ================================================================= */}
      <DraggableBottomSheet
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
        expandable={true}
        maxWidth="max-w-4xl"
      >
              <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-gray-900 dark:text-white">
                    {editingRole ? `Editar Rol: ${editingRole.name}` : 'Crear Nuevo Rol'}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Selecciona los permisos por módulo. Al marcar una pantalla, el módulo aparecerá automáticamente en el menú lateral.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRoleModalOpen(false)}
                  className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 cursor-pointer"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <form onSubmit={handleSaveRole} className="flex-1 flex flex-col min-h-0">
                <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
                  {/* Datos básicos del rol */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                        Nombre del Rol *
                      </label>
                      <input
                        type="text"
                        required
                        disabled={editingRole?.isSystem}
                        value={roleForm.name}
                        onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                        placeholder="Ej: EJECUTIVO_VENTAS"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm font-bold text-gray-900 dark:text-white outline-none focus:border-primary disabled:opacity-60"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                        Descripción
                      </label>
                      <input
                        type="text"
                        value={roleForm.description}
                        onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                        placeholder="Ej: Personal de ventas con acceso a cotizadores y leads"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  {/* Barra de control de permisos */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-gray-100 dark:border-gray-800">
                    <div className="relative flex-1 max-w-sm">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-base">
                        search
                      </span>
                      <input
                        type="text"
                        value={rolePermSearch}
                        onChange={(e) => setRolePermSearch(e.target.value)}
                        placeholder="Filtrar permisos o módulos..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs text-gray-900 dark:text-white outline-none focus:border-primary"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-primary dark:text-blue-400">
                        {roleForm.permisoIds.length} seleccionados
                      </span>
                      <button
                        type="button"
                        onClick={() => setRoleForm((p) => ({ ...p, permisoIds: allPermissions.map((x) => x.id) }))}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 cursor-pointer"
                      >
                        Todos
                      </button>
                      <button
                        type="button"
                        onClick={() => setRoleForm((p) => ({ ...p, permisoIds: [] }))}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 cursor-pointer"
                      >
                        Ninguno
                      </button>
                    </div>
                  </div>

                  {/* Matriz CRUD: Módulos -> Pantallas (Ver / Crear / Editar / Eliminar) */}
                  <div className="space-y-3">
                    {modules.map((mod) => {
                      const q = rolePermSearch.trim().toLowerCase();
                      const visiblePerms = (mod.permisos || []).filter(
                        (p) =>
                          !q ||
                          mod.nombre.toLowerCase().includes(q) ||
                          p.nombre.toLowerCase().includes(q) ||
                          p.codigo.toLowerCase().includes(q)
                      );
                      if (visiblePerms.length === 0) return null;

                      const modIds = (mod.permisos || []).map((p) => p.id);
                      const selectedCount = modIds.filter((id) => roleForm.permisoIds.includes(id)).length;
                      const allModSelected = modIds.length > 0 && selectedCount === modIds.length;
                      const { rootPerms, rows } = groupModulePermissions(visiblePerms);

                      return (
                        <div
                          key={mod.id}
                          className="rounded-2xl border border-gray-200/80 dark:border-gray-700/80 overflow-hidden"
                        >
                          <div className="px-4 py-3 bg-slate-50 dark:bg-gray-800/80 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span className="material-symbols-outlined text-lg text-primary">
                                {mod.icono || 'folder'}
                              </span>
                              <span className="text-xs sm:text-sm font-black text-gray-900 dark:text-white">
                                {mod.nombre}
                              </span>
                              <span className="text-[11px] font-bold text-gray-400">
                                ({selectedCount}/{modIds.length})
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handleSelectReadOnlyModuleInRole(mod)}
                                className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                              >
                                Solo Ver
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleAllModulePermsInRole(mod)}
                                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                              >
                                {allModSelected ? 'Desmarcar módulo' : 'Todo (CRUD)'}
                              </button>
                            </div>
                          </div>

                          <div className="p-3 space-y-2 bg-white dark:bg-gray-900/50">
                            {rootPerms.map((perm) => {
                              const checked = roleForm.permisoIds.includes(perm.id);
                              return (
                                <label
                                  key={perm.id}
                                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer ${
                                    checked
                                      ? 'bg-indigo-50/70 border-indigo-200 dark:bg-indigo-950/30 dark:border-indigo-800'
                                      : 'border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => handleTogglePermisoInRole(perm, mod)}
                                      className="rounded accent-primary cursor-pointer"
                                    />
                                    <span className="font-bold text-gray-800 dark:text-gray-100 truncate">
                                      {perm.nombre}
                                    </span>
                                  </div>
                                  <code className="text-[10px] font-mono text-gray-400 hidden sm:inline">
                                    {perm.codigo}
                                  </code>
                                </label>
                              );
                            })}

                            {rows.map((row) => (
                              <div
                                key={row.key}
                                className="p-2.5 rounded-xl border border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-gray-800 dark:text-gray-100 truncate">
                                    {row.title}
                                  </p>
                                  <code className="text-[10px] font-mono text-gray-400">{row.key}</code>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  {['acceso', 'crear', 'editar', 'eliminar'].map((actionKey) => {
                                    const perm = row.crud[actionKey];
                                    if (!perm) return null;
                                    const checked = roleForm.permisoIds.includes(perm.id);
                                    const kind = getPermissionKind(perm.codigo);
                                    return (
                                      <label
                                        key={perm.id}
                                        title={perm.codigo}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-2.5 sm:py-1 min-h-[38px] sm:min-h-0 rounded-xl sm:rounded-lg border text-xs sm:text-[11px] font-bold cursor-pointer select-none transition-all ${
                                          checked
                                            ? kind.badgeClass
                                            : 'border-gray-200 dark:border-gray-700 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() => handleTogglePermisoInRole(perm, mod)}
                                          className="rounded accent-primary cursor-pointer w-3.5 h-3.5"
                                        />
                                        <span>{kind.shortLabel}</span>
                                      </label>
                                    );
                                  })}

                                  {row.extras.map(({ perm, kind }) => {
                                    const checked = roleForm.permisoIds.includes(perm.id);
                                    return (
                                      <label
                                        key={perm.id}
                                        title={perm.codigo}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-2.5 sm:py-1 min-h-[38px] sm:min-h-0 rounded-xl sm:rounded-lg border text-xs sm:text-[11px] font-bold cursor-pointer select-none transition-all ${
                                          checked
                                            ? kind.badgeClass
                                            : 'border-gray-200 dark:border-gray-700 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() => handleTogglePermisoInRole(perm, mod)}
                                          className="rounded accent-primary cursor-pointer w-3.5 h-3.5"
                                        />
                                        <span>{kind.shortLabel}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] border-t border-gray-100 dark:border-gray-800 flex justify-end gap-2.5 bg-gray-50/70 dark:bg-gray-900">
                  <button
                    type="button"
                    onClick={() => setIsRoleModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-dark text-white shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {editingRole ? 'Guardar Cambios' : 'Crear Rol'}
                  </button>
                </div>
              </form>
      </DraggableBottomSheet>

      {/* ================================================================= */}
      {/* MODAL 2: PERSONAL ASIGNADO A UN ROL (Draggable Bottom Sheet)      */}
      {/* ================================================================= */}
      <DraggableBottomSheet
        isOpen={isRoleUsersModalOpen && !!editingRole}
        onClose={() => setIsRoleUsersModalOpen(false)}
        expandable={true}
        maxWidth="max-w-xl"
      >
        {editingRole && (
          <>
              <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black text-gray-900 dark:text-white">
                    Personal del Rol: {editingRole.name}
                  </h2>
                  <p className="text-xs text-gray-400">
                    {selectedRoleUserIds.length} colaboradores seleccionados
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRoleUsersModalOpen(false)}
                  className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 cursor-pointer"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <div className="p-4 border-b border-gray-100 dark:border-gray-800">
                <input
                  type="text"
                  value={roleUsersSearch}
                  onChange={(e) => setRoleUsersSearch(e.target.value)}
                  placeholder="Buscar colaborador..."
                  className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs text-gray-900 dark:text-white outline-none focus:border-primary"
                />
              </div>

              <div className="p-4 overflow-y-auto flex-1 space-y-2">
                {collaborators
                  .filter(
                    (c) =>
                      !roleUsersSearch.trim() ||
                      (c.name || '').toLowerCase().includes(roleUsersSearch.toLowerCase()) ||
                      (c.email || '').toLowerCase().includes(roleUsersSearch.toLowerCase())
                  )
                  .map((c) => {
                    const checked = selectedRoleUserIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer ${
                          checked
                            ? 'bg-primary/5 border-primary/40 dark:bg-primary/15'
                            : 'border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedRoleUserIds((prev) =>
                                prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                              )
                            }
                            className="rounded accent-primary cursor-pointer"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{c.name}</p>
                            <p className="text-[11px] text-gray-400 truncate">{c.email || c.customId}</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-gray-400">{c.customId}</span>
                      </label>
                    );
                  })}
              </div>

              <div className="p-4 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRoleUsersModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveRoleUsers}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-dark text-white cursor-pointer"
                >
                  Guardar Personal
                </button>
              </div>
          </>
        )}
      </DraggableBottomSheet>

      {/* ================================================================= */}
      {/* MODAL 3: ACCESOS DE UN COLABORADOR (Draggable Bottom Sheet)       */}
      {/* ================================================================= */}
      <DraggableBottomSheet
        isOpen={isCollabModalOpen && !!editingCollab}
        onClose={() => setIsCollabModalOpen(false)}
        expandable={true}
        maxWidth="max-w-4xl"
      >
        {editingCollab && (
          <>
              <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-gray-900 dark:text-white">
                    Accesos de {editingCollab.name}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Asigna uno o varios roles base y, si necesitas, agrega permisos directos adicionales.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCollabModalOpen(false)}
                  className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 cursor-pointer"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              {/* Pestañas internas del modal */}
              <div className="px-5 pt-3 flex gap-2 border-b border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setCollabModalTab('roles')}
                  className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                    collabModalTab === 'roles'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                  }`}
                >
                  Roles Asignados ({collabRoleIds.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCollabModalTab('permisos')}
                  className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                    collabModalTab === 'permisos'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                  }`}
                >
                  Permisos Directos Extra ({collabPermIds.length})
                </button>
              </div>

              <div className="p-5 sm:p-6 overflow-y-auto flex-1">
                {collabModalTab === 'roles' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {roles.map((r) => {
                      const checked = collabRoleIds.includes(r.id);
                      const pCount = r.permisos?.length ?? 0;
                      return (
                        <label
                          key={r.id}
                          className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                            checked
                              ? 'bg-primary/5 border-primary/50 dark:bg-primary/15'
                              : 'border-gray-200 dark:border-gray-700/80 hover:bg-gray-50 dark:hover:bg-gray-800/60'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setCollabRoleIds((prev) =>
                                prev.includes(r.id) ? prev.filter((id) => id !== r.id) : [...prev, r.id]
                              )
                            }
                            className="mt-1 rounded accent-primary cursor-pointer"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-black text-gray-900 dark:text-white">{r.name}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                              {r.description || 'Sin descripción'}
                            </p>
                            <span className="inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                              {r.name?.toUpperCase() === 'ADMIN' ? 'Acceso Total' : `${pCount} permisos incluidos`}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="relative flex-1 max-w-sm">
                        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-base">
                          search
                        </span>
                        <input
                          type="text"
                          value={collabPermSearch}
                          onChange={(e) => setCollabPermSearch(e.target.value)}
                          placeholder="Buscar permiso o módulo..."
                          className="w-full pl-9 pr-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs text-gray-900 dark:text-white outline-none focus:border-primary"
                        />
                      </div>
                      <p className="text-[11px] text-gray-400">
                        Los permisos en verde ya los hereda de sus roles seleccionados.
                      </p>
                    </div>

                    <div className="space-y-3">
                      {modules.map((mod) => {
                        const q = collabPermSearch.trim().toLowerCase();
                        const visiblePerms = (mod.permisos || []).filter(
                          (p) =>
                            !q ||
                            mod.nombre.toLowerCase().includes(q) ||
                            p.nombre.toLowerCase().includes(q) ||
                            p.codigo.toLowerCase().includes(q)
                        );
                        if (visiblePerms.length === 0) return null;

                        const { rootPerms, rows } = groupModulePermissions(visiblePerms);

                        return (
                          <div
                            key={mod.id}
                            className="rounded-2xl border border-gray-200/80 dark:border-gray-700/80 overflow-hidden"
                          >
                            <div className="px-4 py-2.5 bg-slate-50 dark:bg-gray-800/80 flex items-center gap-2">
                              <span className="material-symbols-outlined text-lg text-primary">
                                {mod.icono || 'folder'}
                              </span>
                              <span className="text-xs sm:text-sm font-black text-gray-900 dark:text-white">
                                {mod.nombre}
                              </span>
                            </div>
                            <div className="p-3 space-y-2">
                              {rootPerms.map((perm) => {
                                const inheritedFrom = inheritedPermsMap.get(perm.id);
                                const isDirect = collabPermIds.includes(perm.id);
                                return (
                                  <label
                                    key={perm.id}
                                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${
                                      inheritedFrom
                                        ? 'bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/25 dark:border-emerald-800/60 cursor-default'
                                        : isDirect
                                          ? 'bg-indigo-50/70 border-indigo-200 dark:bg-indigo-950/30 dark:border-indigo-800 cursor-pointer'
                                          : 'border-gray-100 dark:border-gray-800 cursor-pointer'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <input
                                        type="checkbox"
                                        checked={!!inheritedFrom || isDirect}
                                        disabled={!!inheritedFrom}
                                        onChange={() => handleToggleDirectPermInCollab(perm, mod)}
                                        className="rounded accent-primary"
                                      />
                                      <span className="font-bold text-gray-800 dark:text-gray-100 truncate">
                                        {perm.nombre}
                                      </span>
                                    </div>
                                    {inheritedFrom && (
                                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                                        Rol: {inheritedFrom}
                                      </span>
                                    )}
                                  </label>
                                );
                              })}

                              {rows.map((row) => (
                                <div
                                  key={row.key}
                                  className="p-2.5 rounded-xl border border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-gray-800 dark:text-gray-100 truncate">
                                      {row.title}
                                    </p>
                                    <code className="text-[10px] font-mono text-gray-400">{row.key}</code>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {['acceso', 'crear', 'editar', 'eliminar'].map((actionKey) => {
                                      const perm = row.crud[actionKey];
                                      if (!perm) return null;
                                      const inheritedFrom = inheritedPermsMap.get(perm.id);
                                      const isDirect = collabPermIds.includes(perm.id);
                                      const kind = getPermissionKind(perm.codigo);
                                      return (
                                        <label
                                          key={perm.id}
                                          title={inheritedFrom ? `Heredado de: ${inheritedFrom}` : perm.codigo}
                                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-2.5 sm:py-1 min-h-[38px] sm:min-h-0 rounded-xl sm:rounded-lg border text-xs sm:text-[11px] font-bold select-none transition-all ${
                                            inheritedFrom
                                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 cursor-default'
                                              : isDirect
                                                ? `${kind.badgeClass} cursor-pointer`
                                                : 'border-gray-200 dark:border-gray-700 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer'
                                          }`}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={!!inheritedFrom || isDirect}
                                            disabled={!!inheritedFrom}
                                            onChange={() => handleToggleDirectPermInCollab(perm, mod)}
                                            className="rounded accent-primary w-3.5 h-3.5"
                                          />
                                          <span>{kind.shortLabel}</span>
                                        </label>
                                      );
                                    })}

                                    {row.extras.map(({ perm, kind }) => {
                                      const inheritedFrom = inheritedPermsMap.get(perm.id);
                                      const isDirect = collabPermIds.includes(perm.id);
                                      return (
                                        <label
                                          key={perm.id}
                                          title={inheritedFrom ? `Heredado de: ${inheritedFrom}` : perm.codigo}
                                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-2.5 sm:py-1 min-h-[38px] sm:min-h-0 rounded-xl sm:rounded-lg border text-xs sm:text-[11px] font-bold select-none transition-all ${
                                            inheritedFrom
                                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 cursor-default'
                                              : isDirect
                                                ? `${kind.badgeClass} cursor-pointer`
                                                : 'border-gray-200 dark:border-gray-700 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer'
                                          }`}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={!!inheritedFrom || isDirect}
                                            disabled={!!inheritedFrom}
                                            onChange={() => handleToggleDirectPermInCollab(perm, mod)}
                                            className="rounded accent-primary w-3.5 h-3.5"
                                          />
                                          <span>{kind.shortLabel}</span>
                                        </label>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] border-t border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50/70 dark:bg-gray-900">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  Resumen: <strong>{collabRoleIds.length}</strong> roles ·{' '}
                  <strong>{inheritedPermsMap.size}</strong> heredados ·{' '}
                  <strong>{collabPermIds.length}</strong> directos
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCollabModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveCollabAccess}
                    disabled={loading}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-dark text-white cursor-pointer disabled:opacity-50"
                  >
                    Guardar Accesos
                  </button>
                </div>
              </div>
          </>
        )}
      </DraggableBottomSheet>

      {/* ================================================================= */}
      {/* MODAL 4: CREAR / EDITAR MÓDULO (Draggable Bottom Sheet)           */}
      {/* ================================================================= */}
      <DraggableBottomSheet
        isOpen={isModuleModalOpen}
        onClose={() => setIsModuleModalOpen(false)}
        expandable={false}
        maxWidth="max-w-lg"
      >
        <div className="overflow-y-auto flex-1 pb-[env(safe-area-inset-bottom,0px)]">
              <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <h2 className="text-lg font-black text-gray-900 dark:text-white">
                  {editingModule ? `Editar Módulo: ${editingModule.nombre}` : 'Nuevo Módulo en BD'}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsModuleModalOpen(false)}
                  className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 cursor-pointer"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <form onSubmit={handleSaveModule} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Nombre visible *
                  </label>
                  <input
                    type="text"
                    required
                    value={moduleForm.nombre}
                    onChange={(e) => setModuleForm({ ...moduleForm, nombre: e.target.value })}
                    placeholder="Ej: Cotizadores"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:border-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                      Código único *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!!editingModule}
                      value={moduleForm.codigo}
                      onChange={(e) =>
                        setModuleForm({
                          ...moduleForm,
                          codigo: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''),
                        })
                      }
                      placeholder="Ej: cotizadores"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm font-mono text-gray-900 dark:text-white outline-none focus:border-primary disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                      Orden en Sidebar
                    </label>
                    <input
                      type="number"
                      value={moduleForm.orden}
                      onChange={(e) => setModuleForm({ ...moduleForm, orden: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Icono (Material Symbols)
                  </label>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-xl">{moduleForm.icono || 'folder'}</span>
                    </div>
                    <input
                      type="text"
                      value={moduleForm.icono}
                      onChange={(e) => setModuleForm({ ...moduleForm, icono: e.target.value })}
                      className="flex-1 px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-mono text-gray-900 dark:text-white outline-none focus:border-primary"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGGESTED_ICONS.map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        onClick={() => setModuleForm({ ...moduleForm, icono: ic })}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
                          moduleForm.icono === ic
                            ? 'bg-primary text-white border-primary'
                            : 'bg-gray-50 dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-700 hover:text-primary'
                        }`}
                        title={ic}
                      >
                        <span className="material-symbols-outlined text-base">{ic}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={moduleForm.activo}
                    onChange={(e) => setModuleForm({ ...moduleForm, activo: e.target.checked })}
                    className="rounded accent-primary"
                  />
                  <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                    Módulo activo (visible en el sidebar)
                  </span>
                </label>

                <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModuleModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-dark text-white cursor-pointer"
                  >
                    {editingModule ? 'Guardar Cambios' : 'Crear Módulo'}
                  </button>
                </div>
              </form>
        </div>
      </DraggableBottomSheet>

      {/* ================================================================= */}
      {/* MODAL 5: CREAR PERMISO EN UN MÓDULO (Draggable Bottom Sheet)      */}
      {/* ================================================================= */}
      <DraggableBottomSheet
        isOpen={isPermisoModalOpen}
        onClose={() => setIsPermisoModalOpen(false)}
        expandable={false}
        maxWidth="max-w-lg"
      >
        <div className="overflow-y-auto flex-1 pb-[env(safe-area-inset-bottom,0px)]">
              <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <h2 className="text-lg font-black text-gray-900 dark:text-white">Nuevo Permiso</h2>
                <button
                  type="button"
                  onClick={() => setIsPermisoModalOpen(false)}
                  className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 cursor-pointer"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <form onSubmit={handleSavePermiso} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Módulo *
                  </label>
                  <select
                    required
                    value={permisoForm.moduloId}
                    onChange={(e) => {
                      const mod = modules.find((m) => m.id === e.target.value);
                      setPermisoForm((prev) => ({
                        ...prev,
                        moduloId: e.target.value,
                        codigo: mod ? `${mod.codigo}.` : prev.codigo,
                      }));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:border-primary"
                  >
                    <option value="">Selecciona un módulo...</option>
                    {modules.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nombre} ({m.codigo})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Código del Permiso *
                  </label>
                  <input
                    type="text"
                    required
                    value={permisoForm.codigo}
                    onChange={(e) =>
                      setPermisoForm({
                        ...permisoForm,
                        codigo: e.target.value.toLowerCase().replace(/\s+/g, '.'),
                      })
                    }
                    placeholder="Ej: cotizadores.distribucion.exportar"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm font-mono text-gray-900 dark:text-white outline-none focus:border-primary"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    Convención recomendada: <code>modulo.apartado.accion</code> (ej. <code>sistemas.proyectos.jefe</code>).
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Nombre legible *
                  </label>
                  <input
                    type="text"
                    required
                    value={permisoForm.nombre}
                    onChange={(e) => setPermisoForm({ ...permisoForm, nombre: e.target.value })}
                    placeholder="Ej: Exportar Cotizaciones a Excel"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Descripción (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={permisoForm.descripcion}
                    onChange={(e) => setPermisoForm({ ...permisoForm, descripcion: e.target.value })}
                    placeholder="Explica qué pantalla o acción habilita este permiso..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white outline-none focus:border-primary resize-none"
                  />
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPermisoModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  >
                    Crear Permiso
                  </button>
                </div>
              </form>
        </div>
      </DraggableBottomSheet>
    </div>
  );
};

export default Roles;
