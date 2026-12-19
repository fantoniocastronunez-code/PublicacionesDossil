import { useRef, useState } from 'react';
import { Trash2, CheckCircle2, Info } from 'lucide-react';

/**
 * Tipos de vehículo soportados para el diagrama superior (top-down).
 */
export const VEHICLE_BODY_TYPES = {
  auto: {
    key: 'auto',
    label: 'Auto',
    subtitle: 'Sedán / Hatchback / Coupé',
    carrocerias: ['Sedán', 'Hatchback', 'Station Wagon', 'Coupé', 'Convertible'],
  },
  suv: {
    key: 'suv',
    label: 'SUV',
    subtitle: 'SUV / Crossover / Todoterreno',
    carrocerias: ['SUV 5 Puertas', 'SUV 3 Corridas', 'Crossover', 'Todoterreno 4x4'],
  },
  camioneta: {
    key: 'camioneta',
    label: 'Camioneta',
    subtitle: 'Pickup / Doble o Simple Cabina',
    carrocerias: ['Doble Cabina', 'Cabina Simple', 'Cabina y Media', 'Pickup con Cúpula'],
  },
  furgon: {
    key: 'furgon',
    label: 'Furgón / Van',
    subtitle: 'Utilidades / Pasajeros / Carga',
    carrocerias: ['Furgón Cerrado', 'Van de Pasajeros', 'Furgón Refrigerado', 'Techo Alto'],
  },
  camion: {
    key: 'camion',
    label: 'Camión',
    subtitle: '3/4, Mediano o Pesado',
    carrocerias: ['Carga General', 'Plano / Baranda', 'Tolva', 'Refrigerado', 'Chasis Cabina', 'Grúa'],
  },
};

