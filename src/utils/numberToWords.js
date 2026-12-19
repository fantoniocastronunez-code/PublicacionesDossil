const UNIDADES = [
  '',
  'un',
  'dos',
  'tres',
  'cuatro',
  'cinco',
  'seis',
  'siete',
  'ocho',
  'nueve',
  'diez',
  'once',
  'doce',
  'trece',
  'catorce',
  'quince',
  'dieciséis',
  'diecisiete',
  'dieciocho',
  'diecinueve',
  'veinte',
  'veintiún',
  'veintidós',
  'veintitrés',
  'veinticuatro',
  'veinticinco',
  'veintiséis',
  'veintisiete',
  'veintiocho',
  'veintinueve',
];

const DECENAS = [
  '',
  '',
  'veinte',
  'treinta',
  'cuarenta',
  'cincuenta',
  'sesenta',
  'setenta',
  'ochenta',
  'noventa',
];

const CENTENAS = [
  '',
  'ciento',
  'doscientos',
  'trescientos',
  'cuatrocientos',
  'quinientos',
  'seiscientos',
  'setecientos',
  'ochocientos',
  'novecientos',
];

function convertirMenorMil(n) {
  if (n === 0) return '';
  if (n === 100) return 'cien';
  if (n < 30) return UNIDADES[n];

  const c = Math.floor(n / 100);
  const r = n % 100;
  let texto = c > 0 ? `${CENTENAS[c]}${r > 0 ? ' ' : ''}` : '';

  if (r === 0) return texto;
  if (r < 30) return `${texto}${UNIDADES[r]}`;

  const d = Math.floor(r / 10);
  const u = r % 10;
  texto += DECENAS[d];
  if (u > 0) {
    texto += ` y ${UNIDADES[u]}`;
  }
  return texto;
}

function convertirEntero(n) {
  if (n === 0) return 'cero';

  const partes = [];

  const milesDeMillones = Math.floor(n / 1_000_000_000);
  if (milesDeMillones > 0) {
    partes.push(milesDeMillones === 1 ? 'mil' : `${convertirMenorMil(milesDeMillones)} mil`);
  }

  const restoMilMill = n % 1_000_000_000;
  const millones = Math.floor(restoMilMill / 1_000_000);
  if (millones > 0) {
    if (milesDeMillones === 0 && millones === 1) {
      partes.push('un millón');
    } else {
      partes.push(`${convertirMenorMil(millones)} millones`);
    }
  } else if (milesDeMillones > 0) {
    partes.push('de millones');
  }

  const restoMillones = n % 1_000_000;
  const miles = Math.floor(restoMillones / 1_000);
  if (miles > 0) {
    partes.push(miles === 1 ? 'mil' : `${convertirMenorMil(miles)} mil`);
  }

  const unidades = n % 1_000;
  if (unidades > 0) {
    partes.push(convertirMenorMil(unidades));
  }

  return partes.join(' ').replace(/\s+/g, ' ').trim();
}

export function numeroAPalabrasCLP(valor) {
  const num = Math.round(Math.abs(Number(String(valor ?? '').replace(/[^\d]/g, '')) || 0));
  if (num === 0) return 'cero pesos';

  const texto = convertirEntero(num);
  // Si termina exactamente en "millón" o "millones", en español formal se agrega "de pesos"
  const terminaEnMillon = /(?:millón|millones)$/.test(texto);
  const sufijo = num === 1 ? 'peso' : terminaEnMillon ? 'de pesos' : 'pesos';
  return `${texto} ${sufijo}`;
}

export function formatCLPNumber(valor) {
  const digits = String(valor ?? '').replace(/[^\d]/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('es-CL');
}

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function formatFechaLargaES(isoDate) {
  if (!isoDate) return '________';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate).trim());
  if (!match) return String(isoDate);
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (!MESES[month]) return String(isoDate);
  return `${day} de ${MESES[month]} de ${year}`;
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatRutDisplay(raw = '') {
  const clean = String(raw).replace(/[^0-9kK]/g, '').toUpperCase();
  if (clean.length < 2) return raw;
  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${formattedBody}-${dv}`;
}
