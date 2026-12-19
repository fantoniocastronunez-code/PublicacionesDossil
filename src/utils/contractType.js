export function detectContractType(vehiculo) {
  const cat = String(vehiculo?.fichaTecnica?.categoria || '').toLowerCase();
  const tipo = String(vehiculo?.fichaTecnica?.tipoVehiculo || '').toLowerCase();
  if (cat.includes('pesad')) return 'pesado';
  if (cat.includes('livian')) return 'liviano';
  const heavyKeywords = [
    'camión',
    'camion',
    'tracto',
    'remolque',
    'semiremolque',
    'rampla',
    'batea',
    'tolva',
    'bus',
    'grúa',
    'grua',
    'maquinaria',
    'aljibe',
  ];
  if (heavyKeywords.some((kw) => tipo.includes(kw))) return 'pesado';
  return 'liviano';
}
