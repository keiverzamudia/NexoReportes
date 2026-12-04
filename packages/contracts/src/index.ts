import { z } from 'zod';

// ============================================================
// Dominios compartidos — Nexo Producción
// Fuente única de verdad de los contratos API (request/response).
// Los motores de cálculo viven en apps/api; aquí solo los DTOs.
// ============================================================

// ---------- Roles y permisos ----------
// Las 5 plantillas históricas. `baseRole` conserva la semántica fina de
// Despacho y sirve de punto de partida al crear un rol nuevo. Los roles
// efectivos viven en la tabla `Role` y pueden ser muchos más.
export const ROLES = ['ADMIN', 'GERENCIA', 'PLANIFICADOR', 'ALMACEN', 'CONSULTA'] as const;
export const zRole = z.enum(ROLES);
export type Role = z.infer<typeof zRole>;

// Código de un rol dinámico (clave estable, en mayúsculas).
export const zRoleCode = z
  .string()
  .trim()
  .min(2, 'El código debe tener al menos 2 caracteres')
  .max(40)
  .regex(/^[A-Z][A-Z0-9_]*$/, 'Usa MAYÚSCULAS, números y guion bajo (ej. SUPERVISOR)');

export const PERMISSION_ACTIONS = [
  'read',
  'create',
  'update',
  'change_date',
  'delete',
  'view_all',
  'override',
  'view_summary',
  'view_history',
  'view_removals',
  // PCP: subir las fotos de los documentos y marcar la llegada en Romana.
  'upload',
  // PCP: validar documentos y borrar las fotos de la llegada.
  'validate',
  // Producción: acciones propias del módulo.
  'optimize',
  'view_costs',
  'export',
  'nutrition',
] as const;
export const zPermissionAction = z.enum(PERMISSION_ACTIONS);
export type PermissionAction = z.infer<typeof zPermissionAction>;

export interface ModuleActionDefinition {
  action: PermissionAction;
  /** Etiqueta contextual: en Pedidos «create» es guardar una simulación. */
  label: string;
}

/** Grupos de la matriz de permisos (solo presentación en la UI). */
export const MODULE_GROUPS = ['Comercial', 'Operación', 'Administración'] as const;
export type ModuleGroup = (typeof MODULE_GROUPS)[number];

export interface AppModuleDefinition {
  key: string;
  label: string;
  /** Ruta del menú; null = sin pantalla propia (solo API/botón global). */
  href: string | null;
  /** Grupo de la matriz: agrupa los módulos por área de trabajo. */
  group: ModuleGroup;
  /** Una línea que explica para qué sirve el módulo en la matriz. */
  description: string;
  actions: ModuleActionDefinition[];
}

// Fuente única para la matriz de permisos (API y web). El orden es el del menú.
export const APP_MODULES: AppModuleDefinition[] = [
  {
    key: 'cxc',
    label: 'Cuentas por cobrar',
    href: '/por-cobrar',
    group: 'Comercial',
    description: 'Cartera vencida, ventas cruzadas con la deuda, cobranza y riesgo por cliente.',
    actions: [{ action: 'read', label: 'Ver' }],
  },
  {
    key: 'disponibilidad',
    label: 'Disponibilidad',
    href: '/disponibilidad',
    group: 'Operación',
    description: 'Existencias contra pedidos: qué se puede despachar y qué falta producir.',
    actions: [{ action: 'read', label: 'Ver' }],
  },
  {
    key: 'forecast',
    label: 'Forecast',
    href: '/forecast',
    group: 'Operación',
    description: 'Pronóstico de producción por artículo y reparto semanal.',
    actions: [
      { action: 'read', label: 'Ver' },
      { action: 'update', label: 'Editar semanas' },
    ],
  },
  {
    key: 'produccion',
    label: 'Producción',
    href: '/produccion',
    group: 'Operación',
    description: 'Plan de producción, explosión de materiales, costos y nutrición.',
    actions: [
      { action: 'read', label: 'Ver plan y explosión' },
      { action: 'update', label: 'Ajustar plan, reglas y escenarios' },
      { action: 'optimize', label: 'Optimizar fórmulas y producción' },
      { action: 'view_costs', label: 'Ver costos y márgenes' },
      { action: 'export', label: 'Exportar plan, explosión y compras' },
      { action: 'nutrition', label: 'Editar nutrición y especificaciones' },
    ],
  },
  {
    key: 'vendedor',
    label: 'Vendedor',
    href: '/vendedor',
    group: 'Comercial',
    description:
      'Reporte por vendedor: facturación, cartera, clientes y cuota. «Unitario» limita al código de vendedor vinculado en Usuarios; «Ver todo» muestra la fuerza de ventas completa e incluye el acceso.',
    actions: [
      // «Unitario» es el permiso propio: sin «Ver todo» el usuario queda
      // limitado a su código de vendedor (se asigna en Usuarios) y ve su
      // cartera y su facturado. «Ver todo» separa «solo mi data» de «la fuerza
      // de ventas completa» e implica el acceso al módulo.
      { action: 'read', label: 'Unitario (mis clientes y mi facturado)' },
      { action: 'view_all', label: 'Ver todo (incluye acceso)' },
    ],
  },
  {
    // Permiso especial, asignable por rol o excepción de usuario. No tiene
    // pantalla propia: se ejerce desde el expediente del vendedor.
    key: 'vendedor_cuotas',
    label: 'Cuotas de vendedores',
    href: null,
    group: 'Comercial',
    description: 'Cuotas de reactivación y clientes nuevos por vendedor.',
    actions: [{ action: 'update', label: 'Fijar cuotas de reactivación y clientes nuevos' }],
  },
  {
    key: 'pedidos',
    label: 'Pedidos',
    href: '/pedidos',
    group: 'Comercial',
    description: 'Simulador de pedidos, ventas e historial.',
    actions: [
      { action: 'read', label: 'Ver simulador' },
      { action: 'create', label: 'Guardar simulación' },
      { action: 'update', label: 'Editar' },
      // Permiso independiente: mover la entrega escribe en Profit (fec_venc).
      { action: 'change_date', label: 'Cambiar fecha de entrega (Profit)' },
      { action: 'delete', label: 'Eliminar simulación' },
      { action: 'override', label: 'Quitar selecciones de otros' },
      // Vistas separadas dentro de Pedidos. Se conceden por rol o excepción.
      { action: 'view_summary', label: 'Ver ventas e indicadores' },
      { action: 'view_history', label: 'Ver historial de pedidos' },
    ],
  },
  {
    key: 'clientes',
    label: 'Clientes',
    href: '/clientes',
    group: 'Comercial',
    description: 'Padrón de clientes, ventas y ficha 360.',
    actions: [{ action: 'read', label: 'Ver' }],
  },
  {
    key: 'despacho',
    label: 'Despacho',
    href: '/despacho',
    group: 'Operación',
    description: 'Simulador de despacho, hojas de carga, retiros e historial.',
    actions: [
      { action: 'read', label: 'Ver' },
      { action: 'create', label: 'Armar y enviar simulación' },
      { action: 'update', label: 'Abrir y cargar' },
      { action: 'delete', label: 'Anular' },
      { action: 'view_all', label: 'Ver todos los despachos' },
      { action: 'view_summary', label: 'Ver indicadores' },
      // Vistas separadas de la bandeja. Se conceden por rol o por excepción
      // individual; por defecto solo ADMIN las tiene.
      { action: 'view_history', label: 'Ver historial' },
      { action: 'view_removals', label: 'Ver retiros de simulación' },
    ],
  },
  {
    key: 'pcp',
    label: 'PCP',
    href: '/pcp',
    group: 'Operación',
    description:
      'Clientes esperados por despacho: llegada a planta, fotos de cédula y carnet, y validación en Romana.',
    actions: [
      { action: 'read', label: 'Ver' },
      { action: 'create', label: 'Marcar llegada en planta' },
      { action: 'upload', label: 'Subir fotos y marcar en Romana' },
      { action: 'update', label: 'Incidencias y cierre' },
      { action: 'validate', label: 'Validar documentos y borrar fotos' },
      { action: 'delete', label: 'Corregir registros' },
    ],
  },
  {
    key: 'usuarios',
    label: 'Usuarios y roles',
    href: '/usuarios',
    group: 'Administración',
    description: 'Usuarios de Profit, roles y esta matriz de permisos.',
    actions: [
      { action: 'read', label: 'Ver' },
      { action: 'create', label: 'Crear roles' },
      { action: 'update', label: 'Gestionar usuarios y permisos' },
      { action: 'delete', label: 'Eliminar roles' },
    ],
  },
  {
    key: 'auditoria',
    label: 'Auditoría (API)',
    href: null,
    group: 'Administración',
    description: 'Bitácora técnica de la API (solo lectura).',
    actions: [{ action: 'read', label: 'Ver' }],
  },
  {
    key: 'sincronizacion',
    label: 'Sincronización (botón global)',
    href: null,
    group: 'Administración',
    description: 'Botón global para sincronizar catálogos desde Profit.',
    actions: [{ action: 'update', label: 'Ejecutar' }],
  },
];

export type AppModuleKey =
  | 'cxc'
  | 'disponibilidad'
  | 'forecast'
  | 'produccion'
  | 'vendedor'
  | 'vendedor_cuotas'
  | 'pedidos'
  | 'clientes'
  | 'despacho'
  | 'pcp'
  | 'usuarios'
  | 'auditoria'
  | 'sincronizacion';

export interface PermissionRef {
  module: AppModuleKey;
  action: PermissionAction;
}

/** Clave plana usada por el JWT/sesión y el frontend: «modulo:accion». */
export function permissionKey(module: string, action: string): string {
  return `${module}:${action}`;
}

/** Permisos iniciales (replican el comportamiento previo basado en @Roles). */
export const DEFAULT_ROLE_PERMISSIONS: Record<Role, Array<[AppModuleKey, PermissionAction]>> = {
  ADMIN: APP_MODULES.flatMap((module) =>
    module.actions.map(({ action }) => [module.key as AppModuleKey, action] as [AppModuleKey, PermissionAction]),
  ),
  GERENCIA: [
    ['cxc', 'read'],
    ['disponibilidad', 'read'],
    ['forecast', 'read'],
    ['forecast', 'update'],
    ['produccion', 'read'],
    ['produccion', 'optimize'],
    ['produccion', 'view_costs'],
    ['produccion', 'export'],
    ['vendedor', 'read'],
    ['vendedor', 'view_all'],
    ['pedidos', 'read'],
    ['pedidos', 'create'],
    ['pedidos', 'update'],
    ['pedidos', 'change_date'],
    ['pedidos', 'delete'],
    ['pedidos', 'view_summary'],
    ['pedidos', 'view_history'],
    ['clientes', 'read'],
    ['despacho', 'read'],
    ['despacho', 'create'],
    ['despacho', 'delete'],
    ['despacho', 'view_all'],
    ['pcp', 'read'],
    ['pcp', 'validate'],
    ['sincronizacion', 'update'],
  ],
  PLANIFICADOR: [
    ['disponibilidad', 'read'],
    ['forecast', 'read'],
    ['forecast', 'update'],
    ['produccion', 'read'],
    ['produccion', 'update'],
    ['produccion', 'optimize'],
    ['produccion', 'view_costs'],
    ['produccion', 'export'],
    ['produccion', 'nutrition'],
    ['pedidos', 'read'],
    ['pedidos', 'create'],
    ['pedidos', 'update'],
    ['pedidos', 'change_date'],
    ['pedidos', 'delete'],
    ['pedidos', 'view_summary'],
    ['clientes', 'read'],
    ['despacho', 'read'],
    ['despacho', 'create'],
    ['despacho', 'delete'],
    ['pcp', 'read'],
    ['pcp', 'create'],
    ['pcp', 'upload'],
    ['pcp', 'update'],
    ['sincronizacion', 'update'],
  ],
  ALMACEN: [
    ['disponibilidad', 'read'],
    ['forecast', 'read'],
    ['forecast', 'update'],
    ['produccion', 'read'],
    ['produccion', 'export'],
    ['pedidos', 'read'],
    ['pedidos', 'create'],
    ['pedidos', 'delete'],
    ['pedidos', 'view_history'],
    ['clientes', 'read'],
    ['despacho', 'read'],
    ['despacho', 'update'],
    ['despacho', 'view_all'],
    ['pcp', 'read'],
    ['pcp', 'upload'],
    ['pcp', 'update'],
    ['pcp', 'validate'],
  ],
  CONSULTA: [
    ['disponibilidad', 'read'],
    ['forecast', 'read'],
    ['produccion', 'read'],
    ['pedidos', 'read'],
    ['pedidos', 'create'],
    ['pedidos', 'delete'],
    ['pedidos', 'view_summary'],
    ['clientes', 'read'],
  ],
};

// Matriz de permisos: cada entrada concede una acción sobre un módulo.
export const zPermissionEntry = z.object({
  module: z.string().trim().min(1).max(40),
  action: zPermissionAction,
});
export type PermissionEntry = z.infer<typeof zPermissionEntry>;

export const zRoleInput = z.object({
  code: zRoleCode,
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(80),
  description: z.string().trim().max(240).nullable().optional(),
  baseRole: zRole.default('CONSULTA'),
  permissions: z.array(zPermissionEntry).max(200).default([]),
});
export type RoleInput = z.infer<typeof zRoleInput>;

export const zRoleUpdateInput = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(240).nullable().optional(),
    baseRole: zRole.optional(),
    permissions: z.array(zPermissionEntry).max(200).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'No hay cambios que guardar' });
export type RoleUpdateInput = z.infer<typeof zRoleUpdateInput>;

export const zUserPermissionOverride = z.object({
  module: z.string().trim().min(1).max(40),
  action: zPermissionAction,
  allowed: z.boolean(),
});
export type UserPermissionOverride = z.infer<typeof zUserPermissionOverride>;

export const zUserPermissionsInput = z.object({
  overrides: z.array(zUserPermissionOverride).max(200),
});
export type UserPermissionsInput = z.infer<typeof zUserPermissionsInput>;

// Respuestas compuestas (sin Zod en el cliente, solo tipos).
export interface RoleSummary {
  code: string;
  name: string;
  description: string | null;
  baseRole: Role;
  isSystem: boolean;
  userCount: number;
  permissions: string[];
}

export interface UserPermissionsResponse {
  userId: string;
  role: string;
  roleName: string;
  baseRole: Role;
  rolePermissions: string[];
  overrides: UserPermissionOverride[];
  permissions: string[];
}

// ---------- Paginación ----------
export const zPaginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(25),
});
export type PaginationQuery = z.infer<typeof zPaginationQuery>;

export function zPaginated<T extends z.ZodTypeAny>(item: T) {
  return z.object({
    items: z.array(item),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  });
}

// ---------- Autenticación ----------
// El login es con un usuario de Profit: se elige de la lista sincronizada
// (`userId` local) y la contraseña se valida en Profit
// (MasterProfit.dbo.autenticar). Nunca hay contraseña local.
export const zLoginInput = z.object({
  userId: z.string().min(1),
  password: z.string().min(1).max(200),
});
export type LoginInput = z.infer<typeof zLoginInput>;

export const zUserSummary = z.object({
  id: z.string(),
  profitCode: z.string(),
  displayName: z.string(),
  // Código del rol efectivo (puede ser un rol dinámico: COMPRAS, SUPERVISOR…).
  role: zRoleCode,
  isActive: z.boolean(),
  // Código de vendedor de Profit (`vendedor.co_ven`) cuando el usuario tiene
  // alcance «Unitario»: limita los reportes a su propia cartera si no tiene
  // «Ver todo» (`view_all`).
  sellerCode: z.string().nullable().optional(),
  // Solo en /auth/me: nombre legible, plantilla y permisos efectivos.
  roleName: z.string().optional(),
  baseRole: zRole.optional(),
  permissions: z.array(z.string()).optional(),
});
export type UserSummary = z.infer<typeof zUserSummary>;

// Candidato del autocompletado del login (endpoint público): solo lo mínimo.
export const zLoginCandidate = z.object({
  id: z.string(),
  profitCode: z.string(),
  displayName: z.string(),
});
export type LoginCandidate = z.infer<typeof zLoginCandidate>;

// La sesión viaja en cookies HttpOnly: la respuesta solo informa quién entró.
export const zAuthResponse = z.object({
  user: zUserSummary,
});
export type AuthResponse = z.infer<typeof zAuthResponse>;

// Administración de usuarios: el usuario viene de Profit, aquí solo se
// administran su rol y si puede entrar.
export const zUpdateUserInput = z.object({
  // Se valida contra la tabla de roles en el servicio (roles dinámicos).
  role: zRoleCode.optional(),
  isActive: z.boolean().optional(),
  // Código de vendedor en Profit. null = sin vínculo (no se le limita a una
  // sola cartera; solo debería pasar con usuarios que no son vendedores).
  sellerCode: z.string().trim().max(10).nullable().optional(),
});
export type UpdateUserInput = z.infer<typeof zUpdateUserInput>;

// ---------- Sincronización con Profit ----------
export const SYNC_RUN_STATUSES = ['EN_CURSO', 'EXITOSA', 'PARCIAL', 'ERROR'] as const;
export const zSyncRunStatus = z.enum(SYNC_RUN_STATUSES);
export type SyncRunStatus = z.infer<typeof zSyncRunStatus>;

export const SYNC_DOMAINS = ['PRODUCTOS', 'CLIENTES', 'PEDIDOS', 'PEDIDOS_DETALLE', 'EXISTENCIAS', 'ALMACENES'] as const;
export const zSyncDomain = z.enum(SYNC_DOMAINS);
export type SyncDomain = z.infer<typeof zSyncDomain>;

export const zSyncRun = z.object({
  id: z.string(),
  domain: zSyncDomain,
  status: zSyncRunStatus,
  startedAt: z.string(),
  finishedAt: z.string().nullable(),
  recordsRead: z.number().int(),
  recordsUpserted: z.number().int(),
  errorsCount: z.number().int(),
  errorDetail: z.string().nullable(),
  sourceRef: z.string().nullable(),
});
export type SyncRun = z.infer<typeof zSyncRun>;

// Resultado de una sincronización completa (todos los dominios en orden de dependencia).
export const zSyncRunAll = z.object({
  startedAt: z.string(),
  finishedAt: z.string(),
  domains: z.array(zSyncRun),
  totalRead: z.number().int(),
  totalUpserted: z.number().int(),
  totalErrors: z.number().int(),
  failedDomains: z.array(z.string()),
});
export type SyncRunAll = z.infer<typeof zSyncRunAll>;

export const zSyncStatusResponse = z.object({
  dialect: z.enum(['mssql', 'fixtures']),
  connected: z.boolean(),
  lastSuccessfulRun: zSyncRun.nullable(),
  pendingDomains: z.array(zSyncDomain),
  message: z.string().nullable(),
  // Frescura por dominio: qué tan viejo es cada dato y cada cuánto se refresca.
  domains: z.array(
    z.object({
      domain: zSyncDomain,
      lastRunAt: z.string().nullable(),
      status: zSyncRunStatus.nullable(),
      ageSeconds: z.number().int().nullable(),
      recordsRead: z.number().int(),
      // 0 = solo sincronización manual para ese dominio.
      intervalSeconds: z.number().int(),
    }),
  ),
});
export type SyncStatusResponse = z.infer<typeof zSyncStatusResponse>;

// ---------- Catálogo, inventario y disponibilidad (Fase 3) ----------
export const zProduct = z.object({
  id: z.string(),
  externalCode: z.string(),
  description: z.string(),
  uom: z.string(),
  family: z.string().nullable(),
  // kg por unidad de venta (relacion_empaque de Profit); null si no está disponible.
  kgPerUom: z.number().nullable(),
  isActive: z.boolean(),
  lastSyncedAt: z.string(),
});
export type Product = z.infer<typeof zProduct>;

export const zProductQuery = zPaginationQuery.extend({
  // Búsqueda por código o descripción.
  q: z.string().trim().max(100).optional(),
  // Por defecto sólo activos; con includeInactive=true se incluyen bajas lógicas.
  // (z.coerce.boolean() convertiría el string 'false' a true; se valida explícito.)
  includeInactive: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
});
export type ProductQuery = z.infer<typeof zProductQuery>;

export const zInventoryByWarehouse = z.object({
  warehouseCode: z.string(),
  warehouseName: z.string().nullable(),
  qty: z.number(),
  reservedQty: z.number(),
});
export type InventoryByWarehouse = z.infer<typeof zInventoryByWarehouse>;

export const AVAILABILITY_STATUSES = ['SIN_DEMANDA', 'DISPONIBLE', 'PARCIAL', 'FALTANTE'] as const;
export const zAvailabilityStatus = z.enum(AVAILABILITY_STATUSES);
export type AvailabilityStatus = z.infer<typeof zAvailabilityStatus>;

export const zAvailabilityRow = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  kgPerUom: z.number().nullable(),
  // Existencia física combinada de los almacenes (última fotografía).
  stockTotal: z.number(),
  stockByWarehouse: z.array(zInventoryByWarehouse),
  // Demanda pendiente agregada (pedidos activos); puede ser negativa.
  demandQty: z.number(),
  demandKg: z.number().nullable(),
  // Disponibilidad neta = existencia − demanda (puede ser negativa).
  netQty: z.number(),
  // Lo que se puede despachar de la demanda con lo existente.
  availableQty: z.number(),
  // Lo que falta y debe producirse (0 si no falta).
  toProduceQty: z.number(),
  // Lo que falta producir expresado en KG (toProduceQty × kgPerUom);
  // null cuando el producto no tiene kg por unidad.
  toProduceKg: z.number().nullable(),
  // Días de cobertura = existencia combinada / venta promedio diaria
  // (ventas de los últimos 90 días ÷ 90). null si no hubo ventas.
  stockDays: z.number().nullable(),
  status: zAvailabilityStatus,
});
export type AvailabilityRow = z.infer<typeof zAvailabilityRow>;

export const zAvailabilityResponse = z.object({
  // Momento de la fotografía de inventario usada (null si nunca hubo sync).
  snapshotAt: z.string().nullable(),
  source: z.string().nullable(),
  rows: z.array(zAvailabilityRow),
});
export type AvailabilityResponse = z.infer<typeof zAvailabilityResponse>;

// Desglose del solicitado de UN producto por cliente (doble clic en
// Disponibilidad). Las cantidades se entregan en las dos lecturas que usa el
// negocio: sacos y kilogramos equivalentes. `sharePct` es la participación de
// cada cliente sobre el 100 % de lo solicitado de ese producto.
export const zAvailabilityCustomer = z.object({
  customerCode: z.string(),
  customerName: z.string(),
  // Pedidos activos distintos que aportan al solicitado del cliente.
  ordersCount: z.number().int(),
  sacks: z.number(),
  kg: z.number(),
  sharePct: z.number(),
});
export type AvailabilityCustomer = z.infer<typeof zAvailabilityCustomer>;

export const zAvailabilityProductCustomers = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  kgPerUom: z.number().nullable(),
  stockTotal: z.number(),
  // Totales del producto: deben coincidir con la fila de Disponibilidad.
  demandQty: z.number(),
  demandKg: z.number().nullable(),
  totalSacks: z.number(),
  totalKg: z.number(),
  customers: z.array(zAvailabilityCustomer),
});
export type AvailabilityProductCustomers = z.infer<typeof zAvailabilityProductCustomers>;

export const zProductDetail = z.object({
  product: zProduct,
  inventory: z.array(zInventoryByWarehouse),
  snapshotAt: z.string().nullable(),
  availability: zAvailabilityRow.nullable(),
});
export type ProductDetail = z.infer<typeof zProductDetail>;

export const zInventorySnapshotSummary = z.object({
  id: z.string(),
  takenAt: z.string(),
  source: z.string(),
  runId: z.string().nullable(),
  linesCount: z.number().int(),
});
export type InventorySnapshotSummary = z.infer<typeof zInventorySnapshotSummary>;

// ---------- Pedidos y clientes (Fase 4) ----------
// Periodo de ventas del módulo Clientes. «todos» = actividad de los últimos
// 12 meses (pedido activo o venta); el resto son ventanas móviles por mes
// calendario (mes en curso + N-1 meses anteriores).
export const CUSTOMER_SALES_PERIODS = ['todos', 'mes', '3m', '6m', '12m'] as const;
export const zCustomerSalesPeriod = z.enum(CUSTOMER_SALES_PERIODS);
export type CustomerSalesPeriod = z.infer<typeof zCustomerSalesPeriod>;

// Ventas del periodo medidas con notas de entrega (dbo.not_ent/reng_nde).
// La unidad manda: los renglones con unidad de venta SAC se reportan en
// sacos; el resto (KG y otras) se reporta en kg. `totalKg` es el equivalente
// total del periodo y solo se usa para ordenar/agregar.
export const zCustomerSales = z.object({
  sacks: z.number(),
  kg: z.number(),
  totalKg: z.number(),
  notes: z.number().int(),
  lastSaleDate: z.string().nullable(),
});
export type CustomerSales = z.infer<typeof zCustomerSales>;

export const zCustomer = z.object({
  id: z.string(),
  externalCode: z.string(),
  name: z.string(),
  // La vista actual de Profit no trae estos campos: quedan null (no inventados).
  customerType: z.string().nullable(),
  vendor: z.string().nullable(),
  isActive: z.boolean(),
  // Número de pedidos activos del cliente.
  ordersCount: z.number().int(),
  // Ventas del periodo consultado; null si Profit no respondió.
  sales: zCustomerSales.nullable(),
});
export type Customer = z.infer<typeof zCustomer>;

export const zCustomerQuery = zPaginationQuery.extend({
  q: z.string().trim().max(100).optional(),
  includeInactive: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
  salesPeriod: zCustomerSalesPeriod.default('todos'),
  // Conserva el comportamiento histórico: solo clientes con pedido activo.
  onlyWithOrders: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
});
export type CustomerQuery = z.infer<typeof zCustomerQuery>;

// Respuesta de /customers: además de la página, el resumen del conjunto
// filtrado (no solo de la página) y si Profit pudo responder.
export const zCustomerListResponse = zPaginated(zCustomer).extend({
  salesAvailable: z.boolean(),
  salesPeriod: zCustomerSalesPeriod,
  summary: z.object({
    withSales: z.number().int(),
    // Sacos de renglones SAC y kg de los renglones que no son SAC: el resumen
    // respeta la unidad, igual que la columna por cliente.
    totalSacks: z.number(),
    totalKg: z.number(),
  }),
});
export type CustomerListResponse = z.infer<typeof zCustomerListResponse>;

// ---------- Estado de cuenta del cliente (cartera) ----------
// Los documentos salen de Profit en vivo (`docum_cc`), no de la base local.
// El saldo viaja con signo: los adelantos y notas de crédito restan del total.
export const CUSTOMER_STATEMENT_CURRENCIES = ['USD', 'BS'] as const;
export const zCustomerStatementCurrency = z.enum(CUSTOMER_STATEMENT_CURRENCIES);
export type CustomerStatementCurrency = z.infer<typeof zCustomerStatementCurrency>;

export const zCustomerStatementQuery = z.object({
  // Mismo filtro que «Documentos pendientes» en Profit: si se omite, solo
  // saldo > 0; con true se incluyen los documentos ya saldados.
  incluirSaldados: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
  moneda: zCustomerStatementCurrency.optional(),
});
export type CustomerStatementQuery = z.infer<typeof zCustomerStatementQuery>;

export const zCustomerStatementRow = z.object({
  tipoDoc: z.string(),
  // Origen del documento: cartera facturada (`cxc`) o nota de entrega todavía
  // sin facturar (`nota`). Las notas se suman a la cuenta porque se facturarán
  // después; en la tabla se distinguen con el tipo `N/E`.
  origen: z.enum(['cxc', 'nota']),
  nroDoc: z.number().int(),
  fechaEmision: z.string().nullable(),
  fechaVencimiento: z.string().nullable(),
  // Días transcurridos desde el vencimiento: > 0 vencido, 0 vence hoy,
  // < 0 aún no vence. `null` si el documento no tiene fecha de vencimiento.
  diasVencimiento: z.number().int().nullable(),
  // Con signo: negativo cuando el documento es un crédito (ADEL, N/CR, …).
  saldo: z.number().nullable(),
  montoNeto: z.number().nullable(),
  esCredito: z.boolean(),
});
export type CustomerStatementRow = z.infer<typeof zCustomerStatementRow>;

export const zCustomerStatementTotals = z.object({
  // Neto de los documentos de CxC listados (créditos restados).
  saldo: z.number(),
  // Solo documentos con saldo positivo y días vencidos > 0.
  saldoVencido: z.number(),
  // Valor absoluto de los créditos listados.
  credito: z.number(),
  documentos: z.number().int(),
  vencidos: z.number().int(),
  proximoVencimiento: z.string().nullable(),
  // Notas de entrega pendientes de facturar (`not_ent.status = '0'`), en la
  // moneda del estado de cuenta. Se suman porque se convertirán en facturas.
  notasPendientes: z.number(),
  notasVencidas: z.number(),
  notasCount: z.number().int(),
  // Cuenta real = CxC + notas pendientes.
  saldoTotal: z.number(),
  saldoVencidoTotal: z.number(),
  documentosTotal: z.number().int(),
});
export type CustomerStatementTotals = z.infer<typeof zCustomerStatementTotals>;

