/**
 * Formatea una patente chilena al estilo real:
 * - Formato nuevo (4 letras + 2 números): TRLZ68 -> ['TR', 'LZ', '68']
 * - Formato antiguo (2 letras + 4 números): AB1234 -> ['AB', '12', '34']
 * - Otros formatos (ej. motos o custom): se devuelve limpio en mayúsculas
 */
function parseChileanPlate(raw = '') {
  const clean = String(raw)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  if (/^[A-Z]{4}\d{2}$/.test(clean) || /^[A-Z]{2}\d{4}$/.test(clean)) {
    return [clean.slice(0, 2), clean.slice(2, 4), clean.slice(4, 6)];
  }

  // Fallback para cualquier código de 6 caracteres
  if (clean.length === 6) {
    return [clean.slice(0, 2), clean.slice(2, 4), clean.slice(4, 6)];
  }

  return [clean || String(raw).toUpperCase().trim()];
}

export default function ChileanPlate({ patente, size = 'md', className = '' }) {
  if (!patente) return null;

  const segments = parseChileanPlate(patente);
  const isSmall = size === 'sm';

  return (
    <div
      className={`inline-flex flex-col items-center justify-center bg-white text-black border-2 border-neutral-900 rounded-md shadow-sm select-all font-mono ${
        isSmall ? 'px-2 py-0.5 min-w-[78px]' : 'px-3.5 py-1 min-w-[144px]'
      } ${className}`}
      style={{
        boxShadow: isSmall
          ? 'inset 0 0 0 1px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.18)'
          : 'inset 0 0 0 1.5px rgba(0,0,0,0.09), 0 2px 5px rgba(0,0,0,0.22)',
      }}
      aria-label={`Patente chilena ${segments.join(' ')}`}
    >
      <div
        className={`flex items-center justify-center font-black tracking-[0.06em] leading-none text-neutral-950 ${
          isSmall ? 'text-[11px] gap-0.5' : 'text-xl sm:text-[22px] gap-1.5'
        }`}
      >
        {segments.map((seg, idx) => (
          <span key={idx} className="inline-flex items-center gap-0.5 sm:gap-1.5">
            <span>{seg}</span>
            {idx < segments.length - 1 && (
              <span
                className={`inline-block rounded-full bg-neutral-950 ${
                  isSmall ? 'w-[3px] h-[3px]' : 'w-[5px] h-[5px]'
                }`}
                aria-hidden="true"
              />
            )}
          </span>
        ))}
      </div>
      <span
        className={`font-sans font-extrabold uppercase text-neutral-900 leading-none ${
          isSmall ? 'text-[5.5px] tracking-[0.28em] mt-[2px]' : 'text-[8px] tracking-[0.38em] mt-[3px]'
        }`}
      >
        CHILE
      </span>
    </div>
  );
}
