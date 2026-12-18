/**
 * Configuración centralizada de Módulos del Sidebar (estilo dinámico desde BD).
 *
 * Regla clave:
 * - Un módulo SOLO aparece en el sidebar si existe y está activo (`activo: true`)
 *   en la tabla `Modulo` de la base de datos.
 * - Modo Automático: dentro de cada módulo de tipo grupo, si el usuario tiene al menos
 *   un permiso de cualquiera de sus pantallas hijas, el grupo aparece automáticamente
 *   mostrando solo las pantallas permitidas.
 */

import { PERMISSIONS, allCrud, normalizeStr } from '../constants/permissions';

export const MODULES_CONFIG = [
  {
    codigo: 'resumenoperativo',
    aliases: ['resumen operativo', 'resumen'],
    type: 'link',
    name: 'Resumen Operativo',
    path: '/gestion',
    icon: 'dashboard',
    modulePermission: PERMISSIONS.RESUMEN.ACCESO,
  },
  {
    codigo: 'cotizadores',
    aliases: ['cotizadores'],
    type: 'group',
    name: 'Cotizadores',
    icon: 'request_quote',
    modulePermission: PERMISSIONS.COTIZADORES.ACCESO,
    children: [
      {
        name: 'Cotizador Dist.',
        path: 'cotizador-distribuidores',
        icon: 'local_shipping',
        permissions: allCrud('cotizadores.distribucion'),
      },
      {
        name: 'Cotizador Darmax',
        path: 'cotizador',
        icon: 'request_quote',
        permissions: allCrud('cotizadores.clientes'),
      },
    ],
  },
  {
    codigo: 'operaciones',
    aliases: ['operaciones'],
    type: 'group',
    name: 'Operaciones',
    icon: 'storefront',
    modulePermission: PERMISSIONS.OPERACIONES.ACCESO,
    children: [
      {
        name: 'Cortes Vending',
        path: 'vending',
        icon: 'smart_toy',
        permissions: allCrud('operaciones.vending'),
      },
    ],
  },
  {
    codigo: 'ingenieriayproyectos',
    aliases: ['ingenieria y proyectos', 'ingenieria'],
    type: 'group',
    name: 'Ingeniería y Proyectos',
    icon: 'engineering',
    modulePermission: PERMISSIONS.INGENIERIA.ACCESO,
    children: [
      {
        name: 'Inventario para Instalación',
        path: 'inventario',
        icon: 'inventory_2',
        permissions: allCrud('ingenieria.inventario'),
      },
      {
        name: 'Control de Instalación',
        path: 'instalacion',
        icon: 'construction',
        permissions: allCrud('ingenieria.instalacion'),
      },
      {
        name: 'Mapa de Instalaciones',
        path: 'mapa-instalaciones',
        icon: 'map',
        permissions: allCrud('ingenieria.mapa'),
      },
    ],
  },
  {
    codigo: 'sistemas',
    aliases: ['sistemas'],
    type: 'group',
    name: 'Sistemas',
    icon: 'terminal',
    modulePermission: PERMISSIONS.SISTEMAS.ACCESO,
    children: [
      {
        name: 'Proyectos y Actividades',
        path: 'sistemas',
        icon: 'terminal',
        permissions: [
          ...allCrud('sistemas.proyectos'),
          PERMISSIONS.SISTEMAS.PROYECTOS_JEFE,
          PERMISSIONS.SISTEMAS.PROYECTOS_COLABORADOR,
        ],
      },
      {
        name: 'Roles y Permisos',
        path: 'roles',
        icon: 'security',
        permissions: allCrud('sistemas.roles'),
      },
    ],
  },
  {
    codigo: 'marketingyestrategia',
    aliases: ['marketing y estrategia', 'marketing'],
    type: 'group',
    name: 'Marketing y Estrategia',
    icon: 'campaign',
    modulePermission: PERMISSIONS.MARKETING.ACCESO,
    children: [
      {
        name: 'Planner Digital',
        path: 'marketing',
        icon: 'ads_click',
        permissions: [
          ...allCrud('marketing.planner'),
          PERMISSIONS.MARKETING.PLANNER_JEFE,
          PERMISSIONS.MARKETING.PLANNER_COLABORADOR,
        ],
      },
      {
        name: 'Promociones',
        path: 'promociones',
        icon: 'loyalty',
        permissions: allCrud('marketing.promociones'),
      },
    ],
  },
  {
    codigo: 'contenidoyrecursos',
    aliases: ['contenido y recursos', 'contenido'],
    type: 'group',
    name: 'Contenido y Recursos',
    icon: 'auto_stories',
    modulePermission: PERMISSIONS.CONTENIDO.ACCESO,
    children: [
      {
        name: 'Editor de Blog',
        path: 'blog',
        icon: 'newspaper',
        permissions: allCrud('contenido.blog'),
      },
      {
        name: 'Centro de Guías',
        path: 'guias',
        icon: 'menu_book',
        permissions: allCrud('contenido.guias'),
      },
    ],
  },
  {
    codigo: 'finanzasycontabilidad',
    aliases: ['finanzas y contabilidad', 'finanzas'],
    type: 'group',
    name: 'Finanzas y Contabilidad',
    icon: 'account_balance_wallet',
    modulePermission: PERMISSIONS.FINANZAS.ACCESO,
    children: [
      {
        name: 'Tesorería (Ingresos)',
        path: 'ingresos',
        icon: 'account_balance_wallet',
        permissions: allCrud('finanzas.tesoreria'),
      },
      {
        name: 'Compras y CxP',
        path: 'compras',
        icon: 'shopping_cart',
        permissions: allCrud('finanzas.compras'),
      },
      {
        name: 'Contabilidad ERP',
        path: 'contabilidad',
        icon: 'account_balance',
        permissions: allCrud('finanzas.contabilidad'),
      },
      {
        name: 'Facturación (CFDI 4.0)',
        path: 'fiscal',
        icon: 'receipt_long',
        permissions: allCrud('finanzas.fiscal'),
      },
      {
        name: 'Prospección / Leads',
        path: 'prospeccion',
        icon: 'trending_up',
        permissions: allCrud('finanzas.prospeccion'),
      },
      {
        name: 'CRM y Cobranza',
        path: 'crm',
        icon: 'people',
        permissions: allCrud('finanzas.crm'),
      },
    ],
  },
  {
    codigo: 'legal',
    aliases: ['legal'],
    type: 'group',
    name: 'Legal',
    icon: 'gavel',
    modulePermission: PERMISSIONS.LEGAL.ACCESO,
    children: [
      {
        name: 'Gestión Documental',
        path: 'documentos',
        icon: 'folder_open',
        permissions: allCrud('legal.documentos'),
      },
      {
        name: 'Área Legal',
        path: 'legal',
        icon: 'balance',
        permissions: allCrud('legal.area'),
      },
    ],
  },
  {
    codigo: 'administracion',
    aliases: ['administracion'],
    type: 'group',
    name: 'Administración',
    icon: 'settings_suggest',
    modulePermission: PERMISSIONS.ADMINISTRACION.ACCESO,
    children: [
      {
        name: 'Directorio',
        path: 'usuarios',
        icon: 'group',
        permissions: allCrud('administracion.directorio'),
      },
      {
        name: 'RRHH y Nóminas',
        path: 'recursos-humanos',
        icon: 'folder_managed',
        permissions: allCrud('administracion.rrhh'),
      },
      {
        name: 'Configuración Base',
        path: 'configuracion',
        icon: 'tune',
        permissions: [
          ...allCrud('administracion.configuracion'),
          PERMISSIONS.ADMINISTRACION.CONFIGURACION_FONDO,
          ...allCrud('administracion.articulosventa'),
        ],
      },
    ],
  },
  {
    codigo: 'otrosentornos',
    aliases: ['otros entornos', 'entornos'],
    type: 'group',
    name: 'Otros Entornos',
    icon: 'swap_horiz',
    modulePermission: PERMISSIONS.ENTORNOS.ACCESO,
    children: [
      {
        name: 'Caja y Mostrador (POS)',
        path: '/ventas/mostrador',
        icon: 'point_of_sale',
        permissions: [PERMISSIONS.ENTORNOS.POS],
      },
      {
        name: 'Dashboard Repartidor',
        path: '/repartidor/dashboard',
        icon: 'local_shipping',
        permissions: [PERMISSIONS.ENTORNOS.REPARTIDOR],
      },
      {
        name: 'Selector de Entorno',
        path: '/role-selector',
        icon: 'apps',
        alwaysVisibleInGroup: true,
      },
    ],
  },
];

