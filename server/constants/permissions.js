/**
 * Catálogo maestro de Módulos y Permisos de DarmaxVentas (Backend)
 * Arquitectura limpia: solo Módulos -> Permisos (sin Submódulos).
 * Incluye permisos granulares de Acceso (Ver), Crear, Editar y Eliminar por pantalla.
 * Fuente de verdad compartida con src/constants/permissions.js.
 */

const crudCodes = (base) => ({
  ACCESO: `${base}.acceso`,
  CREAR: `${base}.crear`,
  EDITAR: `${base}.editar`,
  ELIMINAR: `${base}.eliminar`,
});

const allCrud = (base) => [
  `${base}.acceso`,
  `${base}.crear`,
  `${base}.editar`,
  `${base}.eliminar`,
];

const buildCrudDefs = (base, label, descriptionSubject) => [
  {
    codigo: `${base}.acceso`,
    nombre: `${label} — Ver / Acceder`,
    descripcion: `Permite visualizar y consultar ${descriptionSubject}.`,
  },
  {
    codigo: `${base}.crear`,
    nombre: `${label} — Crear`,
    descripcion: `Permite registrar nuevos elementos en ${descriptionSubject}.`,
  },
  {
    codigo: `${base}.editar`,
    nombre: `${label} — Editar`,
    descripcion: `Permite modificar registros existentes en ${descriptionSubject}.`,
  },
  {
    codigo: `${base}.eliminar`,
    nombre: `${label} — Eliminar`,
    descripcion: `Permite eliminar registros en ${descriptionSubject}.`,
  },
];