export const zCustomerStatementCustomer = z.object({
  code: z.string(),
  name: z.string(),
  customerType: z.string().nullable(),
  vendor: z.string().nullable(),
  // Límite de crédito del cliente (`dbo.clientes.mont_cre`). null = la fuente
  // no lo expone o el cliente no tiene límite configurado.
  limiteCredito: z.number().nullable(),
  // Días de crédito pactados (`dbo.clientes.plaz_pag`). null = sin dato.
  plazoPago: z.number().int().nullable(),
});
export type CustomerStatementCustomer = z.infer<typeof zCustomerStatementCustomer>;

export const zCustomerStatementSource = z.enum(['profit', 'fixtures']);
export type CustomerStatementSource = z.infer<typeof zCustomerStatementSource>;

export const zCustomerStatement = z.object({
  customer: zCustomerStatementCustomer,
  rows: z.array(zCustomerStatementRow),
  totals: zCustomerStatementTotals,
  asOf: z.string(),
  moneda: zCustomerStatementCurrency,
  incluyeSaldados: z.boolean(),
  // true si se alcanzó el tope de documentos y la lista viene recortada.
  truncated: z.boolean(),
  // false si Profit no pudo leer las notas; la cartera sigue siendo válida.
  notasDisponibles: z.boolean(),
  // true si las notas pendientes superaron el tope de lectura.
  notasTruncadas: z.boolean(),
  source: zCustomerStatementSource,
});
export type CustomerStatement = z.infer<typeof zCustomerStatement>;

// Resumen de cartera para varias cuentas (una fila por cliente). Lo usa la
// cartera de Pedidos para mostrar saldo y vencido sin abrir cada estado de
// cuenta. Misma fuente y mismas reglas de signo que `CustomerStatement`.
export const zCustomerStatementSummaryQuery = z.object({
  // Códigos separados por coma; el API los valida y deduplica.
  codes: z.string().trim().min(1).max(2500),
  moneda: zCustomerStatementCurrency.optional(),
});
export type CustomerStatementSummaryQuery = z.infer<typeof zCustomerStatementSummaryQuery>;

export const zCustomerStatementSummary = z.object({
  code: z.string(),
  name: z.string(),
  // Neto con signo de CxC: negativo = saldo a favor, positivo = deuda.
  saldo: z.number(),
  // Notas de entrega pendientes de facturar, en la moneda del resumen.
  saldoNotas: z.number(),
  // Cuenta real = saldo (CxC) + saldoNotas.
  saldoTotal: z.number(),
  // Solo documentos con saldo positivo y días vencidos > 0.
  saldoVencido: z.number(),
  // Valor absoluto de los créditos listados.
  credito: z.number(),
  // `dbo.clientes.mont_cre`. null = sin dato en Profit.
  limiteCredito: z.number().nullable(),
  // `dbo.clientes.plaz_pag` (días de crédito). null = sin dato en Profit.
  plazoPago: z.number().int().nullable(),
  documentos: z.number().int(),
  notasDocumentos: z.number().int(),
  vencidos: z.number().int(),
});
export type CustomerStatementSummary = z.infer<typeof zCustomerStatementSummary>;

export const zCustomerStatementSummaryResponse = z.object({
  items: z.array(zCustomerStatementSummary),
  asOf: z.string(),
  moneda: zCustomerStatementCurrency,
  // false si Profit no pudo leer las notas pendientes; la CxC sigue válida.
  notasDisponibles: z.boolean(),
  source: zCustomerStatementSource,
});
export type CustomerStatementSummaryResponse = z.infer<typeof zCustomerStatementSummaryResponse>;

// ============================================================
// Cuentas por cobrar (CxC) — análisis de vencimiento.
//
// Fuente: `dbo.docum_cc` en vivo (solo lectura). Los documentos débito
// (FACT, N/DB, AJPM, GIRO) forman la cartera y los tramos de antigüedad.
// Los créditos (ADEL, N/CR) NO son deuda: se informan aparte como «a favor»
// y se restan para obtener la cartera neta.
//
// Los tramos son los del reporte «Análisis de Vencimiento» de Profit:
// por vencer (≤ 0 días), 1–30, 31–60, 61–90, 91–120, 121–150 y más de 150.
//
// La cobranza se informa en dos ventanas: últimos 90 días y últimos 12 meses
// móviles. El % de cobranza a tiempo usa la ventana de 12 meses y se pondera
// por monto, no por cantidad de recibos.
// ============================================================
export const RECEIVABLES_CURRENCIES = ['USD', 'BS'] as const;
export const zReceivablesCurrency = z.enum(RECEIVABLES_CURRENCIES);
export type ReceivablesCurrency = z.infer<typeof zReceivablesCurrency>;

export const RECEIVABLES_VIEWS = ['por_cobrar', 'cobrado'] as const;
export const zReceivablesView = z.enum(RECEIVABLES_VIEWS);
export type ReceivablesView = z.infer<typeof zReceivablesView>;

export const RECEIVABLES_BUCKET_KEYS = [
  'POR_VENCER',
  'D1_30',
  'D31_60',
  'D61_90',
  'D91_120',
  'D121_150',
  'D150_DESDE_2025',
  'D150_HASTA_2025',
] as const;
export const zReceivablesBucketKey = z.enum(RECEIVABLES_BUCKET_KEYS);
export type ReceivablesBucketKey = z.infer<typeof zReceivablesBucketKey>;

// Corte de la mora extrema: el tramo de +150 días se parte en dos para separar
// la cartera vieja (vencida hasta el 01/01/2025, incluido) del resto.
export const RECEIVABLES_LEGACY_CUTOFF = '2025-01-01';

export const RECEIVABLES_BUCKETS: Array<{
  key: ReceivablesBucketKey;
  label: string;
  short: string;
  range: string;
}> = [
  { key: 'POR_VENCER', label: 'Por vencer', short: 'Por vencer', range: 'Vence hoy o aún no vence' },
  { key: 'D1_30', label: '1 a 30 días', short: '1–30', range: 'Vencido de 1 a 30 días' },
  { key: 'D31_60', label: '31 a 60 días', short: '31–60', range: 'Vencido de 31 a 60 días' },
  { key: 'D61_90', label: '61 a 90 días', short: '61–90', range: 'Vencido de 61 a 90 días' },
  { key: 'D91_120', label: '91 a 120 días', short: '91–120', range: 'Vencido de 91 a 120 días' },
  { key: 'D121_150', label: '121 a 150 días', short: '121–150', range: 'Vencido de 121 a 150 días' },
  {
    key: 'D150_DESDE_2025',
    label: 'Más de 150 días · desde 02/01/2025',
    short: '+150 · 2025+',
    range: 'Vencido hace más de 150 días, con vencimiento posterior al 01/01/2025',
  },
  {
    key: 'D150_HASTA_2025',
    label: 'Más de 150 días · hasta 01/01/2025',
    short: '+150 · ≤ 2024',
    range: 'Vencido hasta el 01/01/2025 (incluye ese día)',
  },
];

const zReceivablesBool = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .transform((value) => value === true || value === 'true');

const zReceivablesDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Usa el formato AAAA-MM-DD');

export const zReceivablesQuery = z
  .object({
    // Vista de la cartera: 'por_cobrar' (default, deuda viva hoy) o 'cobrado'
    // (lo cobrado en el año en curso, repartido por antigüedad al momento de cobro).
    vista: zReceivablesView.optional(),
    // Moneda de presentación. USD convierte cada documento con su tasa;
    // BS muestra el saldo nativo del documento.
    moneda: zReceivablesCurrency.optional(),
    // Búsqueda libre por código, nombre del cliente o vendedor.
    q: z.string().trim().max(80).optional(),
    // Vendedor de la cartera del cliente (`clientes.co_ven`).
    vendedor: z.string().trim().max(10).optional(),
    tipoCliente: z.string().trim().max(10).optional(),
    zona: z.string().trim().max(10).optional(),
    tipoDoc: z.string().trim().max(10).optional(),
    // Rango sobre la fecha de emisión del documento (o fecha de cobro en vista 'cobrado').
    desde: zReceivablesDay.optional(),
    hasta: zReceivablesDay.optional(),
    soloVencido: zReceivablesBool.optional(),
    // Incluye adelantos/notas de crédito en la lista de documentos. El
    // resumen siempre los informa aparte como «a favor».
    incluirAFavor: zReceivablesBool.optional(),
    // Fuerza una lectura nueva a Profit e ignora la caché de 60 s.
    refresh: zReceivablesBool.optional(),
  })
  .refine(
    (value) => !value.desde || !value.hasta || value.desde <= value.hasta,
    { message: 'La fecha desde no puede ser mayor que la fecha hasta', path: ['desde'] },
  );
export type ReceivablesQuery = z.infer<typeof zReceivablesQuery>;

export const zReceivablesFilters = z.object({
  vista: zReceivablesView.optional(),
  moneda: zReceivablesCurrency,
  q: z.string(),
  vendedor: z.string(),
  tipoCliente: z.string(),
  zona: z.string(),
  tipoDoc: z.string(),
  desde: z.string().nullable(),
  hasta: z.string().nullable(),
  soloVencido: z.boolean(),
  incluirAFavor: z.boolean(),
});
export type ReceivablesFilters = z.infer<typeof zReceivablesFilters>;

export const zReceivablesOption = z.object({
  value: z.string(),
  label: z.string(),
});
export type ReceivablesOption = z.infer<typeof zReceivablesOption>;

export const zReceivablesOptions = z.object({
  vendedores: z.array(zReceivablesOption),
  tipos: z.array(zReceivablesOption),
  zonas: z.array(zReceivablesOption),
  tiposDoc: z.array(zReceivablesOption),
});
export type ReceivablesOptions = z.infer<typeof zReceivablesOptions>;

export const zReceivablesBucket = z.object({
  key: zReceivablesBucketKey,
  label: z.string(),
  short: z.string(),
  amount: z.number(),
  pct: z.number(),
  documentos: z.number().int(),
});
export type ReceivablesBucket = z.infer<typeof zReceivablesBucket>;

export const zReceivablesTotals = z.object({
  cartera: z.number(),
  aFavor: z.number(),
  neto: z.number(),
  porVencer: z.number(),
  d1_30: z.number(),
  d31_60: z.number(),
  d61_90: z.number(),
  d91_120: z.number(),
  d121_150: z.number(),
  d150Desde2025: z.number(),
  d150Hasta2025: z.number(),
  vencido: z.number(),
  pctVencido: z.number(),
  clientes: z.number().int(),
  clientesConDeuda: z.number().int(),
  clientesVencidos: z.number().int(),
  documentos: z.number().int(),
  documentosVencidos: z.number().int(),
  notasCredito: z.number().int(),
  diasMaxVencido: z.number().int().nullable(),
  diasPromedioVencido: z.number().nullable(),
  ticketPromedio: z.number().nullable(),
  concentracionTop5Pct: z.number(),
  cobrado90: z.number(),
  // Cobranza de los últimos 12 meses. El % se pondera por monto y usa la
  // misma ventana móvil que `cobrado12m`.
  cobrado12m: z.number(),
  cobrado12mATiempo: z.number(),
  pctCobranzaATiempo: z.number().nullable(),
  pagos12m: z.number().int(),
  pagos12mATiempo: z.number().int(),
  clientesSinPago30: z.number().int(),
  montoSinPago30: z.number(),
  sinTasa: z.number().int(),
  sinVencimiento: z.number().int(),
  // Parte de la cartera que son notas de entrega sin facturar (`N/E`).
  notas: z.number(),
  notasDocumentos: z.number().int(),
});
export type ReceivablesTotals = z.infer<typeof zReceivablesTotals>;

export const zReceivablesClientRow = z.object({
  codigo: z.string(),
  nombre: z.string(),
  vendedor: z.string(),
  vendedorCodigo: z.string(),
  tipoCliente: z.string(),
  tipoClienteLabel: z.string(),
  zona: z.string(),
  zonaLabel: z.string(),
  segmento: z.string(),
  segmentoLabel: z.string(),
  limiteCredito: z.number().nullable(),
  plazoPago: z.number().int().nullable(),
  cartera: z.number(),
  aFavor: z.number(),
  neto: z.number(),
  porVencer: z.number(),
  d1_30: z.number(),
  d31_60: z.number(),
  d61_90: z.number(),
  d91_120: z.number(),
  d121_150: z.number(),
  d150Desde2025: z.number(),
  d150Hasta2025: z.number(),
  vencido: z.number(),
  pctVencido: z.number(),
  documentos: z.number().int(),
  vencidos: z.number().int(),
  notasCredito: z.number().int(),
  diasMaxVencido: z.number().int().nullable(),
  vencimientoMasAntiguo: z.string().nullable(),
  ultimaEmision: z.string().nullable(),
  ultimoPago: z.string().nullable(),
  diasSinPago: z.number().int().nullable(),
  cobrado90: z.number(),
  cobrado12m: z.number(),
  cobrado12mATiempo: z.number(),
  pctCobranzaATiempo: z.number().nullable(),
  excedeLimite: z.boolean(),
});
export type ReceivablesClientRow = z.infer<typeof zReceivablesClientRow>;

export const zReceivablesDocumentRow = z.object({
  clienteCodigo: z.string(),
  clienteNombre: z.string(),
  vendedor: z.string(),
  vendedorCodigo: z.string(),
  tipoDoc: z.string(),
  nroDoc: z.number().int(),
  nroRecibo: z.number().int().nullable().optional(),
  fechaEmision: z.string().nullable(),
  fechaVencimiento: z.string().nullable(),
  fechaCobro: z.string().nullable().optional(),
  diasVencimiento: z.number().int(),
  tramo: zReceivablesBucketKey.nullable(),
  saldo: z.number(),
  montoOriginal: z.number().nullable(),
  esCredito: z.boolean(),
  tipoCliente: z.string(),
  tipoClienteLabel: z.string(),
  zona: z.string(),
  segmento: z.string(),
});
export type ReceivablesDocumentRow = z.infer<typeof zReceivablesDocumentRow>;

export const zReceivablesRisk = z.object({
  topCliente: z
    .object({
      codigo: z.string(),
      nombre: z.string(),
      monto: z.number(),
      pct: z.number(),
    })
    .nullable(),
  top5Pct: z.number(),
  clientesMas90: z.number().int(),
  montoMas90: z.number(),
  clientesMas150: z.number().int(),
  montoMas150: z.number(),
  clientesSinPago30: z.number().int(),
  montoSinPago30: z.number(),
  clientesSobreLimite: z.number().int(),
  montoSobreLimite: z.number(),
});
export type ReceivablesRisk = z.infer<typeof zReceivablesRisk>;

export const zReceivablesQuality = z.object({
  sinTasa: z.number().int(),
  sinVencimiento: z.number().int(),
  truncado: z.boolean(),
  // Notas de entrega pendientes de facturar incluidas en la cartera.
  notasIncluidas: z.boolean(),
  notasDocumentos: z.number().int(),
  notasTruncadas: z.boolean(),
});
export type ReceivablesQuality = z.infer<typeof zReceivablesQuality>;

export const zReceivablesSource = z.enum(['profit', 'fixtures']);
export type ReceivablesSource = z.infer<typeof zReceivablesSource>;

export const zReceivablesResponse = z.object({
  asOf: z.string(),
  generatedAt: z.string(),
  moneda: zReceivablesCurrency,
  source: zReceivablesSource,
  filtros: zReceivablesFilters,
  totals: zReceivablesTotals,
  buckets: z.array(zReceivablesBucket),
  // Reparto de la cobranza de los últimos 12 meses por atraso al pagar.
  // `documentos` cuenta aplicaciones de pago, no documentos de cartera.
  // `null` cuando Profit no pudo leer los recibos.
  cobranzaBuckets: z.array(zReceivablesBucket).nullable(),
  risk: zReceivablesRisk,
  quality: zReceivablesQuality,
  clientes: z.array(zReceivablesClientRow),
  documentos: z.array(zReceivablesDocumentRow),
  opciones: zReceivablesOptions,
});
export type ReceivablesResponse = z.infer<typeof zReceivablesResponse>;

// ---------- Ficha 360 de clientes ----------
// Informe comercial por cliente. El volumen sale de las notas de entrega
// (`not_ent`/`reng_nde`) y el dinero de la facturación neta (`docum_cc`).
// La ventana se mide en meses móviles; con 24 o 36 se compara contra los 12
// anteriores y se detectan productos que el cliente dejó de comprar.
export const CUSTOMER_INSIGHT_MONTH_OPTIONS = [12, 24, 36] as const;
export type CustomerInsightMonthOption = (typeof CUSTOMER_INSIGHT_MONTH_OPTIONS)[number];

export const zCustomerInsightQuery = z.object({
  months: z.coerce
    .number()
    .int()
    .refine((value) => (CUSTOMER_INSIGHT_MONTH_OPTIONS as readonly number[]).includes(value), {
      message: 'La ventana debe ser 12, 24 o 36 meses',
    })
    .default(24),
  currency: zCustomerStatementCurrency.default('USD'),
});
export type CustomerInsightQuery = z.infer<typeof zCustomerInsightQuery>;

export const CUSTOMER_INSIGHT_PRODUCT_STATUSES = ['NUEVO', 'CRECIENDO', 'ESTABLE', 'CAYENDO', 'PERDIDO'] as const;
export const zCustomerInsightProductStatus = z.enum(CUSTOMER_INSIGHT_PRODUCT_STATUSES);
export type CustomerInsightProductStatus = z.infer<typeof zCustomerInsightProductStatus>;

export const CUSTOMER_INSIGHT_SEGMENTS = ['ACTIVO', 'EN_RIESGO', 'INACTIVO', 'SIN_DATOS'] as const;
export const zCustomerInsightSegment = z.enum(CUSTOMER_INSIGHT_SEGMENTS);
export type CustomerInsightSegment = z.infer<typeof zCustomerInsightSegment>;

export const CUSTOMER_INSIGHT_SEVERITIES = ['critical', 'warning', 'info', 'success'] as const;
export const zCustomerInsightSeverity = z.enum(CUSTOMER_INSIGHT_SEVERITIES);
export type CustomerInsightSeverity = z.infer<typeof zCustomerInsightSeverity>;

// Bloque de volumen de una ventana (actual o anteriores 12 meses).
export const zCustomerInsightWindow = z.object({
  sacks: z.number(),
  kg: z.number(),
  tonnes: z.number(),
  notes: z.number().int(),
  // Importe estimado del producto (reparto del facturado según toneladas).
  // null si no hay facturación disponible.
  billed: z.number().nullable(),
  lastSaleDate: z.string().nullable(),
});
export type CustomerInsightWindow = z.infer<typeof zCustomerInsightWindow>;

export const zCustomerInsightProduct = z.object({
  code: z.string(),
  description: z.string().nullable(),
  uom: z.string().nullable(),
  kgPerUom: z.number().nullable(),
  status: zCustomerInsightProductStatus,
  // Participación en el volumen actual (0–100).
  sharePct: z.number(),
  // Variación de toneladas contra los 12 meses anteriores (null si no hay base).
  deltaPct: z.number().nullable(),
  current: zCustomerInsightWindow,
  previous: zCustomerInsightWindow,
});
export type CustomerInsightProduct = z.infer<typeof zCustomerInsightProduct>;

export const zCustomerInsightMonth = z.object({
  // yyyy-MM
  month: z.string(),
  sacks: z.number(),
  kg: z.number(),
  tonnes: z.number(),
  notes: z.number().int(),
  billed: z.number().nullable(),
});
export type CustomerInsightMonth = z.infer<typeof zCustomerInsightMonth>;

export const zCustomerInsightYear = z.object({
  year: z.number().int(),
  sacks: z.number(),
  kg: z.number(),
  tonnes: z.number(),
  notes: z.number().int(),
  billed: z.number().nullable(),
  monthsWithSales: z.number().int(),
});
export type CustomerInsightYear = z.infer<typeof zCustomerInsightYear>;

export const zCustomerInsightTotals = z.object({
  sacks: z.number(),
  kg: z.number(),
  tonnes: z.number(),
  notes: z.number().int(),
  billed: z.number().nullable(),
  firstSaleDate: z.string().nullable(),
  lastSaleDate: z.string().nullable(),
  products: z.number().int(),
});
export type CustomerInsightTotals = z.infer<typeof zCustomerInsightTotals>;

export const zCustomerInsightCadence = z.object({
  avgDaysBetweenNotes: z.number().nullable(),
  daysSinceLastSale: z.number().int().nullable(),
  expectedNextDate: z.string().nullable(),
  purchasesPerMonth: z.number().nullable(),
  segment: zCustomerInsightSegment,
  // Total neto de la última nota de entrega (`not_ent.tot_neto`), en la
  // moneda del informe. null = sin notas legibles o sin tasa.
  lastSaleAmount: z.number().nullable(),
});
export type CustomerInsightCadence = z.infer<typeof zCustomerInsightCadence>;

export const zCustomerInsightAccount = z.object({
  // CxC de Profit (documentos facturados).
  saldo: z.number(),
  // Notas de entrega pendientes de facturar.
  saldoNotas: z.number(),
  // Cuenta real = saldo + saldoNotas.
  saldoTotal: z.number(),
  saldoVencido: z.number(),
  credito: z.number(),
  limiteCredito: z.number().nullable(),
  // Días de crédito pactados (`dbo.clientes.plaz_pag`). null = sin dato.
  plazoPago: z.number().int().nullable(),
  documentos: z.number().int(),
  vencidos: z.number().int(),
});
export type CustomerInsightAccount = z.infer<typeof zCustomerInsightAccount>;

// Comportamiento de pago del cliente (`dbo.cobros` + `dbo.reng_cob`).
// «Promedio semanal» = cobranza del año en curso ÷ semanas transcurridas.
export const zCustomerInsightPayments = z.object({
  ultimoPago: z.string().nullable(),
  diasSinPago: z.number().int().nullable(),
  // Cobranza del año en curso en la moneda del informe.
  cobradoAnio: z.number(),
  pagosAnio: z.number().int(),
  // Semanas transcurridas del año en curso (1..53).
  semanasAnio: z.number().int(),
  // null cuando no hay cobros registrados en el año.
  promedioSemanal: z.number().nullable(),
});
export type CustomerInsightPayments = z.infer<typeof zCustomerInsightPayments>;

// ---------- Cambios de fecha de entrega y reputación del cliente ----------
// Quién originó el cambio: la empresa (nosotros) o el cliente.
export const DELIVERY_CHANGE_CAUSES = ['COMPANY', 'CUSTOMER'] as const;
export const zDeliveryChangeCause = z.enum(DELIVERY_CHANGE_CAUSES);
export type DeliveryChangeCause = z.infer<typeof zDeliveryChangeCause>;

// Motivo del cambio. Solo aplica cuando la causa es el cliente:
//   FINANCIAL = pago/crédito; LOGISTIC = transporte/agenda/stock.
export const DELIVERY_CHANGE_REASONS = ['FINANCIAL', 'LOGISTIC'] as const;
export const zDeliveryChangeReason = z.enum(DELIVERY_CHANGE_REASONS);
export type DeliveryChangeReason = z.infer<typeof zDeliveryChangeReason>;

// Cuenta solo cambios REALES en Profit (`action = 'PROFIT_UPDATE'`), todo el
// histórico. Los cambios anteriores a la causa/motivo quedan «sin clasificar».
export const DELIVERY_CHANGE_REPUTATIONS = ['GOOD', 'FAIR', 'POOR', 'UNKNOWN'] as const;
export const zDeliveryChangeReputation = z.enum(DELIVERY_CHANGE_REPUTATIONS);
export type DeliveryChangeReputation = z.infer<typeof zDeliveryChangeReputation>;

export const zCustomerDeliveryChange = z.object({
  changedAt: z.string(),
  orderNumber: z.string(),
  previousDate: z.string().nullable(),
  newDate: z.string().nullable(),
  cause: zDeliveryChangeCause.nullable(),
  reason: zDeliveryChangeReason.nullable(),
  note: z.string().nullable(),
});
export type CustomerDeliveryChange = z.infer<typeof zCustomerDeliveryChange>;

export const zCustomerDeliveryChangeSummary = z.object({
  total: z.number().int(),
  // Pedidos distintos afectados (la entrega es del encabezado).
  orders: z.number().int(),
  byCompany: z.number().int(),
  byCustomer: z.number().int(),
  unclassified: z.number().int(),
  // Motivos del cliente. Los cambios de la empresa no llevan motivo.
  financial: z.number().int(),
  logistic: z.number().int(),
  // % de cambios clasificados que originó el cliente (null sin historial).
  customerSharePct: z.number().nullable(),
  reputation: zDeliveryChangeReputation,
  lastChangeAt: z.string().nullable(),
  recent: z.array(zCustomerDeliveryChange),
});
export type CustomerDeliveryChangeSummary = z.infer<typeof zCustomerDeliveryChangeSummary>;

export const zCustomerInsightOrders = z.object({
  activeCount: z.number().int(),
  pendingQty: z.number(),
  pendingKg: z.number(),
  nextDeliveryDate: z.string().nullable(),
});
export type CustomerInsightOrders = z.infer<typeof zCustomerInsightOrders>;

export const zCustomerInsightSimilar = z.object({
  code: z.string(),
  description: z.string().nullable(),
  uom: z.string().nullable(),
  kgPerUom: z.number().nullable(),
  adopters: z.number().int(),
  adoptersPct: z.number().nullable(),
  avgTonnes: z.number(),
  totalTonnes: z.number(),
});
export type CustomerInsightSimilar = z.infer<typeof zCustomerInsightSimilar>;

export const zCustomerInsightAlert = z.object({
  key: z.string(),
  severity: zCustomerInsightSeverity,
  title: z.string(),
  detail: z.string(),
  // Monto asociado (facturado estimado en riesgo / recuperable), si aplica.
  amount: z.number().nullable(),
});
export type CustomerInsightAlert = z.infer<typeof zCustomerInsightAlert>;

export const zCustomerInsightCustomer = z.object({
  code: z.string(),
  name: z.string(),
  customerType: z.string().nullable(),
  vendor: z.string().nullable(),
  isActive: z.boolean(),
});
export type CustomerInsightCustomer = z.infer<typeof zCustomerInsightCustomer>;

export const zCustomerInsightResponse = z.object({
  customer: zCustomerInsightCustomer,
  asOf: z.string(),
  currency: zCustomerStatementCurrency,
  months: z.number().int(),
  currentPeriod: z.object({ from: z.string(), to: z.string() }),
  previousPeriod: z.object({ from: z.string(), to: z.string() }).nullable(),
  totals: zCustomerInsightTotals,
  previousTotals: zCustomerInsightTotals.nullable(),
  trend: z.object({
    volumePct: z.number().nullable(),
    billingPct: z.number().nullable(),
    notesPct: z.number().nullable(),
  }),
  monthly: z.array(zCustomerInsightMonth),
  annual: z.array(zCustomerInsightYear),
  products: z.array(zCustomerInsightProduct),
  // Subconjunto de `products` con estado PERDIDO (ordenado por volumen perdido).
  lostProducts: z.array(zCustomerInsightProduct),
  similarProducts: z.array(zCustomerInsightSimilar),
  cadence: zCustomerInsightCadence,
  account: zCustomerInsightAccount.nullable(),
  payments: zCustomerInsightPayments,
  orders: zCustomerInsightOrders,
  // Historial de cambios de entrega del cliente (reputación de fechas).
  deliveryChanges: zCustomerDeliveryChangeSummary,
  alerts: z.array(zCustomerInsightAlert),
  available: z.boolean(),
  billingAvailable: z.boolean(),
  billingPartial: z.boolean(),
  // true si el $ por producto se repartió por toneladas (no es precio real).
  productBillingEstimated: z.boolean(),
  truncated: z.boolean(),
  source: z.enum(['profit', 'fixtures']),
});
export type CustomerInsightResponse = z.infer<typeof zCustomerInsightResponse>;

// ---------- Notas de entrega de un cliente (detalle de la ficha 360) ----------
// Cada nota trae la factura que la respalda (`invoices`, vacío = nota aún sin
// facturar) y el pedido que la originó. `number` es el nº de pedido que se ve
// en la pantalla Pedidos (la solicitud/cotización de Profit); `profitOrder` es
// el pedido interno de Profit cuando la nota pasó por esa tabla.
export const zCustomerNoteOrder = z.object({
  number: z.string(),
  profitOrder: z.string().nullable(),
});
export type CustomerNoteOrder = z.infer<typeof zCustomerNoteOrder>;

// Renglón de la nota: qué artículo se entregó y en qué cantidad.
export const zCustomerNoteItem = z.object({
  code: z.string(),
  description: z.string(),
  // Unidad de venta del artículo ('SAC', 'KG', …); vacía si Profit no la trae.
  unit: z.string(),
  qty: z.number(),
  kg: z.number(),
  tonnes: z.number(),
});
export type CustomerNoteItem = z.infer<typeof zCustomerNoteItem>;

