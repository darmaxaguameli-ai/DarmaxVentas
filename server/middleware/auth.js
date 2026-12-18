const jwt = require('jsonwebtoken');
const prisma = require('../lib/prisma');
const { resolveUserPermissions, LEGACY_PERMISSION_ALIASES } = require('../constants/permissions');

const checkDemoRole = (user) => {
  if (!user) return false;

  const roleNames = (user.roles || []).map((r) => (r.name || '').toUpperCase());
  const legacyRole = (user.role || '').toUpperCase();

  const demoKeywords = ['DEMO', 'VISITANTE', 'GUEST', 'PRUEBA'];

  return demoKeywords.some(
    (key) => legacyRole.includes(key) || roleNames.some((name) => name.includes(key))
  );
};

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Sesión no iniciada. Por favor accede al sistema.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;

    // Cargar usuario completo con sus roles y permisos para validaciones granulares
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: {
        roles: {
          include: { permisos: true },
        },
        permisos: true,
      },
    });

    if (!user) return res.status(401).json({ error: 'Usuario no válido o eliminado.' });

    const isAdmin =
      user.role === 'ADMIN' ||
      (user.roles || []).some((r) => r.name?.toUpperCase() === 'ADMIN');

    const userPermissions = resolveUserPermissions(user);

    req.fullUser = user;
    req.isAdmin = isAdmin;
    req.userPermissions = userPermissions;
    req.hasPermission = (target) => {
      if (isAdmin) return true;
      if (!target) return true;
      const list = Array.isArray(target) ? target : [target];
      return list.some((code) => {
        if (userPermissions.has(code)) return true;
        // Soporte de compatibilidad si alguna ruta consulta un código legacy
        const aliases = LEGACY_PERMISSION_ALIASES[code];
        if (aliases) return aliases.some((a) => userPermissions.has(a));
        return false;
      });
    };

    if (req.method !== 'GET') {
      const isBulkImport = req.originalUrl.includes('/products/bulk');

      if (checkDemoRole(user) && !isBulkImport) {
        return res.status(403).json({
          error: 'Modo Demo Activo',
          details: 'Esta cuenta es de solo lectura. No se permiten realizar cambios en la base de datos.',
        });
      }
    }

    next();
  } catch (err) {
    console.error('Error al verificar el token:', err);
    return res.status(401).json({ error: 'Tu sesión ha expirado o es inválida. Por favor inicia sesión de nuevo.' });
  }
};

// Middleware para requerir uno o más permisos (cualquiera de los listados autoriza)
const requirePermission = (permissionTarget) => {
  return async (req, res, next) => {
    if (!req.fullUser) {
      return res.status(500).json({ error: 'Error de validación de permisos.' });
    }

    if (req.isAdmin) return next();

    const targets = Array.isArray(permissionTarget) ? permissionTarget : [permissionTarget];

    if (req.hasPermission(targets)) {
      return next();
    }

    // Fallback: validar por ID de permiso directo o por bandera booleana legacy si aún no fue migrada
    const user = req.fullUser;
    const hasFlag = (user.roles || []).some((role) =>
      targets.some((t) => role[t] === true)
    );
    if (hasFlag) return next();

    const targetStr = targets.join(' o ');
    return res.status(403).json({
      error: 'Acceso Denegado',
      details: `No tienes el permiso necesario (${targetStr}) para realizar esta acción.`,
    });
  };
};

module.exports = { verifyToken, checkDemoRole, requirePermission };
