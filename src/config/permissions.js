export const SUPER_ADMIN_EMAIL = 'fantoniocastronunez@gmail.com';

export function normalizeEmail(email) {
  return (email || '').trim().toLowerCase();
}

export function isSuperAdminEmail(email) {
  return normalizeEmail(email) === SUPER_ADMIN_EMAIL;
}

export const PERMISSION_KEYS = [
  'view',
  'create',
  'edit',
  'delete',
  'publish',
  'togglePago',
  'reporte',
];

export const PERMISSION_DEFS = [
  {
    key: 'view',
    label: 'Ver Stock y Fichas',
    description: 'Consultar el catálogo e información técnica de vehículos.',
  },
  {
    key: 'create',
    label: 'Agregar Vehículos',
    description: 'Ingresar vehículos nuevos e importar desde Excel / Google Sheets.',
  },
  {
    key: 'edit',
    label: 'Editar Vehículos',
    description: 'Modificar ficha técnica, datos comerciales, fotos y documentos.',
  },
  {
    key: 'delete',
    label: 'Eliminar Vehículos',
    description: 'Borrar vehículos del inventario mediante selección múltiple.',
  },
  {
    key: 'publish',
    label: 'Publicar y Links',
    description: 'Preparar publicaciones, copiar datos y guardar links de portales.',
  },
  {
    key: 'togglePago',
    label: 'Estado de Pago',
    description: 'Marcar o desmarcar publicaciones como Pagada / No Pagada.',
  },
  {
    key: 'reporte',
    label: 'Reporte Diario',
    description: 'Generar y copiar la imagen del reporte diario para WhatsApp.',
  },
];

export const ALL_PERMISSIONS_TRUE = {
  view: true,
  create: true,
  edit: true,
  delete: true,
  publish: true,
  togglePago: true,
  reporte: true,
};

export const EMPTY_PERMISSIONS = {
  view: false,
  create: false,
  edit: false,
  delete: false,
  publish: false,
  togglePago: false,
  reporte: false,
};

export const VIEWER_PERMISSIONS = {
  view: true,
  create: false,
  edit: false,
  delete: false,
  publish: false,
  togglePago: false,
  reporte: false,
};

export const ROLE_PRESETS = {
  admin: {
    key: 'admin',
    label: 'Administrador',
    description: 'Control total del inventario, publicaciones y reportes.',
    badgeClass: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 border-purple-200 dark:border-purple-800',
    permissions: {
      view: true,
      create: true,
      edit: true,
      delete: true,
      publish: true,
      togglePago: true,
      reporte: true,
    },
  },
  editor: {
    key: 'editor',
    label: 'Editor',
    description: 'Agregar, editar vehículos, gestionar publicaciones y reporte.',
    badgeClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    permissions: {
      view: true,
      create: true,
      edit: true,
      delete: false,
      publish: true,
      togglePago: false,
      reporte: true,
    },
  },
  publisher: {
    key: 'publisher',
    label: 'Publicador',
    description: 'Preparar publicaciones, guardar links y generar reporte diario.',
    badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    permissions: {
      view: true,
      create: false,
      edit: false,
      delete: false,
      publish: true,
      togglePago: false,
      reporte: true,
    },
  },
  viewer: {
    key: 'viewer',
    label: 'Solo Lectura',
    description: 'Únicamente visualizar stock y fichas técnicas.',
    badgeClass: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700',
    permissions: {
      view: true,
      create: false,
      edit: false,
      delete: false,
      publish: false,
      togglePago: false,
      reporte: false,
    },
  },
  custom: {
    key: 'custom',
    label: 'Personalizado',
    description: 'Combinación manual de permisos.',
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    permissions: null,
  },
};

export const ROLE_META = {
  superadmin: {
    label: 'Super Admin',
    badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300 border-rose-200 dark:border-rose-800',
  },
  ...ROLE_PRESETS,
};

export function sanitizePermissions(perms = {}) {
  return {
    view: Boolean(perms.view),
    create: Boolean(perms.create),
    edit: Boolean(perms.edit),
    delete: Boolean(perms.delete),
    publish: Boolean(perms.publish),
    togglePago: Boolean(perms.togglePago),
    reporte: Boolean(perms.reporte),
  };
}

export function detectRoleFromPermissions(perms) {
  const normalized = sanitizePermissions(perms);
  for (const presetKey of ['admin', 'editor', 'publisher', 'viewer']) {
    const presetPerms = ROLE_PRESETS[presetKey].permissions;
    const matches = PERMISSION_KEYS.every((k) => Boolean(presetPerms[k]) === normalized[k]);
    if (matches) return presetKey;
  }
  return 'custom';
}