export const zCustomerNote = z.object({
  number: z.string(),
  date: z.string().nullable(),
  // Vendedor que firmó la nota en Profit (`not_ent.co_ven`).
  vendor: z.string().nullable(),
  // Monto de la nota en la moneda solicitada; null si falta la tasa en USD.
  amount: z.number().nullable(),
  sacks: z.number(),
  kg: z.number(),
  tonnes: z.number(),
  lines: z.number().int(),
  // Facturas de Profit (`factura.fact_num`) que respaldan la nota. Vacío = la
  // nota de entrega todavía no se facturó («N/T» en la ficha).
  invoices: z.array(z.string()),
  orders: z.array(zCustomerNoteOrder),
  items: z.array(zCustomerNoteItem),
});
export type CustomerNote = z.infer<typeof zCustomerNote>;

export const zCustomerNotesResponse = z.object({
  code: z.string(),
  months: z.number().int(),
  currency: zCustomerStatementCurrency,
  asOf: z.string(),
  notes: z.array(zCustomerNote),
  // `available` = se pudo leer el volumen; `ordersAvailable` = se pudo leer el
  // pedido de origen; `itemsAvailable` = se pudo leer el detalle de renglones;
  // `invoicesAvailable` = se pudo resolver la factura de cada nota.
  // Sin facturas, pedidos o renglones la nota se muestra igual («N/T»).
  available: z.boolean(),
  ordersAvailable: z.boolean(),
  itemsAvailable: z.boolean(),
  invoicesAvailable: z.boolean(),
  source: z.enum(['profit', 'fixtures']),
});
export type CustomerNotesResponse = z.infer<typeof zCustomerNotesResponse>;

// ---------- Documento de nota de entrega de un pedido ----------
// Se usa en el panel de cierres y en la ficha del pedido para mostrar el
// documento que Profit generó. Los importes se normalizan a la moneda de
// presentación: si la nota está en US$ y hay tasa, se convierten desde Bs.
export const zDeliveryNoteLine = z.object({
  line: z.number().int(),
  productCode: z.string(),
  description: z.string(),
  warehouse: z.string().nullable(),
  unit: z.string().nullable(),
  quantity: z.number(),
  // Precio y neto en la moneda de presentación (USD o VES).
  price: z.number().nullable(),
  discountPct: z.number().nullable(),
  net: z.number().nullable(),
  kg: z.number().nullable(),
  // Nº de solicitud (`T`) o de pedido de Profit (`P`) que originó el renglón.
  origin: z.string().nullable(),
  originType: z.string().nullable(),
});
export type DeliveryNoteLine = z.infer<typeof zDeliveryNoteLine>;

export const zDeliveryNoteDocument = z.object({
  number: z.string(),
  date: z.string().nullable(),
  dueDate: z.string().nullable(),
  status: z.string().nullable(),
  annulled: z.boolean(),
  customerCode: z.string(),
  customerName: z.string(),
  customerRif: z.string().nullable(),
  customerAddress: z.string().nullable(),
  customerPhone: z.string().nullable(),
  vendor: z.string().nullable(),
  // 'USD' | 'VES' (o el texto crudo si Profit no informa una conocida).
  currency: z.string(),
  exchangeRate: z.number().nullable(),
  // true = los importes se convirtieron de Bs a US$ con `exchangeRate`.
  amountsConverted: z.boolean(),
  paymentTerms: z.string().nullable(),
  comments: z.string().nullable(),
  subtotal: z.number(),
  discount: z.number(),
  tax: z.number(),
  total: z.number(),
  // Total original en Bs cuando `amountsConverted` está activo.
  totalLocal: z.number().nullable(),
  lines: z.array(zDeliveryNoteLine),
  orders: z.array(z.string()),
  source: z.enum(['profit', 'fixtures']),
});
export type DeliveryNoteDocument = z.infer<typeof zDeliveryNoteDocument>;

export const zDeliveryNotesResponse = z.object({
  orderId: z.string(),
  orderNumber: z.string(),
  notes: z.array(zDeliveryNoteDocument),
  // false = no se pudo leer Profit; true con `notes: []` = no hay nota vinculada.
  available: z.boolean(),
  source: z.enum(['profit', 'fixtures']),
});
export type DeliveryNotesResponse = z.infer<typeof zDeliveryNotesResponse>;

export const ORDER_STATUSES = [
  'ABIERTO',
  'NOTA_ENTREGA',
  // Nota emitida con menos cantidad que el pedido: el pedido sale de la
  // cartera, pero se conserva la diferencia para auditoría.
  'NOTA_PARCIAL',
  'CERRADO',
  'CANCELADO',
  'DESCONOCIDO',
] as const;
export const zOrderStatus = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof zOrderStatus>;

// Estado de facturación separado del estado comercial: una nota de entrega
// no es una factura. `FACTURADO_ASUMIDO` es la regla de negocio del cierre
// automático; cuando llegue la factura real se reemplaza por `FACTURADO`.
export const ORDER_BILLING_STATUSES = ['PENDIENTE', 'FACTURADO_ASUMIDO', 'FACTURADO'] as const;
export const zOrderBillingStatus = z.enum(ORDER_BILLING_STATUSES);
export type OrderBillingStatus = z.infer<typeof zOrderBillingStatus>;

export const zOrderSummary = z.object({
  id: z.string(),
  externalNumber: z.string(),
  customerCode: z.string().nullable(),
  customerName: z.string().nullable(),
  // Vendedor de la solicitud y tipo de cliente (del reporte ampliado de Profit).
  // Si no llegan, son null y se muestran como "—" (nunca inventados).
  vendor: z.string().nullable(),
  customerType: z.string().nullable(),
  // Autorizado (cotiz_c.status === '1'). null = sin dato.
  authorized: z.boolean().nullable(),
  orderDate: z.string().nullable(),
  requestedDate: z.string().nullable(),
  status: zOrderStatus,
  linesCount: z.number().int(),
  // Suma de pendientes del pedido (puede ser negativa por sobre-compromiso).
  totalPendingQty: z.number(),
  // Kg del pedido. En la cartera viva es el pendiente; en un pedido cerrado
  // conserva los kg con los que se procesó (la línea no se borra al cerrar).
  totalKg: z.number().optional(),
  // Ciclo de vida local (cierre por nota de entrega / anulación).
  closedAt: z.string().nullable().optional(),
  closedReason: z.string().nullable().optional(),
  billingStatus: zOrderBillingStatus.optional(),
  notaEntregaRefs: z.array(z.string()).optional(),
  // Motivo de revisión cuando la reconciliación no cierra el pedido.
  reviewReason: z.string().nullable().optional(),
});
export type OrderSummary = z.infer<typeof zOrderSummary>;

export const zOrderLine = z.object({
  lineNumber: z.number().int(),
  productCode: z.string(),
  description: z.string().nullable(),
  uom: z.string().nullable(),
  // Cantidad solicitada original (reng_cac.total_art). null = sin dato.
  quantity: z.number().nullable(),
  pendingQty: z.number(),
  pendingKg: z.number().nullable(),
  // Fecha tentativa local (capa Nexo). null = usar requestedDate.
  tentativeDate: z.string().nullable(),
  // Almacén que surte el renglón (reng_cac.co_alma, p. ej. "6804").
  warehouseCode: z.string().nullable(),
  // Existencias del artículo por almacén (última fotografía de inventario).
  stock03: z.number().nullable(),
  stock9999: z.number().nullable(),
  stock68: z.number().nullable(),
});
export type OrderLine = z.infer<typeof zOrderLine>;

export const zOrderDetail = z.object({
  order: zOrderSummary,
  lines: z.array(zOrderLine),
});
export type OrderDetail = z.infer<typeof zOrderDetail>;

// Lista paginada de pedidos + resumen agregado de TODO el conjunto filtrado.
export const zOrderListResponse = z.object({
  items: z.array(zOrderSummary),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  summary: z.object({
    totalPendingQty: z.number(),
    // Kg del conjunto filtrado (pendientes en la cartera; procesados en el historial).
    totalKg: z.number().optional(),
    linesTotal: z.number().int(),
    openCount: z.number().int(),
  }),
});
export type OrderListResponse = z.infer<typeof zOrderListResponse>;

export const zOrderQuery = zPaginationQuery.extend({
  q: z.string().trim().max(100).optional(),
  customerCode: z.string().trim().max(20).optional(),
  status: zOrderStatus.optional(),
  // Estado de facturación local (PENDIENTE / FACTURADO_ASUMIDO / FACTURADO).
  billingStatus: zOrderBillingStatus.optional(),
  // Por defecto solo se ve la cartera viva (isActive=true). El historial de
  // cierres se consulta con includeClosed=true.
  includeClosed: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((value) => value === true || value === 'true')
    .optional(),
  // Filtros del reporte ampliado.
  customerType: z.string().trim().max(60).optional(),
  vendor: z.string().trim().max(100).optional(),
  authorized: z.enum(['SI', 'NO']).optional(),
  // Fecha de emisión (inclusive) en formato ISO 'yyyy-MM-dd'.
  emisionDesde: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Debe ser yyyy-MM-dd')
    .optional(),
  emisionHasta: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Debe ser yyyy-MM-dd')
    .optional(),
  // Fecha de entrega (inclusive) en formato ISO 'yyyy-MM-dd'.
  // En /orders/grouped se compara contra la fecha efectiva:
  // tentativa local si existe, original de Profit si no.
  entregaDesde: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Debe ser yyyy-MM-dd')
    .optional(),
  entregaHasta: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Debe ser yyyy-MM-dd')
    .optional(),
});
export type OrderQuery = z.infer<typeof zOrderQuery>;

// ---------- Pedidos agrupados (por cliente o por producto) ----------
export const ORDER_GROUP_BY = ['cliente', 'producto'] as const;
export const zOrderGroupBy = z.enum(ORDER_GROUP_BY);
export type OrderGroupBy = z.infer<typeof zOrderGroupBy>;

export const zOrderGroupQuery = zOrderQuery.omit({ page: true, pageSize: true }).extend({
  by: zOrderGroupBy.default('cliente'),
});
export type OrderGroupQuery = z.infer<typeof zOrderGroupQuery>;

export const zOrderGroupLine = z.object({
  orderId: z.string(),
  orderNumber: z.string(),
  customerCode: z.string().nullable(),
  customerName: z.string().nullable(),
  // Fecha de emisión del pedido en Profit (día en que se creó).
  orderDate: z.string().nullable(),
  requestedDate: z.string().nullable(),
  // Fecha tentativa local (capa Nexo). null = usar requestedDate.
  tentativeDate: z.string().nullable(),
  authorized: z.boolean().nullable(),
  productCode: z.string(),
  description: z.string().nullable(),
  uom: z.string().nullable(),
  quantity: z.number().nullable(),
  pendingQty: z.number(),
  // Lo que este sistema todavía puede planificar. Se recorta cuando un despacho
  // ya cerrado dejó un saldo sin cargar (parcial): Profit sigue mostrando el
  // pendiente completo, pero solo el saldo puede volver a despacharse.
  plannableQty: z.number(),
  pendingKg: z.number().nullable(),
  warehouseCode: z.string().nullable(),
  stock03: z.number().nullable(),
  stock9999: z.number().nullable(),
  stock68: z.number().nullable(),
  // Despacho ABIERTO donde sigue vivo este renglón (null = libre). Bloquea
  // volver a enviarlo y, si la carga ya inició, también el cambio de fecha.
  dispatchSheetNumber: z.string().nullable(),
  dispatchStarted: z.boolean(),
});
export type OrderGroupLine = z.infer<typeof zOrderGroupLine>;

export const zOrderGroup = z.object({
  key: z.string(),
  code: z.string().nullable(),
  label: z.string(),
  ordersCount: z.number().int(),
  linesCount: z.number().int(),
  totalPendingQty: z.number(),
  totalPendingKg: z.number(),
  // Nº de productos distintos (agrupando por cliente) o de clientes distintos
  // (agrupando por producto).
  itemsCount: z.number().int(),
  lines: z.array(zOrderGroupLine),
});
export type OrderGroup = z.infer<typeof zOrderGroup>;

export const zOrderGroupedResponse = z.object({
  by: zOrderGroupBy,
  groups: z.array(zOrderGroup),
  totalPendingQty: z.number(),
  totalPendingKg: z.number(),
});
export type OrderGroupedResponse = z.infer<typeof zOrderGroupedResponse>;

// ============================================================
// Analítica comercial de Pedidos (pestaña «Ventas»).
//
// · Volumen y facturación: ventas reales de Profit (notas de entrega y CxC).
// · Procesados: pedidos cerrados de la capa local (ciclo de vida).
// · Pendientes: cartera viva (isActive=true).
//
// La comparación siempre es contra el MISMO tramo del año anterior para no
// comparar un mes en curso contra un mes completo.
// ============================================================

export const SALES_ANALYTICS_CURRENCIES = ['USD', 'VES'] as const;
export const zSalesAnalyticsCurrency = z.enum(SALES_ANALYTICS_CURRENCIES);
export type SalesAnalyticsCurrency = z.infer<typeof zSalesAnalyticsCurrency>;

export const zSalesAnalyticsQuery = z.object({
  // Año de foco. Por defecto, el año en curso.
  year: z.coerce.number().int().min(2020).max(2100).optional(),
  currency: zSalesAnalyticsCurrency.default('USD'),
  vendor: z.string().trim().max(100).optional(),
  customerType: z.string().trim().max(60).optional(),
});
export type SalesAnalyticsQuery = z.infer<typeof zSalesAnalyticsQuery>;

export const SALES_ANALYTICS_SORTS = [
  'kg_desc',
  'kg_asc',
  'yoy_desc',
  'yoy_asc',
  'pending_desc',
  'recent_desc',
  'name_asc',
] as const;
export const zSalesAnalyticsSort = z.enum(SALES_ANALYTICS_SORTS);
export type SalesAnalyticsSort = z.infer<typeof zSalesAnalyticsSort>;

export const zSalesAnalyticsCustomersQuery = zSalesAnalyticsQuery.extend({
  q: z.string().trim().max(100).optional(),
  sort: zSalesAnalyticsSort.default('kg_desc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(25),
  // Cruce CxC: devuelve solo estos códigos de cliente (separados por coma).
  // El frontend pide los deudores de la cartera para no traer la fuerza de
  // ventas completa. Se limita a 200 códigos por consulta.
  codes: z.string().trim().max(4000).optional(),
});
export type SalesAnalyticsCustomersQuery = z.infer<typeof zSalesAnalyticsCustomersQuery>;

export const zSalesAnalyticsMonth = z.object({
  month: z.string(),
  label: z.string(),
  kg: z.number(),
  sacks: z.number(),
  notes: z.number().int(),
  customers: z.number().int(),
  billed: z.number().nullable(),
  prevYearKg: z.number().nullable(),
  prevYearBilled: z.number().nullable(),
  yoyPct: z.number().nullable(),
  // Mes en curso: la barra se dibuja punteada y no se compara contra un mes
  // completo del año anterior.
  isPartial: z.boolean(),
  isCurrent: z.boolean(),
});
export type SalesAnalyticsMonth = z.infer<typeof zSalesAnalyticsMonth>;

export const zSalesAnalyticsYear = z.object({
  year: z.number().int(),
  label: z.string(),
  kg: z.number(),
  sacks: z.number(),
  notes: z.number().int(),
  billed: z.number().nullable(),
  ytd: z.boolean(),
  yoyPct: z.number().nullable(),
});
export type SalesAnalyticsYear = z.infer<typeof zSalesAnalyticsYear>;

export const zSalesAnalyticsTotals = z.object({
  kg: z.number(),
  sacks: z.number(),
  notes: z.number().int(),
  customers: z.number().int(),
  billed: z.number().nullable(),
  avgKgPerNote: z.number().nullable(),
  avgBilledPerNote: z.number().nullable(),
  lastSaleDate: z.string().nullable(),
  newCustomers: z.number().int(),
  lostCustomers: z.number().int(),
  atRiskCustomers: z.number().int(),
});
export type SalesAnalyticsTotals = z.infer<typeof zSalesAnalyticsTotals>;

export const zSalesAnalyticsComparison = z.object({
  ytdKg: z.number(),
  prevYtdKg: z.number(),
  ytdPct: z.number().nullable(),
  ytdBilled: z.number().nullable(),
  prevYtdBilled: z.number().nullable(),
  ytdBilledPct: z.number().nullable(),
  monthKg: z.number(),
  prevMonthKg: z.number(),
  momPct: z.number().nullable(),
  sameMonthPrevYearKg: z.number(),
  sameMonthYoyPct: z.number().nullable(),
  monthLabel: z.string(),
  prevMonthLabel: z.string(),
  elapsedDays: z.number().int(),
  projectedKg: z.number().nullable(),
});
export type SalesAnalyticsComparison = z.infer<typeof zSalesAnalyticsComparison>;

export const zSalesAnalyticsStatusBucket = z.object({
  orders: z.number().int(),
  kg: z.number(),
});
export type SalesAnalyticsStatusBucket = z.infer<typeof zSalesAnalyticsStatusBucket>;

export const zSalesAnalyticsPending = z.object({
  orders: z.number().int(),
  customers: z.number().int(),
  kg: z.number(),
  nextDeliveryDate: z.string().nullable(),
  avgMonthlyKg: z.number().nullable(),
  monthsOfCover: z.number().nullable(),
});
export type SalesAnalyticsPending = z.infer<typeof zSalesAnalyticsPending>;

export const zSalesAnalyticsCustomer = z.object({
  code: z.string(),
  name: z.string(),
  vendor: z.string().nullable(),
  customerType: z.string().nullable(),
  kg: z.number(),
  sacks: z.number(),
  notes: z.number().int(),
  billed: z.number().nullable(),
  lastSaleDate: z.string().nullable(),
  prevYearKg: z.number(),
  yoyPct: z.number().nullable(),
  pendingKg: z.number(),
  pendingOrders: z.number().int(),
  status: z.enum(['ACTIVO', 'NUEVO', 'PERDIDO', 'EN_RIESGO']),
});
export type SalesAnalyticsCustomer = z.infer<typeof zSalesAnalyticsCustomer>;

export const zSalesAnalyticsTopCustomer = zSalesAnalyticsCustomer.extend({
  sharePct: z.number().nullable(),
});
export type SalesAnalyticsTopCustomer = z.infer<typeof zSalesAnalyticsTopCustomer>;

export const zSalesAnalyticsProduct = z.object({
  code: z.string(),
  description: z.string().nullable(),
  kg: z.number(),
  sacks: z.number(),
  notes: z.number().int(),
  sharePct: z.number().nullable(),
  prevYearKg: z.number(),
  yoyPct: z.number().nullable(),
});
export type SalesAnalyticsProduct = z.infer<typeof zSalesAnalyticsProduct>;

export const zSalesAnalyticsVendor = z.object({
  name: z.string(),
  kg: z.number(),
  sacks: z.number(),
  notes: z.number().int(),
  customers: z.number().int(),
  billed: z.number().nullable(),
  sharePct: z.number().nullable(),
  prevYearKg: z.number(),
  yoyPct: z.number().nullable(),
});
export type SalesAnalyticsVendor = z.infer<typeof zSalesAnalyticsVendor>;

export const zSalesAnalyticsAlert = z.object({
  kind: z.enum(['DROP', 'NEW', 'LOST', 'CONCENTRATION', 'PENDING']),
  title: z.string(),
  detail: z.string(),
  customerCode: z.string().nullable(),
  customerName: z.string().nullable(),
  severity: z.enum(['info', 'warning', 'danger']),
});
export type SalesAnalyticsAlert = z.infer<typeof zSalesAnalyticsAlert>;

export const zSalesAnalyticsResponse = z.object({
  asOf: z.string(),
  year: z.number().int(),
  currency: zSalesAnalyticsCurrency,
  period: z.object({
    from: z.string(),
    to: z.string(),
    label: z.string(),
  }),
  // false = Profit no respondió: los ceros no son ventas, son ausencia de dato.
  available: z.boolean(),
  billingAvailable: z.boolean(),
  source: z.enum(['profit', 'fixtures']),
  totals: zSalesAnalyticsTotals,
  comparison: zSalesAnalyticsComparison,
  monthly: z.array(zSalesAnalyticsMonth),
  annual: z.array(zSalesAnalyticsYear),
  statusMix: z.object({
    open: zSalesAnalyticsStatusBucket,
    closed: zSalesAnalyticsStatusBucket,
    canceled: zSalesAnalyticsStatusBucket,
  }),
  pending: zSalesAnalyticsPending,
  topCustomers: z.array(zSalesAnalyticsTopCustomer),
  topProducts: z.array(zSalesAnalyticsProduct),
  vendors: z.array(zSalesAnalyticsVendor),
  alerts: z.array(zSalesAnalyticsAlert),
  dataNotes: z.array(z.string()),
});
export type SalesAnalyticsResponse = z.infer<typeof zSalesAnalyticsResponse>;

export const zSalesAnalyticsCustomersResponse = z.object({
  items: z.array(zSalesAnalyticsCustomer),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  available: z.boolean(),
  asOf: z.string(),
});
export type SalesAnalyticsCustomersResponse = z.infer<typeof zSalesAnalyticsCustomersResponse>;

// ---------- Fecha tentativa local (capa Nexo, nunca Profit) ----------
// Un renglón = pedido + artículo. La selección del plan envía varios ítems.
export const zDeliveryDateItem = z.object({
  orderNumber: z.string().trim().min(1).max(20),
  productCode: z.string().trim().min(1).max(40),
});
export type DeliveryDateItem = z.infer<typeof zDeliveryDateItem>;

export const zDeliveryDateSetInput = z.object({
  items: z.array(zDeliveryDateItem).min(1).max(500),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Debe ser yyyy-MM-dd'),
  note: z.string().trim().max(240).optional(),
});
export type DeliveryDateSetInput = z.infer<typeof zDeliveryDateSetInput>;

export const zDeliveryDateRestoreInput = z.object({
  items: z.array(zDeliveryDateItem).min(1).max(500),
  note: z.string().trim().max(240).optional(),
});
export type DeliveryDateRestoreInput = z.infer<typeof zDeliveryDateRestoreInput>;

export const zDeliveryDateApplyResponse = z.object({
  updated: z.number().int(),
  restored: z.number().int(),
  unchanged: z.number().int(),
});
export type DeliveryDateApplyResponse = z.infer<typeof zDeliveryDateApplyResponse>;

// ---------- Entrega real en Profit (dbo.cotiz_c.fec_venc) ----------
// La fecha vive en el ENCABEZADO del pedido: editar un renglón mueve todo el
// pedido. El API deduplica por `orderNumber` antes de escribir.
// (`zDeliveryChangeCause` / `zDeliveryChangeReason` viven arriba, junto a la
// Ficha 360, porque la reputación del cliente también los usa.)
export const zProfitDeliveryDateSetInput = z
  .object({
    items: z.array(zDeliveryDateItem).min(1).max(500),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Debe ser yyyy-MM-dd'),
    cause: zDeliveryChangeCause,
    note: z.string().trim().max(240).optional(),
    // Obligatorio solo para CUSTOMER (lo valida el refine de abajo).
    reason: zDeliveryChangeReason.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.cause === 'CUSTOMER' && !value.reason) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason'],
        message: 'Indica el motivo del cliente: financiero o logístico.',
      });
    }
    if (value.cause === 'COMPANY' && value.reason) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason'],
        message: 'Cuando el cambio lo origina la empresa no se indica motivo.',
      });
    }
  });
export type ProfitDeliveryDateSetInput = z.infer<typeof zProfitDeliveryDateSetInput>;

export const PROFIT_DELIVERY_DATE_STATUSES = ['APPLIED', 'UNCHANGED', 'SKIPPED', 'FAILED'] as const;
export const zProfitDeliveryDateStatus = z.enum(PROFIT_DELIVERY_DATE_STATUSES);
export type ProfitDeliveryDateStatus = z.infer<typeof zProfitDeliveryDateStatus>;

export const zProfitDeliveryDateOrderResult = z.object({
  orderNumber: z.string(),
  previousDate: z.string().nullable(),
  newDate: z.string().nullable(),
  status: zProfitDeliveryDateStatus,
  // Motivo cuando el pedido no se pudo mover (cerrado, sin permisos en Profit…).
  message: z.string().nullable(),
});
export type ProfitDeliveryDateOrderResult = z.infer<typeof zProfitDeliveryDateOrderResult>;

export const zProfitDeliveryDateApplyResponse = z.object({
  // true = se calculó el cambio pero no se escribió en Profit.
  dryRun: z.boolean(),
  applied: z.number().int(),
  unchanged: z.number().int(),
  skipped: z.number().int(),
  failed: z.number().int(),
  orders: z.array(zProfitDeliveryDateOrderResult),
});
export type ProfitDeliveryDateApplyResponse = z.infer<typeof zProfitDeliveryDateApplyResponse>;

// ============================================================
// ============================================================
// Ciclo de vida del pedido (cierre por nota de entrega).
//
// El sync trae cotizaciones pendientes. Cuando Profit emite una nota de
// entrega real (`not_ent` + `reng_nde`) que cubre el pedido, este sale de la
// cartera. `cotiz_c.status = '2'` por sí solo NO prueba el despacho: puede ser
// una solicitud procesada sin nota (se clasifica como SIN_NOTA). Si la nota
// cubre solo parte de las cantidades, el pedido se cierra como NOTA_PARCIAL.
// Es una capa LOCAL: nunca se escribe en Profit.
// ============================================================
export const ORDER_CLOSE_REASONS = [
  'NOTA_ENTREGA',
  // La nota existe pero no cubre todas las líneas/cantidades del pedido.
  'NOTA_PARCIAL',
  // Profit marcó la solicitud como procesada pero no hay ninguna nota.
  'SIN_NOTA',
  'CANCELADO',
  'SIN_PENDIENTE',
  'MANUAL',
  'FUERA_DE_VISTA',
  'REAPERTURA',
] as const;
export const zOrderCloseReason = z.enum(ORDER_CLOSE_REASONS);
export type OrderCloseReason = z.infer<typeof zOrderCloseReason>;

export const zOrderLifecycleEvent = z.object({
  id: z.string(),
  orderId: z.string().nullable(),
  orderNumber: z.string(),
  customerCode: z.string().nullable(),
  customerName: z.string().nullable(),
  fromStatus: z.string(),
  toStatus: z.string(),
  reason: zOrderCloseReason,
  source: z.string(),
  // JSON parseado con la evidencia de Profit (status, anulada, pendiente…).
  evidence: z.record(z.string(), z.unknown()).nullable(),
  actorId: z.string().nullable(),
  actorCode: z.string().nullable(),
  actorName: z.string().nullable(),
  detectedAt: z.string(),
});
export type OrderLifecycleEvent = z.infer<typeof zOrderLifecycleEvent>;

export const zOrderReconciliationRun = z.object({
  id: z.string(),
  status: z.enum(['EN_CURSO', 'EXITOSA', 'PARCIAL', 'ERROR']),
  dryRun: z.boolean(),
  trigger: z.string(),
  startedAt: z.string(),
  finishedAt: z.string().nullable(),
  checked: z.number().int(),
  closed: z.number().int(),
  canceled: z.number().int(),
  review: z.number().int(),
  errorsCount: z.number().int(),
  errorDetail: z.string().nullable(),
});
export type OrderReconciliationRun = z.infer<typeof zOrderReconciliationRun>;

export const zOrderLifecycleStatus = z.object({
  lastRun: zOrderReconciliationRun.nullable(),
  // Cierres/anulaciones recientes (máximo 50).
  recent: z.array(zOrderLifecycleEvent),
  // Pedidos que desaparecieron o tienen datos inconsistentes y necesitan
  // revisión humana. No se cierran solos.
  review: z.array(zOrderSummary),
  // Totales de la cartera viva vs cerrada (para el panel).
  closedToday: z.number().int(),
  // Cierres de hoy con nota parcial (se muestran aparte de las completas).
  partialToday: z.number().int(),
  pendingReview: z.number().int(),
});
export type OrderLifecycleStatus = z.infer<typeof zOrderLifecycleStatus>;

export const zOrderReconcileInput = z.object({
  // Si se omite, usa ORDER_RECONCILE_DRY_RUN del servidor.
  dryRun: z.boolean().optional(),
  // Revalida también los pedidos ya cerrados (nota completa o parcial) para
  // corregir clasificaciones históricas. No reabre pedidos.
  includeClosed: z.boolean().optional(),
  // Salta el freno de cierre masivo. Solo un humano, después de revisar la
  // evidencia, debe usar esto.
  force: z.boolean().optional(),
  // Opcional: limitar a pedidos concretos (pruebas o corrección puntual).
  orderNumbers: z.array(z.string().trim().min(1).max(40)).max(2000).optional(),
});
export type OrderReconcileInput = z.infer<typeof zOrderReconcileInput>;

export const zOrderReopenInput = z.object({
  reason: z.string().trim().min(4, 'Explica por qué se reabre').max(240),
});
export type OrderReopenInput = z.infer<typeof zOrderReopenInput>;

export const zOrderLifecycleQuery = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type OrderLifecycleQuery = z.infer<typeof zOrderLifecycleQuery>;

