import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Star,
  Calendar,
  Gauge,
  ArrowRight,
  MessageCircle,
  Snowflake,
  Package,
} from 'lucide-react';
import { useSettingsStore, buildVehicleWhatsAppUrl } from '../store/useSettingsStore';

const AUTO_PLAY_MS = 6000;

function FeaturedCompactCard({ vehiculo, whatsappNumber, whatsappMessage }) {
  const imagenPrincipal =
    vehiculo.fotos?.[0] ||
    'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80&w=900';
  const etiquetas = Array.isArray(vehiculo.etiquetas) ? vehiculo.etiquetas.filter(Boolean).slice(0, 2) : [];
  const marca = vehiculo.fichaTecnica?.marca || '';
  const modelo = vehiculo.fichaTecnica?.modelo || '';
  const version = vehiculo.fichaTecnica?.version || '';
  const anio = vehiculo.fichaTecnica?.anio || '';
  const kilometraje = vehiculo.fichaTecnica?.kilometraje;
  const cantidadPallets = vehiculo.fichaTecnica?.cantidadPallets || '';
  const tieneEquipoFrio = Boolean(vehiculo.fichaTecnica?.tieneEquipoFrio);
  const marcaEquipoFrio = vehiculo.fichaTecnica?.marcaEquipoFrio || '';
  const temperaturaFrio = vehiculo.fichaTecnica?.temperaturaFrio || '';

  const marcaModelo =
    [marca, modelo].filter(Boolean).join(' ') || vehiculo.comercial?.tituloPublicacion || 'Vehículo';
  const precioFormatted = vehiculo.comercial?.precio
    ? new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(vehiculo.comercial.precio)
    : null;
  const whatsappUrl = buildVehicleWhatsAppUrl({ vehiculo, whatsappNumber, whatsappMessage });

  return (
    <Link
      to={`/vehiculo/${vehiculo.id}`}
      className="group bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 hover:border-[#1b3b8a] dark:hover:border-zinc-600 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col sm:flex-row h-full"
    >
      {/* Foto compacta a la izquierda */}
      <div className="relative w-full sm:w-44 md:w-48 lg:w-52 shrink-0 h-44 sm:h-auto sm:min-h-[168px] overflow-hidden bg-zinc-900">
        <img
          src={imagenPrincipal}
          alt={marcaModelo}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
        <div className="absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center gap-1 pointer-events-none">
          <span className="inline-flex items-center gap-1 bg-[#dc2626] text-white text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded shadow-sm">
            <Star className="w-2.5 h-2.5 fill-white" /> Destacado
          </span>
          {etiquetas.map((tag) => (
            <span
              key={tag}
              className="bg-amber-400 text-zinc-950 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded shadow-sm"
            >
              {tag}
            </span>
          ))}
        </div>
        {vehiculo.fotos?.length > 1 && (
          <span className="absolute bottom-2 left-2 bg-zinc-950/80 text-white text-[10px] font-bold px-2 py-0.5 rounded tabular-nums pointer-events-none">
            {vehiculo.fotos.length} fotos
          </span>
        )}
      </div>

      {/* Información compacta a la derecha */}
      <div className="flex-1 p-3.5 sm:p-4 flex flex-col justify-between min-w-0">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-extrabold uppercase tracking-tight text-zinc-900 dark:text-white leading-tight truncate group-hover:text-[#1b3b8a] dark:group-hover:text-blue-400 transition-colors">
                {marca || marcaModelo}
              </h3>
              {marca && modelo && (
                <p className="text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-300 truncate">
                  {modelo}
                  {version ? <span className="font-normal text-zinc-400"> · {version}</span> : null}
                </p>
              )}
            </div>
            {anio && (
              <span className="shrink-0 inline-flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-[11px] font-bold px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 tabular-nums">
                <Calendar className="w-3 h-3 text-[#1b3b8a] dark:text-blue-400" />
                {anio}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 mt-2.5 text-[11px]">
            {kilometraje ? (
              <span className="inline-flex items-center gap-1 bg-zinc-50 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-200 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 font-semibold tabular-nums">
                <Gauge className="w-3 h-3 text-zinc-400" />
                {Number(kilometraje).toLocaleString('es-CL')} km
              </span>
            ) : null}
            {cantidadPallets && (
              <span className="inline-flex items-center gap-1 bg-zinc-50 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-200 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 font-semibold tabular-nums">
                <Package className="w-3 h-3 text-[#1b3b8a] dark:text-blue-400" />
                {cantidadPallets} pal.
              </span>
            )}
            {tieneEquipoFrio && (
              <span className="inline-flex items-center gap-1 bg-sky-50 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 px-2 py-0.5 rounded border border-sky-200 dark:border-sky-800 font-semibold">
                <Snowflake className="w-3 h-3" />
                {marcaEquipoFrio || 'Frío'}
                {temperaturaFrio ? ` ${temperaturaFrio}` : ''}
              </span>
            )}
          </div>
        </div>

        <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            {precioFormatted ? (
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-lg sm:text-xl font-extrabold text-zinc-900 dark:text-white tracking-tight tabular-nums">
                  {precioFormatted}
                </span>
                {vehiculo.comercial?.masIva && (
                  <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400">+ IVA</span>
                )}
              </div>
            ) : (
              <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">Consultar</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {whatsappUrl && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
                }}
                className="inline-flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white p-2 rounded-lg transition-colors cursor-pointer"
                title="Contactar por WhatsApp"
                aria-label="Contactar por WhatsApp"
              >
                <MessageCircle className="w-3.5 h-3.5" />
              </button>
            )}
            <span className="inline-flex items-center gap-1 bg-[#1b3b8a] group-hover:bg-[#142c68] text-white font-bold text-xs px-3 py-2 rounded-lg transition-colors">
              Ver
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function FeaturedCarousel({ vehiculos = [], isStaff = false, canEdit = false }) {
  const whatsappNumber = useSettingsStore((s) => s.whatsappNumber);
  const whatsappMessage = useSettingsStore((s) => s.whatsappMessage);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);

  const count = vehiculos.length;
  const pageCount = count > 2 ? Math.ceil(count / 2) : 1;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  useEffect(() => {
    if (activeIndex >= count && count > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, count]);

  const goPrev = useCallback(() => {
    if (count <= 2) return;
    setActiveIndex((prev) => (prev - 2 + count * 2) % count);
  }, [count]);

  const goNext = useCallback(() => {
    if (count <= 2) return;
    setActiveIndex((prev) => (prev + 2) % count);
  }, [count]);

  useEffect(() => {
    if (count <= 2 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 2) % count);
    }, AUTO_PLAY_MS);
    return () => clearInterval(timer);
  }, [count, isPaused]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  if (count === 0) {
    if (!isStaff || !canEdit) return null;
    return (
      <section className="mb-5">
        <div className="flex items-center gap-2 mb-2">
          <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
          <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white tracking-tight">
            Vehículos Destacados
          </h2>
        </div>
        <div className="rounded-xl border border-dashed border-amber-300 dark:border-amber-700/60 bg-amber-50/50 dark:bg-amber-950/20 px-5 py-5 text-center">
          <p className="text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-200">
            Aún no hay vehículos destacados. Haz clic en <span className="font-bold text-amber-600 dark:text-amber-400">★ Destacar</span> en cualquier publicación para mostrarla aquí arriba.
          </p>
        </div>
      </section>
    );
  }

  // Muestra 2 vehículos a la vez en escritorio (si es impar, completa el par con el primero)
  const visibleVehicles =
    count === 1
      ? [vehiculos[0]]
      : [vehiculos[safeIndex], vehiculos[(safeIndex + 1) % count]];

  const currentPage = Math.floor(safeIndex / 2);

  return (
    <section
      className="mb-5"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="Vehículos Destacados"
    >
      {/* Encabezado compacto */}
      <div className="flex items-center justify-between gap-3 mb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-[#dc2626] text-white flex items-center justify-center shrink-0">
            <Star className="w-3.5 h-3.5 fill-white" />
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white tracking-tight leading-none">
            Vehículos Destacados
          </h2>
          <span className="hidden sm:inline text-xs font-medium text-zinc-500 dark:text-zinc-400">
            · {count} {count === 1 ? 'selección' : 'selecciones'}
          </span>
        </div>

        {count > 2 && (
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 mr-1 tabular-nums">
              {currentPage + 1} / {pageCount}
            </span>
            <button
              type="button"
              onClick={goPrev}
              className="w-8 h-8 rounded-lg bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-[#1b3b8a] hover:text-[#1b3b8a] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Destacados anteriores"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="w-8 h-8 rounded-lg bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-[#1b3b8a] hover:text-[#1b3b8a] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Siguientes destacados"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Carrusel de 2 vehículos lado a lado y altura compacta */}
      <div className={`grid grid-cols-1 gap-3.5 ${count > 1 ? 'md:grid-cols-2' : ''}`}>
        {visibleVehicles.map((v, i) => (
          <FeaturedCompactCard
            key={`${v.id}-${i}`}
            vehiculo={v}
            whatsappNumber={whatsappNumber}
            whatsappMessage={whatsappMessage}
          />
        ))}
      </div>

      {/* Indicadores discretos */}
      {pageCount > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-2.5">
          {Array.from({ length: pageCount }).map((_, idx) => {
            const active = idx === currentPage;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex((idx * 2) % count)}
                className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  active
                    ? 'w-6 bg-[#1b3b8a] dark:bg-white'
                    : 'w-1.5 bg-zinc-300 dark:bg-zinc-700 hover:bg-zinc-400'
                }`}
                aria-label={`Ver grupo de destacados ${idx + 1}`}
                aria-current={active ? 'true' : undefined}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
