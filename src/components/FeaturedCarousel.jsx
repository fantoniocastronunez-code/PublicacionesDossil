import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Tag, ArrowRight, Star } from 'lucide-react';

const AUTO_PLAY_MS = 6000;

function MarketplaceSpotlightCard({ vehiculo }) {
  const imagenPrincipal =
    vehiculo.fotos?.[0] ||
    'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80&w=900';
  const firstTag = Array.isArray(vehiculo.etiquetas) ? vehiculo.etiquetas.filter(Boolean)[0] : null;
  const marca = vehiculo.fichaTecnica?.marca || '';
  const modelo = vehiculo.fichaTecnica?.modelo || '';
  const anio = vehiculo.fichaTecnica?.anio || '';
  const kilometraje = vehiculo.fichaTecnica?.kilometraje;
  const tipoCarroceria = vehiculo.fichaTecnica?.tipoCarroceria || '';
  const tipoVehiculo = vehiculo.fichaTecnica?.tipoVehiculo || '';
  const tieneEquipoFrio = Boolean(vehiculo.fichaTecnica?.tieneEquipoFrio);
  const marcaEquipoFrio = vehiculo.fichaTecnica?.marcaEquipoFrio || '';

  const titulo =
    [marca, modelo, anio].filter(Boolean).join(' ') ||
    vehiculo.comercial?.tituloPublicacion ||
    'Vehículo';

  const metaParts = [];
  if (kilometraje) metaParts.push(`${Number(kilometraje).toLocaleString('es-CL')} km`);
  if (tieneEquipoFrio) metaParts.push(marcaEquipoFrio ? `Frío ${marcaEquipoFrio}` : 'Equipo de Frío');
  else if (tipoCarroceria || tipoVehiculo) metaParts.push(tipoCarroceria || tipoVehiculo);

  const precioFormatted = vehiculo.comercial?.precio
    ? new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(vehiculo.comercial.precio)
    : null;

  return (
    <Link
      to={`/vehiculo/${vehiculo.id}`}
      className="group bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 hover:border-[#1b3b8a] dark:hover:border-zinc-600 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
    >
      {/* Foto arriba compacta */}
      <div className="relative w-full h-36 sm:h-40 md:h-44 overflow-hidden bg-zinc-900">
        <img
          src={imagenPrincipal}
          alt={titulo}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute top-2.5 left-2.5 bg-[#dc2626] text-white text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded shadow-sm">
          Destacado
        </span>
        {firstTag && (
          <span className="absolute top-2.5 right-2.5 bg-amber-400 text-zinc-950 text-[10px] font-extrabold uppercase tracking-wide px-2.5 py-0.5 rounded shadow-sm">
            {firstTag}
          </span>
        )}
      </div>

      {/* Fila inferior compacta: título + specs a la izquierda, precio a la derecha */}
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-white truncate group-hover:text-[#1b3b8a] dark:group-hover:text-blue-400 transition-colors">
            {titulo}
          </h3>
          {metaParts.length > 0 && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5 tabular-nums">
              {metaParts.join(' · ')}
            </p>
          )}
        </div>

        <div className="text-right shrink-0">
          {precioFormatted ? (
            <span className="text-base sm:text-lg font-extrabold text-[#1b3b8a] dark:text-white tracking-tight tabular-nums">
              {precioFormatted}
            </span>
          ) : (
            <span className="text-xs font-bold text-zinc-400">Consultar</span>
          )}
          {vehiculo.comercial?.masIva && (
            <span className="block text-[10px] font-bold text-zinc-400 leading-none mt-0.5">+ IVA</span>
          )}
        </div>
      </div>
    </Link>
  );
}

export default function FeaturedCarousel({ vehiculos = [], isStaff = false, canEdit = false }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);

  const count = vehiculos.length;
  const pageCount = count > 2 ? Math.ceil(count / 2) : 1;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  useEffect(() => {
    if (activeIndex >= count && count > 0) setActiveIndex(0);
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

  const scrollToCatalog = () => {
    const el = document.getElementById('catalogo-principal');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (count === 0) {
    if (!isStaff || !canEdit) return null;
    return (
      <section className="mb-5">
        <div className="flex items-center gap-2 mb-2">
          <Star className="w-4 h-4 text-[#dc2626] fill-[#dc2626]" />
          <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white">
            Destacados
          </h2>
        </div>
        <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#14171d] px-4 py-4 text-center">
          <p className="text-xs sm:text-sm font-medium text-zinc-600 dark:text-zinc-300">
            Haz clic en <span className="font-bold text-amber-600 dark:text-amber-400">★ Destacar</span> en cualquier vehículo para mostrarlo aquí arriba.
          </p>
        </div>
      </section>
    );
  }

  const visibleVehicles =
    count === 1 ? [vehiculos[0]] : [vehiculos[safeIndex], vehiculos[(safeIndex + 1) % count]];
  const currentPage = Math.floor(safeIndex / 2);

  return (
    <section
      className="mb-5"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="Destacados"
    >
      {/* Cabecera minimalista estilo Marketplace Pro */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-[#dc2626] fill-[#dc2626]" />
          <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white tracking-tight">
            Destacados
          </h2>
        </div>
        <button
          type="button"
          onClick={scrollToCatalog}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#1b3b8a] dark:text-blue-400 hover:underline cursor-pointer"
        >
          Ver todos <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Contenedor con flechas circulares laterales flotantes */}
      <div className="relative">
        <div className={`grid grid-cols-1 gap-4 ${count > 1 ? 'md:grid-cols-2' : ''}`}>
          {visibleVehicles.map((v, i) => (
            <MarketplaceSpotlightCard key={`${v.id}-${i}`} vehiculo={v} />
          ))}
        </div>

        {count > 2 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              className="hidden sm:flex absolute -left-3.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white dark:bg-[#1b1f27] border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:text-[#1b3b8a] hover:border-[#1b3b8a] shadow-md items-center justify-center transition-colors cursor-pointer z-10"
              aria-label="Destacados anteriores"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="hidden sm:flex absolute -right-3.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white dark:bg-[#1b1f27] border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:text-[#1b3b8a] hover:border-[#1b3b8a] shadow-md items-center justify-center transition-colors cursor-pointer z-10"
              aria-label="Siguientes destacados"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Puntos indicadores */}
      {pageCount > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-3">
          {Array.from({ length: pageCount }).map((_, idx) => {
            const active = idx === currentPage;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex((idx * 2) % count)}
                className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  active
                    ? 'w-5 bg-[#1b3b8a] dark:bg-white'
                    : 'w-1.5 bg-zinc-300 dark:bg-zinc-700 hover:bg-zinc-400'
                }`}
                aria-label={`Página de destacados ${idx + 1}`}
                aria-current={active ? 'true' : undefined}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
