// Catálogo de secciones, roles y permisos. Sin dependencias: se usa en servidor y cliente.
export const SECCIONES = {
  plan: 'Plan de Infraestructura', kanban: 'Tablero Kanban', tickets: 'Tickets', orden: 'Órdenes de Trabajo',
  indicadores: 'Indicadores', contratistas: 'Contratistas', importar: 'Importar desde Excel',
};
export const ROLES = {
  superadmin: 'Superadmin', admin: 'Administrador', mantenimiento: 'Mantenimiento', inocuidad: 'Inocuidad', lectura: 'Solo lectura',
};
export const ROLES_EMPRESA = ['admin', 'mantenimiento', 'inocuidad', 'lectura'];

// Permisos por rol (el servidor los aplica; el cliente solo los usa para ocultar botones).
export const permsOf = (rol) => ({
  crear: ['admin', 'mantenimiento'].includes(rol),
  editar: ['admin', 'mantenimiento'].includes(rol),
  validar: ['admin', 'inocuidad'].includes(rol),
  estatus: ['admin', 'mantenimiento', 'inocuidad'].includes(rol),
  comentar: rol !== 'lectura',
  usuarios: rol === 'admin',
});

// ───────── Secciones contratadas (las aplica el servidor en cada petición)
export const tiene = (secciones, k) => Array.isArray(secciones) && secciones.includes(k);
const algunaDe = (secciones, ks) => ks.some((k) => tiene(secciones, k));

// Secciones que muestran la lista de hallazgos. Si la empresa no tiene ninguna, la API no entrega hallazgos.
export const SECCIONES_HALLAZGOS = ['plan', 'kanban', 'tickets', 'orden', 'indicadores', 'contratistas'];

// Qué sección exige cada acción del servidor. Una acción sin su sección responde 403 aunque el rol la permita.
export const REGLAS = {
  verHallazgos: (s) => algunaDe(s, SECCIONES_HALLAZGOS),
  crearHallazgo: (s) => algunaDe(s, ['plan', 'tickets']),
  importar: (s) => tiene(s, 'importar'),
  checklist: (s) => tiene(s, 'orden'),
  indicadores: (s) => tiene(s, 'indicadores'),
  contratistas: (s) => tiene(s, 'contratistas'),
};

// Quita de un hallazgo los datos que pertenecen a secciones no contratadas.
// Sin "Órdenes de Trabajo" no se entrega el checklist de la orden.
export function proyectar(h, secciones) {
  if (tiene(secciones, 'orden')) return h;
  const { checklist, ...rest } = h;
  return rest;
}

// Limpia una lista de secciones que viene del cliente: solo claves conocidas, sin duplicados, en el orden del catálogo.
export const limpiarSecciones = (a) => (Array.isArray(a) ? Object.keys(SECCIONES).filter((k) => a.includes(k)) : null);

// ───────── Precios por paquete
// Un precio vacío (null) significa "Precio por definir". Montos en pesos mexicanos.
export const PRECIO_MAX = 10_000_000;
export function leerPrecio(v) {
  if (v === null || v === undefined || v === '') return { ok: true, valor: null };
  const n = typeof v === 'number' ? v : Number(String(v).replace(/[$,\s]/g, ''));
  if (!Number.isFinite(n) || n < 0 || n > PRECIO_MAX) return { ok: false };
  return { ok: true, valor: Math.round(n * 100) / 100 };
}
export const fmtPrecio = (v) => (v === null || v === undefined || v === ''
  ? null
  : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 2 }).format(Number(v)));

// Normaliza una fila de la tabla planes (Neon devuelve numeric como texto). Tolera que aún no existan las columnas de precio.
export const planDeFila = (p) => ({
  id: p.id, nombre: p.nombre, secciones: p.secciones || [], orden: p.orden,
  precio_mensual: p.precio_mensual == null ? null : Number(p.precio_mensual),
  precio_anual: p.precio_anual == null ? null : Number(p.precio_anual),
  nota: p.nota || '',
  ...(p.empresas !== undefined ? { empresas: Number(p.empresas) } : {}),
});
