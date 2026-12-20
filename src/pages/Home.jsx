import { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useVehicleStore } from '../store/useVehicleStore';
import { useAuthStore } from '../store/useAuthStore';
import { useAssistantStore } from '../store/useAssistantStore';
import { useCatalogSearchStore } from '../store/useCatalogSearchStore';
import VehicleCard from '../components/VehicleCard';
import FeaturedCarousel from '../components/FeaturedCarousel';
import {
  Search,
  CheckSquare,
  Trash2,
  X,
  Store,
  Camera,
  ShieldAlert,
  SlidersHorizontal,
  RotateCcw,
  Loader2,
  Sparkles,
  ArrowRight,
  Snowflake,
  BadgeDollarSign,
  Send,
} from 'lucide-react';
import Swal from 'sweetalert2';
import * as htmlToImage from 'html-to-image';
import { getFechaMillis } from '../utils/dateUtils';
import { SUPER_ADMIN_EMAIL } from '../config/permissions';

const ACRONYMS_UPPER = new Set([
  'suv',
  'ram',
  'kia',
  'mg',
  'bmw',
  'jac',
  'jmc',
  'gmc',
  'vw',
  'byd',
  'dfsk',
  'faw',
  'man',
  'daf',
  'zx',
  'maxus',
]);

function normalizeFilterKey(raw = '') {
  return String(raw)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function toPrettyLabel(raw = '') {
  const clean = String(raw).trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  const key = normalizeFilterKey(clean);
  if (key === 'mercedes benz') return 'Mercedes-Benz';
  if (key === 'citroen') return 'Citroën';
  if (key === 'camion') return 'Camión';
  if (key === 'furgon') return 'Furgón';
  if (key === 'furgon liviano') return 'Furgón Liviano';
  if (key === 'grua') return 'Grúa';
  if (key === 'tractocamion' || key === 'tracto camion') return 'Tractocamión';
  if (ACRONYMS_UPPER.has(key) && key !== 'maxus') return key.toUpperCase();
  if (key === 'maxus') return 'Maxus';

  const isAllUpper = clean === clean.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(clean);
  const isAllLower = clean === clean.toLowerCase() && /[a-záéíóúñ]/.test(clean);
  if (!isAllUpper && !isAllLower) return clean;

  return clean
    .toLowerCase()
    .split(/(\s+|-)/)
    .map((part) => {
      if (!part.trim() || part === '-') return part;
      const pk = normalizeFilterKey(part);
      if (ACRONYMS_UPPER.has(pk) && pk !== 'maxus') return pk.toUpperCase();
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join('');
}

function buildUnifiedOptions(values) {
  const map = new Map();
  values.forEach((raw) => {
    const clean = String(raw || '').trim();
    if (!clean) return;
    const key = normalizeFilterKey(clean);
    if (!key) return;
    const existing = map.get(key);
    const hasAccent = /[áéíóúñÁÉÍÓÚÑ]/.test(clean);
    const isMixedCase = clean !== clean.toUpperCase() && clean !== clean.toLowerCase();
    const pretty = toPrettyLabel(clean);

    if (!existing) {
      map.set(key, { key, label: pretty, count: 1, hasAccent, isMixedCase });
    } else {
      existing.count += 1;
      // Preferir etiqueta con formato más limpio (tildes / mayúsculas y minúsculas)
      if ((hasAccent && !existing.hasAccent) || (isMixedCase && !existing.isMixedCase && !existing.hasAccent)) {
        existing.label = toPrettyLabel(clean);
        existing.hasAccent = hasAccent;
        existing.isMixedCase = isMixedCase;
      }
    }
  });
  return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, 'es'));
}

export default function Home() {
  const { vehiculos, fetchVehiculos, loading, deleteMultipleVehiculos } = useVehicleStore();
  const { user, authInitialized, isAuthorized, isActive, isSuperAdmin, isPublicPreview, can } = useAuthStore();
  const askAssistant = useAssistantStore((s) => s.ask);
  const { searchTerm, setSearchTerm, clearSearch } = useCatalogSearchStore();
  const [aiQuery, setAiQuery] = useState('');
  const AI_PLACEHOLDERS = useMemo(
    () => [
      'Camión con equipo de frío -18°C…',
      'Camión para 5.000 kg o 11 pallets…',
      'Camioneta 4x4 con CarPlay…',
      'Apto licencia Clase B bajo $25M…',
    ],
    []
  );
  const [placeholderIdx, setPlaceholderIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % AI_PLACEHOLDERS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [AI_PLACEHOLDERS.length]);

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

  // Filtros laterales estilo Marketplace Pro (claves normalizadas para evitar duplicados)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [selectedMarcas, setSelectedMarcas] = useState([]);
  const [anioMin, setAnioMin] = useState('');
  const [anioMax, setAnioMax] = useState('');
  const [selectedTipos, setSelectedTipos] = useState([]);
  const [onlyEquipoFrio, setOnlyEquipoFrio] = useState(false);
  const [precioMin, setPrecioMin] = useState('');
  const [precioMax, setPrecioMax] = useState('');
  const [filtroPago, setFiltroPago] = useState('todas');
  const [filtroEstadoVenta, setFiltroEstadoVenta] = useState('disponibles');

  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [sortOption, setSortOption] = useState('destacados'); // destacados | recientes | precio_asc | precio_desc | anio_desc

  const reporteRef = useRef(null);
  const [generandoReporte, setGenerandoReporte] = useState(false);

  useEffect(() => {
    fetchVehiculos();
  }, [fetchVehiculos]);

  const toggleInList = (setter, value) => {
    setter((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]));
  };

  // Opciones dinámicas de filtros unificadas (sin duplicados por mayúsculas, tildes o guiones)
  const { marcasDisponibles, tiposDisponibles, hasColdVehicles, minYearStock, maxYearStock } = useMemo(() => {
    const pool = isStaff ? vehiculos : vehiculos.filter((v) => !v.vendido);
    const marcasRaw = [];
    const tiposRaw = [];
    const years = [];
    let cold = false;

    pool.forEach((v) => {
      if (v.fichaTecnica?.marca) marcasRaw.push(v.fichaTecnica.marca);
      if (v.fichaTecnica?.tipoVehiculo) tiposRaw.push(v.fichaTecnica.tipoVehiculo);
      const y = Number(v.fichaTecnica?.anio);
      if (Number.isFinite(y) && y >= 1950 && y <= 2035) years.push(y);
      if (v.fichaTecnica?.tieneEquipoFrio) cold = true;
    });

    return {
      marcasDisponibles: buildUnifiedOptions(marcasRaw),
      tiposDisponibles: buildUnifiedOptions(tiposRaw),
      hasColdVehicles: cold,
      minYearStock: years.length ? Math.min(...years) : null,
      maxYearStock: years.length ? Math.max(...years) : null,
    };
  }, [vehiculos, isStaff]);

  const activeFilterCount =
    selectedMarcas.length +
    (anioMin ? 1 : 0) +
    (anioMax ? 1 : 0) +
    selectedTipos.length +
    (onlyEquipoFrio ? 1 : 0) +
    (precioMin ? 1 : 0) +
    (precioMax ? 1 : 0);

  const clearFilters = () => {
    setSelectedMarcas([]);
    setAnioMin('');
    setAnioMax('');
    setSelectedTipos([]);
    setOnlyEquipoFrio(false);
    setPrecioMin('');
    setPrecioMax('');
    clearSearch();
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
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (result.isConfirmed) {
      await deleteMultipleVehiculos(selectedIds);
      setSelectedIds([]);
      setIsSelectionMode(false);
      Swal.fire({
        title: 'Eliminados',
        text: 'Los vehículos han sido eliminados del inventario.',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false,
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
        style: { transform: 'scale(1)', transformOrigin: 'top left', margin: '0' },
      });

      if (blob) {
        await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
        Swal.fire({
          title: '¡Reporte Copiado!',
          text: 'La imagen del reporte diario está en tu portapapeles lista para pegar.',
          icon: 'success',
          timer: 3000,
          showConfirmButton: false,
        });
      }
    } catch (err) {
      console.error('Error al generar imagen', err);
      Swal.fire('Error', 'No se pudo generar la imagen.', 'error');
    } finally {
      setGenerandoReporte(false);
    }
  };

  const vehiculosHoyParaReporte = useMemo(() => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    return vehiculos.filter((v) => {
      const millis = getFechaMillis(v.fechaIngreso);
      if (!millis) return false;
      const fechaVehiculo = new Date(millis);
      fechaVehiculo.setHours(0, 0, 0, 0);
      return fechaVehiculo.getTime() === hoy.getTime();
    });
  }, [vehiculos]);

  const PortalPill = ({ name, active }) =>
    active ? (
      <div className="flex items-center gap-2 text-[#00d26a] font-bold bg-[#0b291d] border border-[#0d3b28] px-3 py-1.5 rounded-xl text-sm">
        <CheckSquare className="w-4 h-4" />
        <span>{name}</span>
      </div>
    ) : (
      <div className="flex items-center gap-2 text-gray-500 font-bold bg-[#11141a] border border-[#1f242e] px-3 py-1.5 rounded-xl text-sm">
        <X className="w-4 h-4" />
        <span>{name}</span>
      </div>
    );

  const minPriceNum = precioMin ? Number(String(precioMin).replace(/[^\d]/g, '')) : null;
  const maxPriceNum = precioMax ? Number(String(precioMax).replace(/[^\d]/g, '')) : null;
  const minYearNum = anioMin ? Number(String(anioMin).replace(/[^\d]/g, '')) : null;
  const maxYearNum = anioMax ? Number(String(anioMax).replace(/[^\d]/g, '')) : null;

  const filteredVehiculos = vehiculos.filter((v) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (isStaff && (v.patente || '').toLowerCase().includes(q)) ||
      (v.fichaTecnica?.marca || '').toLowerCase().includes(q) ||
      (v.fichaTecnica?.modelo || '').toLowerCase().includes(q) ||
      (v.fichaTecnica?.version || '').toLowerCase().includes(q) ||
      (v.fichaTecnica?.color || '').toLowerCase().includes(q) ||
      String(v.fichaTecnica?.anio || '').toLowerCase().includes(q) ||
      (v.fichaTecnica?.tipoVehiculo || '').toLowerCase().includes(q) ||
      (v.fichaTecnica?.tipoCarroceria || '').toLowerCase().includes(q) ||
      (v.comercial?.tituloPublicacion || '').toLowerCase().includes(q);

    const vMarcaKey = normalizeFilterKey(v.fichaTecnica?.marca || '');
    const vAnioNum = Number(v.fichaTecnica?.anio) || 0;
    const vTipoKey = normalizeFilterKey(v.fichaTecnica?.tipoVehiculo || '');
    const vPrecio = Number(v.comercial?.precio) || 0;

    const matchesMarca = selectedMarcas.length === 0 || selectedMarcas.includes(vMarcaKey);
    const matchesAnioMin = minYearNum === null || (vAnioNum > 0 && vAnioNum >= minYearNum);
    const matchesAnioMax = maxYearNum === null || (vAnioNum > 0 && vAnioNum <= maxYearNum);
    const matchesTipo = selectedTipos.length === 0 || selectedTipos.includes(vTipoKey);
    const matchesFrio = !onlyEquipoFrio || Boolean(v.fichaTecnica?.tieneEquipoFrio);
    const matchesMin = minPriceNum === null || (vPrecio > 0 && vPrecio >= minPriceNum);
    const matchesMax = maxPriceNum === null || (vPrecio > 0 && vPrecio <= maxPriceNum);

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

    return (
      matchesSearch &&
      matchesMarca &&
      matchesAnioMin &&
      matchesAnioMax &&
      matchesTipo &&
      matchesFrio &&
      matchesMin &&
      matchesMax &&
      matchesFiltroPago &&
      matchesEstadoVenta
    );
  });

  const sortedVehiculos = [...filteredVehiculos].sort((a, b) => {
    if (sortOption === 'destacados') {
      const diffDest = (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0);
      if (diffDest !== 0) return diffDest;
      return getFechaMillis(b.fechaIngreso) - getFechaMillis(a.fechaIngreso);
    }
    if (sortOption === 'precio_asc') {
      return (Number(a.comercial?.precio) || Infinity) - (Number(b.comercial?.precio) || Infinity);
    }
    if (sortOption === 'precio_desc') {
      return (Number(b.comercial?.precio) || 0) - (Number(a.comercial?.precio) || 0);
    }
    if (sortOption === 'anio_desc') {
      return (Number(b.fichaTecnica?.anio) || 0) - (Number(a.fichaTecnica?.anio) || 0);
    }
    return getFechaMillis(b.fechaIngreso) - getFechaMillis(a.fechaIngreso);
  });

  // Contenido reutilizable del panel de Filtros (sidebar desktop + cajón móvil)
  const renderFilterGroups = () => (
    <div className="space-y-4">
      {isStaff && (
        <div className="pb-3.5 border-b border-zinc-100 dark:border-zinc-800 space-y-2.5">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
              Estado de venta
            </label>
            <select
              value={filtroEstadoVenta}
              onChange={(e) => setFiltroEstadoVenta(e.target.value)}
              className="w-full rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-100 outline-none focus:border-[#1b3b8a] cursor-pointer"
            >
              <option value="disponibles">Disponibles</option>
              <option value="vendidos">Vendidos</option>
              <option value="todos">Todos</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
              Pago publicación
            </label>
            <select
              value={filtroPago}
              onChange={(e) => setFiltroPago(e.target.value)}
              className="w-full rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-100 outline-none focus:border-[#1b3b8a] cursor-pointer"
            >
              <option value="todas">Todas</option>
              <option value="no-pagadas">No Pagadas</option>
              <option value="pagadas">Pagadas</option>
            </select>
          </div>
        </div>
      )}

      {/* Marca (unificada sin duplicados) */}
      {marcasDisponibles.length > 0 && (
        <div>
          <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-2">Marca</p>
          <div className="grid grid-cols-1 gap-y-1.5 max-h-48 overflow-y-auto pr-1">
            {marcasDisponibles.map((opt) => {
              const checked = selectedMarcas.includes(opt.key);
              return (
                <label
                  key={opt.key}
                  className="flex items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleInList(setSelectedMarcas, opt.key)}
                      className="w-3.5 h-3.5 rounded border-zinc-300 text-[#1b3b8a] focus:ring-[#1b3b8a] cursor-pointer shrink-0"
                    />
                    <span className="truncate font-medium" title={opt.label}>{opt.label}</span>
                  </span>
                  <span className="text-[10px] font-bold text-zinc-400 tabular-nums shrink-0">{opt.count}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Año (Desde / Hasta) */}
      <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
        <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-2">Año</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={anioMin}
            onChange={(e) => setAnioMin(e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
            placeholder={minYearStock ? `Desde ${minYearStock}` : 'Desde'}
            className="w-full rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-white outline-none focus:border-[#1b3b8a] tabular-nums"
          />
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={anioMax}
            onChange={(e) => setAnioMax(e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
            placeholder={maxYearStock ? `Hasta ${maxYearStock}` : 'Hasta'}
            className="w-full rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-white outline-none focus:border-[#1b3b8a] tabular-nums"
          />
        </div>
      </div>

      {/* Tipo de Vehículo (unificado sin duplicados) */}
      {tiposDisponibles.length > 0 && (
        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
          <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-2">Tipo de Vehículo</p>
          <div className="grid grid-cols-1 gap-y-1.5">
            {tiposDisponibles.map((opt) => {
              const checked = selectedTipos.includes(opt.key);
              return (
                <label
                  key={opt.key}
                  className="flex items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleInList(setSelectedTipos, opt.key)}
                      className="w-3.5 h-3.5 rounded border-zinc-300 text-[#1b3b8a] focus:ring-[#1b3b8a] cursor-pointer shrink-0"
                    />
                    <span className="truncate font-medium" title={opt.label}>{opt.label}</span>
                  </span>
                  <span className="text-[10px] font-bold text-zinc-400 tabular-nums shrink-0">{opt.count}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Equipo de Frío */}
      {hasColdVehicles && (
        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
          <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-2">Equipo de Frío</p>
          <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-200 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={onlyEquipoFrio}
              onChange={(e) => setOnlyEquipoFrio(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-zinc-300 text-[#1b3b8a] focus:ring-[#1b3b8a] cursor-pointer shrink-0"
            />
            <Snowflake className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            <span>Con Equipo de Frío</span>
          </label>
        </div>
      )}

      {/* Rango de Precio */}
      <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
        <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-2">Precio</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            inputMode="numeric"
            value={precioMin}
            onChange={(e) => setPrecioMin(e.target.value.replace(/[^\d]/g, ''))}
            placeholder="Desde $ CLP"
            className="w-full rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-white outline-none focus:border-[#1b3b8a] tabular-nums"
          />
          <input
            type="text"
            inputMode="numeric"
            value={precioMax}
            onChange={(e) => setPrecioMax(e.target.value.replace(/[^\d]/g, ''))}
            placeholder="Hasta $ CLP"
            className="w-full rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-white outline-none focus:border-[#1b3b8a] tabular-nums"
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4 transition-colors">
      {/* 1. Banner destacado superior: COMPRAMOS TU VEHÍCULO */}
      {!isStaff && (
        <Link
          to="/compramos-tu-vehiculo"
          className="mb-5 group block rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white border border-[#b91c1c] shadow-md transition-colors overflow-hidden"
        >
          <div className="px-4 sm:px-6 py-3 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <span className="absolute inset-0 rounded-lg bg-white/40 animate-dossil-ring" />
                <BadgeDollarSign className="w-5 h-5 text-white relative z-10" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm sm:text-base font-extrabold uppercase tracking-tight leading-tight">
                    Compramos tu vehículo
                  </span>
                  <span className="bg-amber-400 text-zinc-950 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded">
                    Tasación rápida
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-red-50 leading-snug mt-0.5">
                  Envía datos, fotos y documentos en 3 pasos y recibe una oferta directa por WhatsApp.
                </p>
              </div>
            </div>

            <span className="dossil-shimmer-btn self-start sm:self-center inline-flex items-center gap-2 bg-white text-[#b91c1c] font-extrabold text-xs sm:text-sm px-4 sm:px-5 py-2.5 rounded-lg shadow-xs group-hover:bg-red-50 transition-colors whitespace-nowrap shrink-0">
              Cotizar ahora
              <ArrowRight className="w-4 h-4 animate-dossil-nudge" />
            </span>
          </div>
        </Link>
      )}

      {/* 2. Destacados compactos (2 lado a lado) */}
      <FeaturedCarousel vehiculos={vehiculosDestacados} isStaff={isStaff} canEdit={canEdit} />

      {/* 3. Barra llamativa y animada: ASISTENTE IA */}
      {!isStaff && (
        <section className="mb-5 bg-[#1b3b8a] border border-[#142c68] rounded-xl shadow-md overflow-hidden">
          <div className="h-[3px] w-full bg-[#dc2626]" />
          <div className="px-4 sm:px-5 py-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
              <div className="flex items-center gap-3 shrink-0">
                <div className="relative w-10 h-10 rounded-full bg-white text-[#1b3b8a] flex items-center justify-center shrink-0">
                  <span className="absolute inset-0 rounded-full bg-amber-300/60 animate-dossil-ring" />
                  <Sparkles className="w-5 h-5 relative z-10 animate-dossil-float text-[#dc2626]" />
                </div>
                <div className="leading-tight">
                  <div className="flex items-center gap-2">
                    <span className="text-sm sm:text-base font-extrabold text-white whitespace-nowrap">
                      Asistente IA
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-200 bg-emerald-950/50 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      En línea
                    </span>
                  </div>
                  <p className="text-xs text-blue-100 mt-0.5">
                    ¿En qué puedo ayudarte hoy? Dime qué necesitas y busco en el stock.
                  </p>
                </div>
              </div>

              <form onSubmit={handleHeroAsk} className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
                <input
                  type="text"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  maxLength={400}
                  placeholder={`Ej: ${AI_PLACEHOLDERS[placeholderIdx]}`}
                  className="flex-1 min-w-0 rounded-lg bg-white text-zinc-900 placeholder:text-zinc-400 border border-white/80 px-3.5 py-2.5 text-sm font-medium focus:ring-2 focus:ring-amber-400 outline-none"
                />
                <button
                  type="submit"
                  className="dossil-shimmer-btn inline-flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-lg transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  Preguntar a la IA
                </button>
              </form>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-semibold text-blue-200 mr-1">Prueba:</span>
              {[
                'Camión con frío -18°C',
                '5.000 kg o pallets',
                'Camioneta 4x4',
                'Apto Clase B',
                'Bajo $20 millones',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => askAssistant(prompt)}
                  className="text-[11px] font-bold bg-white/10 hover:bg-white hover:text-[#1b3b8a] text-white border border-white/20 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Buscador móvil (en desktop vive dentro del Navbar) */}
      <div className="flex md:hidden gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar marca, modelo o tipo..."
            className="w-full pl-9 pr-8 py-2.5 text-sm rounded-lg bg-white dark:bg-[#14171d] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white outline-none focus:border-[#1b3b8a]"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
              aria-label="Limpiar búsqueda"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#14171d] border border-zinc-300 dark:border-zinc-700 text-sm font-bold text-zinc-800 dark:text-zinc-100 shrink-0 cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          {activeFilterCount > 0 && (
            <span className="bg-[#dc2626] text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Cajón móvil de filtros */}
      {mobileFiltersOpen && (
        <div className="lg:hidden mb-4 bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white">Filtros</h3>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-bold text-[#dc2626] hover:underline cursor-pointer"
              >
                Limpiar
              </button>
            )}
          </div>
          {renderFilterGroups()}
        </div>
      )}

      {/* Aviso para usuarios logueados sin verificar / sin permisos */}
      {authInitialized && user && !isSuperAdmin && (!user.emailVerified || !isAuthorized || !isActive) && (
        <div className="mb-4 flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 text-amber-800 dark:text-amber-200 text-sm">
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

      {/* 3. Cuerpo principal Marketplace 2 columnas: Filtros Izquierda | Listado Derecha */}
      <div id="catalogo-principal" className="flex flex-col lg:flex-row gap-5 items-start scroll-mt-20">
        {/* Sidebar de Filtros (desktop sticky) */}
        <aside className="hidden lg:block w-64 xl:w-68 shrink-0 bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 sticky top-20 shadow-xs">
          <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white">Filtros</h3>
            {(activeFilterCount > 0 || searchTerm) && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-bold text-[#dc2626] hover:underline cursor-pointer"
              >
                Limpiar
              </button>
            )}
          </div>
          {renderFilterGroups()}
        </aside>

        {/* Columna derecha: Barra de conteo/orden + tarjetas */}
        <div className="flex-1 min-w-0 w-full space-y-3.5">
          {/* Header del listado */}
          <div className="bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-xs">
            <span className="text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-300 tabular-nums">
              <strong className="text-zinc-900 dark:text-white">{sortedVehiculos.length}</strong>{' '}
              {sortedVehiculos.length === 1 ? 'vehículo disponible' : 'vehículos disponibles'}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 hidden sm:inline">
                  Ordenar por:
                </span>
                <select
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value)}
                  className="rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-100 outline-none focus:border-[#1b3b8a] cursor-pointer"
                >
                  <option value="destacados">Destacados</option>
                  <option value="recientes">Más recientes</option>
                  <option value="precio_asc">Menor precio</option>
                  <option value="precio_desc">Mayor precio</option>
                  <option value="anio_desc">Año más nuevo</option>
                </select>
              </div>

              {canDelete && isSelectionMode ? (
                <>
                  <span className="text-xs font-bold text-zinc-500">{selectedIds.length} sel.</span>
                  <button
                    onClick={handleDeleteSelected}
                    disabled={selectedIds.length === 0 || loading}
                    className="inline-flex items-center gap-1 bg-[#dc2626] text-white px-2.5 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Eliminar
                  </button>
                  <button
                    onClick={() => {
                      setIsSelectionMode(false);
                      setSelectedIds([]);
                    }}
                    className="inline-flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  {canReporte && (
                    <button
                      onClick={generarReporteWhatsApp}
                      disabled={generandoReporte}
                      className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1.5 rounded-lg text-xs font-bold hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
                      title="Generar imagen del reporte diario para WhatsApp"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{generandoReporte ? 'Generando...' : 'Reporte'}</span>
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => setIsSelectionMode(true)}
                      className="inline-flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 rounded-lg text-xs font-bold hover:bg-zinc-200 cursor-pointer"
                      title="Seleccionar varios para eliminar"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Varios</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Listado horizontal */}
          {loading && vehiculos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 rounded-xl">
              <Loader2 className="w-9 h-9 text-[#1b3b8a] animate-spin" />
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Cargando vehículos...</p>
            </div>
          ) : sortedVehiculos.length > 0 ? (
            <div className="flex flex-col gap-3">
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
            <div className="text-center py-16 bg-white dark:bg-[#14171d] rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 px-4">
              <p className="text-zinc-600 dark:text-zinc-300 font-semibold text-sm sm:text-base mb-3">
                No se encontraron vehículos con los filtros seleccionados.
              </p>
              {(searchTerm || activeFilterCount > 0) && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 bg-[#1b3b8a] hover:bg-[#142c68] text-white px-4 py-2 rounded-lg font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Mostrar todos
                </button>
              )}
            </div>
          )}
        </div>
      </div>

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