// Simulador de despacho: escenarios guardados (Fase 6).
//
// La simulación vive en el navegador hasta que el usuario la guarda. Aquí
// viaja como RECETA (qué se marcó y con qué filtros/modo) + FOTO (totales y
// cantidades del momento). Nunca escribe en Profit.
//
// Las simulaciones son un objeto de vida corta: se borran solas a las 72 h
// sin uso. La hoja de despacho ya copió nombre, foto y receta, así que el
// almacén no pierde nada al eliminarlas.
// ============================================================
export const MAX_SCENARIOS = 25;
/** Horas que vive una simulación guardada sin volver a usarse. */
export const SCENARIO_RETENTION_HOURS = 72;
export const MAX_SCENARIO_LINES = 5000;
// TTL del lock de edición del plan global (el cliente renueva por heartbeat).
export const SCENARIO_LOCK_SECONDS = 120;

export const DISPATCH_MODES = ['disponible', 'total'] as const;
export const zDispatchMode = z.enum(DISPATCH_MODES);
export type DispatchMode = z.infer<typeof zDispatchMode>;

export const DISPATCH_SORTS = ['prioridad', 'cobertura'] as const;
export const zDispatchSort = z.enum(DISPATCH_SORTS);
export type DispatchSort = z.infer<typeof zDispatchSort>;

export const SCENARIO_KINDS = ['DRAFT', 'SAVED'] as const;
export const zScenarioKind = z.enum(SCENARIO_KINDS);
export type ScenarioKind = z.infer<typeof zScenarioKind>;

// Filtros de la cartera que forman parte de la receta. Sin ellos la
// repartición de stock cambia y el escenario no se reproduce.
const zScenarioDate = z
  .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Debe ser yyyy-MM-dd'), z.literal('')])
  .default('');

export const zScenarioFilters = z.object({
  q: z.string().trim().max(100).default(''),
  status: z.union([zOrderStatus, z.literal('')]).default(''),
  customerType: z.string().trim().max(60).default(''),
  vendor: z.string().trim().max(100).default(''),
  authorized: z.union([z.enum(['SI', 'NO']), z.literal('')]).default(''),
  customerCode: z.string().trim().max(20).default(''),
  emisionDesde: zScenarioDate,
  emisionHasta: zScenarioDate,
  entregaDesde: zScenarioDate,
  entregaHasta: zScenarioDate,
});
export type ScenarioFilters = z.infer<typeof zScenarioFilters>;

// Renglón identificado por pedido + artículo (misma convención que la fecha
// tentativa). Sobrevive a la sincronización y es legible en la base.
// `selectedBy*` y `selectedAt` solo existen en el plan vivo del equipo: quien
// marca primero reserva el renglón y el resto lo ve tomado. En una foto
// guardada se conservan como referencia histórica.
export const zScenarioLineRef = z.object({
  orderNumber: z.string().trim().min(1).max(40),
  productCode: z.string().trim().min(1).max(60),
  selectedById: z.string().nullable().optional(),
  selectedByName: z.string().nullable().optional(),
  selectedAt: z.string().nullable().optional(),
});
export type ScenarioLineRef = z.infer<typeof zScenarioLineRef>;

export const zScenarioRecipe = z.object({
  by: zOrderGroupBy,
  mode: zDispatchMode,
  sort: zDispatchSort,
  filters: zScenarioFilters,
});
export type ScenarioRecipe = z.infer<typeof zScenarioRecipe>;

export const zScenarioTotals = z.object({
  lines: z.number().int().min(0),
  sacks: z.number(),
  pendingQty: z.number(),
  pendingKg: z.number(),
  assignedQty: z.number(),
  assignedKg: z.number(),
  missingQty: z.number(),
  missingKg: z.number(),
  // 0..1 (kg asignados / kg de la demanda simulada).
  coverage: z.number(),
});
export type ScenarioTotals = z.infer<typeof zScenarioTotals>;

// Foto por renglón: permite el diff «esto cambió» sin recalcular a ciegas.
export const zScenarioSnapshotLine = zScenarioLineRef.extend({
  customerCode: z.string().nullable(),
  customerName: z.string().nullable(),
  description: z.string().nullable(),
  uom: z.string().nullable(),
  pendingQty: z.number(),
  pendingKg: z.number().nullable(),
  assignedQty: z.number(),
  assignedKg: z.number(),
  missingQty: z.number(),
  missingKg: z.number(),
  stockTotal: z.number(),
  effectiveDate: z.string().nullable(),
  priority: z.number().int(),
  // Comentario del planificador para el almacén (por pedido/artículo).
  comment: z.string().trim().max(240).nullable().default(null),
});
export type ScenarioSnapshotLine = z.infer<typeof zScenarioSnapshotLine>;

// ---------- Plan de carga del camión ----------
// El planificador define los espacios del vehículo y ubica exactamente un
// pedido en cada uno (sin reparto automático). Los `segments` son posicionales:
// el índice del arreglo es el espacio físico dentro del tráiler. `orderNumbers`
// es la fuente de verdad; `label`, `kg` y `sacks` se derivan de los renglones.
// `grouping` quedó como campo legado de los planes anteriores y ya no se usa.
// Es una guía visual, no escribe en Profit.
export const LOAD_PLAN_GROUPINGS = ['cliente', 'pedido'] as const;
export const zLoadPlanGrouping = z.enum(LOAD_PLAN_GROUPINGS);
export type LoadPlanGrouping = z.infer<typeof zLoadPlanGrouping>;

// Tope técnico del contrato (compatibilidad con planes históricos). La UI
// limita la edición a 6 espacios.
export const MAX_LOAD_PLAN_SEGMENTS = 24;

export const zLoadPlanSegment = z.object({
  id: z.string().trim().min(1).max(40),
  // Etiqueta visible: nombre del cliente o número de pedido.
  label: z.string().trim().min(1).max(80),
  customerCode: z.string().trim().max(40).nullable().default(null),
  orderNumbers: z.array(z.string().trim().max(40)).max(200).default([]),
  kg: z.number().min(0),
  sacks: z.number().min(0).default(0),
  // Color del bloque (hex). Si falta, se usa la paleta del componente.
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
});
export type LoadPlanSegment = z.infer<typeof zLoadPlanSegment>;

export const zLoadPlan = z.object({
  grouping: zLoadPlanGrouping.default('cliente'),
  segments: z.array(zLoadPlanSegment).max(MAX_LOAD_PLAN_SEGMENTS).default([]),
  note: z.string().trim().max(240).optional(),
});
export type LoadPlan = z.infer<typeof zLoadPlan>;

export const zScenarioSnapshot = z.object({
  // ISO del momento en que se tomó la foto.
  takenAt: z.string(),
  // Renglones totales de la cartera (con los filtros de la receta).
  carteraLines: z.number().int().min(0).default(0),
  totals: zScenarioTotals,
  lines: z.array(zScenarioSnapshotLine).max(MAX_SCENARIO_LINES),
});
export type ScenarioSnapshot = z.infer<typeof zScenarioSnapshot>;

export const zScenarioPayload = z.object({
  recipe: zScenarioRecipe,
  selected: z.array(zScenarioLineRef).max(MAX_SCENARIO_LINES),
  // null en el borrador: siempre se recalcula en vivo.
  snapshot: zScenarioSnapshot.nullable(),
  // Guía visual de carga del camión. Opcional para payloads históricos.
  loadPlan: zLoadPlan.nullable().default(null),
  // Comentarios del planificador por renglón (clave «pedido#artículo»).
  // Viajan al almacén y se conservan en el plan vivo.
  comments: z.record(z.string(), z.string().trim().max(240)).default({}),
});
export type ScenarioPayload = z.infer<typeof zScenarioPayload>;

// Lock del plan global: solo el titular autoguarda. `token` se devuelve
// únicamente a quien lo posee (el cliente lo reenvía en cada guardado).
export const zScenarioLock = z.object({
  holderId: z.string().nullable(),
  holderName: z.string().nullable(),
  until: z.string().nullable(),
  isMine: z.boolean().default(false),
  token: z.string().nullable().default(null),
});
export type ScenarioLock = z.infer<typeof zScenarioLock>;

// Borrador: solo receta + renglones (sin foto) para no escribir de más.
export const zScenarioDraftInput = z.object({
  recipe: zScenarioRecipe,
  selected: z.array(zScenarioLineRef).max(MAX_SCENARIO_LINES),
  loadPlan: zLoadPlan.nullable().optional(),
  comments: z.record(z.string(), z.string().trim().max(240)).optional(),
  // Versionado optimista y lock del plan global.
  version: z.number().int().min(1).optional(),
  lockToken: z.string().trim().max(120).optional(),
});
export type ScenarioDraftInput = z.infer<typeof zScenarioDraftInput>;

export const zScenarioSaveInput = zScenarioDraftInput.extend({
  name: z.string().trim().min(1, 'Ponle un nombre').max(80),
  snapshot: zScenarioSnapshot,
});
export type ScenarioSaveInput = z.infer<typeof zScenarioSaveInput>;

// Envío de una simulación guardada al almacén. El título nace del nombre del
// escenario si no se envía uno; el destino vacío = bandeja compartida.
export const zScenarioSendDispatchInput = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  instructions: z.string().trim().max(500).optional(),
  assignedToId: z.string().min(1).nullable().optional(),
});
export type ScenarioSendDispatchInput = z.infer<typeof zScenarioSendDispatchInput>;

export const zScenarioUpdateInput = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    payload: zScenarioPayload.optional(),
    // Versión leída por el cliente (versionado optimista).
    version: z.number().int().min(1).optional(),
  })
  .refine((value) => value.name !== undefined || value.payload !== undefined, {
    message: 'No hay cambios que guardar',
  });
export type ScenarioUpdateInput = z.infer<typeof zScenarioUpdateInput>;

export const zScenarioRestoreInput = z.object({
  restored: z.number().int().min(0).default(0),
  missing: z.number().int().min(0).default(0),
  // Diff calculado por el cliente antes de confirmar (opcional: un cliente
  // viejo sigue funcionando y el historial queda con ceros).
  pendingChanges: z.number().int().min(0).default(0),
  stockChanges: z.number().int().min(0).default(0),
  dateChanges: z.number().int().min(0).default(0),
  carteraBefore: z.number().int().min(0).default(0),
  carteraAfter: z.number().int().min(0).default(0),
  beforeKg: z.number().min(0).default(0),
  afterKg: z.number().min(0).default(0),
  beforeCoverage: z.number().min(0).max(1).default(0),
  afterCoverage: z.number().min(0).max(1).default(0),
});
export type ScenarioRestoreInput = z.infer<typeof zScenarioRestoreInput>;

// Una restauración del historial visible de un escenario.
export const zScenarioRestoreLog = z.object({
  id: z.string(),
  restoredAt: z.string(),
  restoredById: z.string().nullable(),
  restoredByName: z.string().nullable(),
  restored: z.number().int(),
  missing: z.number().int(),
  pendingChanges: z.number().int(),
  stockChanges: z.number().int(),
  dateChanges: z.number().int(),
  carteraBefore: z.number().int(),
  carteraAfter: z.number().int(),
  beforeKg: z.number(),
  afterKg: z.number(),
  beforeCoverage: z.number(),
  afterCoverage: z.number(),
});
export type ScenarioRestoreLog = z.infer<typeof zScenarioRestoreLog>;

export const zScenarioListItem = z.object({
  id: z.string(),
  name: z.string(),
  kind: zScenarioKind,
  // Creador del escenario (para auditoría y para el borrado restringido).
  ownerId: z.string(),
  ownerCode: z.string().nullable(),
  ownerName: z.string().nullable(),
  lineCount: z.number().int(),
  sacks: z.number(),
  assignedKg: z.number(),
  missingKg: z.number(),
  // % entero (0-100) para pintar la tarjeta sin abrir el payload.
  coverage: z.number().int(),
  // true = hubo sync de pedidos/existencias después de guardar.
  stale: z.boolean(),
  version: z.number().int(),
  restoredAt: z.string().nullable(),
  // Cuántas veces se ha restaurado (historial visible en el modal).
  restoreCount: z.number().int(),
  // Permisos calculados para el usuario que consulta.
  canEdit: z.boolean().default(true),
  canDelete: z.boolean().default(true),
  canRestore: z.boolean().default(true),
  // Renglones del escenario cuyo pedido ya salió de la cartera (nota de
  // entrega, anulación o cierre). Es informativo: la foto no se muta.
  closedLines: z.number().int().default(0),
  // Lock del plan global (solo aplica al borrador DRAFT).
  lock: zScenarioLock.nullable().default(null),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ScenarioListItem = z.infer<typeof zScenarioListItem>;

export const zScenarioDetail = zScenarioListItem.extend({
  payload: zScenarioPayload,
  // Últimas restauraciones, de la más reciente a la más antigua.
  restores: z.array(zScenarioRestoreLog),
});
export type ScenarioDetail = z.infer<typeof zScenarioDetail>;

export const zScenarioListResponse = z.object({
  draft: zScenarioListItem.nullable(),
  items: z.array(zScenarioListItem),
  limit: z.number().int(),
  // true = la lista incluye escenarios de todos los usuarios (ADMIN).
  allOwners: z.boolean().default(false),
  dataVersion: z.string().nullable(),
});
export type ScenarioListResponse = z.infer<typeof zScenarioListResponse>;

// Enriquecimiento del plan vivo. El servidor resuelve los renglones
// seleccionados contra la cartera y calcula la asignación en orden de marcado:
// así las tres pantallas ven el mismo 30/20 aunque cada una filtre clientes
// distintos. `freeByProduct` es el stock que queda tras descontar TODO lo que
// el equipo ya marcó.
export const zDraftAssignment = z.object({
  orderNumber: z.string(),
  productCode: z.string(),
  assignedQty: z.number(),
  assignedKg: z.number(),
  missingQty: z.number(),
  missingKg: z.number(),
  stockTotal: z.number(),
  freeAfter: z.number(),
});
export type DraftAssignment = z.infer<typeof zDraftAssignment>;

export const zDraftFreeStock = z.object({
  productCode: z.string(),
  stock: z.number(),
  committed: z.number(),
  free: z.number(),
});
export type DraftFreeStock = z.infer<typeof zDraftFreeStock>;

export const zDraftActiveSheet = z.object({
  id: z.string(),
  number: z.string(),
  status: z.string(),
});
export type DraftActiveSheet = z.infer<typeof zDraftActiveSheet>;

// Renglones del plan que ya viven en una hoja de despacho abierta. El
// simulador los pinta igual que lo marcado (verde) pero con camión y sin
// permitir volver a seleccionarlos. `started` bloquea la fecha de entrega.
export const zDraftDispatchLine = z.object({
  orderNumber: z.string(),
  productCode: z.string(),
  sheetNumber: z.string(),
  started: z.boolean(),
});
export type DraftDispatchLine = z.infer<typeof zDraftDispatchLine>;

// Efecto de un guardado/liberación sobre las hojas de despacho abiertas.
// El web lo usa para avisar sin que el usuario tenga que abrir el despacho.
export const zDraftDispatchImpact = z.object({
  removedLines: z.number().int(),
  sheetNumbers: z.array(z.string()),
  canceledSheets: z.array(
    z.object({
      id: z.string(),
      number: z.string(),
    }),
  ),
});
export type DraftDispatchImpact = z.infer<typeof zDraftDispatchImpact>;

export const zScenarioDraftResponse = z.object({
  scenario: zScenarioDetail.nullable(),
  lines: z.array(zOrderGroupLine).default([]),
  assignments: z.array(zDraftAssignment).default([]),
  freeByProduct: z.array(zDraftFreeStock).default([]),
  activeSheet: zDraftActiveSheet.nullable().default(null),
  // Renglones del plan que ya están en despacho: el web los marca con camión
  // y los excluye de "falta por enviar".
  inDispatch: z.array(zDraftDispatchLine).default([]),
  dispatchImpact: zDraftDispatchImpact.nullable().default(null),
});
export type ScenarioDraftResponse = z.infer<typeof zScenarioDraftResponse>;

// Liberar selecciones: sin `all` ni `lines` libera solo las mías; `all` exige
// el permiso «Quitar selecciones de otros».
export const zDraftReleaseInput = z.object({
  all: z.boolean().optional(),
  lines: z.array(zScenarioLineRef).max(MAX_SCENARIO_LINES).optional(),
});
export type DraftReleaseInput = z.infer<typeof zDraftReleaseInput>;

// Respuesta al tomar/renovar el lock del plan global.
export const zScenarioLockResponse = zScenarioLock.extend({
  version: z.number().int(),
  until: z.string(),
  token: z.string(),
});
export type ScenarioLockResponse = z.infer<typeof zScenarioLockResponse>;

export const zScenarioLockInput = z.object({
  // true = un ADMIN puede arrebatar el lock a otro usuario.
  force: z.boolean().optional(),
});
export type ScenarioLockInput = z.infer<typeof zScenarioLockInput>;

// ============================================================
// Despacho de almacén (Fase 6b): hoja de despacho + túnel de acuses.
//
// Un despacho nace de un escenario guardado del simulador y es la orden de
// trabajo que el almacén ejecuta. Cada transición deja sello temporal, evento
// en la bitácora y notificación al planificador: el «túnel» es de dos vías.
// Nunca escribe en Profit.
// ============================================================
export const DISPATCH_SHEET_STATUSES = [
  'ENVIADO',
  // Solo histórico: el flujo nuevo va de ENVIADO a EN_PROCESO al primer renglón.
  'RECIBIDO',
  'EN_PROCESO',
  'DESPACHADO',
  'CANCELADO',
] as const;
export const zDispatchSheetStatus = z.enum(DISPATCH_SHEET_STATUSES);
export type DispatchSheetStatus = z.infer<typeof zDispatchSheetStatus>;

// ANULADO = renglón retirado del plan antes de cargarse. Se conserva con
// soft-delete (quién, cuándo y por qué) y no cuenta en totales ni tiempos.
export const DISPATCH_LINE_STATUSES = ['PENDIENTE', 'CARGADO', 'PARCIAL', 'FALTANTE', 'NOVEDAD', 'ANULADO'] as const;
export const zDispatchLineStatus = z.enum(DISPATCH_LINE_STATUSES);
export type DispatchLineStatus = z.infer<typeof zDispatchLineStatus>;

// Marcas que el almacén puede aplicar hoy. Cargado toma el plan completo;
// parcial guarda X unidades; faltante (= no cargado) deja todo en cero.
// NOVEDAD se conserva solo como histórico de lectura.
export const DISPATCH_LINE_MARKS = ['PENDIENTE', 'CARGADO', 'PARCIAL', 'FALTANTE'] as const;
export const zDispatchLineMark = z.enum(DISPATCH_LINE_MARKS);
export type DispatchLineMark = z.infer<typeof zDispatchLineMark>;

export const DISPATCH_ACK_EVENTS = ['RECIBIDO', 'EN_PROCESO'] as const;
export const zDispatchAckEvent = z.enum(DISPATCH_ACK_EVENTS);
export type DispatchAckEvent = z.infer<typeof zDispatchAckEvent>;

export const NOTIFICATION_TYPES = [
  'DESPACHO_ENVIADO',
  'DESPACHO_RECIBIDO',
  'DESPACHO_EN_PROCESO',
  'DESPACHO_CERRADO',
  'DESPACHO_NOVEDAD',
  'DESPACHO_CANCELADO',
  // Tiempos: cierre de carga por cliente y factura entregada.
  'DESPACHO_CARGA_CERRADA',
  'DESPACHO_FACTURADO',
  'MENSAJE',
  // PCP: clientes esperados por un despacho publicado y sus hitos en planta.
  'LLEGADA_ESPERADA',
  'LLEGADA_MARCADA',
  'LLEGADA_INCIDENCIA',
] as const;
export const zNotificationType = z.enum(NOTIFICATION_TYPES);
export type NotificationType = z.infer<typeof zNotificationType>;

export const zDispatchSheetLine = z.object({
  id: z.string(),
  position: z.number().int(),
  orderNumber: z.string(),
  productCode: z.string(),
  description: z.string().nullable(),
  uom: z.string().nullable(),
  customerCode: z.string().nullable(),
  customerName: z.string().nullable(),
  warehouseCode: z.string().nullable(),
  effectiveDate: z.string().nullable(),
  plannedQty: z.number(),
  plannedKg: z.number(),
  loadedQty: z.number().nullable(),
  loadedKg: z.number().nullable(),
  status: zDispatchLineStatus,
  note: z.string().nullable(),
  checkedAt: z.string().nullable(),
  checkedByName: z.string().nullable(),
  // Anulación del renglón (solo status ANULADO). `removalReason` explica si
  // salió del plan o si Profit anuló/cerró el pedido.
  removedAt: z.string().nullable(),
  removedByName: z.string().nullable(),
  removalReason: z.string().nullable(),
  removalSource: z.string().nullable(),
  // Relojes derivados del cliente al que pertenece el renglón. `loadClosedAt`
  // es el momento en que el almacén cerró ESTE producto (coincide con
  // `checkedAt`); `loadStartedAt` es el inicio de carga del cliente.
  loadStartedAt: z.string().nullable(),
  loadClosedAt: z.string().nullable(),
  loadClosedByName: z.string().nullable(),
});
export type DispatchSheetLine = z.infer<typeof zDispatchSheetLine>;

// Relojes y factura de un cliente dentro del despacho.
export const zDispatchCustomerProgress = z.object({
  customerKey: z.string(),
  customerCode: z.string().nullable(),
  customerName: z.string().nullable(),
  loadStartedAt: z.string().nullable(),
  loadStartedByName: z.string().nullable(),
  loadClosedAt: z.string().nullable(),
  invoiceDeliveredAt: z.string().nullable(),
  invoiceDeliveredByName: z.string().nullable(),
  invoiceRef: z.string().nullable(),
  note: z.string().nullable(),
  // Conteos de productos del cliente (los calcula el servidor).
  products: z.number().int(),
  pendingProducts: z.number().int(),
  loadedProducts: z.number().int(),
  partialProducts: z.number().int(),
  missingProducts: z.number().int(),
});
export type DispatchCustomerProgress = z.infer<typeof zDispatchCustomerProgress>;

// Renglón congelado dentro de un evento de la bitácora. Se guarda al momento
// del hito para que el detalle no dependa de cómo evolucione el plan.
export const zDispatchEventProduct = z.object({
  orderNumber: z.string(),
  productCode: z.string(),
  description: z.string().nullable(),
  qty: z.number().nullable(),
  uom: z.string().nullable(),
  status: z.string().nullable(),
});
export type DispatchEventProduct = z.infer<typeof zDispatchEventProduct>;

export const zDispatchEventMeta = z.object({
  customerKey: z.string().nullable(),
  customerName: z.string().nullable(),
  invoiceRef: z.string().nullable(),
  // Duración del hito (minutos): carga del cliente o espera hasta factura.
  minutes: z.number().nullable(),
  products: z.array(zDispatchEventProduct),
});
export type DispatchEventMeta = z.infer<typeof zDispatchEventMeta>;

export const zDispatchSheetEvent = z.object({
  id: z.string(),
  // SYSTEM = transición de estado; MESSAGE = conversación entre las partes.
  kind: z.enum(['SYSTEM', 'MESSAGE']),
  type: z.string(),
  body: z.string().nullable(),
  meta: zDispatchEventMeta.nullable(),
  authorId: z.string().nullable(),
  authorCode: z.string().nullable(),
  authorName: z.string().nullable(),
  createdAt: z.string(),
});
export type DispatchSheetEvent = z.infer<typeof zDispatchSheetEvent>;

// Estado de avance de un cliente dentro de un despacho. La bandeja trabaja
// por cliente, así que el estado del renglón es el del cliente, no el de la hoja.
export const DISPATCH_CUSTOMER_ROW_STATUSES = [
  'PENDIENTE',
  'EN_CARGA',
  'CARGA_CERRADA',
  'FACTURADA',
  'ANULADO',
] as const;
export const zDispatchCustomerRowStatus = z.enum(DISPATCH_CUSTOMER_ROW_STATUSES);
export type DispatchCustomerRowStatus = z.infer<typeof zDispatchCustomerRowStatus>;

// Totales y avance de un cliente dentro de la hoja (una fila de la bandeja).
export const zDispatchCustomerRow = z.object({
  customerKey: z.string(),
  customerCode: z.string().nullable(),
  customerName: z.string(),
  // Vendedor asignado al cliente en el catálogo (Profit → Customers.vendor).
  vendor: z.string().nullable(),
  status: zDispatchCustomerRowStatus,
  // Pedidos distintos del cliente y cuántos todavía tienen algo por cargar.
  plannedOrders: z.number().int(),
  pendingOrders: z.number().int(),
  // Pedidos (nº de Profit) con al menos un renglón activo del cliente.
  orderNumbers: z.array(z.string()),
  plannedLines: z.number().int(),
  linesDone: z.number().int(),
  // Renglones con diferencia: parciales y no cargados (incluye NOVEDAD histórica).
  partialLines: z.number().int(),
  missingLines: z.number().int(),
  plannedSacks: z.number(),
  plannedKg: z.number(),
  loadedSacks: z.number(),
  loadedKg: z.number(),
  nextDeliveryDate: z.string().nullable(),
});
export type DispatchCustomerRow = z.infer<typeof zDispatchCustomerRow>;

// Resumen para la bandeja (sin renglones ni bitácora).
export const zDispatchSheetSummary = z.object({
  id: z.string(),
  number: z.string(),
  title: z.string(),
  status: zDispatchSheetStatus,
  instructions: z.string().nullable(),
  assignedToId: z.string().nullable(),
  assignedToName: z.string().nullable(),
  assignedRole: z.string(),
  claimedById: z.string().nullable(),
  claimedByName: z.string().nullable(),
  claimedAt: z.string().nullable(),
  createdById: z.string(),
  createdByName: z.string().nullable(),
  createdByCode: z.string().nullable(),
  sentAt: z.string(),
  // Creación de la simulación de origen: base del tiempo total (T4).
  scenarioCreatedAt: z.string().nullable(),
  startedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  completedByName: z.string().nullable(),
  canceledAt: z.string().nullable(),
  canceledByName: z.string().nullable(),
  // Motivo de la anulación (manual o automática por plan vacío).
  cancelReason: z.string().nullable(),
  plannedLines: z.number().int(),
  // Pedidos distintos (nº de orden) en los renglones activos de la hoja.
  plannedOrders: z.number().int(),
  // Pedidos con al menos un renglón por cargar (solo hojas abiertas).
  pendingOrders: z.number().int(),
  // Renglones anulados (soft-delete): no cuentan en totales ni progreso.
  annulledLines: z.number().int(),
  plannedSacks: z.number(),
  plannedKg: z.number(),
  loadedSacks: z.number(),
  loadedKg: z.number(),
  differenceKg: z.number(),
  linesDone: z.number().int(),
  progress: z.number(),
  customers: z.array(z.string()),
  // Una fila por cliente: la bandeja ya no segmenta por número de despacho.
  customerRows: z.array(zDispatchCustomerRow),
  nextDeliveryDate: z.string().nullable(),
  updatedAt: z.string(),
  // Tiempos agregados de la hoja (mín. inicio y máx. cierre / factura).
  loadStartedAt: z.string().nullable(),
  loadClosedAt: z.string().nullable(),
  invoiceDeliveredAt: z.string().nullable(),
  pendingInvoiceCustomers: z.number().int(),
  // Avance de los relojes por cliente (para mostrar parciales en la UI).
  totalCustomers: z.number().int(),
  closedCustomers: z.number().int(),
  invoicedCustomers: z.number().int(),
  // Permisos resueltos para quien consulta (evita duplicar reglas en el web).
  canOperate: z.boolean(),
  canCancel: z.boolean(),
  // Puede marcar «Factura entregada», incluso después de cerrar el despacho.
  canInvoice: z.boolean(),
});
export type DispatchSheetSummary = z.infer<typeof zDispatchSheetSummary>;

export const zDispatchSheetDetail = zDispatchSheetSummary.extend({
  lines: z.array(zDispatchSheetLine),
  events: z.array(zDispatchSheetEvent),
  // Guía de carga del camión copiada de la simulación. null = sin guía.
  loadPlan: zLoadPlan.nullable(),
  // Un registro por cliente con sus relojes y factura.
  customerProgress: z.array(zDispatchCustomerProgress),
  // Pedidos que se omitieron al publicar porque ya viven en otro despacho.
  skippedOrders: z
    .array(
      z.object({
        orderNumber: z.string(),
        sheetNumber: z.string(),
      }),
    )
    .optional(),
});
export type DispatchSheetDetail = z.infer<typeof zDispatchSheetDetail>;

export const zDispatchSheetListResponse = z.object({
  items: z.array(zDispatchSheetSummary),
  total: z.number().int(),
  // Contadores del pulso para el hero, ya resueltos por el servidor.
  counters: z.object({
    pending: z.number().int(),
    inProgress: z.number().int(),
    doneToday: z.number().int(),
    kgPending: z.number(),
    kgDoneToday: z.number(),
  }),
});
export type DispatchSheetListResponse = z.infer<typeof zDispatchSheetListResponse>;

// ============================================================
// Pulso de carga de la bandeja (`GET /dispatch-sheets/pulse`).
//
// No es el total de la hoja: es SOLO lo que falta por cargar
// (`plannedQty - loadedQty > 0` en hojas abiertas). La vista de Despacho lo
// muestra como un «brief de carga»: una cifra protagonista (renglones), tres
// métricas de apoyo, el termómetro de urgencia y el desglose por despacho.
//
//   · openSheets= hojas abiertas, tengan o no algo por cargar.
//   · sheets    = hojas abiertas que todavía tienen algo por cargar.
//   · orders    = pedidos distintos (`orderNumber`) con algo por cargar.
//   · lines     = renglones por cargar.
//   · customers = clientes distintos con algo por cargar.
//   · sacks     = unidades SAC por cargar; sacksKg = su equivalente en kg.
//   · bulkKg    = kg pendientes de renglones KG (granel).
//   · otherKg   = kg pendientes de otras unidades (no SAC / no KG).
//   · urgency   = pedidos agrupados por su fecha de entrega más próxima.
//   · oldestDue = fecha de entrega más antigua entre los pedidos pendientes.
//   · bySheet   = desglose de lo pendiente por hoja (para «Ver desglose»).
// ============================================================
export const zDispatchPulseSheet = z.object({
  id: z.string(),
  number: z.string(),
  orders: z.number().int(),
  lines: z.number().int(),
  sacks: z.number(),
  kg: z.number(),
  oldestDue: z.string().nullable(),
});
export type DispatchPulseSheet = z.infer<typeof zDispatchPulseSheet>;

export const zDispatchPulse = z.object({
  generatedAt: z.string(),
  // Hojas abiertas en total (con o sin pendientes).
  openSheets: z.number().int(),
  // Hojas abiertas que todavía tienen al menos un renglón por cargar.
  sheets: z.number().int(),
  orders: z.number().int(),
  lines: z.number().int(),
  customers: z.number().int(),
  sacks: z.number(),
  sacksKg: z.number(),
  bulkKg: z.number(),
  otherKg: z.number(),
  totalKg: z.number(),
  // yyyy-MM-dd de la entrega más antigua todavía pendiente.
  oldestDue: z.string().nullable(),
  // Nombres de los clientes con carga pendiente (máx. 4, para el tooltip).
  customerNames: z.array(z.string()),
  urgency: z.object({
    overdue: z.number().int(),
    today: z.number().int(),
    week: z.number().int(),
    later: z.number().int(),
    noDate: z.number().int(),
  }),
  bySheet: z.array(zDispatchPulseSheet),
});
export type DispatchPulse = z.infer<typeof zDispatchPulse>;

export const zDispatchAssignee = z.object({
  id: z.string(),
  code: z.string(),
  displayName: z.string(),
  // Código del rol efectivo (dinámico).
  role: zRoleCode,
});
export type DispatchAssignee = z.infer<typeof zDispatchAssignee>;

// Preparación del almacén para publicar: sin operadores activos no se publica
// (el aviso no tendría a quién llegar).
export const zDispatchAssigneesResponse = z.object({
  operators: z.array(zDispatchAssignee),
  hasWarehouseOperators: z.boolean(),
});
export type DispatchAssigneesResponse = z.infer<typeof zDispatchAssigneesResponse>;

export const zDispatchSheetQuery = z.object({
  // pending  = todo lo abierto (bandeja de trabajo, sin importar quién publicó)
  // created  = lo que publiqué
  // history  = cerrados/anulados
  // all      = compatibilidad: visibilidad base del rol
  // assigned = compatibilidad: lo mío por operar
  scope: z.enum(['all', 'pending', 'assigned', 'created', 'history']).default('pending'),
  status: zDispatchSheetStatus.optional(),
  q: z.string().trim().max(80).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
export type DispatchSheetQuery = z.infer<typeof zDispatchSheetQuery>;

// ============================================================
// Retiros de simulación (`GET /dispatch-sheets/removals`).
//
// Renglones que salieron del plan de una hoja de despacho antes de cargarse.
// Se agrupan por pedido para revisar qué se cayó, por qué y en qué despacho:
//   · RETIRADO_DEL_PLAN          → ajuste manual desde Pedidos.
//   · PEDIDO_ANULADO_EN_PROFIT   → el pedido se anuló en Profit.
//   · PEDIDO_CERRADO_EN_PROFIT   → Profit lo cerró/facturó (nota de entrega).
// Solo lectura: no toca Profit ni modifica la hoja.
// ============================================================
export const DISPATCH_REMOVAL_REASONS = [
  'RETIRADO_DEL_PLAN',
  'PEDIDO_ANULADO_EN_PROFIT',
  'PEDIDO_CERRADO_EN_PROFIT',
] as const;
export const zDispatchRemovalReason = z.enum(DISPATCH_REMOVAL_REASONS);
export type DispatchRemovalReason = z.infer<typeof zDispatchRemovalReason>;

export const zDispatchRemovalsQuery = z
  .object({
    // Rango sobre la fecha del retiro. Sin rango = todo el histórico visible.
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    reason: zDispatchRemovalReason.optional(),
    q: z.string().trim().max(80).optional(),
    sheetId: z.string().trim().min(1).max(60).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.from && value.to && value.from > value.to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['to'],
        message: 'La fecha final debe ser mayor o igual a la inicial.',
      });
    }
  });
export type DispatchRemovalsQuery = z.infer<typeof zDispatchRemovalsQuery>;

export const zDispatchRemovalLine = z.object({
  id: z.string(),
  sheetId: z.string(),
  sheetNumber: z.string(),
  orderNumber: z.string(),
  productCode: z.string(),
  description: z.string().nullable(),
  uom: z.string().nullable(),
  plannedQty: z.number(),
  plannedKg: z.number(),
  removalReason: z.string().nullable(),
  removedAt: z.string().nullable(),
  removedByName: z.string().nullable(),
});
export type DispatchRemovalLine = z.infer<typeof zDispatchRemovalLine>;

export const zDispatchRemovalSheet = z.object({
  id: z.string(),
  number: z.string(),
  status: zDispatchSheetStatus,
});
export type DispatchRemovalSheet = z.infer<typeof zDispatchRemovalSheet>;

export const zDispatchRemovalOrder = z.object({
  orderNumber: z.string(),
  customerCode: z.string().nullable(),
  customerName: z.string().nullable(),
  // Despachos donde se retiró al menos un renglón de este pedido.
  sheets: z.array(zDispatchRemovalSheet),
  linesCount: z.number().int(),
  plannedKg: z.number(),
  // Motivos presentes en el pedido (pueden convivir varios).
  reasons: z.array(z.string()),
  // Retiro más reciente del pedido.
  removedAt: z.string().nullable(),
  removedByNames: z.array(z.string()),
  lines: z.array(zDispatchRemovalLine),
});
export type DispatchRemovalOrder = z.infer<typeof zDispatchRemovalOrder>;

export const zDispatchRemovalsResponse = z.object({
  orders: z.array(zDispatchRemovalOrder),
  totals: z.object({
    orders: z.number().int(),
    lines: z.number().int(),
    plannedKg: z.number(),
    byReason: z.record(z.string(), z.number().int()),
  }),
  generatedAt: z.string(),
});
export type DispatchRemovalsResponse = z.infer<typeof zDispatchRemovalsResponse>;

export const zDispatchSheetCreateInput = z.object({
  scenarioId: z.string().min(1, 'Elige un escenario guardado'),
  title: z.string().trim().min(1, 'Ponle un título').max(120),
  instructions: z.string().trim().max(500).optional(),
  // null/omitido = «todo almacén» (bandeja compartida).
  assignedToId: z.string().min(1).nullable().optional(),
});
export type DispatchSheetCreateInput = z.infer<typeof zDispatchSheetCreateInput>;

export const zDispatchAckInput = z.object({ event: zDispatchAckEvent });
export type DispatchAckInput = z.infer<typeof zDispatchAckInput>;

export const zDispatchLineInput = z
  .object({
    // CARGADO = plan completo; PARCIAL = X unidades; FALTANTE = no cargado;
    // PENDIENTE = deshacer la marca.
    status: zDispatchLineMark,
    // Unidades cargadas en la unidad del renglón (solo para PARCIAL).
    loadedQty: z.coerce.number().min(0).max(1_000_000).optional(),
    // Motivo de la diferencia. Obligatorio en PARCIAL/FALTANTE.
    note: z.string().trim().max(240).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.status !== 'PARCIAL' && value.status !== 'FALTANTE') return;
    if (!value.note || value.note.length < 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['note'],
        message: 'Escribe el motivo de la diferencia.',
      });
    }
    if (value.status === 'PARCIAL' && (value.loadedQty === undefined || value.loadedQty <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['loadedQty'],
        message: 'Indica cuántas unidades cargaste.',
      });
    }
  });
