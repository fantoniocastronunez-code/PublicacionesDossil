import { getEquipmentLabel } from '../config/equipmentOptions';

/**
 * Motor inteligente de recomendación sobre el stock en vivo de Dossil Automotriz.
 * Funciona de forma inmediata en el cliente (sin requerir API Key) y también sirve
 * como respaldo automático si el endpoint serverless /api/asistente (Gemini) no está configurado.
 */

function normalize(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function parseNumber(raw = '') {
  const cleaned = String(raw).replace(/\./g, '').replace(/,/g, '.');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

/**
 * Extrae capacidad de carga (kg), pallets y volumen (m3) desde un texto libre.
 */
function extractCapacity(text) {
  const norm = normalize(text);
  let kg = null;
  let pallets = null;
  let m3 = null;

  // Toneladas: "5 ton", "3,5 toneladas", "6t"
  const tonMatch = norm.match(/(\d+(?:[.,]\d+)?)\s*(?:ton|tonelada|toneladas)\b/);
  if (tonMatch) {
    const val = parseNumber(tonMatch[1]);
    if (val && val > 0 && val < 100) kg = Math.round(val * 1000);
  }

  // Kilos: "5.000 kg", "3500 kilos", "1500kg"
  const kgMatches = [...norm.matchAll(/(\d{1,3}(?:\.\d{3})+|\d+(?:,\d+)?)\s*(?:kg|kilo|kilos|kilogramos)\b/g)];
  for (const m of kgMatches) {
    const val = parseNumber(m[1]);
    if (val && val >= 200 && val <= 80000) {
      kg = Math.max(kg || 0, Math.round(val));
    }
  }

  // Pallets: "11 pallets", "8 palets"
  const palletMatch = norm.match(/(\d+)\s*(?:pallet|pallets|palet|palets)\b/);
  if (palletMatch) {
    const val = Number(palletMatch[1]);
    if (val > 0 && val <= 40) pallets = val;
  }

  // Volumen: "35 mts3", "35 m3", "20 metros cubicos"
  const m3Match = norm.match(/(\d+(?:[.,]\d+)?)\s*(?:m3|mt3|mts3|metro[s]?\s*cubico[s]?)\b/);
  if (m3Match) {
    const val = parseNumber(m3Match[1]);
    if (val && val > 0 && val <= 150) m3 = val;
  }

  return { kg, pallets, m3 };
}

/**
 * Extrae presupuesto máximo en CLP desde el mensaje del usuario.
 */
function extractBudget(text) {
  const norm = normalize(text);

  // "20 millones", "15,5 millones", "30 palo(s)", "18m"
  const millMatch = norm.match(/(\d+(?:[.,]\d+)?)\s*(?:millon|millones|m\b|palo|palos)\b/);
  if (millMatch) {
    const val = parseNumber(millMatch[1]);
    if (val && val > 0 && val < 300) return Math.round(val * 1_000_000);
  }

  // "$15.000.000" o "15000000"
  const clpMatch = norm.match(/\$?\s*(\d{1,3}(?:\.\d{3}){2}|\d{7,9})\b/);
  if (clpMatch) {
    const val = parseNumber(clpMatch[1]);
    if (val && val >= 1_000_000 && val <= 500_000_000) return val;
  }

  return null;
}

/**
 * Extrae año mínimo mencionado por el usuario.
 */
function extractMinYear(text) {
  const norm = normalize(text);
  const match = norm.match(/\b(20[0-2]\d|199\d)\b/);
  if (match) return Number(match[1]);
  return null;
}

/**
 * Extrae kilometraje máximo mencionado por el usuario.
 */
function extractMaxKm(text) {
  const norm = normalize(text);
  if (/\b0\s*km\b|\bcero\s*km\b|\bnuevo\b/.test(norm)) return 1000;
  const kmMatch = norm.match(/(\d{1,3}(?:\.\d{3})+|\d+)\s*(?:mil\s*)?(?:km|kilometro|kilometros)\b/);
  if (kmMatch) {
    let val = parseNumber(kmMatch[1]);
    if (val !== null) {
      if (/\bmil\b/.test(kmMatch[0]) && val < 500) val *= 1000;
      if (val >= 0 && val <= 600_000) return Math.round(val);
    }
  }
  if (/poco[s]?\s*k(?:m|ilo)|bajo\s*k(?:m|ilo)/.test(norm)) return 60_000;
  return null;
}

const TYPE_RULES = [
  {
    key: 'camion',
    label: 'Camión',
    queryTerms: ['camion', 'camiones', 'pesado', '3/4', 'tres cuartos', 'tolva', 'chasis', 'baranda', 'plano', 'grua', 'furgon de carga', 'carga general'],
    docTerms: ['camion', 'pesado', 'tolva', 'baranda', 'plano', 'nqr', 'npr', 'fvr', 'canter', 'hino', 'xzu', 'carga general'],
  },
  {
    key: 'camioneta',
    label: 'Camioneta / Pickup',
    queryTerms: ['camioneta', 'camionetas', 'pickup', 'pick up', 'pick-up', 'doble cabina', 'cabina simple', '4x4', 'faena', 'obra', 'campo'],
    docTerms: ['camioneta', 'pickup', 'pick up', 'doble cabina', 'cabina simple', 'ranger', 'hilux', 'colorado', 'l200', 'amarok', 'np300', 'navara', 'd-max', '4x4'],
  },
  {
    key: 'furgon',
    label: 'Furgón / Van',
    queryTerms: ['furgon', 'furgones', 'van', 'vans', 'reparto', 'despacho', 'utilitario', 'delivery', 'paqueteria', 'cerrado', 'refrigerado'],
    docTerms: ['furgon', 'van', 'porter', 'boxer', 'transit', 'sprinter', 'ducato', 'partner', 'berlingo', 'master', 'reparto', 'utilitario'],
  },
  {
    key: 'suv',
    label: 'SUV',
    queryTerms: ['suv', 'crossover', 'todoterreno', 'familia', 'familiar', 'espacioso', '3 corridas'],
    docTerms: ['suv', 'crossover', 'todoterreno', 'cs35', 'tucson', 'rav4', 'cx-5', 'sportage', 'fortuner', '4runner'],
  },
  {
    key: 'auto',
    label: 'Auto',
    queryTerms: ['auto', 'autos', 'sedan', 'hatchback', 'ciudad', 'economico', 'diario', 'urbano', 'coupe', 'station'],
    docTerms: ['auto', 'sedan', 'hatchback', 'coupe', 'station'],
  },
];

const FEATURE_RULES = [
  { label: '4x4', regex: /\b4x4\b|\bawd\b|\b4wd\b/ },
  { label: 'Automática', regex: /\bautomatic[ao]\b|\bat\b|\btiptronic\b|\bcvt\b/ },
  { label: 'Mecánica', regex: /\bmecanic[ao]\b|\bmanual\b/ },
  { label: 'Único dueño', regex: /\bunic[ao]\s*duen[ao]\b|\b1\s*duen[ao]\b/ },
  { label: 'Con factura (+IVA)', regex: /\bfactura\b|\biva\b|\bempresa\b/ },
  { label: 'Aire acondicionado', regex: /\baire\b|\bclimatizador\b|\ba\/c\b/ },
  { label: 'Refrigerado', regex: /\brefrigerad[ao]\b|\bfrio\b|\btermoking\b/ },
  { label: 'Tolva / Carga', regex: /\btolva\b|\bcarga\s*general\b|\bfurgon\b|\bplano\b|\bbaranda\b/ },
  { label: 'Diésel', regex: /\bdiesel\b|\bpetrolero\b/ },
  { label: 'Bencina', regex: /\bbencin[ao]\b|\bgasolina\b/ },
];

export function buildPublicVehicleSummary(v) {
  return {
    id: v.id,
    marca: v.fichaTecnica?.marca || '',
    modelo: v.fichaTecnica?.modelo || '',
    version: v.fichaTecnica?.version || '',
    anio: v.fichaTecnica?.anio || '',
    kilometraje: v.fichaTecnica?.kilometraje || '',
    categoria: v.fichaTecnica?.categoria || '',
    tipoVehiculo: v.fichaTecnica?.tipoVehiculo || '',
    tipoCarroceria: v.fichaTecnica?.tipoCarroceria || '',
    capacidadCarga: v.fichaTecnica?.capacidadCarga || '',
    cantidadPallets: v.fichaTecnica?.cantidadPallets || '',
    tieneEquipoFrio: Boolean(v.fichaTecnica?.tieneEquipoFrio),
    marcaEquipoFrio: v.fichaTecnica?.marcaEquipoFrio || '',
    temperaturaFrio: v.fichaTecnica?.temperaturaFrio || '',
    medidasCarroceria: v.fichaTecnica?.medidasCarroceria || '',
    precio: Number(v.comercial?.precio) || 0,
    masIva: Boolean(v.comercial?.masIva),
    titulo: v.comercial?.tituloPublicacion || '',
    descripcion: (v.comercial?.descripcion || '').slice(0, 600),
    etiquetas: Array.isArray(v.etiquetas) ? v.etiquetas : [],
  };
}

export function recommendVehiclesLocally(userQuery, vehiculos = []) {
  const normQ = normalize(userQuery);
  if (!vehiculos.length) {
    return {
      reply: 'En este momento el stock se está cargando. Intenta de nuevo en unos segundos.',
      recommendations: [],
      mode: 'local',
    };
  }

  // Saludo simple
  if (/^(hola|buenas|buen dia|buenas tardes|buenas noches|hey|ola)\b/.test(normQ) && normQ.split(/\s+/).length <= 3) {
    return {
      reply: '¡Hola! Soy el asistente de **Dossil Automotriz**. Cuéntame qué necesitas (por ejemplo: tipo de vehículo, cuántos kilos o pallets llevarás, presupuesto o uso) y te recomiendo opciones de nuestro stock actual.',
      recommendations: [],
      mode: 'local',
    };
  }

  const wantedCapacity = extractCapacity(userQuery);
  const maxBudget = extractBudget(userQuery);
  const minYear = extractMinYear(userQuery);
  const maxKm = extractMaxKm(userQuery);
  const wantsCheap = /\bbarat[oa]\b|\beconomic[oa]\b|\bmenor\s*precio\b/.test(normQ);
  const wantsNew = /\bmas\s*nuevo\b|\breciente\b|\b0\s*km\b|\bcero\s*km\b/.test(normQ);
  const wantsCold = /\bfrio\b|\brefrigerad[ao]\b|\bcongelad[ao]\b|\btermoking\b|\bthermo\s*king\b|\bisotermic[ao]\b|\bcamara\b|\bcadena\s*de\s*frio\b/.test(normQ);
  const tempQueryMatch = normQ.match(/(-\s*\d{1,2})\s*(?:°|grados|c\b)?/);
  const wantedTemp = tempQueryMatch ? Number(tempQueryMatch[1].replace(/\s+/g, '')) : null;
  const wantsHeavy = wantedCapacity.kg >= 1500 || Boolean(wantedCapacity.pallets) || Boolean(wantedCapacity.m3) || /\bcarga\s*pesada\b|\bmucha\s*carga\b/.test(normQ);

  const wantedTypes = TYPE_RULES.filter((tr) => tr.queryTerms.some((t) => normQ.includes(t)));
  const wantedFeatures = FEATURE_RULES.filter((fr) => fr.regex.test(normQ));

  const queryWords = normQ
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !['para', 'con', 'que', 'una', 'unos', 'unas', 'por', 'los', 'las', 'del', 'como', 'algo', 'necesito', 'busco', 'quiero', 'llevar', 'cargar', 'vehiculo', 'vehiculos', 'hasta', 'menos', 'mas', 'peso', 'millon', 'millones'].includes(w));

  const scored = vehiculos.filter((v) => v.vendido !== true).map((v) => {
    const marca = v.fichaTecnica?.marca || '';
    const modelo = v.fichaTecnica?.modelo || '';
    const version = v.fichaTecnica?.version || '';
    const color = v.fichaTecnica?.color || '';
    const tipo = v.fichaTecnica?.tipoVehiculo || '';
    const tipoCarroceria = v.fichaTecnica?.tipoCarroceria || '';
    const structCargaRaw = v.fichaTecnica?.capacidadCarga || '';
    const structCargaKg = structCargaRaw ? (parseNumber(String(structCargaRaw).replace(/[^\d.,]/g, '')) || null) : null;
    const structPalletsRaw = v.fichaTecnica?.cantidadPallets || '';
    const structPallets = structPalletsRaw ? (parseNumber(String(structPalletsRaw).replace(/[^\d]/g, '')) || null) : null;
    const tieneEquipoFrio = Boolean(v.fichaTecnica?.tieneEquipoFrio);
    const marcaEquipoFrio = v.fichaTecnica?.marcaEquipoFrio || '';
    const temperaturaFrio = v.fichaTecnica?.temperaturaFrio || '';
    const medidasCarroceria = v.fichaTecnica?.medidasCarroceria || '';
    const categoria = v.fichaTecnica?.categoria || '';
    const desc = v.comercial?.descripcion || '';
    const titulo = v.comercial?.tituloPublicacion || '';
    const tags = Array.isArray(v.etiquetas) ? v.etiquetas.join(' ') : '';
    const equipamientoTexto = Array.isArray(v.equipamiento)
      ? v.equipamiento.map((k) => getEquipmentLabel(k)).join(' ')
      : '';
    const price = Number(v.comercial?.precio) || 0;
    const year = Number(v.fichaTecnica?.anio) || 0;
    const km = Number(v.fichaTecnica?.kilometraje) || 0;

    const fullDoc = normalize(`${marca} ${modelo} ${version} ${color} ${tipo} ${tipoCarroceria} ${medidasCarroceria} ${tieneEquipoFrio ? 'equipo de frio refrigerado' : ''} ${marcaEquipoFrio} ${temperaturaFrio} ${structPallets ? `${structPallets} pallets` : ''} ${categoria} ${titulo} ${desc} ${tags} ${equipamientoTexto}`);
    const docCap = extractCapacity(`${medidasCarroceria} ${titulo} ${desc}`);
    const effectiveKg = structCargaKg || docCap.kg;
    const effectivePallets = structPallets || docCap.pallets;

    let score = 0;
    const reasons = [];

    // 1. Coincidencia por tipo de vehículo
    for (const wt of wantedTypes) {
      if (wt.docTerms.some((t) => fullDoc.includes(t))) {
        score += 35;
        reasons.push(`Coincide con ${wt.label}`);
      } else if (wt.key === 'camion' && fullDoc.includes('pesado')) {
        score += 30;
        reasons.push('Categoría Pesado');
      }
    }

    // 2. Si pide carga pesada/pallets/m3 y no especificó tipo, prioriza camiones/furgones
    if (wantsHeavy && wantedTypes.length === 0) {
      if (fullDoc.includes('camion') || fullDoc.includes('pesado')) {
        score += 28;
        reasons.push('Ideal para carga pesada');
      } else if (fullDoc.includes('furgon') || fullDoc.includes('camioneta')) {
        score += 18;
        reasons.push('Vehículo de trabajo y carga');
      }
    }

    // 3. Capacidad de carga (kg) — prioriza el campo estructurado capacidadCarga
    if (wantedCapacity.kg && effectiveKg) {
      if (effectiveKg >= wantedCapacity.kg) {
        score += 50;
        reasons.push(`Capacidad ${effectiveKg.toLocaleString('es-CL')} kg (cubre tus ${wantedCapacity.kg.toLocaleString('es-CL')} kg)`);
      } else if (effectiveKg >= wantedCapacity.kg * 0.75) {
        score += 22;
        reasons.push(`Capacidad ${effectiveKg.toLocaleString('es-CL')} kg (cercana a lo que pides)`);
      } else {
        score -= 12;
      }
    } else if (wantedCapacity.kg && fullDoc.includes('carga')) {
      score += 10;
    }

    // 3b. Equipo de frío, marca y temperatura (°C)
    if (wantsCold || wantedTemp !== null || (marcaEquipoFrio && normQ.includes(normalize(marcaEquipoFrio)))) {
      const hasColdText = /frio|refrigerad|congelad|termoking|thermo\s*king|carrier|hwasung|isotermic/.test(fullDoc);
      if (tieneEquipoFrio || hasColdText) {
        score += 55;
        if (marcaEquipoFrio && normQ.includes(normalize(marcaEquipoFrio))) {
          score += 30;
        }
        const docTempMatch = String(temperaturaFrio || desc).match(/(-\s*\d{1,2})/);
        const docTemp = docTempMatch ? Number(docTempMatch[1].replace(/\s+/g, '')) : null;
        const frioLabel = [marcaEquipoFrio, temperaturaFrio].filter(Boolean).join(' ');
        if (wantedTemp !== null && docTemp !== null && docTemp <= wantedTemp) {
          score += 25;
          reasons.push(`Equipo de frío ${frioLabel || `hasta ${docTemp}°C`}`);
        } else {
          reasons.push(frioLabel ? `Frío ${frioLabel}` : 'Con equipo de frío');
        }
      } else {
        score -= 20;
      }
    }

    // 3c. Tipo de carrocería y medidas estructuradas
    if (tipoCarroceria) {
      const normCarr = normalize(tipoCarroceria);
      const carrMatch = queryWords.some((w) => w.length >= 4 && normCarr.includes(w));
      if (carrMatch) {
        score += 28;
        reasons.push(`Carrocería: ${tipoCarroceria}`);
      }
    }
    if (medidasCarroceria && (wantedCapacity.pallets || wantedCapacity.m3 || /medida|largo|ancho|alto|metro/.test(normQ))) {
      reasons.push(`Medidas: ${medidasCarroceria}`);
    }

    // 4. Pallets y volumen (m3)
    if (wantedCapacity.pallets && effectivePallets) {
      if (effectivePallets >= wantedCapacity.pallets) {
        score += 40;
        reasons.push(`Capacidad ${effectivePallets} pallets`);
      } else {
        score += 12;
        reasons.push(`${effectivePallets} pallets (cercano a lo que pides)`);
      }
    }
    if (wantedCapacity.m3 && docCap.m3) {
      if (docCap.m3 >= wantedCapacity.m3) {
        score += 35;
        reasons.push(`${docCap.m3} m³ de volumen`);
      }
    }

    // 5. Presupuesto
    if (maxBudget && price > 0) {
      if (price <= maxBudget) {
        score += 30;
        reasons.push(`Dentro de tu presupuesto`);
      } else if (price <= maxBudget * 1.15) {
        score += 8;
        reasons.push(`Levemente sobre presupuesto`);
      } else {
        score -= 20;
      }
    }

    // 6. Año mínimo
    if (minYear && year > 0) {
      if (year >= minYear) {
        score += 20;
        reasons.push(`Año ${year}`);
      } else {
        score -= 8;
      }
    }

    // 7. Kilometraje máximo
    if (maxKm !== null && km > 0) {
      if (km <= maxKm) {
        score += 20;
        reasons.push(`${km.toLocaleString('es-CL')} km`);
      } else if (km <= maxKm * 1.3) {
        score += 5;
      } else {
        score -= 8;
      }
    }

    // 8. Atributos (4x4, automática, único dueño, factura, etc.)
    for (const wf of wantedFeatures) {
      if (wf.regex.test(fullDoc)) {
        score += 22;
        reasons.push(wf.label);
      }
    }

    // 9. Marca / modelo / palabras sueltas
    const normMarca = normalize(marca);
    const normModelo = normalize(modelo);
    if (normMarca && normQ.includes(normMarca)) {
      score += 40;
      reasons.push(`Marca ${marca}`);
    }
    if (normModelo && normModelo.length >= 2 && normQ.includes(normModelo)) {
      score += 40;
      reasons.push(`Modelo ${modelo}`);
    }
    for (const w of queryWords) {
      if (fullDoc.includes(w) && w !== normMarca && w !== normModelo) {
        score += 8;
      }
    }

    // 10. Preferencias suaves
    if (wantsCheap && price > 0) {
      score += Math.max(0, 20 - price / 3_000_000);
    }
    if (wantsNew && year > 0) {
      score += Math.max(0, (year - 2015) * 2);
    }
    if (v.destacado) score += 2;

    const uniqueReasons = [...new Set(reasons)].slice(0, 3);
    if (uniqueReasons.length === 0) {
      if (tieneEquipoFrio) {
        const frioLabel = [marcaEquipoFrio, temperaturaFrio].filter(Boolean).join(' ');
        uniqueReasons.push(frioLabel ? `Frío ${frioLabel}` : 'Equipo de frío');
      }
      if (effectiveKg) uniqueReasons.push(`Carga ${effectiveKg.toLocaleString('es-CL')} kg`);
      if (effectivePallets) uniqueReasons.push(`${effectivePallets} pallets`);
      if (tipoCarroceria) uniqueReasons.push(tipoCarroceria);
      else if (tipo) uniqueReasons.push(tipo);
      if (year) uniqueReasons.push(`Año ${year}`);
    }

    return {
      id: v.id,
      score,
      reason: uniqueReasons.join(' · ') || 'Disponible en stock',
    };
  });

  const sorted = scored.sort((a, b) => b.score - a.score);
  const strong = sorted.filter((s) => s.score > 10).slice(0, 3);

  if (strong.length === 0) {
    // No hubo coincidencia fuerte: mostrar las 3 opciones más destacadas/recientes como sugerencia inicial
    const fallback = sorted.slice(0, 3).map((s) => ({
      ...s,
      reason: s.reason || 'Opción destacada en stock',
    }));
    return {
      reply: 'No encontré una coincidencia exacta con todos esos requisitos, pero te muestro algunas opciones de nuestro stock actual. También puedes decirme tu **presupuesto**, **tipo de vehículo** (camión, furgón, camioneta, SUV o auto) o **kilos de carga** para afinar la búsqueda.',
      recommendations: fallback,
      mode: 'local',
    };
  }

  const introParts = [];
  if (wantedTypes.length) introParts.push(wantedTypes[0].label.toLowerCase());
  if (wantedCapacity.kg) introParts.push(`carga de ~${wantedCapacity.kg.toLocaleString('es-CL')} kg`);
  if (maxBudget) introParts.push(`presupuesto hasta ${new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(maxBudget)}`);

  const intro = introParts.length
    ? `Según lo que buscas (${introParts.join(', ')}), estas son las mejores opciones disponibles en nuestro stock:`
    : 'Estas son las mejores opciones de nuestro stock según tu consulta:';

  return {
    reply: intro,
    recommendations: strong,
    mode: 'local',
  };
}