function VehicleSvgOutline({ type }) {
  const stroke = 'currentColor';

  if (type === 'camioneta') {
    // Vista superior Pickup / Camioneta (izquierda: frente, derecha: atrás)
    return (
      <g className="text-gray-700 dark:text-gray-200">
        {/* Ruedas */}
        <rect x="68" y="20" width="46" height="16" rx="5" fill="#1f2937" />
        <rect x="68" y="144" width="46" height="16" rx="5" fill="#1f2937" />
        <rect x="315" y="20" width="46" height="16" rx="5" fill="#1f2937" />
        <rect x="315" y="144" width="46" height="16" rx="5" fill="#1f2937" />
        {/* Espejos */}
        <path d="M126 30 L122 14 L138 14 L142 30 Z" fill="currentColor" opacity="0.7" />
        <path d="M126 150 L122 166 L138 166 L142 150 Z" fill="currentColor" opacity="0.7" />
        {/* Carrocería */}
        <path
          d="M28 52 Q28 32 58 32 L416 32 Q434 32 434 50 L434 130 Q434 148 416 148 L58 148 Q28 148 28 128 Z"
          fill="#f8fafc"
          className="dark:fill-gray-700"
          stroke={stroke}
          strokeWidth="3"
        />
        {/* Capó */}
        <path d="M114 38 L114 142" stroke={stroke} strokeWidth="2" opacity="0.45" />
        <line x1="50" y1="62" x2="106" y2="58" stroke={stroke} strokeWidth="1.5" opacity="0.3" />
        <line x1="50" y1="118" x2="106" y2="122" stroke={stroke} strokeWidth="1.5" opacity="0.3" />
        {/* Parabrisas */}
        <path d="M118 44 Q138 40 154 44 L154 136 Q138 140 118 136 Z" fill="#cbd5e1" className="dark:fill-slate-600" stroke={stroke} strokeWidth="2" />
        {/* Techo Cabina */}
        <rect x="158" y="42" width="106" height="96" rx="8" fill="#e2e8f0" className="dark:fill-slate-500/50" stroke={stroke} strokeWidth="2" />
        {/* División cabina / pick-up */}
        <line x1="274" y1="36" x2="274" y2="144" stroke={stroke} strokeWidth="3" />
        {/* Pick-up / Caja */}
        <rect x="282" y="42" width="142" height="96" rx="6" fill="#cbd5e1" className="dark:fill-slate-800/70" stroke={stroke} strokeWidth="2" />
        <line x1="286" y1="60" x2="420" y2="60" stroke={stroke} strokeWidth="1" opacity="0.35" />
        <line x1="286" y1="80" x2="420" y2="80" stroke={stroke} strokeWidth="1" opacity="0.35" />
        <line x1="286" y1="100" x2="420" y2="100" stroke={stroke} strokeWidth="1" opacity="0.35" />
        <line x1="286" y1="120" x2="420" y2="120" stroke={stroke} strokeWidth="1" opacity="0.35" />
        {/* Luces delanteras */}
        <rect x="30" y="44" width="8" height="22" rx="3" fill="#fde68a" stroke={stroke} strokeWidth="1.2" />
        <rect x="30" y="114" width="8" height="22" rx="3" fill="#fde68a" stroke={stroke} strokeWidth="1.2" />
      </g>
    );
  }

  if (type === 'camion') {
    // Vista superior Camión (cabina + carrocería de carga grande)
    return (
      <g className="text-gray-700 dark:text-gray-200">
        {/* Ruedas delanteras */}
        <rect x="58" y="20" width="44" height="16" rx="4" fill="#1f2937" />
        <rect x="58" y="144" width="44" height="16" rx="4" fill="#1f2937" />
        {/* Ruedas traseras dobles */}
        <rect x="304" y="16" width="52" height="18" rx="4" fill="#1f2937" />
        <rect x="304" y="146" width="52" height="18" rx="4" fill="#1f2937" />
        {/* Espejos grandes */}
        <rect x="54" y="12" width="12" height="20" rx="3" fill="currentColor" opacity="0.75" />
        <rect x="54" y="148" width="12" height="20" rx="3" fill="currentColor" opacity="0.75" />
        {/* Cabina */}
        <rect
          x="26"
          y="36"
          width="102"
          height="108"
          rx="14"
          fill="#f8fafc"
          className="dark:fill-gray-700"
          stroke={stroke}
          strokeWidth="3"
        />
        {/* Parabrisas */}
        <path d="M40 46 Q52 42 64 46 L64 134 Q52 138 40 134 Z" fill="#cbd5e1" className="dark:fill-slate-600" stroke={stroke} strokeWidth="2" />
        {/* Techo cabina */}
        <rect x="68" y="44" width="50" height="92" rx="6" fill="#e2e8f0" className="dark:fill-slate-500/50" stroke={stroke} strokeWidth="2" />
        {/* Separación / chasis */}
        <rect x="128" y="66" width="18" height="48" fill="#64748b" opacity="0.5" />
        {/* Carrocería / Furgón de carga */}
        <rect
          x="146"
          y="28"
          width="290"
          height="124"
          rx="6"
          fill="#f1f5f9"
          className="dark:fill-gray-700"
          stroke={stroke}
          strokeWidth="3"
        />
        <line x1="194" y1="28" x2="194" y2="152" stroke={stroke} strokeWidth="1.2" opacity="0.25" />
        <line x1="242" y1="28" x2="242" y2="152" stroke={stroke} strokeWidth="1.2" opacity="0.25" />
        <line x1="290" y1="28" x2="290" y2="152" stroke={stroke} strokeWidth="1.2" opacity="0.25" />
        <line x1="338" y1="28" x2="338" y2="152" stroke={stroke} strokeWidth="1.2" opacity="0.25" />
        <line x1="386" y1="28" x2="386" y2="152" stroke={stroke} strokeWidth="1.2" opacity="0.25" />
        {/* Puertas traseras */}
        <line x1="436" y1="90" x2="424" y2="90" stroke={stroke} strokeWidth="2" />
        {/* Luces delanteras */}
        <rect x="28" y="48" width="8" height="20" rx="2" fill="#fde68a" stroke={stroke} strokeWidth="1.2" />
        <rect x="28" y="112" width="8" height="20" rx="2" fill="#fde68a" stroke={stroke} strokeWidth="1.2" />
      </g>
    );
  }

  if (type === 'furgon') {
    // Vista superior Furgón / Van comercial
    return (
      <g className="text-gray-700 dark:text-gray-200">
        {/* Ruedas */}
        <rect x="74" y="20" width="46" height="15" rx="5" fill="#1f2937" />
        <rect x="74" y="145" width="46" height="15" rx="5" fill="#1f2937" />
        <rect x="320" y="20" width="46" height="15" rx="5" fill="#1f2937" />
        <rect x="320" y="145" width="46" height="15" rx="5" fill="#1f2937" />
        {/* Espejos */}
        <path d="M100 32 L96 16 L112 16 L116 32 Z" fill="currentColor" opacity="0.7" />
        <path d="M100 148 L96 164 L112 164 L116 148 Z" fill="currentColor" opacity="0.7" />
        {/* Cuerpo largo tipo Van */}
        <path
          d="M32 58 Q32 32 76 32 L414 32 Q434 32 434 52 L434 128 Q434 148 414 148 L76 148 Q32 148 32 122 Z"
          fill="#f8fafc"
          className="dark:fill-gray-700"
          stroke={stroke}
          strokeWidth="3"
        />
        {/* Parabrisas corto */}
        <path d="M78 42 Q100 38 118 44 L118 136 Q100 142 78 138 Z" fill="#cbd5e1" className="dark:fill-slate-600" stroke={stroke} strokeWidth="2" />
        {/* Techo largo */}
        <rect x="124" y="40" width="298" height="100" rx="10" fill="#e2e8f0" className="dark:fill-slate-500/45" stroke={stroke} strokeWidth="2" />
        <line x1="200" y1="40" x2="200" y2="140" stroke={stroke} strokeWidth="1.2" opacity="0.3" />
        <line x1="280" y1="40" x2="280" y2="140" stroke={stroke} strokeWidth="1.2" opacity="0.3" />
        <line x1="360" y1="40" x2="360" y2="140" stroke={stroke} strokeWidth="1.2" opacity="0.3" />
        {/* Luces */}
        <rect x="36" y="48" width="9" height="20" rx="3" fill="#fde68a" stroke={stroke} strokeWidth="1.2" />
        <rect x="36" y="112" width="9" height="20" rx="3" fill="#fde68a" stroke={stroke} strokeWidth="1.2" />
      </g>
    );
  }

  if (type === 'suv') {
    // Vista superior SUV
    return (
      <g className="text-gray-700 dark:text-gray-200">
        {/* Ruedas */}
        <rect x="78" y="21" width="48" height="15" rx="5" fill="#1f2937" />
        <rect x="78" y="144" width="48" height="15" rx="5" fill="#1f2937" />
        <rect x="306" y="21" width="48" height="15" rx="5" fill="#1f2937" />
        <rect x="306" y="144" width="48" height="15" rx="5" fill="#1f2937" />
        {/* Espejos */}
        <path d="M132 32 L128 16 L144 16 L148 32 Z" fill="currentColor" opacity="0.7" />
        <path d="M132 148 L128 164 L144 164 L148 148 Z" fill="currentColor" opacity="0.7" />
        {/* Carrocería SUV */}
        <path
          d="M36 62 Q36 32 76 32 L396 32 Q428 32 428 60 L428 120 Q428 148 396 148 L76 148 Q36 148 36 118 Z"
          fill="#f8fafc"
          className="dark:fill-gray-700"
          stroke={stroke}
          strokeWidth="3"
        />
        {/* Parabrisas */}
        <path d="M126 44 Q152 40 168 46 L168 134 Q152 140 126 136 Z" fill="#cbd5e1" className="dark:fill-slate-600" stroke={stroke} strokeWidth="2" />
        {/* Techo SUV extendido con barras */}
        <rect x="172" y="44" width="204" height="92" rx="10" fill="#e2e8f0" className="dark:fill-slate-500/50" stroke={stroke} strokeWidth="2" />
        <line x1="184" y1="54" x2="364" y2="54" stroke={stroke} strokeWidth="2.5" opacity="0.45" />
        <line x1="184" y1="126" x2="364" y2="126" stroke={stroke} strokeWidth="2.5" opacity="0.45" />
        {/* Luneta trasera */}
        <path d="M380 46 Q400 44 412 52 L412 128 Q400 136 380 134 Z" fill="#cbd5e1" className="dark:fill-slate-600" stroke={stroke} strokeWidth="2" />
        {/* Luces */}
        <rect x="40" y="48" width="9" height="22" rx="3" fill="#fde68a" stroke={stroke} strokeWidth="1.2" />
        <rect x="40" y="110" width="9" height="22" rx="3" fill="#fde68a" stroke={stroke} strokeWidth="1.2" />
      </g>
    );
  }

  // Vista superior Auto (Sedán / Hatchback)
  return (
    <g className="text-gray-700 dark:text-gray-200">
      {/* Ruedas */}
      <rect x="84" y="24" width="46" height="14" rx="5" fill="#1f2937" />
      <rect x="84" y="142" width="46" height="14" rx="5" fill="#1f2937" />
      <rect x="308" y="24" width="46" height="14" rx="5" fill="#1f2937" />
      <rect x="308" y="142" width="46" height="14" rx="5" fill="#1f2937" />
      {/* Espejos */}
      <path d="M138 35 L134 20 L150 20 L154 35 Z" fill="currentColor" opacity="0.7" />
      <path d="M138 145 L134 160 L150 160 L154 145 Z" fill="currentColor" opacity="0.7" />
      {/* Carrocería */}
      <path
        d="M42 66 Q42 35 84 35 L384 35 Q422 35 422 64 L422 116 Q422 145 384 145 L84 145 Q42 145 42 114 Z"
        fill="#f8fafc"
        className="dark:fill-gray-700"
        stroke={stroke}
        strokeWidth="3"
      />
      {/* Capó */}
      <line x1="60" y1="68" x2="124" y2="62" stroke={stroke} strokeWidth="1.5" opacity="0.3" />
      <line x1="60" y1="112" x2="124" y2="118" stroke={stroke} strokeWidth="1.5" opacity="0.3" />
      {/* Parabrisas */}
      <path d="M132 48 Q160 44 176 50 L176 130 Q160 136 132 132 Z" fill="#cbd5e1" className="dark:fill-slate-600" stroke={stroke} strokeWidth="2" />
      {/* Techo */}
      <rect x="180" y="48" width="136" height="84" rx="12" fill="#e2e8f0" className="dark:fill-slate-500/50" stroke={stroke} strokeWidth="2" />
      {/* Luneta trasera */}
      <path d="M320 50 Q342 46 360 54 L360 126 Q342 134 320 130 Z" fill="#cbd5e1" className="dark:fill-slate-600" stroke={stroke} strokeWidth="2" />
      {/* Luces */}
      <rect x="46" y="50" width="9" height="20" rx="3" fill="#fde68a" stroke={stroke} strokeWidth="1.2" />
      <rect x="46" y="110" width="9" height="20" rx="3" fill="#fde68a" stroke={stroke} strokeWidth="1.2" />
    </g>
  );
}

