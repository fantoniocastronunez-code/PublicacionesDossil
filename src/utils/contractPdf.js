import { jsPDF } from 'jspdf';
import { formatCLPNumber, formatFechaLargaES, numeroAPalabrasCLP } from './numberToWords';

const BLANK = '________';

function valOrBlank(v, fallback = BLANK) {
  const s = String(v ?? '').trim();
  return s || fallback;
}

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

/**
 * Construye los segmentos estructurados del contrato de compraventa chileno.
 * Permite compartir el mismo contenido exacto entre la vista previa HTML y el PDF.
 * Soporta dos formatos: 'liviano' (6 campos del vehículo) y 'pesado' (11 campos).
 */
export function buildContractData(form, company) {
  const tipoContrato = form.tipoContrato === 'pesado' ? 'pesado' : 'liviano';
  const ciudad = valOrBlank(form.ciudadFirma || company.ciudadFirma);
  const fechaTexto = form.fechaContrato ? formatFechaLargaES(form.fechaContrato) : BLANK;

  const razonSocial = valOrBlank(company.razonSocial);
  const rutEmpresa = valOrBlank(company.rut);
  const domicilioEmpresa = valOrBlank(company.domicilio);
  const comunaEmpresa = valOrBlank(company.comuna);
  const regionEmpresa = valOrBlank(company.region);
  const repNombre = valOrBlank(company.representanteNombre);
  const repNacionalidad = valOrBlank(company.representanteNacionalidad, 'chilena');
  const repRut = valOrBlank(company.representanteRut);

  const esPersonaJuridica = form.compradorTipo === 'juridica';
  const compNombre = valOrBlank(form.compradorNombre);
  const compRut = valOrBlank(form.compradorRut);
  const compNacionalidad = valOrBlank(form.compradorNacionalidad, 'chilena');
  const compEstadoCivil = valOrBlank(form.compradorEstadoCivil, 'soltero(a)');
  const compProfesion = valOrBlank(form.compradorProfesion);
  const compDomicilio = valOrBlank(form.compradorDomicilio);
  const compComuna = valOrBlank(form.compradorComuna);
  const compRegion = valOrBlank(form.compradorRegion);
  const compRepNombre = valOrBlank(form.compradorRepNombre);
  const compRepRut = valOrBlank(form.compradorRepRut);
  const compRepNacionalidad = valOrBlank(form.compradorRepNacionalidad, 'chilena');

  const precioDigits = String(form.precio || '').replace(/[^\d]/g, '');
  const precioFormatted = precioDigits ? formatCLPNumber(precioDigits) : BLANK;
  const precioPalabras = precioDigits ? numeroAPalabrasCLP(precioDigits) : BLANK;

  const estadoConservacion = valOrBlank(form.estadoConservacion, 'perfecto');
  const formaPagoTexto = valOrBlank(
    form.formaPagoTexto,
    'en su totalidad al momento de firmar este contrato, en efectivo'
  );

  const fechaInscripcion = form.fechaInscripcion ? formatFechaLargaES(form.fechaInscripcion) : BLANK;
  const permisoCiudad = valOrBlank(form.permisoCiudad);
  const permisoAnio = valOrBlank(form.permisoAnio);

  const hasClausula6 = Boolean(form.clausula6Texto?.trim());
  const clausula6Titulo = (form.clausula6Titulo || 'OTRAS ESTIPULACIONES.').trim();
  const clausula6Texto = (form.clausula6Texto || '').trim();

  const numGastos = hasClausula6 ? 7 : 6;
  const numFacultad = hasClausula6 ? 8 : 7;
  const numCopias = hasClausula6 ? 9 : 8;

  const comparecenciaComprador = esPersonaJuridica
    ? `${compNombre}, Rol Único Tributario número ${compRut}, con domicilio en ${compDomicilio}, comuna de ${compComuna}, región ${compRegion}, representada legalmente por ${compRepNombre}, mayor de edad, de nacionalidad: ${compRepNacionalidad}, Cédula Nacional de Identidad número ${compRepRut}, del mismo domicilio de su representada`
    : `${compNombre}, mayor de edad, de nacionalidad: ${compNacionalidad}, ${compEstadoCivil}, de profesión u ocupación: ${compProfesion}, Cédula Nacional de Identidad número ${compRut}, con domicilio en ${compDomicilio}, comuna de ${compComuna}, región ${compRegion}`;

  const vehiculoItemsBase = [
    { label: 'Tipo de vehículo', value: valOrBlank(form.tipoVehiculo) },
    { label: 'Marca', value: valOrBlank(form.marca) },
    { label: 'Modelo', value: valOrBlank(form.modelo) },
    { label: 'Color', value: valOrBlank(form.color) },
    { label: 'Año de Fabricación', value: valOrBlank(form.anio) },
    { label: 'Número de motor', value: valOrBlank(form.numeroMotor) },
  ];

  const vehiculoItemsPesado = [
    {
      label: 'Peso bruto vehicular',
      value: form.pesoBruto?.trim() ? `${form.pesoBruto.trim()} kilogramos` : `${BLANK} kilogramos`,
    },
    { label: 'Número y disposición de los ejes', value: valOrBlank(form.ejes) },
    { label: 'Potencia del motor', value: valOrBlank(form.potenciaMotor) },
    { label: 'Tipo de tracción', value: valOrBlank(form.traccion) },
    { label: 'Tipo de carrocería', value: valOrBlank(form.tipoCarroceria) },
  ];

  const vehiculoItems =
    tipoContrato === 'pesado' ? [...vehiculoItemsBase, ...vehiculoItemsPesado] : vehiculoItemsBase;

  const patente = valOrBlank(form.patente ? String(form.patente).toUpperCase() : '');

  return {
    tipoContrato,
    ciudad,
    fechaTexto,
    razonSocial,
    rutEmpresa,
    domicilioEmpresa,
    comunaEmpresa,
    regionEmpresa,
    repNombre,
    repNacionalidad,
    repRut,
    esPersonaJuridica,
    compNombre,
    compRut,
    compRepNombre,
    compRepRut,
    comparecenciaComprador,
    vehiculoItems,
    patente,
    fechaInscripcion,
    estadoConservacion,
    precioFormatted,
    precioPalabras,
    formaPagoTexto,
    hasClausula6,
    clausula6Titulo,
    clausula6Texto,
    numGastos,
    numFacultad,
    numCopias,
    permisoCiudad,
    permisoAnio,
  };
}

