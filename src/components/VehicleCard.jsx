import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  KeyRound,
  ExternalLink,
  Globe,
  Share2,
  ArrowRight,
  Eye,
  Gauge,
  CarFront,
  Star,
  MessageCircle,
  Snowflake,
  Package,
  FileCheck2,
  BadgeCheck,
  RotateCcw,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useVehicleStore } from '../store/useVehicleStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSalesStore } from '../store/useSalesStore';
import { useSettingsStore, buildVehicleWhatsAppUrl } from '../store/useSettingsStore';
import ChileanPlate from './ChileanPlate';
import MarkSoldModal from './MarkSoldModal';

export default function VehicleCard({ vehiculo, selectable = false, isSelected = false, onSelect = () => { } }) {
  const { togglePagoPublicacion, toggleDestacado } = useVehicleStore();
  const { user, isSuperAdmin, isAuthorized, isActive, isPublicPreview, can } = useAuthStore();
  const whatsappNumber = useSettingsStore((s) => s.whatsappNumber);
  const whatsappMessage = useSettingsStore((s) => s.whatsappMessage);
  const whatsappUrl = buildVehicleWhatsAppUrl({ vehiculo, whatsappNumber, whatsappMessage });

  const isStaff = Boolean(user?.emailVerified && (isSuperAdmin || (isAuthorized && isActive)) && !isPublicPreview);
  const canTogglePago = isStaff && (can('togglePago') || can('edit'));
  const canEdit = isStaff && can('edit');
  const canPublish = isStaff && can('publish');
  const canToggleSold = isStaff && (can('edit') || can('publish') || can('togglePago'));
  const isSold = vehiculo.vendido === true;
  const marcarDisponible = useSalesStore((s) => s.marcarDisponible);
  const [updatingPago, setUpdatingPago] = useState(false);
  const [updatingDestacado, setUpdatingDestacado] = useState(false);
  const [soldModalOpen, setSoldModalOpen] = useState(false);

  const handleRestoreAvailable = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const result = await Swal.fire({
      title: '¿Marcar como Disponible nuevamente?',
      text: 'El vehículo volverá a mostrarse en el catálogo público.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#1b3b8a',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, dejar disponible',
      cancelButtonText: 'Cancelar',
    });
    if (!result.isConfirmed) return;
    try {
      await marcarDisponible(vehiculo.id, null);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Vehículo disponible nuevamente',
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (err) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  const handleToggleDestacado = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canEdit) return;
    setUpdatingDestacado(true);
    try {
      await toggleDestacado(vehiculo.id, !vehiculo.destacado);
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingDestacado(false);
    }
  };

  const togglePago = async () => {
    if (!canTogglePago) return;
    setUpdatingPago(true);
    try {
      await togglePagoPublicacion(vehiculo.id, !vehiculo.pagoPublicacion);
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingPago(false);
    }
  };

  const linksActivos = Object.values(vehiculo.publicaciones || {}).filter(Boolean).length;
  const imagenPrincipal =
    vehiculo.fotos?.[0] ||
    'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80&w=800';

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
  const tituloStaff = vehiculo.comercial?.tituloPublicacion || marcaModelo;
  const precioFormatted = vehiculo.comercial?.precio
    ? new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(vehiculo.comercial.precio)
    : null;

  // Vista pública de compra-venta en formato lista horizontal (foto izquierda, datos derecha)
  if (!isStaff) {
    return (
      <Link
        to={`/vehiculo/${vehiculo.id}`}
        className="group bg-white dark:bg-[#14171d] rounded-xl shadow-xs hover:shadow-md border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 overflow-hidden transition-all duration-200 flex flex-col md:flex-row"
      >
        {/* Foto a la izquierda */}
        <div className="relative w-full md:w-80 lg:w-96 shrink-0 aspect-[4/3] md:aspect-auto md:min-h-[230px] overflow-hidden bg-zinc-100 dark:bg-zinc-900">
          <img
            src={imagenPrincipal}
            alt={marcaModelo}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />

          {/* Notas importantes sólidas sobre la foto principal */}
          {etiquetas.length > 0 && (
            <div className="absolute top-3 left-3 right-3 flex flex-wrap gap-1.5 z-10 pointer-events-none">
              {etiquetas.map((tag) => (
                <span
                  key={tag}
                  className="bg-amber-400 text-zinc-950 text-[10px] font-extrabold uppercase tracking-wide px-2.5 py-1 rounded shadow-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Contador discreto de fotos si hay varias */}
          {vehiculo.fotos?.length > 1 && (
            <span className="absolute bottom-3 left-3 bg-zinc-950/85 text-white text-[11px] font-bold px-2.5 py-1 rounded tabular-nums pointer-events-none">
              {vehiculo.fotos.length} fotos
            </span>
          )}
        </div>

        {/* Datos a la derecha */}
        <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-start justify-between gap-3 mb-1">
              <div className="min-w-0">
                <h3
                  className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-zinc-900 dark:text-white leading-tight group-hover:text-[#1b3b8a] dark:group-hover:text-blue-400 transition-colors break-words"
                  title={marca || marcaModelo}
                >
                  {marca || marcaModelo}
                </h3>
                {marca && modelo && (
                  <p className="text-base sm:text-lg font-bold text-gray-600 dark:text-gray-300 mt-0.5 line-clamp-1">
                    {modelo}
                    {version ? <span className="font-medium text-gray-500 dark:text-gray-400"> · {version}</span> : null}
                  </p>
                )}
              </div>

              {anio && (
                <span className="shrink-0 inline-flex items-center gap-1.5 bg-gray-100 dark:bg-gray-700/80 text-gray-800 dark:text-gray-100 text-xs sm:text-sm font-bold px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-600/70">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                  {anio}
                </span>
              )}
            </div>

            {/* Ficha rápida pública: Año, Kilometraje, Tipo de vehículo y Visitas */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 mt-4">
              {anio && (
                <div className="inline-flex items-center gap-2 bg-gray-50 dark:bg-gray-700/50 text-gray-800 dark:text-gray-100 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-600/60">
                  <Calendar className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                  <div className="leading-tight min-w-0">
                    <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400 dark:text-gray-400 sm:hidden">
                      Año
                    </span>
                    <span className="text-xs sm:text-sm font-bold">{anio}</span>
                  </div>
                </div>
              )}
              {kilometraje ? (
                <div className="inline-flex items-center gap-2 bg-gray-50 dark:bg-gray-700/50 text-gray-800 dark:text-gray-100 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-600/60">
                  <Gauge className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                  <div className="leading-tight min-w-0">
                    <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400 dark:text-gray-400 sm:hidden">
                      Km
                    </span>
                    <span className="text-xs sm:text-sm font-bold truncate">
                      {Number(kilometraje).toLocaleString('es-CL')} km
                    </span>
                  </div>
                </div>
              ) : null}
              {tipoVehiculo && (
                <div className="inline-flex items-center gap-2 bg-gray-50 dark:bg-gray-700/50 text-gray-800 dark:text-gray-100 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-600/60">
                  <CarFront className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                  <div className="leading-tight min-w-0">
                    <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400 dark:text-gray-400 sm:hidden">
                      Tipo
                    </span>
                    <span className="text-xs sm:text-sm font-bold truncate">
                      {tipoCarroceria || tipoVehiculo}
                    </span>
                  </div>
                </div>
              )}
              {capacidadCarga && (
                <div className="inline-flex items-center gap-2 bg-gray-50 dark:bg-gray-700/50 text-gray-800 dark:text-gray-100 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-600/60">
                  <Package className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                  <div className="leading-tight min-w-0">
                    <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400 sm:hidden">
                      Carga
                    </span>
                    <span className="text-xs sm:text-sm font-bold truncate">
                      {Number(capacidadCarga) ? `${Number(capacidadCarga).toLocaleString('es-CL')} kg` : capacidadCarga}
                    </span>
                  </div>
                </div>
              )}
              {cantidadPallets && (
                <div className="inline-flex items-center gap-2 bg-gray-50 dark:bg-gray-700/50 text-gray-800 dark:text-gray-100 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-600/60">
                  <Package className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400 shrink-0" />
                  <div className="leading-tight min-w-0">
                    <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400 sm:hidden">
                      Pallets
                    </span>
                    <span className="text-xs sm:text-sm font-bold tabular-nums truncate">
                      {cantidadPallets} {Number(cantidadPallets) === 1 ? 'pallet' : 'pallets'}
                    </span>
                  </div>
                </div>
              )}
              {tieneEquipoFrio && (
                <div className="inline-flex items-center gap-2 bg-sky-50 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 px-3 py-2 rounded-xl border border-sky-200 dark:border-sky-800/60">
                  <Snowflake className="w-4 h-4 text-sky-500 shrink-0" />
                  <div className="leading-tight min-w-0">
                    <span className="block text-[10px] uppercase font-bold tracking-wider text-sky-500/80 sm:hidden">
                      Frío
                    </span>
                    <span className="text-xs sm:text-sm font-bold truncate">
                      {marcaEquipoFrio || 'Frío'}{temperaturaFrio ? ` ${temperaturaFrio}` : ''}
                    </span>
                  </div>
                </div>
              )}
              <div className="inline-flex items-center gap-2 bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-300 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-600/60">
                <Eye className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                <div className="leading-tight min-w-0">
                  <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400 dark:text-gray-400 sm:hidden">
                    Visitas
                  </span>
                  <span className="text-xs sm:text-sm font-semibold">
                    {visitas.toLocaleString('es-CL')} {visitas === 1 ? 'visita' : 'visitas'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-700/70 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-0.5">
                Valor
              </p>
              {precioFormatted ? (
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight tabular-nums">
                    {precioFormatted}
                  </span>
                  {vehiculo.comercial?.masIva && (
                    <span className="text-xs font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700">
                      + IVA
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-base font-bold text-zinc-500 dark:text-zinc-400">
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
                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
                  title="Contactar por WhatsApp con el link de este vehículo"
                >
                  <MessageCircle className="w-4 h-4" />
                  Contactar
                </button>
              )}
              <span className="inline-flex items-center gap-2 bg-[#1b3b8a] group-hover:bg-[#142c68] text-white font-bold text-sm px-4 py-2.5 rounded-lg transition-colors">
                Ver detalles
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  // Vista interna para equipo autorizado / Super Admin (formato lista horizontal)
  return (
    <div
      className={`group relative bg-white dark:bg-gray-800 rounded-2xl shadow-sm hover:shadow-xl border overflow-hidden transition-all duration-300 flex flex-col md:flex-row ${isSelected
        ? 'border-red-500 ring-2 ring-red-500 ring-opacity-50'
        : 'border-gray-200 dark:border-gray-700'
        }`}
    >
      {/* Foto a la izquierda */}
      <div className="relative w-full md:w-80 lg:w-96 shrink-0 aspect-[4/3] md:aspect-auto md:min-h-[245px] overflow-hidden bg-gray-100 dark:bg-gray-900 border-b md:border-b-0 md:border-r border-gray-200 dark:border-gray-700">
        {selectable && (
          <div className="absolute top-3 left-3 z-20">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => onSelect(vehiculo.id)}
              className="w-6 h-6 rounded text-red-600 focus:ring-red-500 border-gray-300 cursor-pointer shadow-sm"
            />
          </div>
        )}

        {/* Notas importantes sobre la foto principal */}
        {etiquetas.length > 0 && (
          <div
            className={`absolute ${selectable ? 'top-12' : 'top-3'} left-3 right-28 flex flex-wrap gap-1.5 z-10 pointer-events-none`}
          >
            {etiquetas.map((tag) => (
              <span
                key={tag}
                className="bg-amber-400/95 text-neutral-950 text-[10px] sm:text-[11px] font-black uppercase tracking-wide px-2 py-0.5 rounded-md shadow-md"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5 items-end">
          {isSold && (
            <span className="bg-[#dc2626] text-white px-2.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide flex items-center gap-1 shadow-sm pointer-events-none">
              <BadgeCheck className="w-3.5 h-3.5" /> Vendido
            </span>
          )}
          {linksActivos > 0 && (
            <div className="bg-indigo-600/90 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-sm pointer-events-none">
              <Globe className="w-3 h-3" /> {linksActivos} Pub.
            </div>
          )}
          {canTogglePago ? (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                togglePago();
              }}
              disabled={updatingPago}
              className={`backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-sm transition-colors cursor-pointer ${vehiculo.pagoPublicacion
                ? 'bg-green-500/90 text-white hover:bg-green-600/90'
                : 'bg-red-500/90 text-white hover:bg-red-600/90'
                }`}
              title={vehiculo.pagoPublicacion ? 'Marcar como No Pagada' : 'Marcar como Pagada'}
            >
              {vehiculo.pagoPublicacion ? 'Pagada' : 'No Pagada'}
            </button>
          ) : (
            <span
              className={`backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-sm pointer-events-none ${vehiculo.pagoPublicacion ? 'bg-green-500/90 text-white' : 'bg-red-500/90 text-white'
                }`}
            >
              {vehiculo.pagoPublicacion ? 'Pagada' : 'No Pagada'}
            </span>
          )}
        </div>

        <Link to={`/vehiculo/${vehiculo.id}`} className="block w-full h-full">
          <img
            src={imagenPrincipal}
            alt={tituloStaff}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
      </div>

      {/* Datos a la derecha */}
      <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between min-w-0">
        <div>
          <div className="flex flex-wrap justify-between items-start gap-3 mb-2">
            <div className="min-w-0 flex-1">
              {marca && (
                <p className="text-sm sm:text-base font-black uppercase tracking-tight text-indigo-600 dark:text-indigo-400">
                  {marca}
                </p>
              )}
              <Link
                to={`/vehiculo/${vehiculo.id}`}
                className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white leading-tight line-clamp-2 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                title={tituloStaff}
              >
                {tituloStaff}
              </Link>
            </div>
            <ChileanPlate patente={vehiculo.patente} size="sm" className="shrink-0 mt-0.5" />
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-3 text-xs sm:text-sm">
            {tipoVehiculo && (
              <span className="font-semibold bg-gray-100 dark:bg-gray-700/60 text-gray-700 dark:text-gray-200 px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-600/60">
                {tipoVehiculo}
              </span>
            )}
            {anio && (
              <span className="inline-flex items-center gap-1 text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/40 px-2.5 py-1 rounded-lg border border-gray-200/70 dark:border-gray-600/50">
                <Calendar className="w-3.5 h-3.5" /> {anio}
              </span>
            )}
            {kilometraje ? (
              <span className="inline-flex items-center gap-1 text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/40 px-2.5 py-1 rounded-lg border border-gray-200/70 dark:border-gray-600/50">
                <Gauge className="w-3.5 h-3.5" /> {Number(kilometraje).toLocaleString('es-CL')} km
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1 text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/40 px-2.5 py-1 rounded-lg border border-gray-200/70 dark:border-gray-600/50">
              <KeyRound className="w-3.5 h-3.5" /> Motor: {vehiculo.fichaTecnica?.numeroMotor ? 'OK' : 'Pend.'}
            </span>
            <span
              className="inline-flex items-center gap-1 text-gray-700 dark:text-gray-200 font-semibold bg-indigo-50/70 dark:bg-indigo-900/20 px-2.5 py-1 rounded-lg border border-indigo-200/70 dark:border-indigo-800/40"
              title="Visitas"
            >
              <Eye className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              {visitas.toLocaleString('es-CL')}
            </span>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-700/70 flex flex-wrap items-center justify-between gap-3">
          {precioFormatted ? (
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400 tracking-tight">
                {precioFormatted}
              </span>
              {vehiculo.comercial?.masIva && (
                <span className="text-xs font-bold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full">
                  + IVA
                </span>
              )}
            </div>
          ) : (
            <span className="text-sm font-semibold text-gray-400">Sin precio</span>
          )}

          <div className="flex flex-wrap gap-2">
            {canEdit && (
              <button
                type="button"
                onClick={handleToggleDestacado}
                disabled={updatingDestacado}
                className={`flex items-center justify-center gap-1.5 font-semibold px-3.5 py-2.5 rounded-xl transition-colors border text-sm cursor-pointer disabled:opacity-60 ${vehiculo.destacado
                  ? 'bg-amber-400 text-neutral-950 border-amber-400 hover:bg-amber-300 shadow-sm'
                  : 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50 hover:bg-amber-100 dark:hover:bg-amber-900/40'
                  }`}
                title={vehiculo.destacado ? 'Quitar de Vehículos Destacados' : 'Mostrar en Vehículos Destacados'}
              >
                <Star className={`w-4 h-4 ${vehiculo.destacado ? 'fill-neutral-950' : ''}`} />
                <span className="hidden sm:inline">{vehiculo.destacado ? 'Destacado' : 'Destacar'}</span>
              </button>
            )}
            {canPublish && (
              <Link
                to={`/vehiculo/${vehiculo.id}/publicar`}
                className="flex items-center justify-center gap-1.5 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 font-semibold px-4 py-2.5 rounded-xl transition-colors border border-green-100 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-800/80 text-sm"
                title="Preparar Publicación"
              >
                <Share2 className="w-4 h-4" />
                <span className="hidden sm:inline">Publicar</span>
              </Link>
            )}
            {canToggleSold && (
              isSold ? (
                <button
                  type="button"
                  onClick={handleRestoreAvailable}
                  className="flex items-center justify-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 font-bold px-3.5 py-2.5 rounded-lg transition-colors border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 text-sm cursor-pointer"
                  title="Volver a dejar disponible en el catálogo"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span className="hidden sm:inline">Disponible</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSoldModalOpen(true);
                  }}
                  className="flex items-center justify-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 font-bold px-3.5 py-2.5 rounded-lg transition-colors text-sm cursor-pointer"
                  title="Marcar este vehículo como vendido y registrarlo en el informe mensual"
                >
                  <BadgeCheck className="w-4 h-4" />
                  <span className="hidden sm:inline">Vendido</span>
                </button>
              )
            )}
            <Link
              to={`/vehiculo/${vehiculo.id}/venta`}
              className="flex items-center justify-center gap-1.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold px-4 py-2.5 rounded-lg transition-colors text-sm"
              title="Generar venta y descargar contrato de compraventa PDF"
            >
              <FileCheck2 className="w-4 h-4" />
              <span className="hidden sm:inline">Generar Venta</span>
            </Link>
            <Link
              to={`/vehiculo/${vehiculo.id}`}
              className="flex items-center justify-center gap-2 bg-gray-50 dark:bg-gray-700/50 text-indigo-600 dark:text-indigo-400 font-semibold px-4 py-2.5 rounded-xl transition-colors border border-gray-100 dark:border-gray-600 hover:bg-indigo-50 dark:hover:bg-gray-700 text-sm"
            >
              Ver Ficha <ExternalLink className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
      {soldModalOpen && (
        <MarkSoldModal vehiculo={vehiculo} onClose={() => setSoldModalOpen(false)} />
      )}
    </div>
  );
}