export type DispatchLineInput = z.infer<typeof zDispatchLineInput>;

export const zDispatchCancelInput = z.object({ reason: z.string().trim().min(3, 'Indica el motivo').max(240) });
export type DispatchCancelInput = z.infer<typeof zDispatchCancelInput>;

export const zDispatchMessageInput = z.object({ body: z.string().trim().min(1).max(500) });
export type DispatchMessageInput = z.infer<typeof zDispatchMessageInput>;

// Factura entregada por cliente (o para todo el despacho). El número es
// opcional: el hito lo marca la hora del servidor.
export const zDispatchInvoiceInput = z.object({
  invoiceRef: z.string().trim().max(60).optional(),
  note: z.string().trim().max(240).optional(),
});
export type DispatchInvoiceInput = z.infer<typeof zDispatchInvoiceInput>;

export const zDispatchCustomerKeyInput = z.object({
  customerKey: z.string().trim().min(1).max(240),
});
export type DispatchCustomerKeyInput = z.infer<typeof zDispatchCustomerKeyInput>;

export const zDispatchCustomerInvoiceInput = zDispatchInvoiceInput.extend({
  customerKey: z.string().trim().min(1).max(240),
});
export type DispatchCustomerInvoiceInput = z.infer<typeof zDispatchCustomerInvoiceInput>;

// Corrección de una factura ya marcada: exige motivo y deja rastro.
export const zDispatchReopenInvoiceInput = z.object({
  reason: z.string().trim().min(3, 'Indica el motivo').max(240),
});
export type DispatchReopenInvoiceInput = z.infer<typeof zDispatchReopenInvoiceInput>;

export const zDispatchCustomerReopenInput = zDispatchReopenInvoiceInput.extend({
  customerKey: z.string().trim().min(1).max(240),
});
export type DispatchCustomerReopenInput = z.infer<typeof zDispatchCustomerReopenInput>;

// ============================================================
// Reporte de tiempos de despacho.
//
// Los relojes viven por cliente (`DispatchCustomerProgress`). El reporte se
// puede agrupar por día o mes y filtrar por cliente o por facturas pendientes.
// ============================================================
export const DISPATCH_METRIC_GRANULARITIES = ['day', 'month'] as const;
export const zDispatchMetricGranularity = z.enum(DISPATCH_METRIC_GRANULARITIES);
export type DispatchMetricGranularity = z.infer<typeof zDispatchMetricGranularity>;

export const zDispatchMetricsQuery = z
  .object({
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    granularity: zDispatchMetricGranularity.default('day'),
    customerCode: z.string().trim().max(240).optional(),
    invoiceStatus: z.enum(['all', 'pending', 'delivered']).default('all'),
    // El historial solo cuenta despachos cerrados: deja fuera hojas abiertas.
    onlyClosed: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .transform((value) => value === true || value === 'true')
      .default(false),
  })
  .superRefine((value, ctx) => {
    if (value.from > value.to) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['to'], message: 'La fecha final debe ser mayor o igual a la inicial.' });
    }
  });
export type DispatchMetricsQuery = z.infer<typeof zDispatchMetricsQuery>;

const zDispatchDurationStats = z.object({
  groups: z.number().int(),
  avgMinutes: z.number().nullable(),
  medianMinutes: z.number().nullable(),
  p90Minutes: z.number().nullable(),
});
export type DispatchDurationStats = z.infer<typeof zDispatchDurationStats>;

export const zDispatchMetricsSummary = z.object({
  dispatches: z.number().int(),
  customers: z.number().int(),
  // Pedidos distintos (nº de orden), no renglones.
  orders: z.number().int(),
  // Renglones/productos involucrados.
  lines: z.number().int(),
  kg: z.number(),
  load: zDispatchDurationStats,
  invoice: zDispatchDurationStats.extend({
    pending: z.number().int(),
  }),
  // Tiempos globales de la hoja.
  //   response    = T1: envío → primer «Iniciar carga»
  //   load        = T2: inicio de carga → último artículo del cliente
  //   invoice     = T3: inicio de carga → factura entregada
  //   totalCycle  = T4: creación de la simulación → última factura
  response: zDispatchDurationStats,
  totalCycle: zDispatchDurationStats,
  onTime: z.object({
    orders: z.number().int(),
    late: z.number().int(),
    pct: z.number().nullable(),
  }),
});
export type DispatchMetricsSummary = z.infer<typeof zDispatchMetricsSummary>;

export const zDispatchMetricsSeriesPoint = z.object({
  period: z.string(),
  label: z.string(),
  loadGroups: z.number().int(),
  loadAvgMinutes: z.number().nullable(),
  invoiceGroups: z.number().int(),
  invoiceAvgMinutes: z.number().nullable(),
  onTimePct: z.number().nullable(),
});
export type DispatchMetricsSeriesPoint = z.infer<typeof zDispatchMetricsSeriesPoint>;

export const zDispatchMetricsCustomer = z.object({
  customerCode: z.string().nullable(),
  customerName: z.string(),
  dispatches: z.number().int(),
  orders: z.number().int(),
  lines: z.number().int(),
  kg: z.number(),
  loadAvgMinutes: z.number().nullable(),
  loadMedianMinutes: z.number().nullable(),
  loadP90Minutes: z.number().nullable(),
  invoiceAvgMinutes: z.number().nullable(),
  invoiceMedianMinutes: z.number().nullable(),
  invoiceP90Minutes: z.number().nullable(),
  pendingInvoices: z.number().int(),
  onTimePct: z.number().nullable(),
  lastInvoiceAt: z.string().nullable(),
});
export type DispatchMetricsCustomer = z.infer<typeof zDispatchMetricsCustomer>;

export const zDispatchMetricsOrder = z.object({
  orderNumber: z.string(),
  dispatchId: z.string(),
  dispatchNumber: z.string(),
  customerCode: z.string().nullable(),
  customerName: z.string(),
  productCode: z.string(),
  description: z.string().nullable(),
  effectiveDate: z.string().nullable(),
  loadStartedAt: z.string().nullable(),
  loadClosedAt: z.string().nullable(),
  loadMinutes: z.number().nullable(),
  invoiceDeliveredAt: z.string().nullable(),
  invoiceMinutes: z.number().nullable(),
  onTime: z.boolean().nullable(),
  status: zDispatchLineStatus,
  kg: z.number(),
});
export type DispatchMetricsOrder = z.infer<typeof zDispatchMetricsOrder>;

export const zDispatchMetricsResponse = z.object({
  range: z.object({
    from: z.string(),
    to: z.string(),
    granularity: zDispatchMetricGranularity,
  }),
  summary: zDispatchMetricsSummary,
  series: z.array(zDispatchMetricsSeriesPoint),
  customers: z.array(zDispatchMetricsCustomer),
  orders: z.array(zDispatchMetricsOrder),
  generatedAt: z.string(),
});
export type DispatchMetricsResponse = z.infer<typeof zDispatchMetricsResponse>;

// ============================================================
// Llegadas de clientes (PCP).
//
// Al publicar un despacho se crea, sin paso adicional, un registro por
// cliente del plan: quién viene, cuándo se espera y qué trae. En planta se
// marca la llegada (hora del servidor), se reportan incidencias y queda todo
// en una bitácora que no se borra. Corregir un registro ya cerrado exige el
// permiso «Corregir registros» y un motivo, y deja rastro del cambio.
// ============================================================
export const ARRIVAL_STATUSES = [
  'ESPERADO',
  'EN_PLANTA',
  'ATENDIDO',
  'AUSENTE',
  'CON_INCIDENCIA',
  'CANCELADO',
] as const;
export const zArrivalStatus = z.enum(ARRIVAL_STATUSES);
export type ArrivalStatus = z.infer<typeof zArrivalStatus>;

export const ARRIVAL_INCIDENT_KINDS = ['FALTANTE', 'DEMORA', 'DANO', 'DOCUMENTO', 'RECHAZO', 'OTRO'] as const;
export const zArrivalIncidentKind = z.enum(ARRIVAL_INCIDENT_KINDS);
export type ArrivalIncidentKind = z.infer<typeof zArrivalIncidentKind>;

export const ARRIVAL_INCIDENT_SEVERITIES = ['BAJA', 'MEDIA', 'ALTA'] as const;
export const zArrivalIncidentSeverity = z.enum(ARRIVAL_INCIDENT_SEVERITIES);
export type ArrivalIncidentSeverity = z.infer<typeof zArrivalIncidentSeverity>;

export const ARRIVAL_INCIDENT_STATUSES = ['ABIERTA', 'RESUELTA'] as const;
export const zArrivalIncidentStatus = z.enum(ARRIVAL_INCIDENT_STATUSES);
export type ArrivalIncidentStatus = z.infer<typeof zArrivalIncidentStatus>;

export const zArrivalIncident = z.object({
  id: z.string(),
  kind: zArrivalIncidentKind,
  severity: zArrivalIncidentSeverity,
  body: z.string(),
  status: zArrivalIncidentStatus,
  resolution: z.string().nullable(),
  reportedById: z.string().nullable(),
  reportedByName: z.string().nullable(),
  resolvedById: z.string().nullable(),
  resolvedByName: z.string().nullable(),
  resolvedAt: z.string().nullable(),
  createdAt: z.string(),
});
export type ArrivalIncident = z.infer<typeof zArrivalIncident>;

export const zArrivalEvent = z.object({
  id: z.string(),
  kind: z.enum(['SYSTEM', 'MESSAGE']),
  type: z.string(),
  body: z.string().nullable(),
  authorId: z.string().nullable(),
  authorCode: z.string().nullable(),
  authorName: z.string().nullable(),
  createdAt: z.string(),
});
export type ArrivalEvent = z.infer<typeof zArrivalEvent>;

export const zArrivalSummary = z.object({
  id: z.string(),
  number: z.string(),
  // Desnormalizado: la bitácora debe sobrevivir a cambios del despacho.
  customerCode: z.string(),
  customerName: z.string(),
  expectedDate: z.string().nullable(),
  sheetId: z.string(),
  sheetNumber: z.string(),
  sheetTitle: z.string(),
  status: zArrivalStatus,
  arrivedAt: z.string().nullable(),
  arrivedById: z.string().nullable(),
  arrivedByCode: z.string().nullable(),
  arrivedByName: z.string().nullable(),
  closedAt: z.string().nullable(),
  note: z.string().nullable(),
  orderNumbers: z.array(z.string()),
  lineCount: z.number().int(),
  plannedSacks: z.number(),
  plannedKg: z.number(),
  incidentCount: z.number().int(),
  openIncidentCount: z.number().int(),
  updatedAt: z.string(),
  updatedByName: z.string().nullable(),
  // Permisos resueltos para quien consulta.
  canCheckIn: z.boolean(),
  canClose: z.boolean(),
  canReportIncident: z.boolean(),
  canEdit: z.boolean(),
});
export type ArrivalSummary = z.infer<typeof zArrivalSummary>;

export const zArrivalDetail = zArrivalSummary.extend({
  incidents: z.array(zArrivalIncident),
  events: z.array(zArrivalEvent),
});
export type ArrivalDetail = z.infer<typeof zArrivalDetail>;

export const zArrivalListResponse = z.object({
  items: z.array(zArrivalSummary),
  total: z.number().int(),
  counters: z.object({
    expected: z.number().int(),
    onSite: z.number().int(),
    attended: z.number().int(),
    withIncident: z.number().int(),
    missed: z.number().int(),
    kgExpected: z.number(),
  }),
});
export type ArrivalListResponse = z.infer<typeof zArrivalListResponse>;

export const zArrivalQuery = z.object({
  // yyyy-MM-dd de negocio; omitido = todas las fechas (histórico).
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  // La pestaña «Hoy» incluye además lo atrasado que sigue sin atenderse.
  overdue: z
    .enum(['0', '1', 'true', 'false'])
    .optional()
    .transform((value) => value === '1' || value === 'true'),
  // Pestaña «Vencido»: sólo lo anterior a `date` que sigue abierto, sin sumar
  // el propio día (así lo vencido no se mezcla con la bandeja de hoy).
  onlyOverdue: z
    .enum(['0', '1', 'true', 'false'])
    .optional()
    .transform((value) => value === '1' || value === 'true'),
  status: zArrivalStatus.optional(),
  q: z.string().trim().max(80).optional(),
  // Tope para el histórico (evita traer años de registros).
  limit: z.coerce.number().int().min(1).max(500).default(200),
});
export type ArrivalQuery = z.infer<typeof zArrivalQuery>;

export const zArrivalCheckInInput = z.object({
  note: z.string().trim().max(240).optional(),
  // Hora del cliente si la marcó el operador desde el formulario; por defecto
  // se usa la hora del servidor.
  at: z.string().datetime().optional(),
});
export type ArrivalCheckInInput = z.infer<typeof zArrivalCheckInInput>;

export const zArrivalCloseInput = z.object({
  status: z.enum(['ATENDIDO', 'AUSENTE']),
  note: z.string().trim().max(500).optional(),
});
export type ArrivalCloseInput = z.infer<typeof zArrivalCloseInput>;

// Corrección de un registro ya hecho (jefe de PCP / administrador).
export const zArrivalEditInput = z
  .object({
    arrivedAt: z.string().datetime().nullable().optional(),
    status: zArrivalStatus.optional(),
    expectedDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    note: z.string().trim().max(500).nullable().optional(),
    reason: z.string().trim().min(3, 'Explica el motivo de la corrección').max(240),
  })
  .refine(
    (value) =>
      value.arrivedAt !== undefined || value.status !== undefined || value.expectedDate !== undefined || value.note !== undefined,
    { message: 'Indica qué quieres corregir' },
  );
export type ArrivalEditInput = z.infer<typeof zArrivalEditInput>;

export const zArrivalIncidentInput = z.object({
  kind: zArrivalIncidentKind,
  severity: zArrivalIncidentSeverity.default('MEDIA'),
  body: z.string().trim().min(3, 'Describe la incidencia').max(500),
});
export type ArrivalIncidentInput = z.infer<typeof zArrivalIncidentInput>;

export const zArrivalIncidentResolveInput = z.object({
  resolution: z.string().trim().min(3, 'Explica cómo se resolvió').max(500),
  severity: zArrivalIncidentSeverity.optional(),
});
export type ArrivalIncidentResolveInput = z.infer<typeof zArrivalIncidentResolveInput>;

export const zArrivalMessageInput = z.object({ body: z.string().trim().min(1).max(500) });
export type ArrivalMessageInput = z.infer<typeof zArrivalMessageInput>;

// ============================================================
// Romana (báscula).
//
// Reutiliza la llegada del despacho. Por cada pedido se exigen dos fotos
// (cédula del chofer y carnet de circulación). Las fotos bloquean el marcado
// de la llegada; al validar se borran del volumen y la base solo conserva
// metadatos livianos.
// ============================================================
export const ROMANA_DOC_KINDS = ['CEDULA', 'CARNET'] as const;
export const zRomanaDocKind = z.enum(ROMANA_DOC_KINDS);
export type RomanaDocKind = z.infer<typeof zRomanaDocKind>;

export const ROMANA_STATUSES = [
  'PENDIENTE',
  'LISTO',
  'EN_ROMANA',
  'VALIDADO',
  'EXPIRADO',
  'CANCELADO',
] as const;
export const zRomanaStatus = z.enum(ROMANA_STATUSES);
export type RomanaStatus = z.infer<typeof zRomanaStatus>;

export const ROMANA_LIMITS = {
  /** Tope del archivo que llega al servidor (antes de recomprimir). */
  maxUploadBytes: 12 * 1024 * 1024,
  /** Tope del WebP final; por encima se vuelve a comprimir. */
  maxFullBytes: 250 * 1024,
  /** Lado máximo de la foto completa (legible al 100 %). */
  maxEdge: 1440,
  /** Lado máximo de la miniatura. */
  thumbEdge: 400,
  /** Tope de documentos por llegada (2 × pedidos, con margen). */
  maxDocsPerArrival: 60,
  /** Fotos que nunca se validaron se borran a los N días. */
  retentionHours: 168,
} as const;

export const zRomanaDocument = z.object({
  id: z.string(),
  orderNumber: z.string(),
  kind: zRomanaDocKind,
  bytes: z.number().int(),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  uploadedByName: z.string().nullable(),
  createdAt: z.string(),
  purgedAt: z.string().nullable(),
  purgeReason: z.string().nullable(),
  // Rutas autenticadas; null cuando la foto ya se borró.
  url: z.string().nullable(),
  thumbUrl: z.string().nullable(),
});
export type RomanaDocument = z.infer<typeof zRomanaDocument>;

export const zRomanaOrderDocuments = z.object({
  orderNumber: z.string(),
  documents: z.array(zRomanaDocument),
  // true cuando el pedido ya tiene CEDULA y CARNET.
  complete: z.boolean(),
});
export type RomanaOrderDocuments = z.infer<typeof zRomanaOrderDocuments>;

export const zRomanaState = z.object({
  status: zRomanaStatus,
  requiredDocs: z.number().int(),
  uploadedDocs: z.number().int(),
  pendingDocs: z.number().int(),
  totalBytes: z.number().int(),
  arrivedAt: z.string().nullable(),
  arrivedByName: z.string().nullable(),
  validatedAt: z.string().nullable(),
  validatedByName: z.string().nullable(),
  photosPurgedAt: z.string().nullable(),
  orders: z.array(zRomanaOrderDocuments),
  canCheckIn: z.boolean(),
  canValidate: z.boolean(),
  canUploadDocs: z.boolean(),
});
export type RomanaState = z.infer<typeof zRomanaState>;

export const zRomanaArrivalSummary = zArrivalSummary.extend({ romana: zRomanaState });
export type RomanaArrivalSummary = z.infer<typeof zRomanaArrivalSummary>;

export const zRomanaArrivalDetail = zRomanaArrivalSummary.extend({
  incidents: z.array(zArrivalIncident),
  events: z.array(zArrivalEvent),
});
export type RomanaArrivalDetail = z.infer<typeof zRomanaArrivalDetail>;

export const zRomanaListResponse = z.object({
  items: z.array(zRomanaArrivalSummary),
  total: z.number().int(),
  counters: z.object({
    expected: z.number().int(),
    docsPending: z.number().int(),
    ready: z.number().int(),
    onSite: z.number().int(),
    validated: z.number().int(),
    withIncident: z.number().int(),
    missed: z.number().int(),
    kgExpected: z.number(),
  }),
});
export type RomanaListResponse = z.infer<typeof zRomanaListResponse>;

export const zRomanaQuery = zArrivalQuery.extend({
  romanaStatus: zRomanaStatus.optional(),
});
export type RomanaQuery = z.infer<typeof zRomanaQuery>;

export const zRomanaCheckInInput = z.object({
  note: z.string().trim().max(240).optional(),
});
export type RomanaCheckInInput = z.infer<typeof zRomanaCheckInInput>;

export const zRomanaValidateInput = z.object({
  note: z.string().trim().max(240).optional(),
});
export type RomanaValidateInput = z.infer<typeof zRomanaValidateInput>;

export const zRomanaDocumentResponse = z.object({
  detail: zRomanaArrivalDetail,
  document: zRomanaDocument,
});
export type RomanaDocumentResponse = z.infer<typeof zRomanaDocumentResponse>;

// Reutilizar una foto en otros pedidos de la misma llegada: la cédula del
// chofer y el carnet de circulación son los mismos para todo el cliente.
export const zRomanaDocApplyInput = z.object({
  orderNumbers: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
});
export type RomanaDocApplyInput = z.infer<typeof zRomanaDocApplyInput>;

export const zRomanaDocApplyResponse = z.object({
  detail: zRomanaArrivalDetail,
  applied: z.array(z.string()),
  skipped: z.array(z.string()),
});
export type RomanaDocApplyResponse = z.infer<typeof zRomanaDocApplyResponse>;


// ---------- Notificaciones (campana + acuses) ----------
export const zNotification = z.object({
  id: z.string(),
  type: zNotificationType,
  title: z.string(),
  body: z.string().nullable(),
  entityType: z.string(),
  entityId: z.string(),
  linkPath: z.string(),
  actorName: z.string().nullable(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});
export type Notification = z.infer<typeof zNotification>;

export const zNotificationListResponse = z.object({
  items: z.array(zNotification),
  unread: z.number().int(),
});
export type NotificationListResponse = z.infer<typeof zNotificationListResponse>;

export const zNotificationReadInput = z
  .object({
    ids: z.array(z.string().min(1)).max(200).optional(),
    all: z.boolean().optional(),
  })
  .refine((value) => value.all === true || (value.ids?.length ?? 0) > 0, {
    message: 'Indica ids o all=true',
  });
export type NotificationReadInput = z.infer<typeof zNotificationReadInput>;

export const zNotificationQuery = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(12),
});
export type NotificationQuery = z.infer<typeof zNotificationQuery>;

