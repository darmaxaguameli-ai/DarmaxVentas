/**
 * Catálogo maestro de Permisos del Sistema Darmax (Frontend)
 * Arquitectura limpia: solo Módulos -> Permisos (sin Submódulos).
 * Incluye permisos granulares de Acceso (Ver), Crear, Editar y Eliminar por pantalla.
 * Sincronizado 1:1 con server/constants/permissions.js.
 */

export const allCrud = (base) => [
  `${base}.acceso`,
  `${base}.crear`,
  `${base}.editar`,
  `${base}.eliminar`,
];

export const PERMISSIONS = {
  RESUMEN: {
    ACCESO: 'resumen.acceso',
  },
  COTIZADORES: {
    ACCESO: 'cotizadores.acceso',
    DISTRIBUCION: 'cotizadores.distribucion.acceso',
    DISTRIBUCION_CREAR: 'cotizadores.distribucion.crear',
    DISTRIBUCION_EDITAR: 'cotizadores.distribucion.editar',
    DISTRIBUCION_ELIMINAR: 'cotizadores.distribucion.eliminar',
    CLIENTES: 'cotizadores.clientes.acceso',
    CLIENTES_CREAR: 'cotizadores.clientes.crear',
    CLIENTES_EDITAR: 'cotizadores.clientes.editar',
    CLIENTES_ELIMINAR: 'cotizadores.clientes.eliminar',
  },
  OPERACIONES: {
    ACCESO: 'operaciones.acceso',
    VENDING: 'operaciones.vending.acceso',
    VENDING_CREAR: 'operaciones.vending.crear',
    VENDING_EDITAR: 'operaciones.vending.editar',
    VENDING_ELIMINAR: 'operaciones.vending.eliminar',
  },
  INGENIERIA: {
    ACCESO: 'ingenieria.acceso',
    INVENTARIO: 'ingenieria.inventario.acceso',
    INVENTARIO_CREAR: 'ingenieria.inventario.crear',
    INVENTARIO_EDITAR: 'ingenieria.inventario.editar',
    INVENTARIO_ELIMINAR: 'ingenieria.inventario.eliminar',
    INSTALACION: 'ingenieria.instalacion.acceso',
    INSTALACION_CREAR: 'ingenieria.instalacion.crear',
    INSTALACION_EDITAR: 'ingenieria.instalacion.editar',
    INSTALACION_ELIMINAR: 'ingenieria.instalacion.eliminar',
    MAPA: 'ingenieria.mapa.acceso',
    MAPA_CREAR: 'ingenieria.mapa.crear',
    MAPA_EDITAR: 'ingenieria.mapa.editar',
    MAPA_ELIMINAR: 'ingenieria.mapa.eliminar',
  },
  SISTEMAS: {
    ACCESO: 'sistemas.acceso',
    PROYECTOS: 'sistemas.proyectos.acceso',
    PROYECTOS_CREAR: 'sistemas.proyectos.crear',
    PROYECTOS_EDITAR: 'sistemas.proyectos.editar',
    PROYECTOS_ELIMINAR: 'sistemas.proyectos.eliminar',
    PROYECTOS_JEFE: 'sistemas.proyectos.jefe',
    PROYECTOS_COLABORADOR: 'sistemas.proyectos.colaborador',
    ROLES: 'sistemas.roles.acceso',
    ROLES_CREAR: 'sistemas.roles.crear',
    ROLES_EDITAR: 'sistemas.roles.editar',
    ROLES_ELIMINAR: 'sistemas.roles.eliminar',
  },
  MARKETING: {
    ACCESO: 'marketing.acceso',
    PLANNER: 'marketing.planner.acceso',
    PLANNER_CREAR: 'marketing.planner.crear',
    PLANNER_EDITAR: 'marketing.planner.editar',
    PLANNER_ELIMINAR: 'marketing.planner.eliminar',
    PLANNER_JEFE: 'marketing.planner.jefe',
    PLANNER_COLABORADOR: 'marketing.planner.colaborador',
    PROMOCIONES: 'marketing.promociones.acceso',
    PROMOCIONES_CREAR: 'marketing.promociones.crear',
    PROMOCIONES_EDITAR: 'marketing.promociones.editar',
    PROMOCIONES_ELIMINAR: 'marketing.promociones.eliminar',
  },
  CONTENIDO: {
    ACCESO: 'contenido.acceso',
    BLOG: 'contenido.blog.acceso',
    BLOG_CREAR: 'contenido.blog.crear',
    BLOG_EDITAR: 'contenido.blog.editar',
    BLOG_ELIMINAR: 'contenido.blog.eliminar',
    GUIAS: 'contenido.guias.acceso',
    GUIAS_CREAR: 'contenido.guias.crear',
    GUIAS_EDITAR: 'contenido.guias.editar',
    GUIAS_ELIMINAR: 'contenido.guias.eliminar',
  },
  FINANZAS: {
    ACCESO: 'finanzas.acceso',
    TESORERIA: 'finanzas.tesoreria.acceso',
    TESORERIA_CREAR: 'finanzas.tesoreria.crear',
    TESORERIA_EDITAR: 'finanzas.tesoreria.editar',
    TESORERIA_ELIMINAR: 'finanzas.tesoreria.eliminar',
    COMPRAS: 'finanzas.compras.acceso',
    COMPRAS_CREAR: 'finanzas.compras.crear',
    COMPRAS_EDITAR: 'finanzas.compras.editar',
    COMPRAS_ELIMINAR: 'finanzas.compras.eliminar',
    CONTABILIDAD: 'finanzas.contabilidad.acceso',
    CONTABILIDAD_CREAR: 'finanzas.contabilidad.crear',
    CONTABILIDAD_EDITAR: 'finanzas.contabilidad.editar',
    CONTABILIDAD_ELIMINAR: 'finanzas.contabilidad.eliminar',
    FISCAL: 'finanzas.fiscal.acceso',
    FISCAL_CREAR: 'finanzas.fiscal.crear',
    FISCAL_EDITAR: 'finanzas.fiscal.editar',
    FISCAL_ELIMINAR: 'finanzas.fiscal.eliminar',
    PROSPECCION: 'finanzas.prospeccion.acceso',
    PROSPECCION_CREAR: 'finanzas.prospeccion.crear',
    PROSPECCION_EDITAR: 'finanzas.prospeccion.editar',
    PROSPECCION_ELIMINAR: 'finanzas.prospeccion.eliminar',
    CRM: 'finanzas.crm.acceso',
    CRM_CREAR: 'finanzas.crm.crear',
    CRM_EDITAR: 'finanzas.crm.editar',
    CRM_ELIMINAR: 'finanzas.crm.eliminar',
  },
  LEGAL: {
    ACCESO: 'legal.acceso',
    DOCUMENTOS: 'legal.documentos.acceso',
    DOCUMENTOS_CREAR: 'legal.documentos.crear',
    DOCUMENTOS_EDITAR: 'legal.documentos.editar',
    DOCUMENTOS_ELIMINAR: 'legal.documentos.eliminar',
    AREA_LEGAL: 'legal.area.acceso',
    AREA_LEGAL_CREAR: 'legal.area.crear',
    AREA_LEGAL_EDITAR: 'legal.area.editar',
    AREA_LEGAL_ELIMINAR: 'legal.area.eliminar',
  },
  ADMINISTRACION: {
    ACCESO: 'administracion.acceso',
    DIRECTORIO: 'administracion.directorio.acceso',
    DIRECTORIO_CREAR: 'administracion.directorio.crear',
    DIRECTORIO_EDITAR: 'administracion.directorio.editar',
    DIRECTORIO_ELIMINAR: 'administracion.directorio.eliminar',
    RRHH: 'administracion.rrhh.acceso',
    RRHH_CREAR: 'administracion.rrhh.crear',
    RRHH_EDITAR: 'administracion.rrhh.editar',
    RRHH_ELIMINAR: 'administracion.rrhh.eliminar',
    CONFIGURACION: 'administracion.configuracion.acceso',
    CONFIGURACION_CREAR: 'administracion.configuracion.crear',
    CONFIGURACION_EDITAR: 'administracion.configuracion.editar',
    CONFIGURACION_ELIMINAR: 'administracion.configuracion.eliminar',
    CONFIGURACION_FONDO: 'administracion.configuracion.fondo',
    ARTICULOS_VENTA: 'administracion.articulosventa.acceso',
    ARTICULOS_VENTA_CREAR: 'administracion.articulosventa.crear',
    ARTICULOS_VENTA_EDITAR: 'administracion.articulosventa.editar',
    ARTICULOS_VENTA_ELIMINAR: 'administracion.articulosventa.eliminar',
  },
  ENTORNOS: {
    ACCESO: 'entornos.acceso',
    POS: 'entornos.pos.acceso',
    REPARTIDOR: 'entornos.repartidor.acceso',
    PEDIDOS: 'entornos.pedidos.acceso',
  },
};

