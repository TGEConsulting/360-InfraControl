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