// ---------- Salud del sistema ----------
export const zHealthResponse = z.object({
  status: z.enum(['ok', 'degraded']),
  uptimeSeconds: z.number(),
  database: z.enum(['up', 'down']),
  profit: z.enum(['connected', 'fixtures', 'unreachable', 'not_configured']),
  version: z.string(),
});
export type HealthResponse = z.infer<typeof zHealthResponse>;

// ---------- Respuesta de error consistente ----------
export const zApiError = z.object({
  statusCode: z.number().int(),
  message: z.string(),
  details: z.unknown().optional(),
  correlationId: z.string().optional(),
});
export type ApiError = z.infer<typeof zApiError>;

// ============================================================
// Forecast (pronóstico de producción).
//   - Forecast MENSUAL por artículo: se lee de Profit
//     (`forecast.kg_mensual`), que viene en la presentación del artículo y se
//     normaliza a KILOGRAMOS (SAC × `uni_relac`; KG tal cual). Solo lectura.
//     `forecast.fecha` indica el mes de vigencia (primer día del mes).
//   - Reparto en 4 semanas (bloques 1-7 / 8-14 / 15-21 / 22-fin), editable
//     en Nexo. Por defecto = kg mensual × días del bloque ÷ días del mes.
// ============================================================
export const FORECAST_WEEK_INDEXES = [1, 2, 3, 4] as const;

const zYear = z.coerce.number().int().min(2020).max(2100);
const zMonth = z.coerce.number().int().min(1).max(12);

export const zForecastQuery = z.object({ year: zYear, month: zMonth });
export type ForecastQuery = z.infer<typeof zForecastQuery>;

export const zForecastSetWeeks = z.object({
  year: zYear,
  month: zMonth,
  weeks: z
    .array(z.object({ weekIndex: z.number().int().min(1).max(4), qty: z.coerce.number().min(0) }))
    .min(1),
});
export type ForecastSetWeeks = z.infer<typeof zForecastSetWeeks>;

export const zForecastWeekRange = z.object({
  weekIndex: z.number().int(),
  label: z.string(),
  from: z.string(),
  to: z.string(),
});
export type ForecastWeekRange = z.infer<typeof zForecastWeekRange>;

export const zForecastWeekRow = z.object({
  weekIndex: z.number().int(),
  // Cantidad asignada a la semana (editable), en kg.
  qty: z.number(),
  // Reparto sugerido del mes: kg_mensual × días del bloque ÷ días del mes.
  // Es el valor por defecto de `qty` y solo sirve para marcar ediciones.
  suggestedQty: z.number(),
});
export type ForecastWeekRow = z.infer<typeof zForecastWeekRow>;

export const zForecastRow = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  category: z.string().nullable(),
  kgPerUom: z.number().nullable(),
  stockTotal: z.number(),
  demandMonthQty: z.number(),
  demandMonthKg: z.number(),
  // Forecast mensual leído de Profit (`forecast.kg_mensual`), convertido a kg
  // según la presentación del artículo.
  monthlyQty: z.number(),
  // Referencia simple mes ÷ 4 (kg). El valor por defecto de `weeks` es el
  // reparto por días del bloque (`suggestedQty`).
  averageQty: z.number(),
  weeks: z.array(zForecastWeekRow),
  weeksTotalQty: z.number(),
});
export type ForecastRow = z.infer<typeof zForecastRow>;

export const zForecastResponse = z.object({
  year: z.number().int(),
  month: z.number().int(),
  weekRanges: z.array(zForecastWeekRange),
  rows: z.array(zForecastRow),
  // false = no se pudo leer `forecast`; la UI avisa y muestra 0.
  profitForecastAvailable: z.boolean(),
});
export type ForecastResponse = z.infer<typeof zForecastResponse>;

// Reporte/plan de producción semanal.
//
// Todas las cifras de gestión van en KILOGRAMOS: el forecast de Profit ya viene
// normalizado a kg y la demanda/venta se convierten con kg por saco. Los sacos
// solo se derivan para presentación (`*Sacks`), nunca se suman entre artículos.
//
// Regla semanal (stock secuencial, no se repite la misma brecha 4 veces):
//   objetivo   = max(forecast de la semana, demanda de la semana)
//   despachable = min(stock al inicio, objetivo)
//   a producir = semana cerrada ? 0 : max(0, objetivo − stock al inicio)
//   stock siguiente = stock + a producir − consumo
//   consumo    = semana cerrada ? vendido + solicitado : objetivo
export const zForecastPlanWeek = z.object({
  weekIndex: z.number().int(),
  // La semana ya terminó: se lee como resultado (vendido vs forecast), sin
  // sugerencia de producción.
  closed: z.boolean(),
  // Forecast asignado a esa semana (kg, editable en el Asignador).
  forecastKg: z.number(),
  // Demanda real de pedidos activos con entrega efectiva en esa semana (kg).
  demandKg: z.number(),
  // La misma demanda en la unidad del artículo (sacos para SAC, kg para granel).
  demandQty: z.number(),
  // Kg despachados en la semana según notas de entrega (0 si Profit no respondió).
  soldKg: z.number(),
  // Importe despachado en la semana (USD): Σ reng_neto ÷ tasa de la nota.
  // `reng_neto` es el neto de la línea SIN IVA. 0 si Profit no respondió.
  soldUsd: z.number(),
  // Venta de la semana en sacos (solo SAC; null en granel).
  soldSacks: z.number().nullable(),
  // Existencia disponible al INICIO de la semana (kg), ya con el arrastre de
  // la producción y el consumo de las semanas anteriores.
  stockKg: z.number(),
  // Objetivo de la semana = max(forecast, demanda).
  objectiveKg: z.number(),
  // Existencia que cubre el objetivo (kg).
  availableKg: z.number(),
  // Faltante a producir en la semana (kg). 0 en semanas cerradas.
  toProduceKg: z.number(),
  // El mismo faltante en sacos (solo SAC; null en granel).
  toProduceSacks: z.number().nullable(),
  // Existencia que sobra sobre el objetivo (kg).
  excessKg: z.number(),
  // Vendido ÷ forecast de la semana (null sin forecast o sin venta).
  attainmentPct: z.number().nullable(),
  status: zAvailabilityStatus,
});
export type ForecastPlanWeek = z.infer<typeof zForecastPlanWeek>;

export const zForecastPlanRow = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  category: z.string().nullable(),
  kgPerUom: z.number().nullable(),
  // Existencia global y desglose por almacén, en la unidad del artículo
  // (Stock 03 / Stock 9999 / Stock 68).
  stockTotal: z.number(),
  stock03: z.number(),
  stock9999: z.number(),
  stock68: z.number(),
  // La misma existencia convertida a kg (Stock × kg por saco en SAC).
  stockKg: z.number(),
  forecastMonthKg: z.number(),
  averageQty: z.number(),
  demandMonthQty: z.number(),
  // Demanda del mes en kg (pedidos activos), para comparar con forecast y venta.
  demandMonthKg: z.number(),
  // Kg despachados en el mes según notas de entrega.
  soldMonthKg: z.number(),
  // Importe despachado en el mes (USD), con la tasa de cada nota.
  soldMonthUsd: z.number(),
  // Producción planificada del mes: kg y sacos (solo artículos SAC).
  productionMonthKg: z.number(),
  productionMonthSacks: z.number().nullable(),
  weeks: z.array(zForecastPlanWeek),
});
export type ForecastPlanRow = z.infer<typeof zForecastPlanRow>;

export const zForecastPlanResponse = z.object({
  year: z.number().int(),
  month: z.number().int(),
  weekRanges: z.array(zForecastWeekRange),
  // Corte del plan (America/Caracas): hoy en el mes en curso, último día en un
  // mes cerrado y null en un mes futuro.
  asOf: z.string().nullable(),
  // Semana en curso (1-4) o null si el mes está cerrado o es futuro.
  currentWeekIndex: z.number().int().nullable(),
  // false si Profit no devolvió los despachos: la UI avisa y no pinta ceros falsos.
  salesAvailable: z.boolean(),
  // Tasa Bs/US$ vigente hoy (`dbo.tasas`), para expresar el importe en Bs.
  // null si no se pudo leer: la UI se queda en USD.
  exchangeRate: z.number().nullable(),
  rows: z.array(zForecastPlanRow),
  totals: z.object({
    forecastKg: z.number(),
    soldKg: z.number(),
    // Importe vendido del mes en USD (Σ notas de entrega ÷ tasa de la nota).
    soldUsd: z.number(),
    demandKg: z.number(),
    productionKg: z.number(),
  }),
});
export type ForecastPlanResponse = z.infer<typeof zForecastPlanResponse>;

// ============================================================
// Ventas del mes vs Forecast (run-rate).
//
//  · Fuente de venta: notas de entrega NO anuladas de Profit (`dbo.not_ent` +
//    `dbo.reng_nde` + `dbo.art`), solo línea `ABA`. En este Profit ambas tablas
//    usan `fact_num` como llave. Venta neta = venta bruta (no hay renglones
//    anulados ni negativos en `reng_nde`). NUNCA se escribe en Profit.
//  · Corte: se comparan días COMPLETOS (ayer). El día en curso se puede
//    incluir con `includeToday`, pero por defecto queda fuera para no hundir
//    la proyección con un despacho parcial.
//  · Días hábiles: lunes a sábado (el domingo casi no se despacha). El modo
//    `CALENDAR` existe para contrastar contra el calendario completo.
// ============================================================
export const FORECAST_SALES_BASES = ['WORKING', 'CALENDAR'] as const;
export const zForecastSalesBasis = z.enum(FORECAST_SALES_BASES);
export type ForecastSalesBasis = z.infer<typeof zForecastSalesBasis>;

export const FORECAST_SALES_STATUSES = ['OPEN', 'CLOSED', 'FUTURE'] as const;
export const zForecastSalesStatus = z.enum(FORECAST_SALES_STATUSES);
export type ForecastSalesStatus = z.infer<typeof zForecastSalesStatus>;

// De dónde salió la meta del mes del informe:
//   LIVE     = leída de `forecast` ahora mismo (mes en curso/futuro o cerrado
//              sin snapshot).
//   CAPTURED = mes en curso sin lectura viva disponible; se usa la captura local.
//   SNAPSHOT = mes cerrado con la meta guardada en `ForecastTarget`.
//   NONE     = no hay meta para ese mes.
export const FORECAST_SALES_SOURCES = ['LIVE', 'CAPTURED', 'SNAPSHOT', 'NONE'] as const;
export const zForecastSalesSource = z.enum(FORECAST_SALES_SOURCES);
export type ForecastSalesSource = z.infer<typeof zForecastSalesSource>;

// `?includeToday=false` llega como string: z.coerce.boolean() lo volvería
// `true` (cualquier cadena no vacía es truthy), por eso se normaliza a mano.
const zForecastSalesBool = z.preprocess(
  (value) => value === true || value === 'true' || value === '1' || value === 1,
  z.boolean(),
);

export const zForecastSalesQuery = z.object({
  // Sin año/mes se usa el mes en curso en America/Caracas.
  year: zYear.optional(),
  month: zMonth.optional(),
  // Ventana histórica para el promedio de comparación (meses cerrados).
  months: z.coerce.number().int().min(3).max(24).default(6),
  basis: zForecastSalesBasis.default('WORKING'),
  includeToday: zForecastSalesBool.default(false),
});
export type ForecastSalesQuery = z.infer<typeof zForecastSalesQuery>;

export const zForecastSalesDays = z.object({
  inMonth: z.number().int(),
  elapsed: z.number().int(),
  remaining: z.number().int(),
  workingInMonth: z.number().int(),
  workingElapsed: z.number().int(),
  workingRemaining: z.number().int(),
  // Hoy en la zona del negocio (America/Caracas), no la del servidor.
  today: z.string(),
  // Último día completo contado (null en un mes futuro).
  cut: z.string().nullable(),
});
export type ForecastSalesDays = z.infer<typeof zForecastSalesDays>;

// Desglose por artículo de un día con despachos (panel «Ventas del día»).
// La descripción y la UOM se resuelven con `rows` para no duplicarlas.
export const zForecastSalesDayProduct = z.object({
  productCode: z.string(),
  kg: z.number(),
  units: z.number(),
});
export type ForecastSalesDayProduct = z.infer<typeof zForecastSalesDayProduct>;

export const zForecastSalesDaily = z.object({
  date: z.string(),
  actualKg: z.number(),
  actualUnits: z.number(),
  invoiceCount: z.number().int(),
  // Kg comprometidos en pedidos activos cuya entrega efectiva cae ese día
  // (fecha tentativa ?? fecha de Profit). Alimenta el pronóstico de la barra.
  pendingKg: z.number().default(0),
  // Pedidos distintos que aportan esos kg (una nota puede traer varios renglones).
  pendingOrders: z.number().int().default(0),
  // Artículos despachados ese día, ordenados por kg descendente.
  products: z.array(zForecastSalesDayProduct).default([]),
  // Null después del corte: la línea real no se dibuja a futuro.
  cumulativeKg: z.number().nullable(),
  // Proyección desde el corte hasta fin de mes (null antes del corte).
  projectedCumulativeKg: z.number().nullable(),
  // Ritmo uniforme del forecast (null sin meta).
  forecastCumulativeKg: z.number().nullable(),
});
export type ForecastSalesDaily = z.infer<typeof zForecastSalesDaily>;

export const zForecastSalesHistory = z.object({
  year: z.number().int(),
  month: z.number().int(),
  actualKg: z.number(),
  actualUnits: z.number(),
  // Meta histórica: snapshot congelado o, si no hay, la de `forecast`.
  forecastKg: z.number().nullable(),
});
export type ForecastSalesHistory = z.infer<typeof zForecastSalesHistory>;

export const zForecastSalesRow = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  kgPerUom: z.number().nullable(),
  // Meta que usa el informe: viva de `forecast` o capturada (mes cerrado).
  forecastKg: z.number(),
  // Meta guardada en `ForecastTarget` (histórico). Puede diferir de `forecastKg`
  // si Profit cambió la meta después de congelarla.
  forecastCapturedKg: z.number().nullable().default(null),
  // Meta leída de `forecast` cuando manda la lectura viva; null si el mes
  // cerrado conserva su snapshot congelado.
  forecastLiveKg: z.number().nullable().default(null),
  // Primera captura de la meta y detección de un cambio posterior.
  forecastCapturedAt: z.string().nullable().default(null),
  forecastDriftAt: z.string().nullable().default(null),
  actualKg: z.number(),
  actualUnits: z.number(),
  // Solo para artículos SAC (kg / kg por saco). Null en granel.
  actualSacks: z.number().nullable(),
  dailyAvgKg: z.number(),
  projectedKg: z.number().nullable(),
  attainmentPct: z.number().nullable(),
  projectedAttainmentPct: z.number().nullable(),
  gapKg: z.number().nullable(),
  requiredDailyKg: z.number().nullable(),
  historicalAvgKg: z.number().nullable(),
  vsHistoricalPct: z.number().nullable(),
  lastInvoiceDate: z.string().nullable(),
  history: z.array(zForecastSalesHistory),
});
export type ForecastSalesRow = z.infer<typeof zForecastSalesRow>;

export const zForecastSalesResponse = z.object({
  year: z.number().int(),
  month: z.number().int(),
  // Fecha de corte efectiva (yyyy-mm-dd) en America/Caracas.
  asOf: z.string().nullable(),
  basis: zForecastSalesBasis,
  status: zForecastSalesStatus,
  // false = Profit no respondió: la UI avisa, no muestra ceros como ventas.
  salesAvailable: z.boolean(),
  // false = no se pudo leer `forecast`.
  forecastAvailable: z.boolean(),
  // Origen de la meta: `forecast` en vivo, snapshot local o sin meta.
  forecastSource: zForecastSalesSource,
  days: zForecastSalesDays,
  totals: z.object({
    forecastKg: z.number(),
    actualKg: z.number(),
    actualUnits: z.number(),
    // Cartera comprometida del mes: pedidos activos con entrega dentro del mes.
    pendingKg: z.number(),
    pendingOrders: z.number().int(),
    dailyAvgKg: z.number(),
    projectedKg: z.number().nullable(),
    attainmentPct: z.number().nullable(),
    projectedAttainmentPct: z.number().nullable(),
    gapKg: z.number().nullable(),
    requiredDailyKg: z.number().nullable(),
    historicalAvgKg: z.number().nullable(),
    vsHistoricalPct: z.number().nullable(),
    invoiceCount: z.number().int(),
    lastInvoiceDate: z.string().nullable(),
  }),
  daily: z.array(zForecastSalesDaily),
  history: z.array(zForecastSalesHistory),
  rows: z.array(zForecastSalesRow),
  generatedAt: z.string(),
});
export type ForecastSalesResponse = z.infer<typeof zForecastSalesResponse>;

// ============================================================
// Detalle de un día (`GET /forecast/sales/day`).
//
// Alimenta el modal «Desglose del día»: se pide solo al abrir un día concreto
// para no engordar el informe mensual con todas las combinaciones
// cliente × artículo. La venta es la misma fuente que `salesReport` (notas de
// entrega no anuladas, línea ABA), así los kg del modal cuadran con la barra.
// ============================================================

export const zForecastSalesDayQuery = z.object({
  // Día concreto en la zona del negocio (`yyyy-mm-dd`).
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato yyyy-mm-dd'),
});
export type ForecastSalesDayQuery = z.infer<typeof zForecastSalesDayQuery>;

// Producto comprado por un cliente dentro del día.
export const zForecastSalesDayCustomerProduct = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  // Kg de la presentación (uni_relac). Null en granel o sin relación.
  kgPerUom: z.number().nullable(),
  kg: z.number(),
  units: z.number(),
  // Solo para artículos SAC (kg / kg por saco). Null en granel.
  sacks: z.number().nullable(),
});
export type ForecastSalesDayCustomerProduct = z.infer<typeof zForecastSalesDayCustomerProduct>;

export const zForecastSalesDayCustomer = z.object({
  customerCode: z.string(),
  customerName: z.string(),
  kg: z.number(),
  units: z.number(),
  /** Participación del cliente en el total del día (% sobre kg). */
  sharePct: z.number().nullable(),
  products: z.array(zForecastSalesDayCustomerProduct),
});
export type ForecastSalesDayCustomer = z.infer<typeof zForecastSalesDayCustomer>;

export const zForecastSalesDayDetailProduct = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  kgPerUom: z.number().nullable(),
  kg: z.number(),
  units: z.number(),
  // Solo para artículos SAC (kg / kg por saco). Null en granel.
  sacks: z.number().nullable(),
  /** Participación del producto en el total del día (% sobre kg). */
  sharePct: z.number().nullable(),
});
export type ForecastSalesDayDetailProduct = z.infer<typeof zForecastSalesDayDetailProduct>;

// Renglón de un pedido pendiente con entrega efectiva en el día. Se calcula
// sobre la cartera local (Profit + fecha tentativa), no sobre `reng_nde`.
export const zForecastSalesDayPendingLine = z.object({
  orderNumber: z.string(),
  // Nº de renglón dentro del pedido: identifica la línea junto al artículo.
  lineNumber: z.number().int(),
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  kg: z.number(),
  pendingQty: z.number(),
  // Fecha original de Profit y tentativa local (null si no se movió).
  requestedDate: z.string().nullable(),
  tentativeDate: z.string().nullable(),
  authorized: z.boolean().nullable(),
});
export type ForecastSalesDayPendingLine = z.infer<typeof zForecastSalesDayPendingLine>;

export const zForecastSalesDayPendingCustomer = z.object({
  customerCode: z.string(),
  customerName: z.string(),
  kg: z.number(),
  orderCount: z.number().int(),
  /** % sobre el total pendiente del día. */
  sharePct: z.number().nullable(),
  lines: z.array(zForecastSalesDayPendingLine),
});
export type ForecastSalesDayPendingCustomer = z.infer<typeof zForecastSalesDayPendingCustomer>;

export const zForecastSalesDayPendingProduct = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  kg: z.number(),
  orderCount: z.number().int(),
  /** % sobre el total pendiente del día. */
  sharePct: z.number().nullable(),
});
export type ForecastSalesDayPendingProduct = z.infer<typeof zForecastSalesDayPendingProduct>;

export const zForecastSalesDayDetail = z.object({
  date: z.string(),
  // false = Profit no respondió: el modal avisa, no pinta ceros como ventas.
  available: z.boolean(),
  kg: z.number(),
  units: z.number(),
  products: z.array(zForecastSalesDayDetailProduct),
  customers: z.array(zForecastSalesDayCustomer),
  // Cartera local: pedidos activos con entrega efectiva ese día (tentativa o
  // la fecha de Profit). `pendingAvailable` false = falló la BD local.
  pendingAvailable: z.boolean().default(true),
  pendingKg: z.number().default(0),
  pendingOrders: z.number().int().default(0),
  pendingProducts: z.array(zForecastSalesDayPendingProduct).default([]),
  pendingCustomers: z.array(zForecastSalesDayPendingCustomer).default([]),
  // true si Profit devolvió más filas que el límite de la consulta.
  truncated: z.boolean(),
  generatedAt: z.string(),
});
export type ForecastSalesDayDetail = z.infer<typeof zForecastSalesDayDetail>;

// ============================================================
// Vendedor vs Forecast (módulo `/vendedor`)
//
// Dos criterios de atribución:
//  · PORTFOLIO (por defecto): cada cliente pertenece al vendedor que tiene
//    asignado hoy en Profit (`clientes.co_ven`). La cartera se muestra
//    completa, aunque el cliente no haya comprado.
//  · NOTE: la venta se atribuye al vendedor que firmó la nota de entrega
//    (`not_ent.co_ven`), como en la versión anterior.
//
// La meta de la empresa (la misma del informe «Ventas vs Forecast») se reparte
// entre los vendedores según su participación histórica en los meses cerrados
// de la ventana consultada y, dentro de cada vendedor, entre sus clientes con
// la misma regla.
//
// Σ cuotas = 100 % y Σ metas por vendedor = meta de la empresa (el residuo de
// redondeo se ajusta en el vendedor/cliente de mayor peso). Sin histórico se
// usa un reparto igualitario marcado como `EQUAL_FALLBACK`; sin meta los
// porcentajes son `null`, nunca `Infinity`.
// ============================================================
export const FORECAST_SELLER_ALLOCATION_BASES = ['HISTORY', 'EQUAL_FALLBACK', 'NONE'] as const;
export const zForecastSellerAllocationBasis = z.enum(FORECAST_SELLER_ALLOCATION_BASES);
export type ForecastSellerAllocationBasis = z.infer<typeof zForecastSellerAllocationBasis>;

export const FORECAST_SELLER_ATTRIBUTIONS = ['PORTFOLIO', 'NOTE'] as const;
export const zForecastSellerAttribution = z.enum(FORECAST_SELLER_ATTRIBUTIONS);
export type ForecastSellerAttribution = z.infer<typeof zForecastSellerAttribution>;

// Query propia del informe: agrega el criterio y el refresco explícito (el
// botón «Actualizar» ignora la caché de 5 minutos del API).
export const zForecastSellersQuery = zForecastSalesQuery.extend({
  attribution: zForecastSellerAttribution.default('PORTFOLIO'),
  refresh: zForecastSalesBool.default(false),
});
export type ForecastSellersQuery = z.infer<typeof zForecastSellersQuery>;

// Detalle contextual del expediente: notas y productos de un cliente en el
// mes del informe. No necesita la ventana histórica (`months`), porque el
// detalle es del mes clicado; la atribución se conserva para etiquetar.
export const zForecastSellerDetailQuery = zForecastSalesQuery.omit({ months: true }).extend({
  attribution: zForecastSellerAttribution.default('PORTFOLIO'),
  // Opcional: acota las notas/productos a un artículo (drill-down de Productos).
  productCode: z.string().trim().max(40).optional(),
});
export type ForecastSellerDetailQuery = z.infer<typeof zForecastSellerDetailQuery>;

// Métricas de run-rate compartidas por vendedores y clientes (mismo motor que
// el informe de ventas: corte a ayer y días hábiles lun–sáb).
const zForecastRunRateFields = {
  dailyAvgKg: z.number(),
  projectedKg: z.number().nullable(),
  attainmentPct: z.number().nullable(),
  projectedAttainmentPct: z.number().nullable(),
  gapKg: z.number().nullable(),
  requiredDailyKg: z.number().nullable(),
  historicalAvgKg: z.number().nullable(),
  vsHistoricalPct: z.number().nullable(),
};

export const zForecastSellerHistory = z.object({
  year: z.number().int(),
  month: z.number().int(),
  actualKg: z.number(),
});
export type ForecastSellerHistory = z.infer<typeof zForecastSellerHistory>;

export const zForecastSellerDaily = z.object({
  date: z.string(),
  actualKg: z.number(),
  invoiceCount: z.number().int(),
  // Null después del corte (la línea real no se dibuja a futuro).
  cumulativeKg: z.number().nullable(),
  projectedCumulativeKg: z.number().nullable(),
  // Ritmo uniforme de la cuota (null sin meta).
  forecastCumulativeKg: z.number().nullable(),
});
export type ForecastSellerDaily = z.infer<typeof zForecastSellerDaily>;

// Facturación del vendedor: los dos libros del módulo.
//
//  · facturado: notas de entrega firmadas por el vendedor, sea o no su cliente.
//  · cartera: venta de los clientes asignados en Profit, la firme él u otro.
//  · carteraByOthers: parte de su cartera que facturó otro vendedor (la fuga).
export const zForecastSellerBilling = z.object({
  facturadoKg: z.number(),
  /** Facturado por él a clientes de su propia cartera. */
  facturadoOwnPortfolioKg: z.number(),
  /** Facturado a clientes de otras carteras o sin cartera asignada. */
  facturadoOutsideKg: z.number(),
  carteraKg: z.number(),
  /** Toda la cartera facturada por otros (incluye cuentas internas). */
  carteraByOthersKg: z.number(),
  /** Parte facturada por otros vendedores reales (la fuga accionable). */
  carteraByOthersExternalKg: z.number(),
  /** Parte facturada por cuentas internas de Profit (001/004). */
  carteraByOthersInternalKg: z.number(),
  /** % de la cartera que facturó otro (incluye internas). */
  carteraByOthersPct: z.number().nullable(),
  /** Clientes a los que les firmó al menos una nota en el mes. */
  facturadoClients: z.number().int(),
  /** Clientes de su cartera con venta de otro vendedor real. */
  leakedClients: z.number().int(),
  /** Clientes de su cartera con venta de una cuenta interna. */
  internalClients: z.number().int(),
});
export type ForecastSellerBilling = z.infer<typeof zForecastSellerBilling>;

export const zForecastSellerClientRow = z.object({
  clientCode: z.string(),
  clientName: z.string(),
  customerType: z.string().nullable(),
  // Vendedor que tiene asignado el cliente en la cartera de Profit.
  assignedSellerCode: z.string(),
  assignedSellerName: z.string(),
  // Kg del mes de este cliente facturados por un vendedor distinto al de la
  // fila. En modo NOTE marca la cartera del cliente; en PORTFOLIO, la nota.
  otherSellerKg: z.number(),
  otherSellerNames: z.array(z.string()),
  // Detalle de quién facturó: código, nombre y si es cuenta interna.
  otherSellers: z
    .array(
      z.object({
        code: z.string(),
        name: z.string(),
        internal: z.boolean(),
      }),
    )
    .default([]),
  // Kg de otros vendedores reales y de cuentas internas (suman otherSellerKg).
  otherSellerExternalKg: z.number().default(0),
  otherSellerInternalKg: z.number().default(0),
  // Vista Cartera: clientes asignados en Profit.
  carteraHistoricalKg: z.number(),
  carteraCurrentKg: z.number(),
  carteraTargetKg: z.number(),
  carteraQuotaPct: z.number().nullable(),
  carteraShareOfSellerPct: z.number().nullable(),
  // Vista Nota: solo las notas firmadas por el vendedor.
  noteHistoricalKg: z.number(),
  noteCurrentKg: z.number(),
  noteTargetKg: z.number(),
  noteQuotaPct: z.number().nullable(),
  noteShareOfSellerPct: z.number().nullable(),
  // Kg de los meses cerrados de la ventana según el criterio elegido.
  historicalKg: z.number(),
  // % de la venta histórica de su vendedor (null si el vendedor no tiene base).
  shareOfSellerPct: z.number().nullable(),
  // % de la meta de la empresa que le toca a este cliente.
  quotaPct: z.number().nullable(),
  // Meta asignada al cliente = meta del vendedor × shareOfSellerPct.
  targetKg: z.number(),
  actualKg: z.number(),
  actualUnits: z.number(),
  invoiceCount: z.number().int(),
  // Notas del mes por cada libro (el elegido va en `invoiceCount`).
  carteraInvoiceCount: z.number().int().default(0),
  noteInvoiceCount: z.number().int().default(0),
  lastInvoiceDate: z.string().nullable(),
  // Cliente sin histórico que ya compró en el mes: suma venta, no tiene meta.
  isNew: z.boolean(),
  // Cartera comprometida del mes: pedidos activos con entrega dentro del mes.
  pendingKg: z.number().default(0),
  // Venta + cartera comprometida: lo que se espera del cliente al cierre.
  expectedKg: z.number().default(0),
  // Mejor mes de venta real de los últimos 12 meses (capacidad demostrada).
  bestMonthKg: z.number().default(0),
  // Capacidad real = max(mejor mes 12m, esperado). Nunca es un número inventado.
  capacityKg: z.number().default(0),
  // Margen real para crecer = max(0, capacidad − esperado).
  headroomKg: z.number().default(0),
  // Kg del plan de cierre de brecha asignados a este cliente según su margen.
  closingPlanKg: z.number().default(0),
  ...zForecastRunRateFields,
});
export type ForecastSellerClientRow = z.infer<typeof zForecastSellerClientRow>;