const PERMISSIONS = {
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

/**
 * Definición oficial de los 11 módulos del sidebar y todos sus permisos (Ver, Crear, Editar, Eliminar + Especiales).
 */
const MODULES_CATALOG = [
  {
    codigo: 'resumenoperativo',
    nombre: 'Resumen Operativo',
    icono: 'dashboard',
    orden: 1,
    permisos: [
      {
        codigo: PERMISSIONS.RESUMEN.ACCESO,
        nombre: 'Resumen Operativo — Ver / Acceder',
        descripcion: 'Permite visualizar el dashboard general, KPIs y gráficas de resumen operativo.',
      },
    ],
  },
  {
    codigo: 'cotizadores',
    nombre: 'Cotizadores',
    icono: 'request_quote',
    orden: 2,
    permisos: [
      {
        codigo: PERMISSIONS.COTIZADORES.ACCESO,
        nombre: 'Acceso al módulo Cotizadores',
        descripcion: 'Habilita el módulo de Cotizadores en el menú lateral.',
      },
      ...buildCrudDefs('cotizadores.distribucion', 'Cotizador Distribuidores', 'cotizaciones para distribuidores'),
      ...buildCrudDefs('cotizadores.clientes', 'Cotizador Darmax (Clientes)', 'cotizaciones comerciales Darmax'),
    ],
  },
  {
    codigo: 'operaciones',
    nombre: 'Operaciones',
    icono: 'storefront',
    orden: 3,
    permisos: [
      {
        codigo: PERMISSIONS.OPERACIONES.ACCESO,
        nombre: 'Acceso al módulo Operaciones',
        descripcion: 'Habilita el módulo de Operaciones en el menú lateral.',
      },
      ...buildCrudDefs('operaciones.vending', 'Cortes Vending', 'máquinas vending y cortes'),
    ],
  },
  {
    codigo: 'ingenieriayproyectos',
    nombre: 'Ingeniería y Proyectos',
    icono: 'engineering',
    orden: 4,
    permisos: [
      {
        codigo: PERMISSIONS.INGENIERIA.ACCESO,
        nombre: 'Acceso a Ingeniería y Proyectos',
        descripcion: 'Habilita el módulo de Ingeniería y Proyectos en el menú lateral.',
      },
      ...buildCrudDefs('ingenieria.inventario', 'Inventario para Instalación', 'materiales e inventario técnico'),
      ...buildCrudDefs('ingenieria.instalacion', 'Control de Instalación', 'modelos, módulos y kits de instalación'),
      ...buildCrudDefs('ingenieria.mapa', 'Mapa de Instalaciones', 'puntos en el mapa de instalaciones'),
    ],
  },
  {
    codigo: 'sistemas',
    nombre: 'Sistemas',
    icono: 'terminal',
    orden: 5,
    permisos: [
      {
        codigo: PERMISSIONS.SISTEMAS.ACCESO,
        nombre: 'Acceso al módulo Sistemas',
        descripcion: 'Habilita el módulo de Sistemas en el menú lateral.',
      },
      ...buildCrudDefs('sistemas.proyectos', 'Proyectos y Actividades', 'proyectos y tareas de Sistemas'),
      {
        codigo: PERMISSIONS.SISTEMAS.PROYECTOS_JEFE,
        nombre: 'Proyectos y Actividades — Nivel Jefe',
        descripcion: 'Supervisión completa y gestión de equipo en Proyectos y Actividades.',
      },
      {
        codigo: PERMISSIONS.SISTEMAS.PROYECTOS_COLABORADOR,
        nombre: 'Proyectos y Actividades — Nivel Colaborador',
        descripcion: 'Permite ver y actualizar tareas asignadas como colaborador de Sistemas.',
      },
      ...buildCrudDefs('sistemas.roles', 'Roles y Permisos', 'roles, módulos y permisos del sistema'),
    ],
  },
  {
    codigo: 'marketingyestrategia',
    nombre: 'Marketing y Estrategia',
    icono: 'campaign',
    orden: 6,
    permisos: [
      {
        codigo: PERMISSIONS.MARKETING.ACCESO,
        nombre: 'Acceso a Marketing y Estrategia',
        descripcion: 'Habilita el módulo de Marketing y Estrategia en el menú lateral.',
      },
      ...buildCrudDefs('marketing.planner', 'Planner Digital', 'actividades y métricas del Planner Digital'),
      {
        codigo: PERMISSIONS.MARKETING.PLANNER_JEFE,
        nombre: 'Planner Digital — Nivel Jefe',
        descripcion: 'Permite aprobar, supervisar y ver todas las actividades del equipo.',
      },
      {
        codigo: PERMISSIONS.MARKETING.PLANNER_COLABORADOR,
        nombre: 'Planner Digital — Nivel Colaborador',
        descripcion: 'Permite gestionar sus propias publicaciones en el Planner Digital.',
      },
      ...buildCrudDefs('marketing.promociones', 'Promociones', 'cupones, descuentos y promociones'),
    ],
  },
  {
    codigo: 'contenidoyrecursos',
    nombre: 'Contenido y Recursos',
    icono: 'auto_stories',
    orden: 7,
    permisos: [
      {
        codigo: PERMISSIONS.CONTENIDO.ACCESO,
        nombre: 'Acceso a Contenido y Recursos',
        descripcion: 'Habilita el módulo de Contenido y Recursos en el menú lateral.',
      },
      ...buildCrudDefs('contenido.blog', 'Editor de Blog', 'artículos del blog'),
      ...buildCrudDefs('contenido.guias', 'Centro de Guías', 'guías y manuales internos'),
    ],
  },
  {
    codigo: 'finanzasycontabilidad',
    nombre: 'Finanzas y Contabilidad',
    icono: 'account_balance_wallet',
    orden: 8,
    permisos: [
      {
        codigo: PERMISSIONS.FINANZAS.ACCESO,
        nombre: 'Acceso a Finanzas y Contabilidad',
        descripcion: 'Habilita el módulo de Finanzas y Contabilidad en el menú lateral.',
      },
      ...buildCrudDefs('finanzas.tesoreria', 'Tesorería (Ingresos y Gastos)', 'ingresos, egresos y flujo de tesorería'),
      ...buildCrudDefs('finanzas.compras', 'Compras y CxP', 'solicitudes, órdenes de compra y CxP'),
      ...buildCrudDefs('finanzas.contabilidad', 'Contabilidad ERP', 'catálogo contable, pólizas y reportes ERP'),
      ...buildCrudDefs('finanzas.fiscal', 'Facturación (CFDI 4.0)', 'facturas y timbrado CFDI 4.0'),
      ...buildCrudDefs('finanzas.prospeccion', 'Prospección / Leads', 'leads comerciales y mantenimientos'),
      ...buildCrudDefs('finanzas.crm', 'CRM y Cobranza', 'cartera de clientes y cuentas por cobrar'),
    ],
  },
  {
    codigo: 'legal',
    nombre: 'Legal',
    icono: 'gavel',
    orden: 9,
    permisos: [
      {
        codigo: PERMISSIONS.LEGAL.ACCESO,
        nombre: 'Acceso al módulo Legal',
        descripcion: 'Habilita el módulo Legal en el menú lateral.',
      },
      ...buildCrudDefs('legal.documentos', 'Gestión Documental', 'repositorio y documentos internos'),
      ...buildCrudDefs('legal.area', 'Área Legal', 'contratos, expedientes y archivos legales'),
    ],
  },
  {
    codigo: 'administracion',
    nombre: 'Administración',
    icono: 'settings_suggest',
    orden: 10,
    permisos: [
      {
        codigo: PERMISSIONS.ADMINISTRACION.ACCESO,
        nombre: 'Acceso al módulo Administración',
        descripcion: 'Habilita el módulo de Administración en el menú lateral.',
      },
      ...buildCrudDefs('administracion.directorio', 'Directorio', 'usuarios y clientes del directorio'),
      ...buildCrudDefs('administracion.rrhh', 'RRHH y Nóminas', 'empleados, expedientes y nóminas'),
      ...buildCrudDefs('administracion.configuracion', 'Configuración Base', 'sucursales, tipos de agua, precios y marcas'),
      {
        codigo: PERMISSIONS.ADMINISTRACION.CONFIGURACION_FONDO,
        nombre: 'Personalizar Fondo de Pantalla',
        descripcion: 'Permite cambiar la apariencia y fondo del panel de gestión.',
      },
      ...buildCrudDefs('administracion.articulosventa', 'Artículos para Venta (POS)', 'productos y categorías comerciales'),
    ],
  },
  {
    codigo: 'otrosentornos',
    nombre: 'Otros Entornos',
    icono: 'swap_horiz',
    orden: 11,
    permisos: [
      {
        codigo: PERMISSIONS.ENTORNOS.ACCESO,
        nombre: 'Acceso a Otros Entornos',
        descripcion: 'Habilita el grupo de accesos directos a otros entornos del sistema.',
      },
      {
        codigo: PERMISSIONS.ENTORNOS.POS,
        nombre: 'Caja y Mostrador (POS)',
        descripcion: 'Permite ingresar y operar el Punto de Venta en mostrador.',
      },
      {
        codigo: PERMISSIONS.ENTORNOS.REPARTIDOR,
        nombre: 'Dashboard Repartidor',
        descripcion: 'Permite ingresar al módulo de rutas y entregas para repartidores.',
      },
      {
        codigo: PERMISSIONS.ENTORNOS.PEDIDOS,
        nombre: 'Vista de Pedidos / Cliente',
        descripcion: 'Permite acceder al flujo de pedidos y vista cliente.',
      },
    ],
  },
];

/**
 * Traducción temporal de códigos anteriores (`acceso.*`) al nuevo estándar con CRUD completo
 * para no romper usuarios/roles ya existentes antes de que se les asignen permisos granulares.
 */
const LEGACY_PERMISSION_ALIASES = {
  'acceso.resumenoperativo': [PERMISSIONS.RESUMEN.ACCESO],
  'acceso.gestion': [PERMISSIONS.RESUMEN.ACCESO],

  'acceso.cotizadores': [PERMISSIONS.COTIZADORES.ACCESO],
  'acceso.cotizadordistribuidor': [PERMISSIONS.COTIZADORES.ACCESO, ...allCrud('cotizadores.distribucion')],
  'acceso.cotizadordarmax': [PERMISSIONS.COTIZADORES.ACCESO, ...allCrud('cotizadores.clientes')],

  'acceso.operaciones': [PERMISSIONS.OPERACIONES.ACCESO],
  'acceso.cortesvending': [PERMISSIONS.OPERACIONES.ACCESO, ...allCrud('operaciones.vending')],

  'acceso.ingenieriayproyectos': [PERMISSIONS.INGENIERIA.ACCESO],
  'acceso.inventarioparainstalacion': [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.inventario')],
  'acceso.inventarioglobal': [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.inventario')],
  'acceso.controlinstalacion': [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.instalacion')],
  'acceso.mapainstalaciones': [PERMISSIONS.INGENIERIA.ACCESO, ...allCrud('ingenieria.mapa')],

  'acceso.sistemas': [PERMISSIONS.SISTEMAS.ACCESO],
  'acceso.proyectosactividades': [PERMISSIONS.SISTEMAS.ACCESO, ...allCrud('sistemas.proyectos')],
  'proyectosactividades.jefe': [PERMISSIONS.SISTEMAS.ACCESO, ...allCrud('sistemas.proyectos'), PERMISSIONS.SISTEMAS.PROYECTOS_JEFE],
  'acceso.proyectosactividades.jefe': [PERMISSIONS.SISTEMAS.ACCESO, ...allCrud('sistemas.proyectos'), PERMISSIONS.SISTEMAS.PROYECTOS_JEFE],
  'proyectosactividades.colaborador': [PERMISSIONS.SISTEMAS.ACCESO, PERMISSIONS.SISTEMAS.PROYECTOS, PERMISSIONS.SISTEMAS.PROYECTOS_CREAR, PERMISSIONS.SISTEMAS.PROYECTOS_EDITAR, PERMISSIONS.SISTEMAS.PROYECTOS_COLABORADOR],
  'acceso.proyectosactividades.colaborador': [PERMISSIONS.SISTEMAS.ACCESO, PERMISSIONS.SISTEMAS.PROYECTOS, PERMISSIONS.SISTEMAS.PROYECTOS_CREAR, PERMISSIONS.SISTEMAS.PROYECTOS_EDITAR, PERMISSIONS.SISTEMAS.PROYECTOS_COLABORADOR],
  'acceso.rolesypermisos': [PERMISSIONS.SISTEMAS.ACCESO, ...allCrud('sistemas.roles')],
  'acceso.permisosyroles': [PERMISSIONS.SISTEMAS.ACCESO, ...allCrud('sistemas.roles')],

  'acceso.marketingyestrategia': [PERMISSIONS.MARKETING.ACCESO],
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
  'acceso.comprasxcp': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.compras')],
  'acceso.contabilidaderp': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.contabilidad')],
  'acceso.facturacioncfdi': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.fiscal')],
  'acceso.prospeccionleads': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.prospeccion')],
  'acceso.crmycobranza': [PERMISSIONS.FINANZAS.ACCESO, ...allCrud('finanzas.crm')],

  'acceso.legal': [PERMISSIONS.LEGAL.ACCESO],
  'acceso.gestiondocumental': [PERMISSIONS.LEGAL.ACCESO, ...allCrud('legal.documentos')],
  'acceso.arealegal': [PERMISSIONS.LEGAL.ACCESO, ...allCrud('legal.area')],

  'acceso.administracion': [PERMISSIONS.ADMINISTRACION.ACCESO],
  'acceso.directorio': [PERMISSIONS.ADMINISTRACION.ACCESO, ...allCrud('administracion.directorio')],
  'acceso.rrhhynominas': [PERMISSIONS.ADMINISTRACION.ACCESO, ...allCrud('administracion.rrhh')],
  'acceso.configuracionbase': [PERMISSIONS.ADMINISTRACION.ACCESO, ...allCrud('administracion.configuracion')],
  'acceso.configuracion.fondo': [PERMISSIONS.ADMINISTRACION.ACCESO, PERMISSIONS.ADMINISTRACION.CONFIGURACION_FONDO],
  'acceso.articulosventa': [PERMISSIONS.ADMINISTRACION.ACCESO, ...allCrud('administracion.articulosventa')],

  'acceso.pos': [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.POS],
  'acceso.ventasmostrador': [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.POS],
  'acceso.delivery': [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.REPARTIDOR],
  'acceso.repartidor': [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.REPARTIDOR],
  'acceso.pedidos': [PERMISSIONS.ENTORNOS.ACCESO, PERMISSIONS.ENTORNOS.PEDIDOS],
};

/**
 * Traducción de banderas booleanas legacy del modelo Role -> códigos canónicos.
 * SOLO se aplica si el rol aún no tiene permisos dinámicos asignados en RolePermisos.
 */
const LEGACY_ROLE_FLAG_MAP = {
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

/**
 * Resuelve todos los códigos de permisos efectivos de un usuario (Set de strings).
 */
function resolveUserPermissions(user) {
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

  const isAdmin =
    user.role === 'ADMIN' ||
    (Array.isArray(user.roles) && user.roles.some((r) => r.name?.toUpperCase() === 'ADMIN'));

  if (isAdmin) {
    Object.values(PERMISSIONS).forEach((group) => {
      Object.values(group).forEach((code) => perms.add(code));
    });
  }

  return perms;
}

/**
 * Sincroniza los booleanos legacy de un Role a partir de sus códigos de permisos seleccionados.
 */
function mapPermissionsToLegacyFlags(permCodes = []) {
  const expanded = new Set();
  permCodes.forEach((code) => {
    expanded.add(code);
    if (LEGACY_PERMISSION_ALIASES[code]) {
      LEGACY_PERMISSION_ALIASES[code].forEach((c) => expanded.add(c));
    }
  });

  const hasPrefix = (...prefixes) =>
    Array.from(expanded).some((c) => prefixes.some((p) => c === p || c.startsWith(`${p}.`)));

  const hasManagementAny = Array.from(expanded).some((c) => !c.startsWith('entornos.'));

  return {
    canAccessPOS: expanded.has(PERMISSIONS.ENTORNOS.POS),
    canAccessOrders: expanded.has(PERMISSIONS.ENTORNOS.PEDIDOS),
    canAccessDelivery: expanded.has(PERMISSIONS.ENTORNOS.REPARTIDOR),
    canAccessManagement: hasManagementAny,
    canViewSummary: expanded.has(PERMISSIONS.RESUMEN.ACCESO),
    canAccessQuotes: hasPrefix('cotizadores.clientes'),
    canAccessDistributorQuotes: hasPrefix('cotizadores.distribucion'),
    canAccessVending: hasPrefix('operaciones.vending'),
    canAccessInventory: hasPrefix('ingenieria.inventario'),
    canAccessInstallation: hasPrefix('ingenieria.instalacion'),
    canAccessShowcase: hasPrefix('ingenieria.mapa'),
    canAccessSistemas: hasPrefix('sistemas'),
    canManageSistemas: expanded.has(PERMISSIONS.SISTEMAS.PROYECTOS_JEFE) || hasPrefix('sistemas.roles'),
    canAccessMarketing: hasPrefix('marketing', 'contenido.blog'),
    canAccessFinances: hasPrefix('finanzas.tesoreria', 'finanzas.compras'),
    canAccessAccounting: hasPrefix('finanzas.contabilidad', 'finanzas.fiscal'),
    canAccessLeads: hasPrefix('finanzas.prospeccion', 'finanzas.crm'),
    canAccessLegal: hasPrefix('legal'),
    canAccessRH: hasPrefix('administracion.directorio', 'administracion.rrhh'),
    canAccessConfig: hasPrefix('administracion.configuracion', 'administracion.articulosventa'),
  };
}

/**
 * Idempotente: asegura que los 11 módulos oficiales y todos sus permisos (Ver, Crear, Editar, Eliminar)
 * existan en la BD, migrando asignaciones antiguas (`acceso.*`) sin pérdida de accesos.
 */
async function syncModulesAndPermissionsCatalog(prisma, { migrateLegacy = true } = {}) {
  const summary = {
    modulesCreated: 0,
    modulesUpdated: 0,
    permissionsCreated: 0,
    permissionsUpdated: 0,
    legacyMigrated: 0,
  };

  const canonicalByCode = new Map();

  for (const modDef of MODULES_CATALOG) {
    const existingMod = await prisma.modulo.findUnique({ where: { codigo: modDef.codigo } });
    let modRecord;

    if (!existingMod) {
      modRecord = await prisma.modulo.create({
        data: {
          codigo: modDef.codigo,
          nombre: modDef.nombre,
          icono: modDef.icono,
          orden: modDef.orden,
          activo: true,
        },
      });
      summary.modulesCreated += 1;
    } else {
      modRecord = await prisma.modulo.update({
        where: { id: existingMod.id },
        data: {
          nombre: modDef.nombre,
          icono: modDef.icono,
          orden: modDef.orden,
        },
      });
      summary.modulesUpdated += 1;
    }

    for (const permDef of modDef.permisos) {
      const existingPerm = await prisma.permiso.findUnique({ where: { codigo: permDef.codigo } });
      let permRecord;
      if (!existingPerm) {
        permRecord = await prisma.permiso.create({
          data: {
            codigo: permDef.codigo,
            nombre: permDef.nombre,
            descripcion: permDef.descripcion,
            moduloId: modRecord.id,
            submoduloId: null,
          },
        });
        summary.permissionsCreated += 1;
      } else {
        permRecord = await prisma.permiso.update({
          where: { id: existingPerm.id },
          data: {
            nombre: permDef.nombre,
            descripcion: permDef.descripcion,
            moduloId: modRecord.id,
            submoduloId: null,
          },
        });
        summary.permissionsUpdated += 1;
      }
      canonicalByCode.set(permRecord.codigo, permRecord);
    }
  }

  if (migrateLegacy) {
    const legacyCodes = Object.keys(LEGACY_PERMISSION_ALIASES).filter(
      (code) => !canonicalByCode.has(code)
    );
    const existingLegacyPerms = await prisma.permiso.findMany({
      where: { codigo: { in: legacyCodes } },
      include: {
        roles: { select: { id: true } },
        usuarios: { select: { id: true } },
      },
    });

    for (const oldPerm of existingLegacyPerms) {
      const targetCodes = LEGACY_PERMISSION_ALIASES[oldPerm.codigo] || [];
      const targetPerms = targetCodes
        .map((c) => canonicalByCode.get(c))
        .filter(Boolean);

      for (const target of targetPerms) {
        if (oldPerm.roles.length > 0) {
          await prisma.permiso.update({
            where: { id: target.id },
            data: {
              roles: { connect: oldPerm.roles.map((r) => ({ id: r.id })) },
            },
          });
        }
        if (oldPerm.usuarios.length > 0) {
          await prisma.permiso.update({
            where: { id: target.id },
            data: {
              usuarios: { connect: oldPerm.usuarios.map((u) => ({ id: u.id })) },
            },
          });
        }
      }

      await prisma.permiso.delete({ where: { id: oldPerm.id } });
      summary.legacyMigrated += 1;
    }
  }

  return summary;
}

module.exports = {
  PERMISSIONS,
  MODULES_CATALOG,
  LEGACY_PERMISSION_ALIASES,
  LEGACY_ROLE_FLAG_MAP,
  crudCodes,
  allCrud,
  resolveUserPermissions,
  mapPermissionsToLegacyFlags,
  syncModulesAndPermissionsCatalog,
};
