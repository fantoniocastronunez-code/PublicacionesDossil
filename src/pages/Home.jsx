import { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useVehicleStore } from '../store/useVehicleStore';
import { useAuthStore } from '../store/useAuthStore';
import { useAssistantStore } from '../store/useAssistantStore';
import VehicleCard from '../components/VehicleCard';
import FeaturedCarousel from '../components/FeaturedCarousel';
import {
  Search,
  CheckSquare,
  Trash2,
  X,
  ArrowDownUp,
  Store,
  Camera,
  ShieldAlert,
  SlidersHorizontal,
  RotateCcw,
  Loader2,
  BadgeDollarSign,
  ArrowRight,
  Sparkles,
  Send,
  CheckCircle2,
} from 'lucide-react';
import Swal from 'sweetalert2';
import * as htmlToImage from 'html-to-image';
import { getFechaMillis } from '../utils/dateUtils';
import { SUPER_ADMIN_EMAIL } from '../config/permissions';

export default function Home() {
  const { vehiculos, fetchVehiculos, loading, deleteMultipleVehiculos } = useVehicleStore();
  const { user, authInitialized, isAuthorized, isActive, isSuperAdmin, isPublicPreview, can } = useAuthStore();
  const askAssistant = useAssistantStore((s) => s.ask);
  const [aiQuery, setAiQuery] = useState('');

  const handleHeroAsk = (e) => {
    e.preventDefault();
    const q = aiQuery.trim();
    if (!q) {
      askAssistant('');
      return;
    }
    setAiQuery('');
    askAssistant(q);
  };

  const isStaff = Boolean(user?.emailVerified && (isSuperAdmin || (isAuthorized && isActive)) && !isPublicPreview);
  const canDelete = isStaff && can('delete');
  const canReporte = isStaff && can('reporte');
  const canEdit = isStaff && can('edit');

  const vehiculosDestacados = useMemo(
    () => vehiculos.filter((v) => v.destacado === true && !v.vendido),
    [vehiculos]
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filtroMarca, setFiltroMarca] = useState('');
  const [filtroAnio, setFiltroAnio] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroPago, setFiltroPago] = useState('todas');
  const [filtroEstadoVenta, setFiltroEstadoVenta] = useState('disponibles'); // 'disponibles' | 'vendidos' | 'todos'

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [sortBy, setSortBy] = useState('fecha');
  const [sortOrder, setSortOrder] = useState('desc');

  const reporteRef = useRef(null);
  const [generandoReporte, setGenerandoReporte] = useState(false);

  useEffect(() => {
    fetchVehiculos();
  }, [fetchVehiculos]);

  // Opciones dinámicas de filtros basadas en el stock real
  const { marcasDisponibles, aniosDisponibles, tiposDisponibles } = useMemo(() => {
    const marcas = new Set();
    const anios = new Set();
    const tipos = new Set();

    vehiculos.forEach((v) => {
      const marca = v.fichaTecnica?.marca?.trim();
      const anio = v.fichaTecnica?.anio ? String(v.fichaTecnica.anio).trim() : '';
      const tipo = v.fichaTecnica?.tipoVehiculo?.trim();
      if (marca) marcas.add(marca);
      if (anio) anios.add(anio);
      if (tipo) tipos.add(tipo);
    });

    return {
      marcasDisponibles: Array.from(marcas).sort((a, b) => a.localeCompare(b, 'es')),
      aniosDisponibles: Array.from(anios).sort((a, b) => Number(b) - Number(a)),
      tiposDisponibles: Array.from(tipos).sort((a, b) => a.localeCompare(b, 'es')),
    };
  }, [vehiculos]);

  const activeFilterCount = [filtroMarca, filtroAnio, filtroTipo].filter(Boolean).length;

  const clearFilters = () => {
    setFiltroMarca('');
    setFiltroAnio('');
    setFiltroTipo('');
    setSearchTerm('');
  };

  const handleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;

    const result = await Swal.fire({
      title: '¿Estás seguro?',
      text: `Estás a punto de eliminar ${selectedIds.length} vehículos. Esta acción no se puede deshacer.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      customClass: {
        popup: 'rounded-2xl',
        confirmButton: 'rounded-xl px-4 py-2 font-bold',
        cancelButton: 'rounded-xl px-4 py-2 font-bold',
      },
    });

    if (result.isConfirmed) {
      await deleteMultipleVehiculos(selectedIds);
      setSelectedIds([]);
      setIsSelectionMode(false);
      Swal.fire({
        title: 'Eliminados!',
        text: 'Los vehículos han sido eliminados del inventario.',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false,
        customClass: { popup: 'rounded-2xl' },
      });
    }
  };

  const generarReporteWhatsApp = async () => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const vehiculosHoy = vehiculos.filter((v) => {
      const millis = getFechaMillis(v.fechaIngreso);
      if (!millis) return false;
      const fechaVehiculo = new Date(millis);
      fechaVehiculo.setHours(0, 0, 0, 0);
      return fechaVehiculo.getTime() === hoy.getTime();
    });

    if (vehiculosHoy.length === 0) {
      Swal.fire('Sin publicaciones', 'No se encontraron vehículos agregados el día de hoy.', 'info');
      return;
    }

    if (!reporteRef.current) return;

    setGenerandoReporte(true);
    try {
      const blob = await htmlToImage.toBlob(reporteRef.current, {
        pixelRatio: 2,
        backgroundColor: '#111621',
        style: {
          transform: 'scale(1)',
          transformOrigin: 'top left',
          margin: '0',
        },
      });

      if (blob) {
        await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
        Swal.fire({
          title: '¡Reporte Copiado!',
          text: 'La imagen del reporte diario está en tu portapapeles lista para pegar.',
          icon: 'success',
          timer: 3000,
          showConfirmButton: false,
          customClass: { popup: 'rounded-2xl' },
        });
      }
    } catch (err) {
      console.error('Error al generar imagen', err);
      Swal.fire('Error', 'No se pudo generar la imagen.', 'error');
    } finally {
      setGenerandoReporte(false);
    }
  };

  const getVehiculosHoy = () => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    return vehiculos.filter((v) => {
      const millis = getFechaMillis(v.fechaIngreso);
      if (!millis) return false;
      const fechaVehiculo = new Date(millis);
      fechaVehiculo.setHours(0, 0, 0, 0);
      return fechaVehiculo.getTime() === hoy.getTime();
    });
  };
  const vehiculosHoyParaReporte = getVehiculosHoy();

  const PortalPill = ({ name, active }) => {
    if (active) {
      return (
        <div className="flex items-center gap-2 text-[#00d26a] font-bold bg-[#0b291d] border border-[#0d3b28] px-3 py-1.5 rounded-xl text-sm">
          <CheckSquare className="w-4 h-4" />
          <span>{name}</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2 text-gray-500 font-bold bg-[#11141a] border border-[#1f242e] px-3 py-1.5 rounded-xl text-sm">
        <X className="w-4 h-4" />
        <span>{name}</span>
      </div>
    );
  };

  const filteredVehiculos = vehiculos.filter((v) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (isStaff && (v.patente || '').toLowerCase().includes(q)) ||
      (v.fichaTecnica?.marca || '').toLowerCase().includes(q) ||
      (v.fichaTecnica?.modelo || '').toLowerCase().includes(q) ||
      (v.fichaTecnica?.version || '').toLowerCase().includes(q) ||
      String(v.fichaTecnica?.anio || '').toLowerCase().includes(q) ||
      (v.fichaTecnica?.tipoVehiculo || '').toLowerCase().includes(q) ||
      (v.comercial?.tituloPublicacion || '').toLowerCase().includes(q);

    const matchesMarca =
      !filtroMarca || (v.fichaTecnica?.marca || '').trim().toLowerCase() === filtroMarca.toLowerCase();

    const matchesAnio =
      !filtroAnio || String(v.fichaTecnica?.anio || '').trim() === filtroAnio;

    const matchesTipo =
      !filtroTipo || (v.fichaTecnica?.tipoVehiculo || '').trim().toLowerCase() === filtroTipo.toLowerCase();

    const matchesFiltroPago =
      !isStaff ||
      filtroPago === 'todas' ||
      (filtroPago === 'no-pagadas' && !v.pagoPublicacion) ||
      (filtroPago === 'pagadas' && v.pagoPublicacion);

    const isSold = v.vendido === true;
    const matchesEstadoVenta = !isStaff
      ? !isSold
      : filtroEstadoVenta === 'todos' ||
        (filtroEstadoVenta === 'disponibles' && !isSold) ||
        (filtroEstadoVenta === 'vendidos' && isSold);

    return matchesSearch && matchesMarca && matchesAnio && matchesTipo && matchesFiltroPago && matchesEstadoVenta;
  });

  const sortedVehiculos = [...filteredVehiculos].sort((a, b) => {
    let comparison = 0;
    if (sortBy === 'fecha') {
      comparison = getFechaMillis(a.fechaIngreso) - getFechaMillis(b.fechaIngreso);
    } else if (sortBy === 'precio') {
      comparison = (Number(a.comercial?.precio) || 0) - (Number(b.comercial?.precio) || 0);
    } else if (sortBy === 'marca') {
      comparison = (a.fichaTecnica?.marca || '')
        .toLowerCase()
        .localeCompare((b.fichaTecnica?.marca || '').toLowerCase(), 'es');
    } else if (sortBy === 'anio') {
      comparison = (Number(a.fichaTecnica?.anio) || 0) - (Number(b.fichaTecnica?.anio) || 0);
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 transition-colors">
      {/* Bloque principal doble: Izquierda Asistente IA | Derecha Compramos tu Vehículo */}
      {!isStaff && (
        <section className="mb-8 grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* IZQUIERDA: Asistente IA */}
          <div className="rounded-2xl bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col">
            <div className="h-1 w-full bg-[#1b3b8a]" />
            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#dc2626] mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  Asesor Virtual Dossil Automotriz
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight leading-tight">
                  ¿En qué puedo ayudarte hoy?
                </h1>
                <p className="text-sm sm:text-base text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                  Dime qué tipo de vehículo, capacidad de carga, equipo de frío o presupuesto buscas y te muestro opciones reales de nuestro stock.
                </p>
              </div>

              <div className="mt-6">
                <form
                  onSubmit={handleHeroAsk}
                  className="flex flex-col sm:flex-row gap-2.5"
                >
                  <input
                    type="text"
                    value={aiQuery}
                    onChange={(e) => setAiQuery(e.target.value)}
                    maxLength={400}
                    placeholder="Ej: Camión con frío -18°C o 5.000 kg..."
                    className="flex-1 min-w-0 rounded-xl bg-zinc-50 dark:bg-[#0f1116] border border-zinc-300 dark:border-zinc-700 px-4 py-3 text-sm text-zinc-900 dark:text-white focus:border-[#1b3b8a] focus:ring-2 focus:ring-[#1b3b8a]/20 outline-none transition-colors"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 bg-[#1b3b8a] hover:bg-[#142c68] text-white font-bold text-sm px-5 py-3 rounded-xl transition-colors cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    Preguntar a la IA
                  </button>
                </form>

                <div className="mt-4 flex flex-wrap gap-2">
                  {[
                    'Camión con equipo de frío -18°C',
                    'Camión para 5.000 kg o pallets',
                    'Camioneta 4x4',
                    'Furgón para reparto',
                    'Bajo $20 millones',
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => askAssistant(prompt)}
                      className="text-xs font-semibold bg-zinc-100 dark:bg-zinc-800/80 hover:bg-[#1b3b8a] hover:text-white text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* DERECHA: Compramos tu Vehículo */}
          <Link
            to="/compramos-tu-vehiculo"
            className="rounded-2xl bg-[#1b3b8a] hover:bg-[#142c68] text-white border border-[#142c68] shadow-sm overflow-hidden flex flex-col transition-colors group"
          >
            <div className="h-1 w-full bg-[#dc2626]" />
            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-blue-100">
                    <BadgeDollarSign className="w-4 h-4 text-white" />
                    Venta directa y segura
                  </span>
                  <div className="w-11 h-11 rounded-lg bg-[#dc2626] flex items-center justify-center shrink-0">
                    <BadgeDollarSign className="w-6 h-6 text-white" />
                  </div>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight leading-tight text-white">
                  Compramos tu vehículo
                </h2>
                <p className="text-sm sm:text-base text-blue-100/90 mt-2 leading-relaxed">
                  Envía los datos, fotos y documentos de tu vehículo en pocos pasos para recibir una evaluación rápida de nuestro equipo.
                </p>

                <ul className="mt-5 space-y-2 text-sm text-blue-50">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                    <span>Inspección visual guiada de rayas y abolladuras</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                    <span>Adjunta Autofact, anotaciones y fotos en orden</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                    <span>Respuesta directa por WhatsApp</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 pt-5 border-t border-white/15 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-blue-100 uppercase tracking-wider">
                  Evaluación sin compromiso
                </span>
                <span className="inline-flex items-center gap-2 bg-white text-[#111318] font-extrabold text-sm px-5 py-3 rounded-xl group-hover:bg-zinc-100 transition-colors shrink-0">
                  Cotizar ahora
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* Header estilo compra-venta */}
      <div className="mb-6 sm:mb-8 text-center sm:text-left flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
            {isStaff ? 'Stock Actualizado' : 'Vehículos Disponibles'}
          </h2>
          {!isStaff && (
            <p className="text-zinc-500 dark:text-zinc-400 mt-1 text-sm sm:text-base">
              Explora nuestro catálogo y haz clic en cualquier vehículo para ver sus fotos y ficha completa.
            </p>
          )}
        </div>
      </div>

      {/* Aviso para usuarios logueados sin verificar / sin permisos */}
      {authInitialized && user && !isSuperAdmin && (!user.emailVerified || !isAuthorized || !isActive) && (
        <div className="mb-6 flex items-start gap-3 p-4 rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 text-amber-800 dark:text-amber-200 text-sm">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            {!user.emailVerified ? (
              <p>
                Tu correo <strong>{user.email}</strong> aún no está verificado. Confírmalo desde tu bandeja de entrada para activar tus permisos de gestión.
              </p>
            ) : !isAuthorized ? (
              <p>
                Estás viendo el catálogo en modo cliente. Tu correo <strong>{user.email}</strong> aún no tiene permisos asignados por el administrador ({SUPER_ADMIN_EMAIL}).
              </p>
            ) : (
              <p>
                Tu cuenta <strong>{user.email}</strong> se encuentra suspendida temporalmente. Contacta al administrador ({SUPER_ADMIN_EMAIL}).
              </p>
            )}
          </div>
        </div>
      )}

      {/* Carrusel de Vehículos Destacados */}
      <FeaturedCarousel
        vehiculos={vehiculosDestacados}
        isStaff={isStaff}
        canEdit={canEdit}
      />

      {/* Barra de búsqueda + botón Filtrar */}
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 rounded-xl overflow-hidden transition-colors">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-zinc-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-11 pr-10 py-3.5 text-base border border-zinc-200 dark:border-zinc-700 focus:border-[#1b3b8a] focus:ring-2 focus:ring-[#1b3b8a]/20 outline-none rounded-xl bg-white dark:bg-[#14171d] text-zinc-900 dark:text-white transition-colors"
              placeholder={
                isStaff
                  ? 'Buscar por patente, marca, modelo o año...'
                  : 'Buscar por marca, modelo, año o tipo...'
              }
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-bold text-sm sm:text-base transition-colors border cursor-pointer shrink-0 ${
              showFilters || activeFilterCount > 0
                ? 'bg-[#1b3b8a] text-white border-[#1b3b8a] hover:bg-[#142c68]'
                : 'bg-white dark:bg-[#14171d] text-zinc-800 dark:text-zinc-100 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800'
            }`}
            aria-expanded={showFilters}
          >
            <SlidersHorizontal className="w-5 h-5" />
            <span>Filtrar</span>
            {activeFilterCount > 0 && (
              <span className="ml-0.5 bg-[#dc2626] text-white text-xs font-extrabold w-5 h-5 rounded-full flex items-center justify-center tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Panel desplegable de filtros (Marca, Año, Tipo) */}
        {showFilters && (
          <div className="mt-3 p-4 sm:p-5 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm transition-all">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="filtro-marca"
                  className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5"
                >
                  Marca
                </label>
                <select
                  id="filtro-marca"
                  value={filtroMarca}
                  onChange={(e) => setFiltroMarca(e.target.value)}
                  className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 px-3.5 py-2.5 text-sm font-semibold text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none cursor-pointer"
                >
                  <option value="">Todas las marcas</option>
                  {marcasDisponibles.map((marca) => (
                    <option key={marca} value={marca}>
                      {marca}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filtro-anio"
                  className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5"
                >
                  Año
                </label>
                <select
                  id="filtro-anio"
                  value={filtroAnio}
                  onChange={(e) => setFiltroAnio(e.target.value)}
                  className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 px-3.5 py-2.5 text-sm font-semibold text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none cursor-pointer"
                >
                  <option value="">Todos los años</option>
                  {aniosDisponibles.map((anio) => (
                    <option key={anio} value={anio}>
                      {anio}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filtro-tipo"
                  className="block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5"
                >
                  Tipo de vehículo
                </label>
                <select
                  id="filtro-tipo"
                  value={filtroTipo}
                  onChange={(e) => setFiltroTipo(e.target.value)}
                  className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 px-3.5 py-2.5 text-sm font-semibold text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none cursor-pointer"
                >
                  <option value="">Todos los tipos</option>
                  {tiposDisponibles.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {activeFilterCount > 0 && (
              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 flex justify-end">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Limpiar filtros
                </button>
              </div>
            )}
          </div>
        )}

        {/* Chips de filtros activos */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-3">
            {filtroMarca && (
              <button
                type="button"
                onClick={() => setFiltroMarca('')}
                className="inline-flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 px-3 py-1 rounded-full text-xs font-bold cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
              >
                Marca: {filtroMarca} <X className="w-3.5 h-3.5" />
              </button>
            )}
            {filtroAnio && (
              <button
                type="button"
                onClick={() => setFiltroAnio('')}
                className="inline-flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 px-3 py-1 rounded-full text-xs font-bold cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
              >
                Año: {filtroAnio} <X className="w-3.5 h-3.5" />
              </button>
            )}
            {filtroTipo && (
              <button
                type="button"
                onClick={() => setFiltroTipo('')}
                className="inline-flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 px-3 py-1 rounded-full text-xs font-bold cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
              >
                Tipo: {filtroTipo} <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Sub-header con conteo, orden y controles de staff */}
      <div className="mb-6 border-b border-gray-200 dark:border-gray-800 pb-4 flex flex-col sm:flex-row justify-between sm:items-end gap-4 transition-colors">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
            {searchTerm || activeFilterCount > 0 ? 'Resultados' : 'Catálogo'}
          </h2>
          <span className="text-gray-500 dark:text-gray-400 font-medium text-sm">
            {sortedVehiculos.length} {sortedVehiculos.length === 1 ? 'vehículo' : 'vehículos'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Filtro de estado de venta y pago SOLO visible para equipo autorizado */}
          {isStaff && (
            <>
              <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                <select
                  value={filtroEstadoVenta}
                  onChange={(e) => setFiltroEstadoVenta(e.target.value)}
                  className="bg-transparent text-sm font-bold text-gray-700 dark:text-gray-300 outline-none cursor-pointer py-1 px-2"
                >
                  <option value="disponibles" className="text-gray-900">Disponibles</option>
                  <option value="vendidos" className="text-gray-900">Vendidos</option>
                  <option value="todos" className="text-gray-900">Todos</option>
                </select>
              </div>
              <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                <select
                  value={filtroPago}
                  onChange={(e) => setFiltroPago(e.target.value)}
                  className="bg-transparent text-sm font-bold text-gray-700 dark:text-gray-300 outline-none cursor-pointer py-1 px-2"
                >
                  <option value="todas" className="text-gray-900">Todas las Pub.</option>
                  <option value="no-pagadas" className="text-gray-900">No Pagadas</option>
                  <option value="pagadas" className="text-gray-900">Pagadas</option>
                </select>
              </div>
            </>
          )}

          <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
            <div className="flex items-center px-2 text-gray-500 dark:text-gray-400">
              <ArrowDownUp className="w-4 h-4 mr-1" />
              <span className="text-sm font-medium hidden sm:inline">Ordenar:</span>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-sm font-bold text-gray-700 dark:text-gray-300 outline-none cursor-pointer py-1"
            >
              <option value="fecha" className="text-gray-900">Más recientes</option>
              <option value="precio" className="text-gray-900">Precio</option>
              <option value="anio" className="text-gray-900">Año</option>
              <option value="marca" className="text-gray-900">Marca</option>
            </select>
            <button
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              className="px-2 py-1 ml-1 text-xs font-bold bg-white dark:bg-gray-700 rounded shadow-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors cursor-pointer"
              title="Cambiar orden ascendente/descendente"
            >
              {sortOrder === 'asc' ? 'ASC' : 'DESC'}
            </button>
          </div>

          {canDelete && isSelectionMode ? (
            <>
              <span className="text-sm font-medium text-gray-500 mr-2">{selectedIds.length} seleccionados</span>
              <button
                onClick={handleDeleteSelected}
                disabled={selectedIds.length === 0 || loading}
                className="flex items-center gap-1.5 bg-red-100 text-red-600 hover:bg-red-200 px-3 py-2 rounded-lg font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Eliminar
              </button>
              <button
                onClick={() => {
                  setIsSelectionMode(false);
                  setSelectedIds([]);
                }}
                className="flex items-center gap-1.5 bg-gray-100 text-gray-600 hover:bg-gray-200 px-3 py-2 rounded-lg font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" /> Cancelar
              </button>
            </>
          ) : (
            <>
              {canReporte && (
                <button
                  onClick={generarReporteWhatsApp}
                  disabled={generandoReporte}
                  className="flex items-center gap-1.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50 px-3 py-2 rounded-lg font-bold transition-colors disabled:opacity-50 cursor-pointer"
                  title="Generar reporte como imagen de los vehículos ingresados hoy"
                >
                  {generandoReporte ? <Camera className="w-4 h-4 animate-pulse" /> : <Camera className="w-4 h-4" />}
                  {generandoReporte ? 'Generando...' : 'Reporte Diario'}
                </button>
              )}
              {canDelete && (
                <button
                  onClick={() => setIsSelectionMode(true)}
                  className="flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 px-3 py-2 rounded-lg font-bold transition-colors cursor-pointer"
                >
                  <CheckSquare className="w-4 h-4" /> Seleccionar Varios
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Listado horizontal de vehículos */}
      {loading && vehiculos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Cargando vehículos...</p>
        </div>
      ) : sortedVehiculos.length > 0 ? (
        <div className="flex flex-col gap-5">
          {sortedVehiculos.map((vehiculo) => (
            <VehicleCard
              key={vehiculo.id}
              vehiculo={vehiculo}
              selectable={canDelete && isSelectionMode}
              isSelected={selectedIds.includes(vehiculo.id)}
              onSelect={handleSelect}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white dark:bg-gray-800/50 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 transition-colors px-4">
          <p className="text-gray-500 dark:text-gray-400 text-lg mb-4">
            No se encontraron vehículos con los filtros seleccionados.
          </p>
          {(searchTerm || activeFilterCount > 0) && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Mostrar todos los vehículos
            </button>
          )}
        </div>
      )}

      {/* OFF-SCREEN CARD PARA EXPORTACION REPORTE DIARIO */}
      <div className="fixed top-[-9999px] left-[-9999px] opacity-0 pointer-events-none">
        <div
          ref={reporteRef}
          className="w-[600px] rounded-[24px] p-6 flex flex-col justify-center"
          style={{ backgroundColor: '#111621' }}
        >
          <div className="text-center mb-6 mt-2">
            <h3 className="text-3xl text-[#ffffff] font-black tracking-tight">Reporte Diario</h3>
            <p className="text-lg text-[#e0e5eb] mt-2 font-bold capitalize">
              {new Date().toLocaleDateString('es-CL', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>

          <div className="space-y-3 px-2">
            {vehiculosHoyParaReporte.map((v, index) => {
              const { marca = '', modelo = '', anio = '' } = v.fichaTecnica || {};
              const titulo = v.comercial?.tituloPublicacion || `${marca} ${modelo} ${anio}`;
              const { webNativa, mercadoLibre, autosUsados, fbMarketplace } = v.publicaciones || {};

              return (
                <div
                  key={v.id}
                  className="border border-[#252b36] p-4 rounded-[16px]"
                  style={{ backgroundColor: '#181c25' }}
                >
                  <h4 className="text-lg font-bold text-white mb-3">
                    {index + 1}. {titulo}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    <PortalPill name="Portal Dossil" active={!!webNativa} />
                    <PortalPill name="Mercado Libre" active={!!mercadoLibre} />
                    <PortalPill name="autosusados.cl" active={!!autosUsados} />
                    <PortalPill name="Marketplace" active={!!fbMarketplace} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 text-center relative z-10">
            <div className="w-full h-px bg-[#262c38] mb-4"></div>
            <p className="font-bold uppercase tracking-widest flex items-center justify-center gap-2 text-[#7a8494] text-sm">
              <Store className="w-4 h-4" /> Automotriz Dossil
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