export const normalizeStr = (str = '') =>
  String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

export const LEGACY_PERMISSION_ALIASES = {
  'acceso.resumenoperativo': [PERMISSIONS.RESUMEN.ACCESO],
  'acceso.gestion': [PERMISSIONS.RESUMEN.ACCESO],
  'canViewSummary': [PERMISSIONS.RESUMEN.ACCESO],
  'canAccessManagement': [PERMISSIONS.RESUMEN.ACCESO],

  'acceso.cotizadores': [PERMISSIONS.COTIZADORES.ACCESO],
  'acceso.cotizadordistribuidor': [PERMISSIONS.COTIZADORES.ACCESO, ...allCrud('cotizadores.distribucion')],
  'canAccessDistributorQuotes': [PERMISSIONS.COTIZADORES.ACCESO, ...allCrud('cotizadores.distribucion')],
  'acceso.cotizadordarmax': [PERMISSIONS.COTIZADORES.ACCESO, ...allCrud('cotizadores.clientes')],
  'canAccessQuotes': [PERMISSIONS.COTIZADORES.ACCESO, ...allCrud('cotizadores.clientes')],

  'acceso.operaciones': [PERMISSIONS.OPERACIONES.ACCESO],
  'acceso.cortesvending': [PERMISSIONS.OPERACIONES.ACCESO, ...allCrud('operaciones.vending')],
  'canAccessVending': [PERMISSIONS.OPERACIONES.ACCESO, ...allCrud('operaciones.vending')],

  'acceso.ingenieriayproyectos': [PERMISSIONS.INGENIERIA.ACCESO],
  'acceso.inventarioparainstalacion': [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.inventario')],
  'acceso.inventarioglobal': [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.inventario')],
  'canAccessInventory': [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.inventario')],
  'acceso.controlinstalacion': [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.instalacion')],
  'canAccessInstallation': [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.instalacion')],
  'acceso.mapainstalaciones': [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.mapa')],
  'canAccessShowcase': [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.mapa')],

  'acceso.sistemas': [PERMISSIONS.SISTEMAS.ACCESO],
  'canAccessSistemas': [PERMISSIONS.SISTEMAS.ACCESO, ...allCrud('sistemas.proyectos')],
  'acceso.proyectosactividades': [PERMISSIONS.SISTEMAS.ACCESO, ...allCrud('sistemas.proyectos')],
  'proyectosactividades.jefe': [PERMISSIONS.SISTEMAS.ACCESO, ...allCrud('sistemas.proyectos'), PERMISSIONS.SISTEMAS.PROYECTOS_JEFE],
  'acceso.proyectosactividades.jefe': [PERMISSIONS.SISTEMAS.ACCESO, ...allCrud('sistemas.proyectos'), PERMISSIONS.SISTEMAS.PROYECTOS_JEFE],
  'proyectosactividades.colaborador': [PERMISSIONS.SISTEMAS.ACCESO, PERMISSIONS.SISTEMAS.PROYECTOS, PERMISSIONS.SISTEMAS.PROYECTOS_CREAR, PERMISSIONS.SISTEMAS.PROYECTOS_EDITAR, PERMISSIONS.SISTEMAS.PROYECTOS_COLABORADOR],
  'acceso.proyectosactividades.colaborador': [PERMISSIONS.SISTEMAS.ACCESO, PERMISSIONS.SISTEMAS.PROYECTOS, PERMISSIONS.SISTEMAS.PROYECTOS_CREAR, PERMISSIONS.SISTEMAS.PROYECTOS_EDITAR, PERMISSIONS.SISTEMAS.PROYECTOS_COLABORADOR],
  'acceso.rolesypermisos': [PERMISSIONS.SISTEMAS.ACCESO, ...allCrud('sistemas.roles')],
  'acceso.permisosyroles': [PERMISSIONS.SISTEMAS.ACCESO, ...allCrud('sistemas.roles')],
  'canManageSistemas': [PERMISSIONS.SISTEMAS.ACCESO, ...allCrud('sistemas.proyectos'), PERMISSIONS.SISTEMAS.PROYECTOS_JEFE, ...allCrud('sistemas.roles')],

  'acceso.marketingyestrategia': [PERMISSIONS.MARKETING.ACCESO],
  'canAccessMarketing': [PERMISSIONS.MARKETING.ACCESO, ...allCrud('marketing.planner')],
  'acceso.plannerdigital': [PERMISSIONS.MARKETING.ACCESO, ...allCrud('marketing.planner')],
  'plannerdigital.jefe': [PERMISSIONS.MARKETING.ACCESO, ...allCrud('marketing.planner'), PERMISSIONS.MARKETING.PLANNER_JEFE],
  'acceso.plannerdigital.jefe': [PERMISSIONS.MARKETING.ACCESO, ...allCrud('marketing.planner'), PERMISSIONS.MARKETING.PLANNER_JEFE],
  'plannerdigital.colaborador': [PERMISSIONS.MARKETING.ACCESO, PERMISSIONS.MARKETING.PLANNER, PERMISSIONS.MARKETING.PLANNER_CREAR, PERMISSIONS.MARKETING.PLANNER_EDITAR, PERMISSIONS.MARKETING.PLANNER_COLABORADOR],
  'acceso.plannerdigital.colaborador': [PERMISSIONS.MARKETING.ACCESO, PERMISSIONS.MARKETING.PLANNER, PERMISSIONS.MARKETING.PLANNER_CREAR, PERMISSIONS.MARKETING.PLANNER_EDITAR, PERMISSIONS.MARKETING.PLANNER_COLABORADOR],
  'acceso.promociones': [PERMISSIONS.MARKETING.ACCESO, ...allCrud('marketing.promociones')],

  'acceso.contenidoyrecursos': [PERMISSIONS.CONTENIDO.ACCESO],
  'acceso.editorblog': [PERMISSIONS.CONTENIDO.ACCESO, ...allCrud('contenido.blog')],
  'acceso.centrodeguias': [PERMISSIONS.CONTENIDO.ACCESO, ...allCrud('contenido.guias')],

  'acceso.finanzasycontabilidad': [PERMISSIONS.FINANZAS.ACCESO],
  'acceso.tesoreriaingresos': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.tesoreria')],
  'canAccessFinances': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.tesoreria')],
  'acceso.comprasxcp': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.compras')],
  'acceso.contabilidaderp': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.contabilidad')],
  'canAccessAccounting': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.contabilidad')],
  'acceso.facturacioncfdi': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.fiscal')],
  'acceso.prospeccionleads': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.prospeccion')],
  'canAccessLeads': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.prospeccion')],
  'acceso.crmycobranza': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.crm')],

  'acceso.legal': [PERMISSIONS.LEGAL.ACCESO],
  'canAccessLegal': [PERMISSIONS.LEGAL.ACCESO, ...allCrud('legal.area')],
  'acceso.gestiondocumental': [PERMISSIONS.LEGAL.ACCESO, ...allCrud('legal.documentos')],
  'acceso.arealegal': [PERMISSIONS.LEGAL.ACCESO, ...allCrud('legal.area')],

  'acceso.administracion': [PERMISSIONS.ADMINISTRACION.ACCESO],
  'acceso.directorio': [PERMISSIONS.ADMINISTRACION.ACCESO, ...allCrud('administracion.directorio')],
  'acceso.rrhhynominas': [PERMISSIONS.ADMINISTRACION.ACCESO, ...allCrud('administracion.rrhh')],
  'canAccessRH': [PERMISSIONS.ADMINISTRACION.ACCESO, ...allCrud('administracion.rrhh')],
  'acceso.configuracionbase': [PERMISSIONS.ADMINISTRACION.ACCESO, ...allCrud('administracion.configuracion')],
  'acceso.configuracion.fondo': [PERMISSIONS.ADMINISTRACION.ACCESO, PERMISSIONS.ADMINISTRACION.CONFIGURACION_FONDO],
  'acceso.articulosventa': [PERMISSIONS.ADMINISTRACION.ACCESO, ...allCrud('administracion.articulosventa')],
  'canAccessArticulosVenta': [PERMISSIONS.ADMINISTRACION.ACCESO, ...allCrud('administracion.articulosventa')],
  'canAccessConfig': [
    PERMISSIONS.ADMINISTRACION.ACCESO,
    ...allCrud('administracion.configuracion'),
    PERMISSIONS.ADMINISTRACION.CONFIGURACION_FONDO,
    ...allCrud('administracion.articulosventa'),
  ],

  'acceso.pos': [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.POS],
  'acceso.ventasmostrador': [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.POS],
  'canAccessPOS': [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.POS],
  'acceso.delivery': [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.REPARTIDOR],
  'acceso.repartidor': [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.REPARTIDOR],
  'canAccessDelivery': [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.REPARTIDOR],
  'acceso.pedidos': [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.PEDIDOS],
  'canAccessOrders': [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.PEDIDOS],
};

export const LEGACY_ROLE_FLAG_MAP = {
  canViewSummary: [PERMISSIONS.RESUMEN.ACCESO],
  canAccessManagement: [PERMISSIONS.RESUMEN.ACCESO],
  canAccessQuotes: [PERMISSIONS.COTIZADORES.ACCESO, ...allCrud('cotizadores.clientes')],
  canAccessDistributorQuotes: [PERMISSIONS.COTIZADORES.ACCESO, ...allCrud('cotizadores.distribucion')],
  canAccessVending: [PERMISSIONS.OPERACIONES.ACCESO, ...allCrud('operaciones.vending')],
  canAccessInventory: [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.inventario')],
  canAccessInstallation: [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.instalacion')],
  canAccessShowcase: [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.mapa')],
  canAccessSistemas: [PERMISSIONS.SISTEMAS.ACCESO, ...allCrud('sistemas.proyectos')],
  canManageSistemas: [
    PERMISSIONS.SISTEMAS.ACCESO,
    ...allCrud('sistemas.proyectos'),
    PERMISSIONS.SISTEMAS.PROYECTOS_JEFE,
    ...allCrud('sistemas.roles'),
  ],
  canAccessMarketing: [
    PERMISSIONS.MARKETING.ACCESO,
    ...allCrud('marketing.planner'),
    ...allCrud('marketing.promociones'),
    ...allCrud('contenido.blog'),
  ],
  canAccessFinances: [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.tesoreria'), ...allCrud('finanzas.compras')],
  canAccessAccounting: [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.contabilidad'), ...allCrud('finanzas.fiscal')],
  canAccessLeads: [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.prospeccion'), ...allCrud('finanzas.crm')],
  canAccessLegal: [PERMISSIONS.LEGAL.ACCESO, ...allCrud('legal.area'), ...allCrud('legal.documentos')],
  canAccessRH: [PERMISSIONS.ADMINISTRACION.ACCESO, ...allCrud('administracion.directorio'), ...allCrud('administracion.rrhh')],
  canAccessConfig: [
    PERMISSIONS.ADMINISTRACION.ACCESO,
    ...allCrud('administracion.configuracion'),
    PERMISSIONS.ADMINISTRACION.CONFIGURACION_FONDO,
    ...allCrud('administracion.articulosventa'),
  ],
  canAccessPOS: [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.POS],
  canAccessDelivery: [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.REPARTIDOR],
  canAccessOrders: [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.PEDIDOS],
};

export function resolveUserPermissions(user) {
  const perms = new Set();
  if (!user) return perms;

  const addCode = (raw) => {
    const code = typeof raw === 'string' ? raw : raw?.codigo;
    if (!code) return;
    perms.add(code);
    if (LEGACY_PERMISSION_ALIASES[code]) {
      LEGACY_PERMISSION_ALIASES[code].forEach((mapped) => perms.add(mapped));
    }
  };

  if (Array.isArray(user.effectivePermissions)) {
    user.effectivePermissions.forEach(addCode);
  }

  if (Array.isArray(user.permisos)) {
    user.permisos.forEach(addCode);
  }

  if (Array.isArray(user.roles)) {
    user.roles.forEach((role) => {
      if (Array.isArray(role.permisos) && role.permisos.length > 0) {
        role.permisos.forEach(addCode);
      } else {
        Object.entries(LEGACY_ROLE_FLAG_MAP).forEach(([flag, mappedCodes]) => {
          if (role[flag] === true) {
            mappedCodes.forEach((c) => perms.add(c));
          }
        });
      }
    });
  }

  return perms;
}

export const MANAGEMENT_PERMISSION_CODES = Object.entries(PERMISSIONS)
  .filter(([key]) => key !== 'ENTORNOS')
  .flatMap(([, group]) => Object.values(group));

export const PERMISOS = PERMISSIONS;

export default PERMISSIONS;
