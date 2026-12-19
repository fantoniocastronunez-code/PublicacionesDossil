import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Star,
  Calendar,
  Gauge,
  CarFront,
  ArrowRight,
  Eye,
  MessageCircle,
  Snowflake,
  Package,
} from 'lucide-react';
import { useSettingsStore, buildVehicleWhatsAppUrl } from '../store/useSettingsStore';

const AUTO_PLAY_MS = 6000;

export default function FeaturedCarousel({ vehiculos = [], isStaff = false, canEdit = false }) {
  const whatsappNumber = useSettingsStore((s) => s.whatsappNumber);
  const whatsappMessage = useSettingsStore((s) => s.whatsappMessage);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);

  const count = vehiculos.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  useEffect(() => {
    if (activeIndex >= count && count > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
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

  // Si no hay destacados: ocultar al público; mostrar aviso discreto solo al staff que puede editar
  if (count === 0) {
    if (!isStaff || !canEdit) return null;
    return (
      <section className="mb-8">
        <div className="flex items-center gap-2 mb-3">
          <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            Vehículos Destacados
          </h2>
        </div>
        <div className="rounded-3xl border border-dashed border-amber-300 dark:border-amber-700/60 bg-amber-50/50 dark:bg-amber-950/20 px-6 py-8 text-center">
          <Star className="w-8 h-8 text-amber-500 mx-auto mb-2" />
          <p className="text-sm sm:text-base font-semibold text-gray-700 dark:text-gray-200">
            Aún no hay vehículos destacados en el carrusel
          </p>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
            Haz clic en el botón <span className="font-bold text-amber-600 dark:text-amber-400">★ Destacar</span> de cualquier vehículo del listado para mostrarlo aquí en tamaño grande.
          </p>
        </div>
      </section>
    );
  }

  const vehiculo = vehiculos[safeIndex];
  const imagenPrincipal =
    vehiculo.fotos?.[0] ||
    'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80&w=1200';
  const etiquetas = Array.isArray(vehiculo.etiquetas) ? vehiculo.etiquetas.filter(Boolean) : [];
  const marca = vehiculo.fichaTecnica?.marca || '';
  const modelo = vehiculo.fichaTecnica?.modelo || '';
  const version = vehiculo.fichaTecnica?.version || '';
  const anio = vehiculo.fichaTecnica?.anio || '';
  const tipoVehiculo = vehiculo.fichaTecnica?.tipoVehiculo || '';
  const tipoCarroceria = vehiculo.fichaTecnica?.tipoCarroceria || '';
  const capacidadCarga = vehiculo.fichaTecnica?.capacidadCarga || '';
  const cantidadPallets = vehiculo.fichaTecnica?.cantidadPallets || '';
  const tieneEquipoFrio = Boolean(vehiculo.fichaTecnica?.tieneEquipoFrio);
  const marcaEquipoFrio = vehiculo.fichaTecnica?.marcaEquipoFrio || '';
  const temperaturaFrio = vehiculo.fichaTecnica?.temperaturaFrio || '';
  const kilometraje = vehiculo.fichaTecnica?.kilometraje;
  const visitas = Number(vehiculo.visitas || 0);
  const marcaModelo = [marca, modelo].filter(Boolean).join(' ') || vehiculo.comercial?.tituloPublicacion || 'Vehículo';
  const precioFormatted = vehiculo.comercial?.precio
    ? new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(vehiculo.comercial.precio)
    : null;
  const whatsappUrl = buildVehicleWhatsAppUrl({ vehiculo, whatsappNumber, whatsappMessage });

  return (
    <section
      className="mb-10"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="Vehículos Destacados"
    >
      {/* Encabezado de sección */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
            <Star className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-none">
              Vehículos Destacados
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
              Selección especial de Dossil Automotriz
            </p>
          </div>
        </div>

        {count > 1 && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 mr-1 hidden sm:inline">
              {safeIndex + 1} / {count}
            </span>
            <button
              type="button"
              onClick={goPrev}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-gray-700 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center justify-center shadow-sm transition-colors cursor-pointer"
              aria-label="Vehículo destacado anterior"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-gray-700 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center justify-center shadow-sm transition-colors cursor-pointer"
              aria-label="Siguiente vehículo destacado"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* Card hero grande del carrusel — diseño editorial limpio sin degradados */}
      <div className="relative rounded-2xl overflow-hidden bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 shadow-sm hover:shadow-lg transition-shadow duration-300">
        <Link
          key={vehiculo.id}
          to={`/vehiculo/${vehiculo.id}`}
          className="group grid grid-cols-1 lg:grid-cols-12"
        >
          {/* Imagen grande */}
          <div className="relative lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:min-h-[390px] xl:min-h-[420px] overflow-hidden bg-zinc-900">
            <img
              src={imagenPrincipal}
              alt={marcaModelo}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />

            {/* Etiquetas sólidas sobre la foto */}
            <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center gap-2 z-10 pointer-events-none">
              <span className="inline-flex items-center gap-1.5 bg-[#dc2626] text-white text-[11px] font-extrabold uppercase tracking-wider px-3 py-1.5 rounded-md shadow">
                <Star className="w-3.5 h-3.5 fill-white" /> Destacado
              </span>
              {etiquetas.map((tag) => (
                <span
                  key={tag}
                  className="bg-amber-400 text-zinc-950 text-[11px] font-extrabold uppercase tracking-wide px-2.5 py-1.5 rounded-md shadow"
                >
                  {tag}
                </span>
              ))}
            </div>

            {vehiculo.fotos?.length > 1 && (
              <span className="absolute bottom-4 left-4 bg-zinc-950/85 text-white text-xs font-bold px-3 py-1 rounded-md tabular-nums pointer-events-none">
                {vehiculo.fotos.length} fotos
              </span>
            )}
          </div>

          {/* Panel de información plano y nítido */}
          <div className="lg:col-span-5 p-6 sm:p-8 xl:p-10 flex flex-col justify-between bg-white dark:bg-[#14171d] border-t lg:border-t-0 lg:border-l border-zinc-200 dark:border-zinc-800">
            <div>
              <div className="w-10 h-1 bg-[#dc2626] mb-4" />
              <div className="flex items-start justify-between gap-3 mb-2">
                <h3 className="text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-zinc-900 dark:text-white leading-none group-hover:text-[#1b3b8a] dark:group-hover:text-blue-400 transition-colors break-words">
                  {marca || marcaModelo}
                </h3>
                {anio && (
                  <span className="shrink-0 inline-flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 text-sm font-bold px-3 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 tabular-nums">
                    <Calendar className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400" />
                    {anio}
                  </span>
                )}
              </div>

              {marca && modelo && (
                <p className="text-lg sm:text-xl font-bold text-gray-600 dark:text-gray-300 mt-1">
                  {modelo}
                  {version ? <span className="font-medium text-gray-500 dark:text-gray-400"> · {version}</span> : null}
                </p>
              )}

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 mt-5">
                {anio && (
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold bg-gray-100 dark:bg-gray-700/70 text-gray-800 dark:text-gray-100 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-600/60">
                    <Calendar className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                    <div className="leading-tight">
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400 sm:hidden">Año</span>
                      <span>{anio}</span>
                    </div>
                  </div>
                )}
                {kilometraje ? (
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold bg-gray-100 dark:bg-gray-700/70 text-gray-800 dark:text-gray-100 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-600/60">
                    <Gauge className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                    <div className="leading-tight min-w-0">
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400 sm:hidden">Km</span>
                      <span className="truncate">{Number(kilometraje).toLocaleString('es-CL')} km</span>
                    </div>
                  </div>
                ) : null}
                {tipoVehiculo && (
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold bg-gray-100 dark:bg-gray-700/70 text-gray-800 dark:text-gray-100 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-600/60">
                    <CarFront className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                    <div className="leading-tight min-w-0">
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400 sm:hidden">Tipo</span>
                      <span className="truncate">{tipoCarroceria || tipoVehiculo}</span>
                    </div>
                  </div>
                )}
                {capacidadCarga && (
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold bg-gray-100 dark:bg-gray-700/70 text-gray-800 dark:text-gray-100 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-600/60">
                    <Package className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                    <div className="leading-tight min-w-0">
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400 sm:hidden">Carga</span>
                      <span className="truncate">
                        {Number(capacidadCarga) ? `${Number(capacidadCarga).toLocaleString('es-CL')} kg` : capacidadCarga}
                      </span>
                    </div>
                  </div>
                )}
                {cantidadPallets && (
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold bg-gray-100 dark:bg-gray-700/70 text-gray-800 dark:text-gray-100 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-600/60">
                    <Package className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400 shrink-0" />
                    <div className="leading-tight min-w-0">
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400 sm:hidden">Pallets</span>
                      <span className="tabular-nums truncate">
                        {cantidadPallets} {Number(cantidadPallets) === 1 ? 'pallet' : 'pallets'}
                      </span>
                    </div>
                  </div>
                )}
                {tieneEquipoFrio && (
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold bg-sky-50 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 px-3 py-2 rounded-xl border border-sky-200 dark:border-sky-800/60">
                    <Snowflake className="w-4 h-4 text-sky-500 shrink-0" />
                    <div className="leading-tight min-w-0">
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-sky-500/80 sm:hidden">Frío</span>
                      <span className="truncate">
                        {marcaEquipoFrio || 'Frío'}{temperaturaFrio ? ` ${temperaturaFrio}` : ''}
                      </span>
                    </div>
                  </div>
                )}
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold bg-gray-100 dark:bg-gray-700/70 text-gray-600 dark:text-gray-300 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-600/60">
                  <Eye className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                  <div className="leading-tight">
                    <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400 sm:hidden">Visitas</span>
                    <span>{visitas.toLocaleString('es-CL')} {visitas === 1 ? 'visita' : 'visitas'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 sm:mt-8 pt-5 border-t border-gray-200/80 dark:border-gray-700/80 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-0.5">
                  Valor
                </p>
                {precioFormatted ? (
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white tracking-tight tabular-nums">
                      {precioFormatted}
                    </span>
                    {vehiculo.comercial?.masIva && (
                      <span className="text-xs font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-2.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700">
                        + IVA
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-lg font-bold text-zinc-500 dark:text-zinc-400">
                    Consultar precio
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {whatsappUrl && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
                    }}
                    className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
                    title="Contactar por WhatsApp con el link de este vehículo"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Contactar
                  </button>
                )}
                <span className="inline-flex items-center gap-2 bg-[#1b3b8a] group-hover:bg-[#142c68] text-white font-bold text-sm px-5 py-2.5 rounded-lg transition-colors">
                  Ver publicación
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </div>
        </Link>
      </div>

      {/* Indicadores / dots del carrusel */}
      {count > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          {vehiculos.map((v, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  active
                    ? 'w-8 bg-[#1b3b8a] dark:bg-white'
                    : 'w-2 bg-zinc-300 dark:bg-zinc-700 hover:bg-zinc-400 dark:hover:bg-zinc-500'
                }`}
                aria-label={`Ver destacado ${idx + 1}`}
                aria-current={active ? 'true' : undefined}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
