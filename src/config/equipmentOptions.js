export const EQUIPMENT_GROUPS = [
  {
    key: 'confort',
    title: 'Confort y Tecnología',
    items: [
      { key: 'aire_acondicionado', label: 'Aire acondicionado', short: 'A/C' },
      { key: 'climatizador', label: 'Climatizador', short: 'Climatizador' },
      { key: 'carplay_android_auto', label: 'Radio CarPlay / Android Auto', short: 'CarPlay / AA' },
      { key: 'camara_retroceso', label: 'Cámara de retroceso', short: 'Cámara' },
      { key: 'sensores_estacionamiento', label: 'Sensores de estacionamiento', short: 'Sensores' },
      { key: 'control_crucero', label: 'Control crucero', short: 'Crucero' },
      { key: 'tapiz_cuero', label: 'Tapiz de cuero', short: 'Cuero' },
      { key: 'llantas', label: 'Llantas de aleación', short: 'Llantas' },
      { key: 'alzavidrios_electricos', label: 'Alzavidrios eléctricos', short: 'Alzavidrios' },
      { key: 'cierre_centralizado', label: 'Cierre centralizado', short: 'Cierre cent.' },
      { key: 'sunroof', label: 'Sunroof / Techo panorámico', short: 'Sunroof' },
    ],
  },
  {
    key: 'chasis_carga',
    title: 'Tracción, Chasis y Carga',
    items: [
      { key: 'traccion_4x4', label: '4x4 / Doble tracción', short: '4x4' },
      { key: 'clase_b', label: 'Apto Licencia Clase B', short: 'Clase B' },
      { key: 'eje_levante', label: 'Eje de levante', short: 'Eje levante' },
      { key: 'equipo_frio', label: 'Equipo de frío', short: 'Equipo frío', syncFrio: true },
      { key: 'freno_motor', label: 'Freno motor', short: 'Freno motor' },
      { key: 'cabina_cama', label: 'Cabina cama / Litera', short: 'Cabina cama' },
      { key: 'rampa_hidraulica', label: 'Rampa hidráulica', short: 'Rampa hidr.' },
      { key: 'doble_puente', label: 'Doble puente / 6x4', short: '6x4' },
      { key: 'caja_automatica', label: 'Caja automática', short: 'Automática' },
    ],
  },
  {
    key: 'seguridad_doc',
    title: 'Seguridad y Documentación',
    items: [
      { key: 'abs', label: 'Frenos ABS', short: 'ABS' },
      { key: 'airbags', label: 'Airbags', short: 'Airbags' },
      { key: 'unico_dueno', label: 'Único dueño', short: '1 Dueño' },
      { key: 'con_factura', label: 'Con factura (IVA recuperable)', short: 'Con factura' },
      { key: 'gps_cortacorriente', label: 'GPS / Cortacorriente', short: 'GPS' },
    ],
  },
];

export const ALL_EQUIPMENT_ITEMS = EQUIPMENT_GROUPS.flatMap((g) => g.items);

export const EQUIPMENT_MAP = ALL_EQUIPMENT_ITEMS.reduce((acc, item) => {
  acc[item.key] = item;
  return acc;
}, {});

export function getEquipmentLabel(key) {
  return EQUIPMENT_MAP[key]?.label || key;
}

export function getEquipmentShort(key) {
  return EQUIPMENT_MAP[key]?.short || getEquipmentLabel(key);
}

export function sanitizeEquipamiento(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    if (typeof raw !== 'string') continue;
    const clean = raw.trim().slice(0, 60);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= 40) break;
  }
  return out;
}