/**
 * Busca la configuración local correspondiente a un registro Modulo de la BD
 * comparando `codigo` o `nombre` normalizado (sin acentos ni mayúsculas).
 */
export function findModuleConfig(dbModule) {
  if (!dbModule) return null;
  const codeNorm = normalizeStr(dbModule.codigo);
  const nameNorm = normalizeStr(dbModule.nombre);

  return (
    MODULES_CONFIG.find((cfg) => {
      if (normalizeStr(cfg.codigo) === codeNorm) return true;
      if (normalizeStr(cfg.name) === nameNorm) return true;
      return (cfg.aliases || []).some((a) => {
        const normA = normalizeStr(a);
        return normA === codeNorm || normA === nameNorm;
      });
    }) || null
  );
}

/**
 * Construye el menú visible del sidebar cruzando:
 *  1) Módulos activos existentes en la tabla `Modulo` de la BD (`activeModules`).
 *  2) Permisos reales del usuario (`hasPermission`).
 *
 * Modo Automático: si un módulo de tipo grupo existe en la BD y el usuario tiene
 * permiso para al menos una de sus pantallas, el grupo se muestra con sus pantallas permitidas.
 */
export function buildVisibleSidebarMenu(activeModules, hasPermission, isAdmin = false) {
  const hasDbModules = Array.isArray(activeModules) && activeModules.length > 0;

  // Respaldo de seguridad únicamente si la tabla Modulo está vacía en BD (antes del primer seed)
  const sourceModules = hasDbModules
    ? activeModules
    : isAdmin
      ? MODULES_CONFIG.map((c, idx) => ({
          id: `fallback-${c.codigo}`,
          codigo: c.codigo,
          nombre: c.name,
          icono: c.icon,
          orden: idx + 1,
          activo: true,
        }))
      : [];

  const checkAny = (perms) => {
    if (!perms || perms.length === 0) return true;
    return perms.some((p) => hasPermission(p));
  };

  const result = [];

  for (const dbMod of sourceModules) {
    if (dbMod.activo === false) continue;

    const cfg = findModuleConfig(dbMod);
    // Si el módulo existe en BD pero aún no tiene mapeo en código, por seguridad no se muestra
    if (!cfg) continue;

    if (cfg.type === 'link') {
      if (!cfg.modulePermission || hasPermission(cfg.modulePermission)) {
        result.push({
          ...cfg,
          id: dbMod.id || cfg.codigo,
          name: dbMod.nombre || cfg.name,
          icon: dbMod.icono || cfg.icon,
        });
      }
      continue;
    }

    if (cfg.type === 'group') {
      const visibleChildren = (cfg.children || []).filter((child) => {
        if (child.alwaysVisibleInGroup) return true;
        return checkAny(child.permissions);
      });

      // Para "Otros Entornos", mostrar si hay al menos una opción real o tiene permiso del módulo
      const nonStaticChildren = visibleChildren.filter((c) => !c.alwaysVisibleInGroup);
      const hasAnyChildOrModuleAccess =
        cfg.codigo === 'otrosentornos'
          ? nonStaticChildren.length > 0 || hasPermission(cfg.modulePermission) || visibleChildren.length > 0
          : visibleChildren.length > 0;

      if (hasAnyChildOrModuleAccess && visibleChildren.length > 0) {
        result.push({
          ...cfg,
          id: dbMod.id || cfg.codigo,
          name: dbMod.nombre || cfg.name,
          icon: dbMod.icono || cfg.icon,
          children: visibleChildren,
        });
      }
    }
  }

  return result;
}