// ---------- Detalle contextual del cliente en el expediente ----------
//
// Devuelve las notas individuales del mes con los dos libros de la fila
// (vendedor de la nota y vendedor de la cartera del cliente), más los
// productos agregados. El frontend elige la vista (Facturado / Mi cartera /
// Facturado por otros) y los totales cuadran con la fila clicada.
export const zForecastSellerNoteRow = z.object({
  number: z.string(),
  date: z.string().nullable(),
  kg: z.number(),
  units: z.number(),
  lines: z.number().int(),
  noteSellerCode: z.string(),
  noteSellerName: z.string(),
  portfolioSellerCode: z.string(),
  portfolioSellerName: z.string(),
  noteSellerInternal: z.boolean(),
});
export type ForecastSellerNoteRow = z.infer<typeof zForecastSellerNoteRow>;

export const zForecastSellerClientProductRow = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  kg: z.number(),
  notes: z.number().int(),
  ownKg: z.number(),
  ownNotes: z.number().int(),
  otherKg: z.number(),
  otherNotes: z.number().int(),
});
export type ForecastSellerClientProductRow = z.infer<typeof zForecastSellerClientProductRow>;

export const zForecastSellerClientDetailTotals = z.object({
  allKg: z.number(),
  allNotes: z.number().int(),
  ownKg: z.number(),
  ownNotes: z.number().int(),
  otherKg: z.number(),
  otherNotes: z.number().int(),
  otherExternalKg: z.number(),
  otherInternalKg: z.number(),
  lastInvoiceDate: z.string().nullable(),
});
export type ForecastSellerClientDetailTotals = z.infer<typeof zForecastSellerClientDetailTotals>;

export const zForecastSellerClientDetailResponse = z.object({
  sellerCode: z.string(),
  sellerName: z.string(),
  clientCode: z.string(),
  clientName: z.string(),
  year: z.number().int(),
  month: z.number().int(),
  basis: zForecastSalesBasis,
  includeToday: z.boolean(),
  attribution: zForecastSellerAttribution,
  productCode: z.string().nullable(),
  notes: z.array(zForecastSellerNoteRow),
  products: z.array(zForecastSellerClientProductRow),
  // false = no se pudieron leer los productos; las notas siguen siendo válidas.
  productsAvailable: z.boolean(),
  totals: zForecastSellerClientDetailTotals,
  available: z.boolean(),
  source: z.enum(['profit', 'fixtures']),
});
export type ForecastSellerClientDetailResponse = z.infer<typeof zForecastSellerClientDetailResponse>;

export const zForecastSellerProductClientRow = z.object({
  clientCode: z.string(),
  clientName: z.string(),
  customerType: z.string().nullable(),
  carteraKg: z.number(),
  ownKg: z.number(),
  otherKg: z.number(),
  otherExternalKg: z.number(),
  otherInternalKg: z.number(),
  carteraNotes: z.number().int(),
  ownNotes: z.number().int(),
  lastInvoiceDate: z.string().nullable(),
});
export type ForecastSellerProductClientRow = z.infer<typeof zForecastSellerProductClientRow>;

export const zForecastSellerProductClientsResponse = z.object({
  sellerCode: z.string(),
  sellerName: z.string(),
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  year: z.number().int(),
  month: z.number().int(),
  basis: zForecastSalesBasis,
  includeToday: z.boolean(),
  attribution: zForecastSellerAttribution,
  clients: z.array(zForecastSellerProductClientRow),
  totals: z.object({
    carteraKg: z.number(),
    ownKg: z.number(),
    otherKg: z.number(),
    carteraNotes: z.number().int(),
    ownNotes: z.number().int(),
    clientCount: z.number().int(),
    noteClientCount: z.number().int(),
    lastInvoiceDate: z.string().nullable(),
  }),
  available: z.boolean(),
  source: z.enum(['profit', 'fixtures']),
});
export type ForecastSellerProductClientsResponse = z.infer<typeof zForecastSellerProductClientsResponse>;

// Cobranza del mes del vendedor (solo lectura, Profit).
// El % se pondera por monto en USD: no basta con contar facturas, porque una
// factura pequeña atrasada no debe pesar igual que una grande pagada a tiempo.
export const zForecastSellerCollection = z.object({
  // false = no se pudo leer la cobranza en Profit (la ficha muestra «—»).
  available: z.boolean(),
  onTimePct: z.number().nullable(),
  onTimeAmountUsd: z.number(),
  lateAmountUsd: z.number(),
  collectedAmountUsd: z.number(),
  // Días desde la emisión de la factura hasta el cobro (ponderado por monto).
  averageDays: z.number().nullable(),
  // Días desde el vencimiento hasta el cobro de lo que llegó tarde.
  averageLateDays: z.number().nullable(),
  paymentCount: z.number().int(),
  onTimePaymentCount: z.number().int(),
  latePaymentCount: z.number().int(),
  // Vencido pendiente de cobro hoy (solo se lee en el mes en curso).
  overdueUsd: z.number().nullable(),
});
export type ForecastSellerCollection = z.infer<typeof zForecastSellerCollection>;

// Activación de la cartera asignada en Profit. Se calcula con ventanas fijas
// (12 meses para «nuevo», 3 meses para «reactivado») para que la cuota no
// cambie según la ventana histórica que el usuario elija en la pantalla.
export const zForecastSellerActivation = z.object({
  // false = no se pudo leer la cartera de Profit.
  available: z.boolean(),
  assignedClients: z.number().int(),
  activeClients: z.number().int(),
  inertClients: z.number().int(),
  activationPct: z.number().nullable(),
  reactivatedClients: z.number().int(),
  newClients: z.number().int(),
});
export type ForecastSellerActivation = z.infer<typeof zForecastSellerActivation>;

export const zForecastSellerRow = z.object({
  sellerCode: z.string(),
  sellerName: z.string(),
  // Cuenta interna de Profit (001 LA EMPRESA, 004 EQUIPO DE VENTAS).
  isInternal: z.boolean(),
  // Vista Cartera y vista Nota en paralelo.
  carteraHistoricalKg: z.number(),
  carteraCurrentKg: z.number(),
  carteraQuotaPct: z.number().nullable(),
  carteraTargetKg: z.number(),
  noteHistoricalKg: z.number(),
  noteCurrentKg: z.number(),
  noteQuotaPct: z.number().nullable(),
  noteTargetKg: z.number(),
  // Los dos libros del módulo: facturado por él y cartera asignada.
  billing: zForecastSellerBilling,
  carteraHistory: z.array(zForecastSellerHistory),
  noteHistory: z.array(zForecastSellerHistory),
  // Fuga histórica: cartera de la ventana facturada por otros (incluye internas).
  carteraByOthersHistory: z.array(zForecastSellerHistory).default([]),
  // Clientes de la unión: su cartera asignada + los clientes a los que les
  // firmó una nota (pueden estar asignados a otro vendedor).
  clientCount: z.number().int(),
  // Clientes activos asignados en la cartera de Profit (aunque no compren).
  assignedClientCount: z.number().int(),
  // Clientes con venta en la ventana histórica.
  windowClientCount: z.number().int(),
  // Clientes con venta en el mes del informe.
  activeClientCount: z.number().int(),
  invoiceCount: z.number().int(),
  // Kg del mes firmados por este vendedor en la nota de entrega.
  executedKg: z.number(),
  // Kg históricos firmados por este vendedor en la nota de entrega.
  executedHistoricalKg: z.number(),
  // Kg del mes de su cartera facturados por otro vendedor.
  otherSellerKg: z.number(),
  // Cartera comprometida del mes: pedidos activos de sus clientes.
  pendingKg: z.number().default(0),
  // Proyección + cartera comprometida de sus clientes.
  expectedKg: z.number().default(0),
  // Kg del plan de cierre asignados a sus clientes (Σ de los clientes).
  closingPlanKg: z.number().default(0),
  // Kg históricos de la ventana (base de la cuota).
  historicalKg: z.number(),
  // % de la venta histórica de la empresa. Null si no hay histórico.
  sharePct: z.number().nullable(),
  // % de la venta DEL MES de la empresa (representación actual).
  currentSharePct: z.number().nullable(),
  // % de la meta de la empresa que le toca (la cuota que debe cumplir).
  quotaPct: z.number().nullable(),
  // Meta asignada (kg) = meta de la empresa × quotaPct.
  targetKg: z.number(),
  actualKg: z.number(),
  actualUnits: z.number(),
  lastInvoiceDate: z.string().nullable(),
  ...zForecastRunRateFields,
  history: z.array(zForecastSellerHistory),
  daily: z.array(zForecastSellerDaily),
  // Cobranza del mes y activación de su cartera (fichas del expediente).
  collection: zForecastSellerCollection,
  activation: zForecastSellerActivation,
  clients: z.array(zForecastSellerClientRow),
});
export type ForecastSellerRow = z.infer<typeof zForecastSellerRow>;

export const zForecastSellersResponse = z.object({
  year: z.number().int(),
  month: z.number().int(),
  asOf: z.string().nullable(),
  // Alcance del informe para la sesión actual. «OWN» = el usuario solo ve su
  // propia cartera (alcance «Unitario», sin `vendedor:view_all`); «UNASSIGNED»
  // = no tiene código de vendedor asignado y no puede ver datos de nadie.
  scope: z.enum(['ALL', 'OWN', 'UNASSIGNED']).default('ALL'),
  scopeSellerCode: z.string().nullable().default(null),
  basis: zForecastSalesBasis,
  status: zForecastSalesStatus,
  // false = Profit no respondió: la UI avisa, no muestra ceros como ventas.
  salesAvailable: z.boolean(),
  forecastAvailable: z.boolean(),
  forecastSource: zForecastSalesSource,
  // Meta viva de Profit y snapshot local: si difieren, la UI avisa del cambio.
  forecastLiveKg: z.number().nullable().default(null),
  forecastCapturedKg: z.number().nullable().default(null),
  forecastCapturedAt: z.string().nullable().default(null),
  // Última detección de cambio en Profit con el mes ya capturado.
  forecastDriftAt: z.string().nullable().default(null),
  // Criterio realmente aplicado: si la cartera falla, cae a NOTE.
  attribution: zForecastSellerAttribution,
  // false = no se pudo leer la cartera de Profit; se usó la nota de entrega.
  assignmentAvailable: z.boolean(),
  // Cómo se repartió la meta: histórico, igualitario de respaldo o sin meta.
  allocationBasis: zForecastSellerAllocationBasis,
  // true = hay brecha y mes en curso: se calculó el plan de cierre.
  closingPlanAvailable: z.boolean().default(false),
  days: zForecastSalesDays,
  totals: z.object({
    forecastKg: z.number(),
    actualKg: z.number(),
    actualUnits: z.number(),
    ...zForecastRunRateFields,
    // Cartera comprometida del mes (pedidos activos de la cartera).
    pendingKg: z.number().default(0),
    // Venta proyectada + cartera comprometida.
    expectedKg: z.number().default(0),
    // Brecha del plan: max(0, meta − esperado). 0 = la red ya cierra en meta.
    closingGapKg: z.number().default(0),
    // Parte de la brecha cubierta con capacidad real de los clientes.
    closingCoveredKg: z.number().default(0),
    // Brecha que la cartera actual no puede absorber (no se inventa).
    closingUncoveredKg: z.number().default(0),
    invoiceCount: z.number().int(),
    lastInvoiceDate: z.string().nullable(),
    sellerCount: z.number().int(),
    // Clientes de la unión (cartera + firmados) y desglose de la cartera.
    clientCount: z.number().int(),
    // Cartera activa completa de Profit.
    assignedClientCount: z.number().int(),
    // Clientes con venta en la ventana histórica.
    windowClientCount: z.number().int(),
    // Clientes con venta en el mes del informe.
    activeClientCount: z.number().int(),
    // Totales de los dos libros y de la fuga de cartera.
    billing: zForecastSellerBilling,
    // Fuga histórica de la red (Σ de los vendedores).
    carteraByOthersHistory: z.array(zForecastSellerHistory).default([]),
  }),
  // Serie de la red completa (misma forma que el informe de ventas).
  daily: z.array(zForecastSalesDaily),
  sellers: z.array(zForecastSellerRow),
  generatedAt: z.string(),
});
export type ForecastSellersResponse = z.infer<typeof zForecastSellersResponse>;

// ============================================================
// Cuotas mensuales de activación por vendedor.
//
// Las fija quien tenga el permiso `vendedor_cuotas:update` (ADMIN por sistema
// y cualquier rol/usuario al que se le conceda). Son locales: no se escriben
// en Profit. La cuota de reactivación cuenta clientes de la cartera que
// vuelven a comprar después de 3 meses sin compra; la de nuevos, clientes sin
// compras en los 12 meses previos.
// ============================================================
export const zForecastSellerQuota = z.object({
  sellerCode: z.string(),
  year: z.number().int(),
  month: z.number().int(),
  reactivationQuota: z.number().int().nullable(),
  newClientsQuota: z.number().int().nullable(),
  updatedAt: z.string(),
});
export type ForecastSellerQuota = z.infer<typeof zForecastSellerQuota>;

export const zForecastSellerQuotasResponse = z.object({
  year: z.number().int(),
  month: z.number().int(),
  quotas: z.array(zForecastSellerQuota),
  generatedAt: z.string(),
});
export type ForecastSellerQuotasResponse = z.infer<typeof zForecastSellerQuotasResponse>;

export const zForecastSellerQuotaUpdate = z.object({
  sellerCode: z.string().trim().min(1).max(20),
  year: zYear,
  month: zMonth,
  // null = sin cuota (se muestra el avance, pero sin objetivo).
  reactivationQuota: z.number().int().min(0).max(100000).nullable(),
  newClientsQuota: z.number().int().min(0).max(100000).nullable(),
});
export type ForecastSellerQuotaUpdate = z.infer<typeof zForecastSellerQuotaUpdate>;

// ============================================================
// Productos vendidos por un vendedor (`/forecast/sellers/:code/products`).
//
// Devuelve el mismo cruce que el expediente: kg de su cartera asignada, kg
// firmados por él en la nota y kg de su cartera firmados por otros. Así la UI
// puede mostrar «lo que vendió y lo que no» también por producto.
// ============================================================
export const zForecastSellerProductRow = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  kgPerUom: z.number().nullable(),
  carteraCurrentKg: z.number(),
  carteraHistoricalKg: z.number(),
  noteCurrentKg: z.number(),
  noteHistoricalKg: z.number(),
  otherCurrentKg: z.number(),
  clientCount: z.number().int(),
  noteClientCount: z.number().int(),
  carteraShareOfSellerPct: z.number().nullable(),
  noteShareOfSellerPct: z.number().nullable(),
  lastInvoiceDate: z.string().nullable(),
});
export type ForecastSellerProductRow = z.infer<typeof zForecastSellerProductRow>;

export const zForecastSellerProductsResponse = z.object({
  sellerCode: z.string(),
  sellerName: z.string(),
  attribution: zForecastSellerAttribution,
  months: z.number().int(),
  products: z.array(zForecastSellerProductRow),
  generatedAt: z.string(),
});
export type ForecastSellerProductsResponse = z.infer<typeof zForecastSellerProductsResponse>;

// ============================================================
// Clientes vs meta histórica (`/forecast/sales/customers`).
//
// Cada cliente se mide contra SU promedio de los últimos 3 meses cerrados
// (solo meses con compra): esa es su meta de referencia del mes. La venta real
// del mes a la fecha se proyecta con el mismo run-rate que los productos
// (días hábiles lun–sáb, corte a ayer).
//
// La meta es un benchmark individual de cartera: NO sustituye ni se suma al
// `forecast` oficial de Profit. Los clientes se ordenan por meta descendente
// para priorizar a los que más volumen venían comprando. Cada producto del
// cliente lleva dos porcentajes:
//  · shareOfCustomerPct: peso del producto dentro de la compra del cliente.
//  · shareOfProductPct: peso del cliente dentro de la venta total del producto.
// ============================================================

/** Kg de un cliente en uno de los meses históricos (ventana de 3, cerrado). */
export const zForecastCustomerSalesHistoryMonth = z.object({
  year: z.number().int(),
  month: z.number().int(),
  kg: z.number(),
});
export type ForecastCustomerSalesHistoryMonth = z.infer<typeof zForecastCustomerSalesHistoryMonth>;

export const zForecastCustomerProductRow = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  kgPerUom: z.number().nullable(),
  /** Kg vendidos de este producto al cliente en el mes a la fecha. */
  kg: z.number(),
  units: z.number(),
  // Solo para artículos SAC (kg / kg por saco). Null en granel.
  sacks: z.number().nullable(),
  /** Peso del producto dentro de la compra total del cliente. */
  shareOfCustomerPct: z.number(),
  /** Peso del cliente dentro de la venta total de ese producto. */
  shareOfProductPct: z.number(),
});
export type ForecastCustomerProductRow = z.infer<typeof zForecastCustomerProductRow>;

export const zForecastCustomerSalesRow = z.object({
  customerCode: z.string(),
  customerName: z.string(),
  customerType: z.string().nullable(),
  vendor: z.string().nullable(),
  /** Kg de los 3 meses cerrados anteriores, en orden cronológico (incluye ceros). */
  history: z.array(zForecastCustomerSalesHistoryMonth),
  /** Meta del mes: promedio de los meses CON COMPRA de la ventana histórica. */
  targetKg: z.number(),
  /** Cuántos de los 3 meses históricos tuvieron compra (0–3). */
  targetMonths: z.number().int(),
  actualKg: z.number(),
  actualUnits: z.number(),
  /** % de la venta ABA del mes a la fecha que representa este cliente. */
  sharePct: z.number(),
  /** Productos con venta en el mes a la fecha. */
  productCount: z.number().int(),
  lastInvoiceDate: z.string().nullable(),
  // Run-rate del cliente contra su meta histórica (misma regla que productos).
  dailyAvgKg: z.number(),
  projectedKg: z.number().nullable(),
  attainmentPct: z.number().nullable(),
  projectedAttainmentPct: z.number().nullable(),
  gapKg: z.number().nullable(),
  requiredDailyKg: z.number().nullable(),
  products: z.array(zForecastCustomerProductRow),
});
export type ForecastCustomerSalesRow = z.infer<typeof zForecastCustomerSalesRow>;

export const zForecastCustomerSalesResponse = z.object({
  year: z.number().int(),
  month: z.number().int(),
  // Fecha de corte efectiva (yyyy-mm-dd) en America/Caracas.
  asOf: z.string().nullable(),
  status: zForecastSalesStatus,
  // false = Profit no respondió: la UI avisa, no muestra ceros como ventas.
  salesAvailable: z.boolean(),
  // Ventana histórica usada para la meta (3 meses cerrados, en orden).
  historyMonths: z.array(z.object({ year: z.number().int(), month: z.number().int() })),
  // false = falló la lectura del histórico: hay venta, pero sin meta por cliente.
  historyAvailable: z.boolean(),
  days: zForecastSalesDays,
  totals: z.object({
    actualKg: z.number(),
    actualUnits: z.number(),
    /** Suma de las metas históricas de los clientes (kg). */
    targetKg: z.number(),
    /** Suma de las proyecciones de cierre de los clientes (kg). */
    projectedKg: z.number().nullable(),
    /** Σ venta ÷ Σ meta × 100 (null sin meta). */
    attainmentPct: z.number().nullable(),
    /** Σ proyección ÷ Σ meta × 100 (null sin meta/proyección). */
    projectedAttainmentPct: z.number().nullable(),
    /** Clientes incluidos en la tabla (catálogo activo + venta + histórico). */
    customerCount: z.number().int(),
    /** Clientes con venta > 0. */
    activeCustomerCount: z.number().int(),
    /** Clientes con meta histórica > 0. */
    targetCustomerCount: z.number().int(),
    /** Productos distintos con venta en el mes. */
    productCount: z.number().int(),
    lastInvoiceDate: z.string().nullable(),
  }),
  customers: z.array(zForecastCustomerSalesRow),
  // true si Profit devolvió más filas que el límite de la consulta.
  truncated: z.boolean(),
  generatedAt: z.string(),
});
export type ForecastCustomerSalesResponse = z.infer<typeof zForecastCustomerSalesResponse>;

// ============================================================
// Bitácora de auditoría (Usuarios → Bitácoras)
//
// Fuente principal: `AuditEvent`. Se complementa con las notas/mensajes de
// las bitácoras operativas (despacho y llegadas), que no tienen acción de
// auditoría propia. El catálogo de acciones traduce el código técnico a una
// etiqueta en español, un módulo y una severidad, para que el panel no
// dependa de strings sueltos.
// ============================================================
export const AUDIT_SEVERITIES = ['INFO', 'WARN', 'CRITICAL'] as const;
export const zAuditSeverity = z.enum(AUDIT_SEVERITIES);
export type AuditSeverity = z.infer<typeof zAuditSeverity>;

export const AUDIT_MODULES = [
  { key: 'auth', label: 'Sesiones' },
  { key: 'users', label: 'Usuarios' },
  { key: 'roles', label: 'Roles y permisos' },
  { key: 'dispatch', label: 'Despacho' },
  { key: 'arrivals', label: 'PCP' },
  { key: 'sync', label: 'Sincronización' },
  { key: 'scenarios', label: 'Simulador' },
  { key: 'forecast', label: 'Forecast' },
  { key: 'production', label: 'Producción' },
  { key: 'orders', label: 'Pedidos' },
  { key: 'system', label: 'Sistema' },
] as const;

export type AuditModuleKey = (typeof AUDIT_MODULES)[number]['key'];

export interface AuditActionDefinition {
  module: AuditModuleKey;
  label: string;
  severity: AuditSeverity;
}

export const AUDIT_ACTIONS: Record<string, AuditActionDefinition> = {
  LOGIN_OK: { module: 'auth', label: 'Inició sesión', severity: 'INFO' },
  LOGIN_FAILED: { module: 'auth', label: 'Intento de acceso fallido', severity: 'WARN' },
  LOGOUT: { module: 'auth', label: 'Cerró sesión', severity: 'INFO' },
  USER_UPDATED: { module: 'users', label: 'Actualizó un usuario', severity: 'INFO' },
  USER_PERMISSIONS_UPDATED: { module: 'users', label: 'Cambió permisos de un usuario', severity: 'WARN' },
  USER_PERMISSIONS_RESET: { module: 'users', label: 'Restableció permisos de un usuario', severity: 'WARN' },
  PROFIT_USERS_SYNCED: { module: 'users', label: 'Sincronizó usuarios de Profit', severity: 'INFO' },
  PROFIT_USERS_SYNC_FAILED: { module: 'users', label: 'Falló la sincronización de usuarios', severity: 'CRITICAL' },
  ROLE_CREATED: { module: 'roles', label: 'Creó un rol', severity: 'WARN' },
  ROLE_UPDATED: { module: 'roles', label: 'Editó un rol o su matriz', severity: 'WARN' },
  ROLE_DELETED: { module: 'roles', label: 'Eliminó un rol', severity: 'CRITICAL' },
  DISPATCH_SEND: { module: 'dispatch', label: 'Publicó un despacho', severity: 'INFO' },
  DISPATCH_ACK: { module: 'dispatch', label: 'Acusó un despacho', severity: 'INFO' },
  DISPATCH_LINE: { module: 'dispatch', label: 'Actualizó la carga de un renglón', severity: 'INFO' },
  DISPATCH_LOAD_START: { module: 'dispatch', label: 'Inició la carga de un cliente', severity: 'INFO' },
  DISPATCH_LOAD_CLOSE: { module: 'dispatch', label: 'Cerró la carga de un cliente', severity: 'INFO' },
  DISPATCH_INVOICE: { module: 'dispatch', label: 'Registró una factura entregada', severity: 'INFO' },
  DISPATCH_REOPEN: { module: 'dispatch', label: 'Reabrió la carga o factura de un cliente', severity: 'WARN' },
  DISPATCH_COMPLETE: { module: 'dispatch', label: 'Cerró un despacho', severity: 'INFO' },
  DISPATCH_CANCEL: { module: 'dispatch', label: 'Anuló un despacho', severity: 'WARN' },
  DISPATCH_LINE_ANNUL: { module: 'dispatch', label: 'Anuló un renglón de un despacho', severity: 'WARN' },
  DISPATCH_AUTO_CANCEL: { module: 'dispatch', label: 'Anuló un despacho porque el plan quedó vacío', severity: 'WARN' },
  ARRIVAL_CHECK_IN: { module: 'arrivals', label: 'Marcó la llegada de un cliente', severity: 'INFO' },
  ARRIVAL_CLOSE: { module: 'arrivals', label: 'Cerró la atención de un cliente', severity: 'INFO' },
  ARRIVAL_EDIT: { module: 'arrivals', label: 'Corrigió un registro de llegada', severity: 'WARN' },
  ARRIVAL_INCIDENT: { module: 'arrivals', label: 'Registró una incidencia', severity: 'WARN' },
  ARRIVAL_INCIDENT_RESOLVE: { module: 'arrivals', label: 'Resolvió una incidencia', severity: 'INFO' },
  SYNC_RUN: { module: 'sync', label: 'Ejecutó una sincronización', severity: 'INFO' },
  SYNC_TEST_CONNECTION: { module: 'sync', label: 'Probó la conexión con Profit', severity: 'INFO' },
  SCENARIO_SAVE: { module: 'scenarios', label: 'Guardó una simulación', severity: 'INFO' },
  SCENARIO_UPDATE: { module: 'scenarios', label: 'Renombró una simulación', severity: 'INFO' },
  SCENARIO_DELETE: { module: 'scenarios', label: 'Eliminó una simulación', severity: 'WARN' },
  SCENARIO_AUTO_DELETE: {
    module: 'scenarios',
    label: 'Eliminó una simulación vencida automáticamente',
    severity: 'INFO',
  },
  SCENARIO_RESTORE: { module: 'scenarios', label: 'Restauró una simulación', severity: 'INFO' },
  SCENARIO_LOCK: { module: 'scenarios', label: 'Tomó el control del plan global', severity: 'INFO' },
  SCENARIO_UNLOCK: { module: 'scenarios', label: 'Liberó el control del plan global', severity: 'INFO' },
  SCENARIO_TAKEOVER: { module: 'scenarios', label: 'Arrebató el control del plan global', severity: 'WARN' },
  SCENARIO_RELEASE: { module: 'scenarios', label: 'Liberó renglones de la simulación del equipo', severity: 'INFO' },
  ORDER_LIFECYCLE_CLOSE: {
    module: 'orders',
    label: 'Cerró un pedido por nota de entrega completa',
    severity: 'INFO',
  },
  ORDER_LIFECYCLE_PARTIAL: {
    module: 'orders',
    label: 'Cerró un pedido con nota de entrega parcial',
    severity: 'WARN',
  },
  ORDER_LIFECYCLE_CANCEL: { module: 'orders', label: 'Anuló un pedido desde Profit', severity: 'WARN' },
  ORDER_LIFECYCLE_RECLASSIFY: {
    module: 'orders',
    label: 'Reclasificó un cierre histórico de pedido',
    severity: 'WARN',
  },
  ORDER_LIFECYCLE_REVIEW: { module: 'orders', label: 'Marcó un pedido para revisión', severity: 'WARN' },
  ORDER_REOPEN: { module: 'orders', label: 'Reabrió un pedido cerrado', severity: 'WARN' },
  ORDER_RECONCILE_RUN: { module: 'orders', label: 'Ejecutó la reconciliación de pedidos', severity: 'INFO' },
  FORECAST_SET_WEEKS: { module: 'forecast', label: 'Editó semanas del forecast', severity: 'INFO' },
  FORECAST_TARGET_ACCEPTED: {
    module: 'forecast',
    label: 'Aceptó un cambio de meta de Profit',
    severity: 'WARN',
  },
  SELLER_QUOTA_UPDATED: {
    module: 'forecast',
    label: 'Fijó cuotas de activación de un vendedor',
    severity: 'WARN',
  },
  PRODUCTION_FORMULA_PREFERENCE_SET: {
    module: 'production',
    label: 'Cambió la cédula principal de un producto',
    severity: 'INFO',
  },
  PRODUCTION_PACKAGING_SET: {
    module: 'production',
    label: 'Configuró el empaque de un producto',
    severity: 'INFO',
  },
  PRODUCTION_NUTRITION_UPDATE: {
    module: 'production',
    label: 'Actualizó la nutrición de un ingrediente',
    severity: 'INFO',
  },
  PRODUCTION_SPEC_UPDATE: {
    module: 'production',
    label: 'Actualizó la especificación nutricional de un producto',
    severity: 'INFO',
  },
  PRODUCTION_SCENARIO_CREATE: {
    module: 'production',
    label: 'Guardó un escenario de producción',
    severity: 'INFO',
  },
  PRODUCTION_SCENARIO_DELETE: {
    module: 'production',
    label: 'Eliminó un escenario de producción',
    severity: 'WARN',
  },
  DELIVERY_DATE_SET: { module: 'orders', label: 'Asignó fecha tentativa a pedidos', severity: 'INFO' },
  DELIVERY_DATE_RESTORE: { module: 'orders', label: 'Restauró la fecha tentativa', severity: 'INFO' },
  PROFIT_DELIVERY_DATE_SET: {
    module: 'orders',
    label: 'Cambió la fecha de entrega en Profit',
    severity: 'WARN',
  },
  DB_MIRROR_RESTORE: { module: 'system', label: 'Restauró la base de datos desde main', severity: 'WARN' },
};