/**
 * Renderiza un párrafo con tramos en negrita y normal, respetando saltos de página y alineación.
 */
function drawRichParagraph(doc, segments, { x, y, maxWidth, lineHeight, pageBottom, fontSize = 10 }) {
  doc.setFontSize(fontSize);

  // Convertimos los tramos en tokens (palabras + espacios) preservando el estilo
  const tokens = [];
  for (const seg of segments) {
    const bold = Boolean(seg.bold);
    const parts = String(seg.text || '').split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      tokens.push({ text: part, bold, isSpace: /^\s+$/.test(part) });
    }
  }

  // Agrupamos tokens en líneas que quepan en maxWidth
  const lines = [];
  let currentLine = [];
  let currentWidth = 0;

  for (const token of tokens) {
    if (token.isSpace && currentLine.length === 0) continue;

    doc.setFont('helvetica', token.bold ? 'bold' : 'normal');
    const tokenWidth = doc.getTextWidth(token.text);

    if (currentWidth + tokenWidth > maxWidth && currentLine.length > 0 && !token.isSpace) {
      // Quitar espacio final si lo hay
      while (currentLine.length > 0 && currentLine[currentLine.length - 1].isSpace) {
        currentLine.pop();
      }
      lines.push(currentLine);
      currentLine = [token];
      currentWidth = tokenWidth;
    } else {
      currentLine.push(token);
      currentWidth += tokenWidth;
    }
  }

  while (currentLine.length > 0 && currentLine[currentLine.length - 1].isSpace) {
    currentLine.pop();
  }
  if (currentLine.length > 0) lines.push(currentLine);

  // Dibujar cada línea
  let cursorY = y;
  for (const line of lines) {
    if (cursorY > pageBottom) {
      doc.addPage();
      cursorY = 22;
    }

    let cursorX = x;
    for (const token of line) {
      doc.setFont('helvetica', token.bold ? 'bold' : 'normal');
      doc.text(token.text, cursorX, cursorY);
      cursorX += doc.getTextWidth(token.text);
    }
    cursorY += lineHeight;
  }

  return cursorY;
}