export default function VehicleDamageMap({
  vehicleType = 'auto',
  danos = [],
  onChange = () => {},
  sinDanos = false,
  onSinDanosChange = () => {},
  readOnly = false,
}) {
  const svgRef = useRef(null);
  const [markerTipo, setMarkerTipo] = useState('raya'); // 'raya' | 'abolladura'

  const handleSvgClick = (e) => {
    if (readOnly || sinDanos || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;

    if (x < 0 || x > 100 || y < 0 || y > 100) return;

    const newMarker = {
      id: `d_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      tipo: markerTipo,
      x,
      y,
      nota: '',
    };
    onChange([...danos, newMarker]);
  };

  const removeMarker = (id) => {
    if (readOnly) return;
    onChange(danos.filter((d) => d.id !== id));
  };

  const updateNote = (id, nota) => {
    if (readOnly) return;
    onChange(danos.map((d) => (d.id === id ? { ...d, nota: nota.slice(0, 120) } : d)));
  };

  const tipoLabel = VEHICLE_BODY_TYPES[vehicleType]?.label || 'Vehículo';

  return (
    <div className="space-y-4">
      {!readOnly && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={sinDanos}
              onClick={() => setMarkerTipo('raya')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border transition-all cursor-pointer disabled:opacity-40 ${
                markerTipo === 'raya'
                  ? 'bg-amber-400 text-neutral-950 border-amber-500 shadow-sm'
                  : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 hover:border-amber-400'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-amber-600 text-white text-[11px] font-black flex items-center justify-center">
                R
              </span>
              Raya
            </button>
            <button
              type="button"
              disabled={sinDanos}
              onClick={() => setMarkerTipo('abolladura')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border transition-all cursor-pointer disabled:opacity-40 ${
                markerTipo === 'abolladura'
                  ? 'bg-red-500 text-white border-red-600 shadow-sm'
                  : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 hover:border-red-400'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-red-700 text-white text-[11px] font-black flex items-center justify-center">
                A
              </span>
              Abolladura
            </button>
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200 cursor-pointer">
            <input
              type="checkbox"
              checked={sinDanos}
              onChange={(e) => {
                onSinDanosChange(e.target.checked);
                if (e.target.checked) onChange([]);
              }}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300 cursor-pointer"
            />
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            Sin rayas ni abolladuras
          </label>
        </div>
      )}

      {/* Diagrama interactivo */}
      <div
        className={`relative rounded-2xl border-2 p-4 sm:p-6 transition-colors ${
          sinDanos
            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60'
        }`}
      >
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
          <span>← Costado Piloto (arriba)</span>
          <span className="text-indigo-600 dark:text-indigo-400">{tipoLabel} · Vista superior</span>
          <span>Atrás →</span>
        </div>

        <div className="relative w-full max-w-2xl mx-auto select-none">
          <svg
            ref={svgRef}
            viewBox="0 0 460 180"
            onClick={handleSvgClick}
            className={`w-full h-auto block ${
              readOnly || sinDanos ? 'cursor-default opacity-90' : 'cursor-crosshair'
            }`}
            role="img"
            aria-label={`Vista superior de ${tipoLabel}`}
          >
            <VehicleSvgOutline type={vehicleType} />

            {/* Etiquetas de orientación dentro del plano */}
            <text x="8" y="94" fontSize="9" fontWeight="700" fill="currentColor" className="text-gray-400 dark:text-gray-500" transform="rotate(-90 8 94)" textAnchor="middle">
              FRENTE
            </text>
            <text x="452" y="94" fontSize="9" fontWeight="700" fill="currentColor" className="text-gray-400 dark:text-gray-500" transform="rotate(90 452 94)" textAnchor="middle">
              ATRÁS
            </text>
          </svg>

          {/* Marcadores HTML superpuestos */}
          {danos.map((d, idx) => {
            const isRaya = d.tipo === 'raya';
            return (
              <button
                key={d.id || idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!readOnly) removeMarker(d.id);
                }}
                style={{ left: `${d.x}%`, top: `${d.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 sm:w-7 sm:h-7 rounded-full text-[11px] font-black flex items-center justify-center shadow-lg border-2 border-white transition-transform ${
                  isRaya ? 'bg-amber-500 text-neutral-950' : 'bg-red-600 text-white'
                } ${readOnly ? 'cursor-default' : 'cursor-pointer hover:scale-115'}`}
                title={
                  readOnly
                    ? `${idx + 1}. ${isRaya ? 'Raya' : 'Abolladura'}${d.nota ? `: ${d.nota}` : ''}`
                    : `Clic para eliminar: ${isRaya ? 'Raya' : 'Abolladura'} #${idx + 1}`
                }
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mt-2">
          <span>Frente (izquierda)</span>
          <span>Costado Copiloto (abajo)</span>
        </div>

        {!readOnly && !sinDanos && (
          <p className="mt-3 text-xs text-center text-gray-500 dark:text-gray-400 flex items-center justify-center gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0" />
            Toca o haz clic sobre la imagen para marcar una{' '}
            <strong className={markerTipo === 'raya' ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}>
              {markerTipo === 'raya' ? 'raya' : 'abolladura'}
            </strong>
            . Toca un número para borrarlo.
          </p>
        )}

        {sinDanos && (
          <p className="mt-3 text-sm font-bold text-center text-emerald-700 dark:text-emerald-400">
            ✓ El vehículo se reporta sin rayas ni abolladuras visibles.
          </p>
        )}
      </div>

      {/* Lista editable de marcas */}
      {danos.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Detalles marcados ({danos.length})
          </p>
          {danos.map((d, idx) => {
            const isRaya = d.tipo === 'raya';
            return (
              <div
                key={d.id || idx}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
              >
                <span
                  className={`shrink-0 w-7 h-7 rounded-full text-xs font-black flex items-center justify-center ${
                    isRaya ? 'bg-amber-400 text-neutral-950' : 'bg-red-600 text-white'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="shrink-0 text-xs font-bold uppercase text-gray-600 dark:text-gray-300 w-24">
                  {isRaya ? 'Raya' : 'Abolladura'}
                </span>
                {readOnly ? (
                  <p className="flex-1 text-sm text-gray-700 dark:text-gray-200">
                    {d.nota || <span className="italic text-gray-400">Sin detalle adicional</span>}
                  </p>
                ) : (
                  <>
                    <input
                      type="text"
                      maxLength={120}
                      value={d.nota || ''}
                      onChange={(e) => updateNote(d.id, e.target.value)}
                      placeholder="Ej: Raya leve en puerta piloto..."
                      className="flex-1 min-w-0 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-600 px-3 py-1.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeMarker(d.id)}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer shrink-0"
                      aria-label="Eliminar marca"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