/**
 * Encuentra la primera ruta accesible dentro de /gestion para redirigir al usuario
 * cuando entra a /gestion sin permiso de Resumen Operativo.
 */
export function getFirstAccessibleGestionRoute(activeModules, hasPermission, isAdmin = false) {
  const visibleMenu = buildVisibleSidebarMenu(activeModules, hasPermission, isAdmin);

  for (const item of visibleMenu) {
    if (item.type === 'link' && item.path.startsWith('/gestion')) {
      return item.path;
    }
    if (item.type === 'group' && Array.isArray(item.children)) {
      const gestionChild = item.children.find(
        (c) => !c.alwaysVisibleInGroup && !c.path.startsWith('/')
      );
      if (gestionChild) {
        return `/gestion/${gestionChild.path}`;
      }
    }
  }

  // Fallback: revisar rutas de código por si la BD todavía no tiene módulos pero sí permisos
  for (const cfg of MODULES_CONFIG) {
    if (cfg.type === 'link' && hasPermission(cfg.modulePermission)) {
      return cfg.path;
    }
    if (cfg.type === 'group') {
      const match = (cfg.children || []).find(
        (c) => !c.alwaysVisibleInGroup && !c.path.startsWith('/') && (c.permissions || []).some((p) => hasPermission(p))
      );
      if (match) return `/gestion/${match.path}`;
    }
  }

  return '/role-selector';
}

export default MODULES_CONFIG;
