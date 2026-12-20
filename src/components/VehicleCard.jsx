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
  Trash2,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useVehicleStore } from '../store/useVehicleStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSalesStore } from '../store/useSalesStore';
import { useSettingsStore, buildVehicleWhatsAppUrl } from '../store/useSettingsStore';
import { getEquipmentShort } from '../config/equipmentOptions';
import ChileanPlate from './ChileanPlate';
import MarkSoldModal from './MarkSoldModal';

export default function VehicleCard({ vehiculo, selectable = false, isSelected = false, onSelect = () => {} }) {
  const { togglePagoPublicacion, toggleDestacado, liberarFotosVehiculo } = useVehicleStore();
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
  const hasRealFotos = Array.isArray(vehiculo.fotos) && vehiculo.fotos.length > 0;
  const marcarDisponible = useSalesStore((s) => s.marcarDisponible);
  const [updatingPago, setUpdatingPago] = useState(false);
  const [updatingDestacado, setUpdatingDestacado] = useState(false);
  const [freeingFotos, setFreeingFotos] = useState(false);
  const [soldModalOpen, setSoldModalOpen] = useState(false);

  const handleLiberarFotos = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const result = await Swal.fire({
      title: `¿Borrar las ${vehiculo.fotos.length} fotos de este vendido?`,
      text: 'Todos los datos del vehículo y de la venta se conservan intactos; en su lugar se mostrará el ícono de VENDIDO.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, liberar fotos',
      cancelButtonText: 'Cancelar',
    });
    if (!result.isConfirmed) return;
    setFreeingFotos(true);
    try {
      const res = await liberarFotosVehiculo(vehiculo.id);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: `Se liberaron ${res.deleted} archivo(s) de Storage`,
        showConfirmButton: false,
        timer: 2500,
      });
    } catch (err) {
      Swal.fire('Error', err.message, 'error');
    } finally {
      setFreeingFotos(false);
    }
  };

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
  const equipamientoChips = (Array.isArray(vehiculo.equipamiento) ? vehiculo.equipamiento : [])
    .filter((k) => k && k !== 'equipo_frio')
    .slice(0, 3);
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

  const marcaModelo =
    [marca, modelo].filter(Boolean).join(' ') || vehiculo.comercial?.tituloPublicacion || 'Vehículo';
  const tituloStaff = vehiculo.comercial?.tituloPublicacion || marcaModelo;
  const precioFormatted = vehiculo.comercial?.precio
    ? new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(vehiculo.comercial.precio)
    : null;

  // Vista pública compacta estilo Marketplace Pro (foto izquierda, datos centro, precio + WhatsApp derecha)
  if (!isStaff) {
    return (
      <Link
        to={`/vehiculo/${vehiculo.id}`}
        className="group bg-white dark:bg-[#14171d] rounded-xl shadow-xs hover:shadow-md border border-zinc-200 dark:border-zinc-800 hover:border-[#1b3b8a] dark:hover:border-zinc-600 overflow-hidden transition-all duration-200 flex flex-col sm:flex-row"
      >
        {/* Foto compacta a la izquierda */}
        <div className="relative w-full sm:w-52 md:w-56 shrink-0 h-44 sm:h-auto sm:min-h-[144px] overflow-hidden bg-zinc-100 dark:bg-zinc-900">
          <img
            src={imagenPrincipal}
            alt={marcaModelo}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />

          {etiquetas.length > 0 && (
            <div className="absolute top-2 left-2 right-2 flex flex-wrap gap-1 z-10 pointer-events-none">
              {etiquetas.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="bg-amber-400 text-zinc-950 text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded shadow-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {vehiculo.fotos?.length > 1 && (
            <span className="absolute bottom-2 left-2 bg-zinc-950/80 text-white text-[10px] font-bold px-2 py-0.5 rounded tabular-nums pointer-events-none">
              {vehiculo.fotos.length} fotos
            </span>
          )}
        </div>

        {/* Centro: Título + chips compactos + Derecha: Precio + Contactar */}
        <div className="flex-1 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 min-w-0">
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <h3
                className="text-lg sm:text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white leading-snug group-hover:text-[#1b3b8a] dark:group-hover:text-blue-400 transition-colors break-words"
                title={marcaModelo}
              >
                <span className="uppercase">{marca || marcaModelo}</span>
                {marca && modelo ? <span className="font-bold"> {modelo}</span> : null}
                {anio ? <span className="font-semibold text-zinc-500 dark:text-zinc-400"> {anio}</span> : null}
              </h3>
              {version && (
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
                  {version}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {kilometraje ? (
                <span className="inline-flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 px-2.5 py-1 rounded-md font-semibold tabular-nums">
                  <Gauge className="w-3 h-3 text-zinc-400" />
                  {Number(kilometraje).toLocaleString('es-CL')} km
                </span>
              ) : null}
              {(tipoCarroceria || tipoVehiculo) && (
                <span className="inline-flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 px-2.5 py-1 rounded-md font-semibold">
                  <CarFront className="w-3 h-3 text-zinc-400" />
                  {tipoCarroceria || tipoVehiculo}
                </span>
              )}
              {capacidadCarga && (
                <span className="inline-flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 px-2.5 py-1 rounded-md font-semibold tabular-nums">
                  <Package className="w-3 h-3 text-zinc-400" />
                  {Number(capacidadCarga) ? `${Number(capacidadCarga).toLocaleString('es-CL')} kg` : capacidadCarga}
                </span>
              )}
              {cantidadPallets && (
                <span className="inline-flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 px-2.5 py-1 rounded-md font-semibold tabular-nums">
                  {cantidadPallets} {Number(cantidadPallets) === 1 ? 'pallet' : 'pallets'}
                </span>
              )}
              {tieneEquipoFrio && (
                <span className="inline-flex items-center gap-1 bg-sky-50 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60 px-2.5 py-1 rounded-md font-semibold">
                  <Snowflake className="w-3 h-3" />
                  {marcaEquipoFrio || 'Equipo de Frío'}
                  {temperaturaFrio ? ` ${temperaturaFrio}` : ''}
                </span>
              )}
              {equipamientoChips.map((eqKey) => (
                <span
                  key={eqKey}
                  className="inline-flex items-center bg-[#1b3b8a]/8 dark:bg-blue-950/40 text-[#1b3b8a] dark:text-blue-300 border border-[#1b3b8a]/15 dark:border-blue-800/50 px-2 py-1 rounded-md font-semibold"
                >
                  {getEquipmentShort(eqKey)}
                </span>
              ))}
              <span className="inline-flex items-center gap-1 text-zinc-400 dark:text-zinc-500 px-1.5 py-1 font-medium tabular-nums">
                <Eye className="w-3 h-3" />
                {visitas.toLocaleString('es-CL')}
              </span>
            </div>
          </div>

          <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-2 pt-2.5 md:pt-0 border-t md:border-t-0 border-zinc-100 dark:border-zinc-800 shrink-0">
            <div className="md:text-right">
              {precioFormatted ? (
                <>
                  <span className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight tabular-nums leading-none">
                    {precioFormatted}
                  </span>
                  {vehiculo.comercial?.masIva && (
                    <span className="ml-1.5 md:ml-0 md:block text-[10px] font-bold text-zinc-500 dark:text-zinc-400">
                      + IVA
                    </span>
                  )}
                </>
              ) : (
                <span className="text-sm font-bold text-zinc-500 dark:text-zinc-400">
                  Consultar precio
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {whatsappUrl ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-lg transition-colors cursor-pointer"
                  title="Contactar por WhatsApp con el link de este vehículo"
                >
                  <MessageCircle className="w-4 h-4" />
                  Contactar
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 bg-[#1b3b8a] group-hover:bg-[#142c68] text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-lg transition-colors">
                  Ver ficha
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    );
  }

  // Vista interna compacta para equipo autorizado / Super Admin
  return (
    <div
      className={`group relative bg-white dark:bg-[#14171d] rounded-xl shadow-xs hover:shadow-md border overflow-hidden transition-all duration-200 flex flex-col md:flex-row ${
        isSelected
          ? 'border-[#dc2626] ring-2 ring-[#dc2626]/40'
          : 'border-zinc-200 dark:border-zinc-800'
      }`}
    >
      {/* Foto a la izquierda */}
      <div className="relative w-full md:w-56 lg:w-64 shrink-0 h-44 md:h-auto md:min-h-[168px] overflow-hidden bg-zinc-100 dark:bg-zinc-900 border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800">
        {selectable && (
          <div className="absolute top-2.5 left-2.5 z-20">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => onSelect(vehiculo.id)}
              className="w-5 h-5 rounded text-[#dc2626] focus:ring-[#dc2626] border-zinc-300 cursor-pointer shadow-sm"
            />
          </div>
        )}

        {etiquetas.length > 0 && (
          <div
            className={`absolute ${selectable ? 'top-10' : 'top-2.5'} left-2.5 right-24 flex flex-wrap gap-1 z-10 pointer-events-none`}
          >
            {etiquetas.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="bg-amber-400 text-zinc-950 text-[10px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded shadow-sm"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="absolute top-2.5 right-2.5 z-10 flex flex-col gap-1 items-end">
          {isSold && (
            <span className="bg-[#dc2626] text-white px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide flex items-center gap-1 shadow-sm pointer-events-none">
              <BadgeCheck className="w-3 h-3" /> Vendido
            </span>
          )}
          {linksActivos > 0 && (
            <div className="bg-[#1b3b8a] text-white px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 shadow-sm pointer-events-none">
              <Globe className="w-3 h-3" /> {linksActivos}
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
              className={`px-2 py-0.5 rounded text-[10px] font-bold shadow-sm transition-colors cursor-pointer ${
                vehiculo.pagoPublicacion
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-[#dc2626] text-white hover:bg-[#b91c1c]'
              }`}
              title={vehiculo.pagoPublicacion ? 'Marcar como No Pagada' : 'Marcar como Pagada'}
            >
              {vehiculo.pagoPublicacion ? 'Pagada' : 'No Pagada'}
            </button>
          ) : (
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold shadow-sm pointer-events-none ${
                vehiculo.pagoPublicacion ? 'bg-emerald-600 text-white' : 'bg-[#dc2626] text-white'
              }`}
            >
              {vehiculo.pagoPublicacion ? 'Pagada' : 'No Pagada'}
            </span>
          )}
        </div>

        <Link to={`/vehiculo/${vehiculo.id}`} className="block w-full h-full">
          {isSold && !hasRealFotos ? (
            <div className="w-full h-full bg-[#14171d] flex flex-col items-center justify-center gap-1.5 text-white select-none">
              <div className="w-12 h-12 rounded-full bg-[#dc2626] flex items-center justify-center shadow-md">
                <BadgeCheck className="w-7 h-7 text-white" />
              </div>
              <span className="text-sm font-extrabold uppercase tracking-widest text-white">
                Vendido
              </span>
              <span className="text-[10px] font-medium text-zinc-400">
                Fotos liberadas
              </span>
            </div>
          ) : (
            <img
              src={imagenPrincipal}
              alt={tituloStaff}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          )}
        </Link>
      </div>

      {/* Datos y acciones a la derecha */}
      <div className="flex-1 p-4 flex flex-col justify-between min-w-0 gap-3">
        <div>
          <div className="flex flex-wrap justify-between items-start gap-2.5">
            <div className="min-w-0 flex-1">
              {marca && (
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#1b3b8a] dark:text-blue-400">
                  {marca}
                </p>
              )}
              <Link
                to={`/vehiculo/${vehiculo.id}`}
                className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white leading-snug line-clamp-1 hover:text-[#1b3b8a] dark:hover:text-blue-400 transition-colors"
                title={tituloStaff}
              >
                {tituloStaff}
              </Link>
            </div>
            <ChileanPlate patente={vehiculo.patente} size="sm" className="shrink-0" />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 mt-2 text-xs">
            {tipoVehiculo && (
              <span className="font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 px-2 py-0.5 rounded">
                {tipoVehiculo}
              </span>
            )}
            {anio && (
              <span className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800/60 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 tabular-nums">
                <Calendar className="w-3 h-3" /> {anio}
              </span>
            )}
            {kilometraje ? (
              <span className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800/60 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 tabular-nums">
                <Gauge className="w-3 h-3" /> {Number(kilometraje).toLocaleString('es-CL')} km
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-800/60 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700">
              <KeyRound className="w-3 h-3" /> {vehiculo.fichaTecnica?.numeroMotor ? 'Motor OK' : 'Motor Pend.'}
            </span>
            <span
              className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400 px-1.5 py-0.5 font-medium tabular-nums"
              title="Visitas"
            >
              <Eye className="w-3 h-3" />
              {visitas.toLocaleString('es-CL')}
            </span>
          </div>
        </div>

        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2.5">
          {precioFormatted ? (
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-extrabold text-zinc-900 dark:text-white tracking-tight tabular-nums">
                {precioFormatted}
              </span>
              {vehiculo.comercial?.masIva && (
                <span className="text-[10px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 px-1.5 py-0.5 rounded">
                  + IVA
                </span>
              )}
            </div>
          ) : (
            <span className="text-xs font-semibold text-zinc-400">Sin precio</span>
          )}

          <div className="flex flex-wrap gap-1.5">
            {canEdit && (
              <button
                type="button"
                onClick={handleToggleDestacado}
                disabled={updatingDestacado}
                className={`inline-flex items-center justify-center gap-1 font-bold px-2.5 py-1.5 rounded-lg transition-colors border text-xs cursor-pointer disabled:opacity-60 ${
                  vehiculo.destacado
                    ? 'bg-amber-400 text-zinc-950 border-amber-400 hover:bg-amber-300'
                    : 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50 hover:bg-amber-100'
                }`}
                title={vehiculo.destacado ? 'Quitar de Destacados' : 'Destacar en portada'}
              >
                <Star className={`w-3.5 h-3.5 ${vehiculo.destacado ? 'fill-zinc-950' : ''}`} />
                <span className="hidden sm:inline">{vehiculo.destacado ? 'Dest.' : 'Destacar'}</span>
              </button>
            )}
            {canPublish && (
              <Link
                to={`/vehiculo/${vehiculo.id}/publicar`}
                className="inline-flex items-center justify-center gap-1 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 font-bold px-2.5 py-1.5 rounded-lg transition-colors border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 text-xs"
                title="Preparar Publicación"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Publicar</span>
              </Link>
            )}
            {canToggleSold &&
              (isSold ? (
                <>
                  {hasRealFotos && canEdit && (
                    <button
                      type="button"
                      onClick={handleLiberarFotos}
                      disabled={freeingFotos}
                      className="inline-flex items-center justify-center gap-1 bg-amber-50 dark:bg-amber-900/25 text-amber-800 dark:text-amber-300 font-bold px-2.5 py-1.5 rounded-lg transition-colors border border-amber-200 dark:border-amber-800 hover:bg-amber-100 text-xs cursor-pointer disabled:opacity-60"
                      title="Borrar las fotos de Storage y conservar todos los datos del vehículo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{freeingFotos ? 'Borrando...' : 'Liberar fotos'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleRestoreAvailable}
                    className="inline-flex items-center justify-center gap-1 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 font-bold px-2.5 py-1.5 rounded-lg transition-colors border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 text-xs cursor-pointer"
                    title="Volver a dejar disponible en el catálogo"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Disponible</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSoldModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 font-bold px-2.5 py-1.5 rounded-lg transition-colors text-xs cursor-pointer"
                  title="Marcar vendido y registrar en informe mensual"
                >
                  <BadgeCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Vendido</span>
                </button>
              ))}
            <Link
              to={`/vehiculo/${vehiculo.id}/venta`}
              className="inline-flex items-center justify-center gap-1 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold px-2.5 py-1.5 rounded-lg transition-colors text-xs"
              title="Generar venta y contrato PDF"
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Venta</span>
            </Link>
            <Link
              to={`/vehiculo/${vehiculo.id}`}
              className="inline-flex items-center justify-center gap-1 bg-zinc-100 dark:bg-zinc-800 text-[#1b3b8a] dark:text-blue-400 font-bold px-2.5 py-1.5 rounded-lg transition-colors border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs"
            >
              Ficha <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
      {soldModalOpen && <MarkSoldModal vehiculo={vehiculo} onClose={() => setSoldModalOpen(false)} />}
    </div>
  );
}
