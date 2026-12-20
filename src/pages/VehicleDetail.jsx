import { useParams, Link } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  CarFront,
  FileText,
  Calendar,
  KeyRound,
  Globe,
  ExternalLink,
  Hash,
  Loader2,
  Edit,
  Share2,
  Gauge,
  ChevronLeft,
  ChevronRight,
  X,
  Maximize2,
  Layers,
  Eye,
  MessageCircle,
  Snowflake,
  Package,
  Ruler,
  FileCheck2,
  BadgeCheck,
  RotateCcw,
  Palette,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useVehicleStore } from '../store/useVehicleStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSalesStore } from '../store/useSalesStore';
import { useSettingsStore, buildVehicleWhatsAppUrl } from '../store/useSettingsStore';
import { EQUIPMENT_GROUPS } from '../config/equipmentOptions';
import ChileanPlate from '../components/ChileanPlate';
import MarkSoldModal from '../components/MarkSoldModal';

export default function VehicleDetail() {
  const { id } = useParams();
  const { vehiculos, loading, fetchVehiculos, registrarVisita, liberarFotosVehiculo } = useVehicleStore();
  const { user, isSuperAdmin, isAuthorized, isActive, isPublicPreview, can } = useAuthStore();
  const whatsappNumber = useSettingsStore((s) => s.whatsappNumber);
  const whatsappMessage = useSettingsStore((s) => s.whatsappMessage);

  const isStaff = Boolean(user?.emailVerified && (isSuperAdmin || (isAuthorized && isActive)) && !isPublicPreview);
  const canPublish = isStaff && can('publish');
  const canEdit = isStaff && can('edit');
  const canToggleSold = isStaff && (can('edit') || can('publish') || can('togglePago'));
  const marcarDisponible = useSalesStore((s) => s.marcarDisponible);

  const vehiculo = vehiculos.find((v) => v.id === id);
  const isSold = vehiculo?.vendido === true;
  const hasRealFotos = Array.isArray(vehiculo?.fotos) && vehiculo.fotos.length > 0;
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [soldModalOpen, setSoldModalOpen] = useState(false);
  const [freeingFotos, setFreeingFotos] = useState(false);

  const handleLiberarFotos = async () => {
    const result = await Swal.fire({
      title: `¿Borrar las ${vehiculo.fotos.length} fotos de este vehículo vendido?`,
      text: 'Todos los datos de la ficha técnica y la venta se mantienen intactos; se mostrará el ícono de VENDIDO.',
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

  const handleRestoreAvailable = async () => {
    const result = await Swal.fire({
      title: '¿Marcar como Disponible nuevamente?',
      text: 'El vehículo volverá a aparecer en el catálogo público.',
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

  // Si se entra directamente por URL o se recarga la página, cargamos el stock
  useEffect(() => {
    if (vehiculos.length === 0) {
      fetchVehiculos();
    }
  }, [vehiculos.length, fetchVehiculos]);

  // Registrar visita (deduplicada por sesión de pestaña)
  useEffect(() => {
    if (vehiculo?.id) {
      registrarVisita(vehiculo.id);
    }
  }, [vehiculo?.id, registrarVisita]);

  useEffect(() => {
    setSelectedIndex(0);
    setLightboxOpen(false);
  }, [id]);

  const fotos =
    vehiculo?.fotos && vehiculo.fotos.length > 0
      ? vehiculo.fotos
      : ['https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80&w=1200'];

  const totalFotos = fotos.length;
  const imagenActual = fotos[Math.min(selectedIndex, totalFotos - 1)];

  const prevFoto = useCallback(() => {
    setSelectedIndex((prev) => (prev - 1 + totalFotos) % totalFotos);
  }, [totalFotos]);

  const nextFoto = useCallback(() => {
    setSelectedIndex((prev) => (prev + 1) % totalFotos);
  }, [totalFotos]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowLeft' && totalFotos > 1) prevFoto();
      if (e.key === 'ArrowRight' && totalFotos > 1) nextFoto();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxOpen, totalFotos, prevFoto, nextFoto]);

  if (loading && !vehiculo) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[60vh] gap-3">
        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Cargando vehículo...</p>
      </div>
    );
  }

  if (!vehiculo) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Vehículo no encontrado</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">
          El vehículo que buscas no existe o ha sido eliminado.
        </p>
        <Link to="/" className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline">
          Volver al catálogo
        </Link>
      </div>
    );
  }

  const marca = vehiculo.fichaTecnica?.marca || '';
  const modelo = vehiculo.fichaTecnica?.modelo || '';
  const titulo =
    vehiculo.comercial?.tituloPublicacion ||
    [marca, modelo].filter(Boolean).join(' ') ||
    'Vehículo';
  const precioFormatted = vehiculo.comercial?.precio
    ? new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(vehiculo.comercial.precio)
    : null;
  const whatsappUrl = buildVehicleWhatsAppUrl({ vehiculo, whatsappNumber, whatsappMessage });

  const enlacesActivos = ['webNativa', 'mercadoLibre', 'autosUsados', 'fbMarketplace'].filter((p) =>
    Boolean(vehiculo.publicaciones?.[p])
  );
  const labelsPlataforma = {
    webNativa: 'Web Dossil',
    mercadoLibre: 'Mercado Libre',
    autosUsados: 'AutosUsados.cl',
    fbMarketplace: 'FB Marketplace',
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 transition-colors">
      <div className="flex justify-between items-center mb-6 sm:mb-8 gap-3 flex-wrap">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors font-medium"
        >
          <ArrowLeft className="w-5 h-5" /> Volver al catálogo
        </Link>

        {isStaff && (
          <div className="flex flex-wrap gap-2.5">
            {canToggleSold && (
              isSold ? (
                <>
                  {hasRealFotos && canEdit && (
                    <button
                      type="button"
                      onClick={handleLiberarFotos}
                      disabled={freeingFotos}
                      className="inline-flex items-center gap-2 bg-amber-50 dark:bg-amber-900/25 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 px-4 py-2 rounded-lg transition-colors font-bold text-sm cursor-pointer disabled:opacity-60"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>{freeingFotos ? 'Borrando fotos...' : 'Liberar fotos'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleRestoreAvailable}
                    className="inline-flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 px-4 py-2 rounded-lg transition-colors font-bold text-sm cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Volver a Disponible</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setSoldModalOpen(true)}
                  className="inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 px-4 py-2 rounded-lg transition-colors font-bold text-sm cursor-pointer"
                >
                  <BadgeCheck className="w-4 h-4" />
                  <span>Marcar Vendido</span>
                </button>
              )
            )}
            <Link
              to={`/vehiculo/${id}/venta`}
              className="inline-flex items-center gap-2 bg-[#dc2626] hover:bg-[#b91c1c] text-white px-4 py-2 rounded-lg transition-colors font-bold text-sm"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Generar Venta</span>
            </Link>
            {canPublish && (
              <Link
                to={`/vehiculo/${id}/publicar`}
                className="inline-flex items-center gap-2 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 px-4 py-2 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/50 transition-colors font-medium shadow-sm"
              >
                <Share2 className="w-4 h-4" />
                <span className="hidden sm:inline">Preparar Publicaciones</span>
              </Link>
            )}
            {canEdit && (
              <Link
                to={`/editar/${id}`}
                className="inline-flex items-center gap-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 px-4 py-2 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors font-medium"
              >
                <Edit className="w-4 h-4" /> Editar
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Columna Izquierda: Galería de Fotos */}
        <div className="lg:col-span-2 space-y-4">
          <div className="relative group aspect-[16/10] sm:aspect-[16/9] rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
            {isSold && !hasRealFotos ? (
              <div className="w-full h-full bg-[#14171d] flex flex-col items-center justify-center gap-3 text-white select-none p-6 text-center">
                <div className="w-20 h-20 rounded-full bg-[#dc2626] flex items-center justify-center shadow-lg">
                  <BadgeCheck className="w-11 h-11 text-white" />
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold uppercase tracking-widest text-white">
                  Vehículo Vendido
                </p>
                <p className="text-xs sm:text-sm text-zinc-400 max-w-md">
                  Las fotografías fueron liberadas para ahorrar almacenamiento. Todos los datos del vehículo se conservan registrados.
                </p>
              </div>
            ) : (
              <img
                src={imagenActual}
                alt={`${titulo} - Foto ${selectedIndex + 1}`}
                onClick={() => setLightboxOpen(true)}
                className="w-full h-full object-cover cursor-zoom-in transition-transform duration-300"
              />
            )}

            {/* Notas importantes en la foto principal */}
            {!(isSold && !hasRealFotos) && selectedIndex === 0 && Array.isArray(vehiculo.etiquetas) && vehiculo.etiquetas.length > 0 && (
              <div className="absolute top-3 left-3 right-14 flex flex-wrap gap-2 z-10 pointer-events-none">
                {vehiculo.etiquetas.map((tag) => (
                  <span
                    key={tag}
                    className="bg-amber-400/95 text-neutral-950 text-xs font-black uppercase tracking-wide px-3 py-1 rounded-lg shadow-md border border-amber-300/60"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Botón ampliar */}
            {!(isSold && !hasRealFotos) && (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="absolute top-3 right-3 bg-gray-900/70 hover:bg-gray-900/90 text-white p-2 rounded-xl backdrop-blur-sm transition-all opacity-90 hover:opacity-100 cursor-pointer"
                title="Ver en pantalla completa"
                aria-label="Ver foto en pantalla completa"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            )}

            {/* Contador de fotos */}
            {totalFotos > 1 && (
              <span className="absolute bottom-3 right-3 bg-gray-900/75 text-white text-xs font-bold px-3 py-1 rounded-full backdrop-blur-sm pointer-events-none">
                {selectedIndex + 1} / {totalFotos}
              </span>
            )}

            {/* Flechas navegación */}
            {totalFotos > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    prevFoto();
                  }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 bg-gray-900/65 hover:bg-gray-900/90 text-white p-2.5 rounded-full backdrop-blur-sm transition-all cursor-pointer opacity-80 group-hover:opacity-100"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    nextFoto();
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-gray-900/65 hover:bg-gray-900/90 text-white p-2.5 rounded-full backdrop-blur-sm transition-all cursor-pointer opacity-80 group-hover:opacity-100"
                  aria-label="Siguiente foto"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {totalFotos > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5 sm:gap-3">
              {fotos.map((foto, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`aspect-[4/3] rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-900 border-2 transition-all cursor-pointer ${
                    selectedIndex === idx
                      ? 'border-indigo-600 ring-2 ring-indigo-600/20 opacity-100'
                      : 'border-transparent hover:border-indigo-400 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={foto}
                    alt={`Vista ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Descripción en columna ancha en desktop */}
          {vehiculo.comercial?.descripcion && (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 transition-colors">
              <h3 className="font-bold text-lg flex items-center gap-2 text-gray-900 dark:text-white border-b border-gray-100 dark:border-gray-700 pb-3 mb-4">
                <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" /> Descripción del vehículo
              </h3>
              <p className="text-gray-600 dark:text-gray-300 whitespace-pre-wrap leading-relaxed text-sm sm:text-base">
                {vehiculo.comercial.descripcion}
              </p>
            </div>
          )}

          {/* Equipamiento y Características */}
          {(() => {
            const activeKeys = new Set([
              ...(Array.isArray(vehiculo.equipamiento) ? vehiculo.equipamiento : []),
              ...(vehiculo.fichaTecnica?.tieneEquipoFrio ? ['equipo_frio'] : []),
            ]);
            if (activeKeys.size === 0) return null;
            const visibleGroups = EQUIPMENT_GROUPS.map((g) => ({
              ...g,
              items: g.items.filter((i) => activeKeys.has(i.key)),
            })).filter((g) => g.items.length > 0);
            if (visibleGroups.length === 0) return null;

            return (
              <div className="bg-white dark:bg-[#14171d] rounded-xl shadow-xs border border-zinc-200 dark:border-zinc-800 p-5 sm:p-6 transition-colors">
                <h3 className="font-extrabold text-base sm:text-lg flex items-center gap-2 text-zinc-900 dark:text-white border-b border-zinc-100 dark:border-zinc-800 pb-3 mb-4">
                  <CheckCircle2 className="w-5 h-5 text-[#1b3b8a] dark:text-blue-400" />
                  Equipamiento y Características
                </h3>
                <div className="space-y-4">
                  {visibleGroups.map((group) => (
                    <div key={group.key}>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                        {group.title}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {group.items.map((item) => (
                          <div
                            key={item.key}
                            className="inline-flex items-center gap-2 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold text-zinc-800 dark:text-zinc-200"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>{item.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Columna Derecha: Información */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 transition-colors">
            {isSold && (
              <div className="mb-4 inline-flex items-center gap-1.5 bg-[#dc2626] text-white text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded">
                <BadgeCheck className="w-4 h-4" /> Vehículo Vendido
                {vehiculo.fechaVenta ? ` · ${vehiculo.fechaVenta}` : ''}
              </div>
            )}

            {marca && (
              <p className="text-lg sm:text-xl font-extrabold uppercase tracking-tight text-[#1b3b8a] dark:text-blue-400 mb-0.5">
                {marca}
              </p>
            )}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white mb-3 leading-tight">
              {titulo}
            </h1>

            {precioFormatted && (
              <div className="flex items-end gap-3 mb-5">
                <span className="text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white tracking-tight tabular-nums">
                  {precioFormatted}
                </span>
                {vehiculo.comercial?.masIva && (
                  <span className="text-xs sm:text-sm font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-3 py-1 rounded border border-zinc-200 dark:border-zinc-700 mb-1">
                    + IVA
                  </span>
                )}
              </div>
            )}

            <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
              {vehiculo.patente && (
                <div className="flex items-center gap-3">
                  <ChileanPlate patente={vehiculo.patente} size="md" />
                </div>
              )}

              <div
                className="inline-flex items-center gap-1.5 bg-gray-100 dark:bg-gray-700/70 text-gray-600 dark:text-gray-300 px-3 py-1.5 rounded-full text-xs font-bold border border-gray-200 dark:border-gray-600/70"
                title="Número de visitas de esta publicación"
              >
                <Eye className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>
                  {Number(vehiculo.visitas || 0).toLocaleString('es-CL')}{' '}
                  {Number(vehiculo.visitas || 0) === 1 ? 'visita' : 'visitas'}
                </span>
              </div>
            </div>

            {whatsappUrl && !isSold && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full mb-6 inline-flex items-center justify-center gap-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 px-5 rounded-lg transition-colors"
              >
                <MessageCircle className="w-5 h-5" />
                Contactar por WhatsApp
              </a>
            )}

            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2 text-gray-900 dark:text-white border-b border-gray-100 dark:border-gray-700 pb-2">
                <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" /> Ficha Técnica
              </h3>

              <div className="grid grid-cols-2 gap-4 text-sm">
                {(vehiculo.fichaTecnica?.categoria || vehiculo.fichaTecnica?.tipoVehiculo) && (
                  <div className="col-span-2 flex flex-wrap gap-2 mb-1">
                    {vehiculo.fichaTecnica?.categoria && (
                      <span className="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-3 py-1 rounded-full font-medium border border-indigo-100 dark:border-indigo-800">
                        {vehiculo.fichaTecnica.categoria}
                      </span>
                    )}
                    {vehiculo.fichaTecnica?.tipoVehiculo && (
                      <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full font-medium border border-blue-100 dark:border-blue-800">
                        {vehiculo.fichaTecnica.tipoVehiculo}
                      </span>
                    )}
                  </div>
                )}

                <div>
                  <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    <CarFront className="w-4 h-4" /> Marca
                  </p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    {marca || '-'}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    <Layers className="w-4 h-4" /> Modelo
                  </p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    {modelo || '-'}
                  </p>
                </div>

                {vehiculo.fichaTecnica?.version && (
                  <div className="col-span-2">
                    <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <CarFront className="w-4 h-4" /> Versión
                    </p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">
                      {vehiculo.fichaTecnica.version}
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    <Calendar className="w-4 h-4" /> Año
                  </p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    {vehiculo.fichaTecnica?.anio || '-'}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    <Palette className="w-4 h-4" /> Color
                  </p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    {vehiculo.fichaTecnica?.color || '-'}
                  </p>
                </div>

                <div className="col-span-2">
                  <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    <Gauge className="w-4 h-4" /> Kilometraje
                  </p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    {vehiculo.fichaTecnica?.kilometraje
                      ? `${Number(vehiculo.fichaTecnica.kilometraje).toLocaleString('es-CL')} km`
                      : '-'}
                  </p>
                </div>

                {vehiculo.fichaTecnica?.tipoCarroceria && (
                  <div className="col-span-2">
                    <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <Package className="w-4 h-4" /> Tipo de Carrocería
                    </p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">
                      {vehiculo.fichaTecnica.tipoCarroceria}
                    </p>
                  </div>
                )}

                {vehiculo.fichaTecnica?.capacidadCarga && (
                  <div>
                    <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <Package className="w-4 h-4" /> Capacidad de Carga
                    </p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                      {Number(vehiculo.fichaTecnica.capacidadCarga)
                        ? `${Number(vehiculo.fichaTecnica.capacidadCarga).toLocaleString('es-CL')} kg`
                        : vehiculo.fichaTecnica.capacidadCarga}
                    </p>
                  </div>
                )}

                {vehiculo.fichaTecnica?.cantidadPallets && (
                  <div>
                    <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <Package className="w-4 h-4" /> Cantidad de Pallets
                    </p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                      {vehiculo.fichaTecnica.cantidadPallets}{' '}
                      {Number(vehiculo.fichaTecnica.cantidadPallets) === 1 ? 'pallet' : 'pallets'}
                    </p>
                  </div>
                )}

                {vehiculo.fichaTecnica?.tieneEquipoFrio && (
                  <div className="col-span-2">
                    <p className="text-sky-600 dark:text-sky-400 flex items-center gap-1 font-medium">
                      <Snowflake className="w-4 h-4" /> Equipo de Frío
                    </p>
                    <p className="font-bold text-sky-700 dark:text-sky-300">
                      {[
                        vehiculo.fichaTecnica?.marcaEquipoFrio || 'Sí',
                        vehiculo.fichaTecnica?.temperaturaFrio ? `(${vehiculo.fichaTecnica.temperaturaFrio})` : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    </p>
                  </div>
                )}

                {vehiculo.fichaTecnica?.medidasCarroceria && (
                  <div className="col-span-2">
                    <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <Ruler className="w-4 h-4" /> Medidas de Carrocería
                    </p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">
                      {vehiculo.fichaTecnica.medidasCarroceria}
                    </p>
                  </div>
                )}

                {isStaff && (
                  <>
                    <div className="col-span-2">
                      <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                        <Hash className="w-4 h-4" /> VIN
                      </p>
                      <p className="font-semibold text-gray-900 dark:text-gray-100 font-mono text-xs mt-1 break-all">
                        {vehiculo.fichaTecnica?.vin || '-'}
                      </p>
                    </div>

                    <div className="col-span-2">
                      <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                        <KeyRound className="w-4 h-4" /> N° Motor
                      </p>
                      <p className="font-semibold text-gray-900 dark:text-gray-100 font-mono text-xs mt-1 break-all">
                        {vehiculo.fichaTecnica?.numeroMotor || (
                          <span className="text-yellow-600 dark:text-yellow-500">Pendiente</span>
                        )}
                      </p>
                    </div>
                  </>
                )}
              </div>

              {vehiculo.documento && (
                <div className="pt-4 border-t border-gray-100 dark:border-gray-700">
                  <a
                    href={vehiculo.documento}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-gray-50 dark:bg-gray-900/60 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 border border-gray-200 dark:border-gray-700 text-indigo-600 dark:text-indigo-400 font-semibold py-2.5 px-4 rounded-xl text-sm transition-colors"
                  >
                    <FileText className="w-4 h-4" /> Ver documento adjunto
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Enlaces: para staff muestra todos los portales; para público solo los publicados */}
          {(isStaff || enlacesActivos.length > 0) && (
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 transition-colors">
              <h3 className="font-semibold flex items-center gap-2 text-gray-900 dark:text-white border-b border-gray-100 dark:border-gray-700 pb-2 mb-4">
                <Globe className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                {isStaff ? 'Enlaces de Publicación' : 'Ver también en'}
              </h3>
              <div className="space-y-3">
                {(isStaff
                  ? ['webNativa', 'mercadoLibre', 'autosUsados', 'fbMarketplace']
                  : enlacesActivos
                ).map((plataforma) => {
                  const url = vehiculo.publicaciones?.[plataforma];
                  return url ? (
                    <a
                      key={plataforma}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 hover:bg-indigo-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 hover:text-indigo-700 dark:hover:text-white transition-colors group"
                    >
                      <span className="font-medium">{labelsPlataforma[plataforma]}</span>
                      <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400" />
                    </a>
                  ) : (
                    <div
                      key={plataforma}
                      className="flex items-center justify-between p-3 rounded-lg border border-dashed border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/30 text-gray-400 dark:text-gray-500"
                    >
                      <span>{labelsPlataforma[plataforma]}</span>
                      <span className="text-xs font-medium px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded">
                        No pub.
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Pantalla Completa */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white p-2.5 rounded-full transition-colors cursor-pointer"
            aria-label="Cerrar vista ampliada"
          >
            <X className="w-6 h-6" />
          </button>

          {totalFotos > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prevFoto();
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/25 text-white p-3 rounded-full transition-colors cursor-pointer"
                aria-label="Foto anterior"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  nextFoto();
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/25 text-white p-3 rounded-full transition-colors cursor-pointer"
                aria-label="Siguiente foto"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <img
            src={imagenActual}
            alt={`${titulo} - Foto ${selectedIndex + 1}`}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] object-contain rounded-lg select-none"
          />

          {totalFotos > 1 && (
            <span className="absolute bottom-5 left-1/2 -translate-x-1/2 bg-white/15 text-white text-sm font-bold px-4 py-1.5 rounded-full backdrop-blur-sm">
              {selectedIndex + 1} / {totalFotos}
            </span>
          )}
        </div>
      )}

      {soldModalOpen && (
        <MarkSoldModal vehiculo={vehiculo} onClose={() => setSoldModalOpen(false)} />
      )}
    </div>
  );
}