export function generateSaleContractPdf(form, company) {
  const c = buildContractData(form, company);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 215.9 mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 279.4 mm
  const marginX = 22;
  const maxWidth = pageWidth - marginX * 2;
  const pageBottom = pageHeight - 22;
  const lineHeight = 5.1;
  const fontSize = 10;

  let y = 24;

  const ensureSpace = (neededMm) => {
    if (y + neededMm > pageBottom) {
      doc.addPage();
      y = 22;
    }
  };

  // Título principal
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text('CONTRATO DE COMPRAVENTA DE VEHÍCULO', pageWidth / 2, y, { align: 'center' });
  y += 16;

  // Comparecencia
  y = drawRichParagraph(
    doc,
    [
      {
        text: `En ${c.ciudad}, a ${c.fechaTexto}, comparecen, por una parte ${c.razonSocial}, Rol Único Tributario número ${c.rutEmpresa}, con domicilio en ${c.domicilioEmpresa}, comuna de ${c.comunaEmpresa}, región ${c.regionEmpresa}, en adelante la `,
      },
      { text: '"PARTE VENDEDORA"', bold: true },
      {
        text: `, representada legalmente por ${c.repNombre}, mayor de edad, de nacionalidad: ${c.repNacionalidad}, Cédula Nacional de Identidad, número ${c.repRut}, del mismo domicilio de su representada; y, por la otra, ${c.comparecenciaComprador}, en adelante la `,
      },
      { text: '"PARTE COMPRADORA"', bold: true },
      { text: ';' },
    ],
    { x: marginX, y, maxWidth, lineHeight, pageBottom, fontSize }
  );

  y += 3.5;
  y = drawRichParagraph(
    doc,
    [{ text: 'Los comparecientes han convenido en el siguiente contrato de compraventa:' }],
    { x: marginX, y, maxWidth, lineHeight, pageBottom, fontSize }
  );

  const drawClauseTitle = (title) => {
    y += 5;
    ensureSpace(12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fontSize);
    doc.text(title, marginX, y);
    y += 6;
  };

  // 1.- OBJETO DEL CONTRATO.
  drawClauseTitle('1.- OBJETO DEL CONTRATO.');
  y = drawRichParagraph(
    doc,
    [
      {
        text: 'La Vendedora vende, cede y transfiere a la Compradora, quien compra y acepta para sí el vehículo que a continuación se individualiza:',
      },
    ],
    { x: marginX, y, maxWidth, lineHeight, pageBottom, fontSize }
  );

  y += 2;
  for (const item of c.vehiculoItems) {
    ensureSpace(7);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    const wrapped = doc.splitTextToSize(`- ${item.label}: ${item.value}`, maxWidth - 8);
    for (const line of wrapped) {
      if (y > pageBottom) {
        doc.addPage();
        y = 22;
      }
      doc.text(line, marginX + 7, y);
      y += lineHeight + 0.6;
    }
  }

  y += 2.5;
  y = drawRichParagraph(
    doc,
    [
      {
        text: `El vehículo se encuentra inscrito en el Registro Nacional de Vehículos Motorizados, bajo el número (patente) `,
      },
      { text: c.patente, bold: c.patente !== BLANK },
      { text: `, de fecha ${c.fechaInscripcion}.` },
    ],
    { x: marginX, y, maxWidth, lineHeight, pageBottom, fontSize }
  );

  // 2.- ESTADO DE CONSERVACIÓN DEL VEHÍCULO.
  drawClauseTitle('2.- ESTADO DE CONSERVACIÓN DEL VEHÍCULO.');
  y = drawRichParagraph(
    doc,
    [
      { text: 'El vehículo se encuentra en estado de funcionamiento y conservación ' },
      { text: c.estadoConservacion, bold: true },
      { text: ', que la PARTE COMPRADORA declara conocer, sin derecho a ningún reclamo posterior.' },
    ],
    { x: marginX, y, maxWidth, lineHeight, pageBottom, fontSize }
  );

  // 3.- PRECIO.
  drawClauseTitle('3.- PRECIO.');
  y = drawRichParagraph(
    doc,
    [
      { text: `El precio de la venta es la cantidad de ` },
      { text: `$${c.precioFormatted}.-`, bold: true },
      { text: ` (${c.precioPalabras}), que la PARTE COMPRADORA paga a la PARTE VENDEDORA de la siguiente forma: ` },
      { text: c.formaPagoTexto, bold: true },
      { text: ', lo que PARTE VENDEDORA acepta, declarando recibir el pago a su entera satisfacción.' },
    ],
    { x: marginX, y, maxWidth, lineHeight, pageBottom, fontSize }
  );

  // 4.- FECHA DE ENTREGA DEL VEHÍCULO.
  drawClauseTitle('4.- FECHA DE ENTREGA DEL VEHÍCULO.');
  y = drawRichParagraph(
    doc,
    [
      {
        text: 'La PARTE COMPRADORA declara recibir en este acto el vehículo previamente individualizado y en el estado de conservación declarado en este contrato.',
      },
    ],
    { x: marginX, y, maxWidth, lineHeight, pageBottom, fontSize }
  );

  // 5.- ENTREGA DE DOCUMENTOS.
  drawClauseTitle('5.- ENTREGA DE DOCUMENTOS.');
  y = drawRichParagraph(
    doc,
    [
      {
        text: 'La PARTE VENDEDORA se obliga a entregar a la PARTE COMPRADORA, junto con el vehículo individualizado en este contrato, los siguientes documentos:',
      },
    ],
    { x: marginX, y, maxWidth, lineHeight, pageBottom, fontSize }
  );

  y += 2;
  const docsList = [
    'Permiso de circulación vigente.',
    'Seguro Obligatorio de Accidentes Personales.',
    'Certificado de Revisión Técnica vigente.',
  ];
  for (const docItem of docsList) {
    ensureSpace(6.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.text(`- ${docItem}`, marginX + 7, y);
    y += lineHeight + 0.6;
  }

  // 6.- CLÁUSULA OPCIONAL
  if (c.hasClausula6) {
    const cleanTitle = c.clausula6Titulo.toUpperCase().endsWith('.')
      ? c.clausula6Titulo.toUpperCase()
      : `${c.clausula6Titulo.toUpperCase()}.`;
    drawClauseTitle(`6.- ${cleanTitle}`);
    y = drawRichParagraph(doc, [{ text: c.clausula6Texto }], {
      x: marginX,
      y,
      maxWidth,
      lineHeight,
      pageBottom,
      fontSize,
    });
  }

  // GASTOS DEL CONTRATO.
  drawClauseTitle(`${c.numGastos}.- GASTOS DEL CONTRATO.`);
  y = drawRichParagraph(
    doc,
    [
      {
        text: 'Los gastos derivados del presente contrato de compraventa, serán de cargo exclusivo de la PARTE COMPRADORA, quien debe efectuar la inscripción de esta compraventa en el Registro Nacional de Vehículos Motorizados, dentro del plazo legal de 30 días.',
      },
    ],
    { x: marginX, y, maxWidth, lineHeight, pageBottom, fontSize }
  );

  // FACULTAD PARA INSCRIBIR.
  drawClauseTitle(`${c.numFacultad}.- FACULTAD PARA INSCRIBIR.`);
  y = drawRichParagraph(
    doc,
    [
      {
        text: 'Se faculta al portador de la copia autorizada de este contrato para requerir su inscripción en el Registro Nacional de Vehículos Motorizados.',
      },
    ],
    { x: marginX, y, maxWidth, lineHeight, pageBottom, fontSize }
  );

  // COPIAS.
  drawClauseTitle(`${c.numCopias}.- COPIAS.`);
  y = drawRichParagraph(
    doc,
    [
      {
        text: 'El presente contrato se firma en, al menos, 3 (tres) ejemplares de igual tenor y fecha, quedando 1 (una) copia en poder de la PARTE VENDEDORA, 1 (una) copia en poder de la PARTE COMPRADORA y 1 (una) debe ser presentada para su inscripción en el Registro Nacional de Vehículos Motorizados.',
      },
    ],
    { x: marginX, y, maxWidth, lineHeight, pageBottom, fontSize }
  );

  y += 3.5;
  y = drawRichParagraph(
    doc,
    [
      {
        text: `El Notario que suscribe deja constancia que para autorizar esta compraventa tuvo a la vista el Permiso de Circulación de la ciudad ${c.permisoCiudad}, del año ${c.permisoAnio}, el Certificado de Inscripción en el Registro Nacional de Vehículos Motorizados y el Certificado de Registro de Multas del Tránsito No Pagadas, todos a nombre de la PARTE VENDEDORA.`,
      },
    ],
    { x: marginX, y, maxWidth, lineHeight, pageBottom, fontSize }
  );

  // Bloque de firmas (mantenemos ambas juntas para no partirlas entre páginas)
  y += 8;
  ensureSpace(78);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  doc.text('En comprobante, firman:', marginX, y);
  y += 22;

  // Firma Vendedora
  doc.setLineWidth(0.35);
  doc.line(marginX, y, marginX + 68, y);
  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.text('(Firma Vendedora)', marginX, y);
  y += 5.2;
  doc.setFont('helvetica', 'normal');
  doc.text(c.repNombre, marginX, y);
  y += 5.2;
  doc.text(`Cédula Nacional de Identidad número ${c.repRut}`, marginX, y);
  y += 5.2;
  doc.text(c.razonSocial, marginX, y);

  y += 24;

  // Firma Compradora
  doc.line(marginX, y, marginX + 68, y);
  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.text('(Firma Compradora)', marginX, y);
  y += 5.2;
  doc.setFont('helvetica', 'normal');
  if (c.esPersonaJuridica) {
    doc.text(c.compRepNombre, marginX, y);
    y += 5.2;
    doc.text(`Cédula Nacional de Identidad número ${c.compRepRut}`, marginX, y);
    y += 5.2;
    doc.text(`${c.compNombre} (RUT ${c.compRut})`, marginX, y);
  } else {
    doc.text(c.compNombre, marginX, y);
    y += 5.2;
    doc.text(`Cédula Nacional de Identidad número ${c.compRut}`, marginX, y);
  }

  const safePatente = String(form.patente || 'vehiculo')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
  const tipoSuffix = c.tipoContrato === 'pesado' ? 'Pesado' : 'Liviano';
  const fileName = `Contrato_Compraventa_${tipoSuffix}_${safePatente || 'vehiculo'}.pdf`;

  doc.save(fileName);
  return fileName;
}