const ACTION_PREFIX_MODULE: Array<[string, AuditModuleKey]> = [
  ['PROFIT_USERS', 'users'],
  ['LOGIN', 'auth'],
  ['LOGOUT', 'auth'],
  ['USER', 'users'],
  ['ROLE', 'roles'],
  ['DISPATCH', 'dispatch'],
  ['ARRIVAL', 'arrivals'],
  ['SYNC', 'sync'],
  ['SCENARIO', 'scenarios'],
  ['FORECAST', 'forecast'],
  ['PRODUCTION', 'production'],
  ['DELIVERY', 'orders'],
  ['ORDER', 'orders'],
];

/** Etiqueta, módulo y severidad de una acción; tolera acciones nuevas. */
export function auditMeta(action: string): AuditActionDefinition {
  const known = AUDIT_ACTIONS[action];
  if (known) return known;
  const found = ACTION_PREFIX_MODULE.find(([prefix]) => action.startsWith(prefix));
  const module = found ? found[1] : 'system';
  const readable = action.replaceAll('_', ' ').toLowerCase();
  const label = readable.charAt(0).toUpperCase() + readable.slice(1);
  const severity: AuditSeverity = /FAIL|ERROR|DELETE|CANCEL|RESET/.test(action) ? 'WARN' : 'INFO';
  return { module, label, severity };
}

export function auditModuleLabel(moduleKey: string): string {
  return AUDIT_MODULES.find((entry) => entry.key === moduleKey)?.label ?? 'Sistema';
}

export const zAuditQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(100).default(30),
  // Fechas de negocio (yyyy-MM-dd). `to` es inclusivo.
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  module: z.string().trim().max(40).optional(),
  action: z.string().trim().max(80).optional(),
  severity: zAuditSeverity.optional(),
  actorId: z.string().trim().max(60).optional(),
  q: z.string().trim().max(80).optional(),
  // all = auditoría + notas operativas · audit = solo acciones · notes = solo notas.
  source: z.enum(['all', 'audit', 'notes']).default('all'),
  // hide = oculta las corridas automáticas de sincronización (ruido del scheduler).
  automation: z.enum(['hide', 'show']).default('hide'),
});
export type AuditQuery = z.infer<typeof zAuditQuery>;

export const zAuditEntry = z.object({
  id: z.string(),
  source: z.enum(['audit', 'dispatch-note', 'arrival-note']),
  at: z.string(),
  module: z.string(),
  moduleLabel: z.string(),
  action: z.string(),
  label: z.string(),
  severity: zAuditSeverity,
  actorId: z.string().nullable(),
  actorCode: z.string().nullable(),
  actorName: z.string().nullable(),
  entityType: z.string(),
  entityId: z.string().nullable(),
  title: z.string(),
  detail: z.string().nullable(),
  linkPath: z.string().nullable(),
  ip: z.string().nullable(),
  userAgent: z.string().nullable(),
  context: z.record(z.string(), z.unknown()).nullable(),
});
export type AuditEntry = z.infer<typeof zAuditEntry>;

export const zAuditFacets = z.object({
  actors: z.array(z.object({ id: z.string(), name: z.string(), code: z.string().nullable(), count: z.number().int() })),
  actions: z.array(z.object({ action: z.string(), label: z.string(), module: z.string(), count: z.number().int() })),
  modules: z.array(z.object({ key: z.string(), label: z.string(), count: z.number().int() })),
});
export type AuditFacets = z.infer<typeof zAuditFacets>;

export const zAuditFeedResponse = z.object({
  items: z.array(zAuditEntry),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  stats: z.object({
    today: z.number().int(),
    critical7d: z.number().int(),
    actorsToday: z.number().int(),
    syncErrors7d: z.number().int(),
  }),
  facets: zAuditFacets,
});
export type AuditFeedResponse = z.infer<typeof zAuditFeedResponse>;

// ============================================================
// Espejo de la base de datos local (solo desarrollo).
//
// El worktree `pruebas` puede reemplazar su SQLite por una foto del worktree
// `main`. Es unidireccional: main manda y nunca se escribe al revés. El API
// solo expone estos endpoints cuando `DB_MIRROR_ENABLED=1` y NODE_ENV no es
// producción; el botón vive en Usuarios → Bitácoras.
// ============================================================

export const zDbMirrorInfo = z.object({
  path: z.string(),
  modifiedAt: z.string(),
  sizeBytes: z.number().int(),
  tables: z.number().int(),
});
export type DbMirrorInfo = z.infer<typeof zDbMirrorInfo>;

export const zDbMirrorCount = z.object({
  table: z.string(),
  source: z.number().int(),
  target: z.number().int(),
});
export type DbMirrorCount = z.infer<typeof zDbMirrorCount>;

export const zDbMirrorStatus = z.object({
  enabled: z.boolean(),
  source: zDbMirrorInfo,
  target: zDbMirrorInfo,
  schemaOk: z.boolean(),
  schemaIssues: z.array(z.string()),
  counts: z.array(zDbMirrorCount),
  busy: z.boolean(),
});
export type DbMirrorStatus = z.infer<typeof zDbMirrorStatus>;

export const zDbMirrorRestoreResult = z.object({
  ok: z.boolean(),
  tables: z.number().int(),
  rows: z.number().int(),
  sourceModifiedAt: z.string(),
  durationMs: z.number().int(),
});
export type DbMirrorRestoreResult = z.infer<typeof zDbMirrorRestoreResult>;

// ============================================================
// Producción — plan semanal, explosión de materiales, fórmulas,
// nutrición y escenarios.
//
// Profit sigue siendo la fuente de cédulas, componentes, costos y stock.
// Nexo agrega la demanda (forecast + pedidos + vendido), el stock de
// seguridad, la explosión y la comparación de recetas. Nunca escribe en
// Profit desde este módulo.
// ============================================================

export const zProductionPolicy = z.enum(['MAX', 'FORECAST', 'ORDERS', 'SUM']);
export type ProductionPolicy = z.infer<typeof zProductionPolicy>;

export const zProductionCostBasis = z.enum(['LAST', 'AVG']);
export type ProductionCostBasis = z.infer<typeof zProductionCostBasis>;

export const zProductionCurrency = z.enum(['BS', 'USD']);
export type ProductionCurrency = z.infer<typeof zProductionCurrency>;

export const zProductionCurrencyQuery = z.object({
  currency: zProductionCurrency.default('USD'),
});
export type ProductionCurrencyQuery = z.infer<typeof zProductionCurrencyQuery>;

// Nutrición: la cédula es opcional. Sin `formulaId` se usa la principal del
// producto; con él, la matriz refleja la cédula elegida en la UI.
export const zProductionNutritionQuery = zProductionCurrencyQuery.extend({
  formulaId: z.coerce.number().int().positive().optional(),
});
export type ProductionNutritionQuery = z.infer<typeof zProductionNutritionQuery>;

export const zProductionQuery = z.object({
  year: zYear,
  month: zMonth,
  // 0 = mes completo; 1..4 = bloque semanal del Forecast.
  week: z.coerce.number().int().min(0).max(4).default(0),
  policy: zProductionPolicy.default('MAX'),
  costBasis: zProductionCostBasis.default('LAST'),
  currency: zProductionCurrency.default('USD'),
});
export type ProductionQuery = z.infer<typeof zProductionQuery>;

export const zProductionStockWarehouse = z.object({
  warehouseCode: z.string(),
  qty: z.number(),
});

export const zProductionPlanStatus = z.enum([
  'CUBIERTO',
  'PRODUCIR',
  'SIN_FORMULA',
  'SIN_COSTO',
]);
export type ProductionPlanStatus = z.infer<typeof zProductionPlanStatus>;

export const zProductionFormulaKind = z.enum(['MASTER', 'BASE', 'BATCH']);
export type ProductionFormulaKind = z.infer<typeof zProductionFormulaKind>;

export const zProductionPlanRow = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  kgPerUom: z.number().nullable(),
  category: z.string().nullable(),
  // Stock en la unidad de venta del artículo y su equivalente en kg.
  stockQty: z.number(),
  stockKg: z.number(),
  stockByWarehouse: z.array(zProductionStockWarehouse),
  // Demanda del bloque/mes, en kg.
  forecastKg: z.number(),
  soldKg: z.number(),
  ordersKg: z.number(),
  forecastRemainingKg: z.number(),
  safetyKg: z.number(),
  availableKg: z.number(),
  demandKg: z.number(),
  // Producción sugerida.
  toProduceKg: z.number(),
  toProduceSacks: z.number().nullable(),
  formulaId: z.number().nullable(),
  formulaName: z.string().nullable(),
  formulaKind: zProductionFormulaKind.nullable(),
  baseProductCode: z.string().nullable(),
  baseProductDescription: z.string().nullable(),
  batchKg: z.number().nullable(),
  batches: z.number(),
  productionKg: z.number(),
  productionSacks: z.number().nullable(),
  // Costos (null si el usuario no tiene produccion:view_costs o falta costo).
  costPerKg: z.number().nullable(),
  costPerSack: z.number().nullable(),
  totalCost: z.number().nullable(),
  packagingCode: z.string().nullable(),
  packagingQty: z.number().nullable(),
  status: zProductionPlanStatus,
  riskDate: z.string().nullable(),
  alerts: z.array(z.string()),
  closed: z.boolean(),
});
export type ProductionPlanRow = z.infer<typeof zProductionPlanRow>;

export const zProductionPlanTotals = z.object({
  products: z.number().int(),
  forecastKg: z.number(),
  soldKg: z.number(),
  ordersKg: z.number(),
  demandKg: z.number(),
  toProduceKg: z.number(),
  productionKg: z.number(),
  totalCost: z.number().nullable(),
  missingFormula: z.number().int(),
  shortages: z.number().int(),
});
export type ProductionPlanTotals = z.infer<typeof zProductionPlanTotals>;

export const zProductionPlanResponse = z.object({
  year: z.number().int(),
  month: z.number().int(),
  week: z.number().int(),
  asOf: z.string().nullable(),
  policy: zProductionPolicy,
  costBasis: zProductionCostBasis,
  currency: zProductionCurrency,
  exchangeRate: z.number().nullable(),
  available: z.boolean(),
  rows: z.array(zProductionPlanRow),
  totals: zProductionPlanTotals,
  alerts: z.array(z.string()),
});
export type ProductionPlanResponse = z.infer<typeof zProductionPlanResponse>;

export const zProductionMaterialProduct = z.object({
  productCode: z.string(),
  description: z.string(),
  qty: z.number(),
});

export const zProductionMaterialRow = z.object({
  code: z.string(),
  description: z.string(),
  type: z.string(),
  uom: z.string(),
  requiredQty: z.number(),
  stockQty: z.number(),
  incomingQty: z.number(),
  availableQty: z.number(),
  purchaseQty: z.number(),
  unitCost: z.number().nullable(),
  requiredCost: z.number().nullable(),
  purchaseCost: z.number().nullable(),
  coverageDays: z.number().nullable(),
  expectedDate: z.string().nullable(),
  supplier: z.string().nullable(),
  products: z.array(zProductionMaterialProduct),
  alerts: z.array(z.string()),
});
export type ProductionMaterialRow = z.infer<typeof zProductionMaterialRow>;

export const zProductionExplosionProduct = z.object({
  productCode: z.string(),
  description: z.string(),
  productionKg: z.number(),
  productionSacks: z.number().nullable(),
  formulaId: z.number().nullable(),
  formulaName: z.string().nullable(),
  baseProductCode: z.string().nullable(),
  costPerKg: z.number().nullable(),
  totalCost: z.number().nullable(),
  packagingCode: z.string().nullable(),
  packagingQty: z.number().nullable(),
});
export type ProductionExplosionProduct = z.infer<typeof zProductionExplosionProduct>;

export const zProductionExplosionTotals = z.object({
  materials: z.number().int(),
  requiredCost: z.number().nullable(),
  purchaseCost: z.number().nullable(),
  shortages: z.number().int(),
});
export type ProductionExplosionTotals = z.infer<typeof zProductionExplosionTotals>;

export const zProductionExplosionResponse = z.object({
  year: z.number().int(),
  month: z.number().int(),
  week: z.number().int(),
  asOf: z.string().nullable(),
  costBasis: zProductionCostBasis,
  currency: zProductionCurrency,
  exchangeRate: z.number().nullable(),
  available: z.boolean(),
  materials: z.array(zProductionMaterialRow),
  products: z.array(zProductionExplosionProduct),
  totals: zProductionExplosionTotals,
  alerts: z.array(z.string()),
});
export type ProductionExplosionResponse = z.infer<typeof zProductionExplosionResponse>;

export const zProductionOrderRisk = z.enum(['CUBIERTO', 'BAJO', 'MEDIO', 'ALTO', 'SIN_DEMANDA']);
export type ProductionOrderRisk = z.infer<typeof zProductionOrderRisk>;

export const zProductionOrderLine = z.object({
  // Clave estable para seleccionar/deseleccionar: pedido + artículo + renglón.
  selectionKey: z.string(),
  orderNumber: z.string(),
  orderDate: z.string().nullable(),
  requestedDate: z.string().nullable(),
  // Fecha efectiva: tentativa local si existe; si no, la de Profit.
  effectiveDate: z.string().nullable(),
  customerCode: z.string().nullable(),
  customerName: z.string().nullable(),
  customerType: z.string().nullable(),
  vendor: z.string().nullable(),
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  pendingQty: z.number(),
  pendingKg: z.number(),
  warehouseCode: z.string().nullable(),
  authorized: z.boolean().nullable(),
  stockKg: z.number(),
  coverageDays: z.number().nullable(),
  risk: zProductionOrderRisk,
  dispatchSheetNumber: z.string().nullable(),
});
export type ProductionOrderLine = z.infer<typeof zProductionOrderLine>;

export const zProductionOrderGroup = z.object({
  key: z.string(),
  code: z.string().nullable(),
  label: z.string(),
  ordersCount: z.number().int(),
  linesCount: z.number().int(),
  productsCount: z.number().int(),
  customersCount: z.number().int(),
  totalPendingQty: z.number(),
  totalPendingKg: z.number(),
  // En grupos por producto es el stock PT del artículo; en clientes va null.
  stockKg: z.number().nullable(),
  coverageDays: z.number().nullable(),
  risk: zProductionOrderRisk,
  lines: z.array(zProductionOrderLine),
});
export type ProductionOrderGroup = z.infer<typeof zProductionOrderGroup>;

export const zProductionOrdersQuery = z.object({
  year: zYear,
  month: zMonth,
  week: z.coerce.number().int().min(0).max(4).default(0),
  by: z.enum(['producto', 'cliente']).default('producto'),
  productCode: z.string().trim().max(30).optional(),
  customerCode: z.string().trim().max(20).optional(),
  onlyRisk: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});
export type ProductionOrdersQuery = z.infer<typeof zProductionOrdersQuery>;

export const zProductionOrdersResponse = z.object({
  year: z.number().int(),
  month: z.number().int(),
  week: z.number().int(),
  by: z.enum(['producto', 'cliente']),
  asOf: z.string(),
  groups: z.array(zProductionOrderGroup),
  totals: z.object({
    orders: z.number().int(),
    lines: z.number().int(),
    products: z.number().int(),
    customers: z.number().int(),
    pendingKg: z.number(),
    riskLines: z.number().int(),
  }),
  alerts: z.array(z.string()),
});
export type ProductionOrdersResponse = z.infer<typeof zProductionOrdersResponse>;

export const zProductionSimulationOverride = z.object({
  productCode: z.string().trim().min(1).max(30),
  // Ajuste local de la producción y/o del tamaño de lote. No escribe en Profit.
  productionKg: z.coerce.number().min(0).optional(),
  batchKg: z.coerce.number().min(0).optional(),
});
export type ProductionSimulationOverride = z.infer<typeof zProductionSimulationOverride>;

export const zProductionSimulation = zProductionQuery.extend({
  selectedKeys: z.array(z.string()).max(5000).default([]),
  overrides: z.array(zProductionSimulationOverride).max(500).default([]),
});
export type ProductionSimulation = z.infer<typeof zProductionSimulation>;

export const zProductionSimulationSelection = z.object({
  keys: z.number().int(),
  orders: z.number().int(),
  lines: z.number().int(),
  products: z.number().int(),
  customers: z.number().int(),
  pendingKg: z.number(),
});
export type ProductionSimulationSelection = z.infer<typeof zProductionSimulationSelection>;

export const zProductionSimulationResponse = z.object({
  plan: zProductionPlanResponse,
  explosion: zProductionExplosionResponse,
  selection: zProductionSimulationSelection,
});
export type ProductionSimulationResponse = z.infer<typeof zProductionSimulationResponse>;

export const zProductionFormulaComponent = z.object({
  line: z.number().int(),
  code: z.string(),
  description: z.string(),
  type: z.string(),
  uom: z.string(),
  qty: z.number(),
  unitCost: z.number().nullable(),
  totalCost: z.number().nullable(),
  costSharePct: z.number().nullable(),
  stockQty: z.number(),
  incomingQty: z.number(),
  /** Costo de reposición (`art.cos_merc`); null si Profit no lo tiene cargado. */
  replacementUnitCost: z.number().nullable(),
  replacementTotalCost: z.number().nullable(),
  /** true = se usó el último costo porque la fila «Reposición» está en 0. */
  replacementFallback: z.boolean(),
});
export type ProductionFormulaComponent = z.infer<typeof zProductionFormulaComponent>;

export const zProductionNutrientStatus = z.enum(['OK', 'LOW', 'HIGH', 'NO_DATA']);
export type ProductionNutrientStatus = z.infer<typeof zProductionNutrientStatus>;

export const zProductionNutrientValue = z.object({
  code: z.string(),
  name: z.string(),
  unit: z.string(),
  category: z.string(),
  sortOrder: z.number().int(),
  value: z.number().nullable(),
  specMin: z.number().nullable(),
  specMax: z.number().nullable(),
  specTarget: z.number().nullable(),
  status: zProductionNutrientStatus,
});
export type ProductionNutrientValue = z.infer<typeof zProductionNutrientValue>;

export const zProductionNutrition = z.object({
  available: z.boolean(),
  coveragePct: z.number(),
  nutrients: z.array(zProductionNutrientValue),
});
export type ProductionNutrition = z.infer<typeof zProductionNutrition>;

export const zProductionFormula = z.object({
  id: z.number().int(),
  kind: zProductionFormulaKind,
  name: z.string(),
  appliesToProductCode: z.string(),
  productCode: z.string(),
  productDescription: z.string(),
  baseProductCode: z.string().nullable(),
  baseProductDescription: z.string().nullable(),
  outputQty: z.number(),
  outputUom: z.string(),
  batchKg: z.number().nullable(),
  hoursPerBatch: z.number().nullable(),
  isStandard: z.boolean(),
  updatedAt: z.string().nullable(),
  components: z.array(zProductionFormulaComponent),
  costPerKg: z.number().nullable(),
  costPerSack: z.number().nullable(),
  /** Costo de las materias primas, sin el empaque configurado. */
  ingredientCostPerKg: z.number().nullable(),
  /** Parte del costo/kg que aporta el empaque configurado. */
  packagingCostPerKg: z.number().nullable(),
  packagingCostPerSack: z.number().nullable(),
  totalCost: z.number().nullable(),
  replacementCostPerKg: z.number().nullable(),
  replacementCostPerSack: z.number().nullable(),
  replacementTotalCost: z.number().nullable(),
  nutrition: zProductionNutrition,
});
export type ProductionFormula = z.infer<typeof zProductionFormula>;

/** Resumen de una cédula dentro del producto (tabla expandible y modal). */
export const zProductionFormulaSummaryLine = z.object({
  id: z.number().int(),
  kind: zProductionFormulaKind,
  name: z.string(),
  isStandard: z.boolean(),
  batchKg: z.number().nullable(),
  outputQty: z.number(),
  outputUom: z.string(),
  presentationKg: z.number().nullable(),
  isBulk: z.boolean(),
  costPerKg: z.number().nullable(),
  costPerSack: z.number().nullable(),
  replacementCostPerKg: z.number().nullable(),
  replacementCostPerSack: z.number().nullable(),
  /** Materias primas de la cédula sin costo de reposición en Profit. */
  missingReplacement: z.number().int(),
  updatedAt: z.string().nullable(),
});
export type ProductionFormulaSummaryLine = z.infer<typeof zProductionFormulaSummaryLine>;

export const zProductionMissingReplacement = z.object({
  code: z.string(),
  description: z.string(),
  /** LAST = se calculó con último/promedio; NONE = tampoco hay costo. */
  fallback: z.enum(['LAST', 'NONE']),
});
export type ProductionMissingReplacement = z.infer<typeof zProductionMissingReplacement>;

export const zProductionFormulaSummary = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  kgPerUom: z.number().nullable(),
  formulaCount: z.number().int(),
  mainFormulaId: z.number().nullable(),
  mainFormulaName: z.string().nullable(),
  formulaKind: zProductionFormulaKind.nullable(),
  baseProductCode: z.string().nullable(),
  batchKg: z.number().nullable(),
  costPerKg: z.number().nullable(),
  costPerSack: z.number().nullable(),
  presentationKg: z.number().nullable(),
  isBulk: z.boolean(),
  replacementCostPerKg: z.number().nullable(),
  isStandard: z.boolean(),
  lastBatchAt: z.string().nullable(),
  packagingCode: z.string().nullable(),
  formulas: z.array(zProductionFormulaSummaryLine),
  alerts: z.array(z.string()),
});
export type ProductionFormulaSummary = z.infer<typeof zProductionFormulaSummary>;

export const zProductionFormulaListResponse = z.object({
  rows: z.array(zProductionFormulaSummary),
  available: z.boolean(),
  alerts: z.array(z.string()),
  missingReplacement: z.array(zProductionMissingReplacement),
});
export type ProductionFormulaListResponse = z.infer<typeof zProductionFormulaListResponse>;

export const zProductionFormulaDetailResponse = z.object({
  productCode: z.string(),
  description: z.string(),
  uom: z.string(),
  kgPerUom: z.number().nullable(),
  selectedFormulaId: z.number().nullable(),
  formulas: z.array(zProductionFormula),
  packagingCode: z.string().nullable(),
  packagingDescription: z.string().nullable(),
  packagingQtyPerUnit: z.number().nullable(),
  packagingOptions: z.array(
    z.object({
      code: z.string(),
      description: z.string(),
    }),
  ),
  alerts: z.array(z.string()),
});
export type ProductionFormulaDetailResponse = z.infer<typeof zProductionFormulaDetailResponse>;

export const zProductionPackagingUpdate = z.object({
  materialCode: z.string().trim().min(1).max(30),
  qtyPerUnit: z.coerce.number().min(0).max(1000).default(1),
});
export type ProductionPackagingUpdate = z.infer<typeof zProductionPackagingUpdate>;

export const zProductionNutrientDefinition = z.object({
  code: z.string(),
  name: z.string(),
  unit: z.string(),
  category: z.string(),
  sortOrder: z.number().int(),
});
export type ProductionNutrientDefinition = z.infer<typeof zProductionNutrientDefinition>;

export const zProductionNutritionIngredient = z.object({
  code: z.string(),
  description: z.string(),
  uom: z.string(),
  qty: z.number(),
  kg: z.number().nullable(),
  values: z.array(
    z.object({
      nutrientCode: z.string(),
      value: z.number().nullable(),
      basis: z.string(),
    }),
  ),
});
export type ProductionNutritionIngredient = z.infer<typeof zProductionNutritionIngredient>;

export const zProductionNutritionCatalogResponse = z.object({
  productCode: z.string(),
  formulaId: z.number().int().nullable(),
  formulaName: z.string().nullable(),
  nutrients: z.array(zProductionNutrientDefinition),
  ingredients: z.array(zProductionNutritionIngredient),
  specs: z.array(
    z.object({
      nutrientCode: z.string(),
      min: z.number().nullable(),
      max: z.number().nullable(),
      target: z.number().nullable(),
    }),
  ),
  nutrition: zProductionNutrition,
  available: z.boolean(),
  alerts: z.array(z.string()),
});
export type ProductionNutritionCatalogResponse = z.infer<typeof zProductionNutritionCatalogResponse>;

export const zProductionNutritionValueInput = z.object({
  nutrientCode: z.string().trim().min(1).max(40),
  value: z.coerce.number().nullable(),
  basis: z.enum(['AS_FED', 'DRY_MATTER']).default('AS_FED'),
});

export const zProductionNutritionUpdate = z.object({
  values: z.array(zProductionNutritionValueInput).max(100),
});
export type ProductionNutritionUpdate = z.infer<typeof zProductionNutritionUpdate>;

export const zProductionSpecInput = z.object({
  nutrientCode: z.string().trim().min(1).max(40),
  min: z.coerce.number().nullable(),
  max: z.coerce.number().nullable(),
  target: z.coerce.number().nullable(),
});

export const zProductionSpecUpdate = z.object({
  values: z.array(zProductionSpecInput).max(100),
});
export type ProductionSpecUpdate = z.infer<typeof zProductionSpecUpdate>;

export const zProductionScenario = z.object({
  id: z.string(),
  name: z.string(),
  year: z.number().int(),
  month: z.number().int(),
  week: z.number().int(),
  policy: zProductionPolicy,
  currency: zProductionCurrency,
  createdAt: z.string(),
  createdByCode: z.string().nullable(),
  totals: z.record(z.string(), z.number().nullable()),
});
export type ProductionScenario = z.infer<typeof zProductionScenario>;

export const zProductionScenarioCreate = z.object({
  name: z.string().trim().min(1).max(120),
  year: zYear,
  month: zMonth,
  week: z.coerce.number().int().min(0).max(4).default(0),
  policy: zProductionPolicy.default('MAX'),
  currency: zProductionCurrency.default('USD'),
  payload: z.unknown(),
});
export type ProductionScenarioCreate = z.infer<typeof zProductionScenarioCreate>;

export const zProductionFormulaPreference = z.object({
  formulaId: z.number().int().nullable(),
});
export type ProductionFormulaPreference = z.infer<typeof zProductionFormulaPreference>;

// ---------- Configuración visible del sistema (versión y avisos globales) ----------
export const zSystemAnnouncementType = z.enum(['INFO', 'WARNING', 'UPDATE']);
export type SystemAnnouncementType = z.infer<typeof zSystemAnnouncementType>;

export const zSystemAnnouncement = z.object({
  id: z.string(),
  title: z.string(),
  message: z.string(),
  type: zSystemAnnouncementType,
  expiresAt: z.string(),
  /** Minutos entre repeticiones mientras el usuario está en línea (0 = solo al iniciar sesión). */
  repeatIntervalMinutes: z.number().int().min(0).default(0),
  active: z.boolean(),
  createdAt: z.string(),
  createdByName: z.string().nullable(),
});
export type SystemAnnouncement = z.infer<typeof zSystemAnnouncement>;

export const zSystemAnnouncementInput = z.object({
  title: z.string().trim().min(1).max(120),
  message: z.string().trim().min(1).max(1500),
  type: zSystemAnnouncementType.default('INFO'),
  expiresAt: z.string().datetime(),
  repeatIntervalMinutes: z.coerce.number().int().min(0).max(1440).default(0),
});
export type SystemAnnouncementInput = z.infer<typeof zSystemAnnouncementInput>;

export const zSystemVersionInput = z.object({
  version: z.string().trim().min(1).max(32),
});
export type SystemVersionInput = z.infer<typeof zSystemVersionInput>;

export const zSystemMetaResponse = z.object({
  version: z.string(),
  activeAnnouncements: z.array(zSystemAnnouncement),
});
export type SystemMetaResponse = z.infer<typeof zSystemMetaResponse>;
