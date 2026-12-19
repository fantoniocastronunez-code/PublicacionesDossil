import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCheck2,
  Loader2,
  Printer,
  Trash2,
  TrendingUp,
  CarFront,
  Truck,
  DollarSign,
  Calendar,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useSalesStore } from '../store/useSalesStore';
import { useAuthStore } from '../store/useAuthStore';
import ChileanPlate from '../components/ChileanPlate';

const MESES_LARGO = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const MESES_CORTO = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function formatCLP(val) {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);
}

function formatFechaCorta(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
  if (!m) return isoDate || '-';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export default function SalesReport() {
  const { ventas, loading, error, subscribeVentas, eliminarVenta } = useSalesStore();
  const { can } = useAuthStore();
  const canDelete = can('delete');

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1); // 1..12, o 0 = todo el año
  const [filterTipo, setFilterTipo] = useState('todos'); // 'todos' | 'liviano' | 'pesado'

  useEffect(() => {
    const unsub = subscribeVentas();
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [subscribeVentas]);

  // Años disponibles (siempre incluye el año actual y el seleccionado)
  const availableYears = useMemo(() => {
    const years = new Set([now.getFullYear(), selectedYear]);
    ventas.forEach((v) => {
      const y = Number(String(v.mesVenta || v.fechaVenta || '').slice(0, 4));
      if (Number.isFinite(y) && y >= 2000 && y <= 2100) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ventas, selectedYear]);

  // Ventas del año seleccionado (para el gráfico de 12 meses)
  const ventasDelAnio = useMemo(() => {
    return ventas.filter((v) => String(v.mesVenta || v.fechaVenta || '').startsWith(`${selectedYear}-`));
  }, [ventas, selectedYear]);

  const monthlyStats = useMemo(() => {
    const buckets = Array.from({ length: 12 }, (_, idx) => ({
      month: idx + 1,
      label: MESES_CORTO[idx],
      count: 0,
      total: 0,
    }));

    ventasDelAnio.forEach((v) => {
      const m = Number(String(v.mesVenta || v.fechaVenta || '').slice(5, 7));
      if (m >= 1 && m <= 12) {
        buckets[m - 1].count += 1;
        buckets[m - 1].total += Number(v.precio) || 0;
      }
    });

    const maxTotal = Math.max(...buckets.map((b) => b.total), 1);
    return { buckets, maxTotal };
  }, [ventasDelAnio]);

  // Ventas filtradas por período y categoría
  const ventasFiltradas = useMemo(() => {
    const prefix =
      selectedMonth === 0
        ? `${selectedYear}-`
        : `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;

    return ventas
      .filter((v) => {
        const matchPeriod = String(v.mesVenta || v.fechaVenta || '').startsWith(prefix);
        const matchTipo = filterTipo === 'todos' || v.tipoContrato === filterTipo;
        return matchPeriod && matchTipo;
      })
      .sort((a, b) => String(b.fechaVenta || '').localeCompare(String(a.fechaVenta || '')));
  }, [ventas, selectedYear, selectedMonth, filterTipo]);

  const kpis = useMemo(() => {
    const totalMonto = ventasFiltradas.reduce((acc, v) => acc + (Number(v.precio) || 0), 0);
    const totalUnidades = ventasFiltradas.length;
    const ticketPromedio = totalUnidades > 0 ? Math.round(totalMonto / totalUnidades) : 0;
    const livianos = ventasFiltradas.filter((v) => v.tipoContrato !== 'pesado').length;
    const pesados = ventasFiltradas.filter((v) => v.tipoContrato === 'pesado').length;
    return { totalMonto, totalUnidades, ticketPromedio, livianos, pesados };
  }, [ventasFiltradas]);

  const periodoLabel =
    selectedMonth === 0 ? `Año ${selectedYear}` : `${MESES_LARGO[selectedMonth - 1]} ${selectedYear}`;

  const goPrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedYear((y) => y - 1);
      return;
    }
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (selectedMonth === 0) {
      setSelectedYear((y) => y + 1);
      return;
    }
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const handleExportExcel = async () => {
    if (ventasFiltradas.length === 0) {
      Swal.fire('Sin datos', 'No hay ventas en este período para exportar.', 'info');
      return;
    }

    const XLSX = await import('xlsx');

    const rows = ventasFiltradas.map((v) => ({
      Fecha: formatFechaCorta(v.fechaVenta),
      Patente: v.patente || '',
      Marca: v.marca || '',
      Modelo: v.modelo || '',
      Año: v.anio || '',
      Tipo: v.tipoVehiculo || '',
      Categoría: v.tipoContrato === 'pesado' ? 'Pesado' : 'Liviano',
      Comprador: v.compradorNombre || '',
      'RUT Comprador': v.compradorRut || '',
      'Forma de Pago': v.formaPago || '',
      'Monto CLP': Number(v.precio) || 0,
      Vendedor: v.vendedorEmail || '',
      Notas: v.notas || '',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 12 },
      { wch: 11 },
      { wch: 14 },
      { wch: 24 },
      { wch: 7 },
      { wch: 14 },
      { wch: 10 },
      { wch: 26 },
      { wch: 15 },
      { wch: 28 },
      { wch: 15 },
      { wch: 28 },
      { wch: 30 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Ventas');
    const slug =
      selectedMonth === 0
        ? `Informe_Ventas_${selectedYear}`
        : `Informe_Ventas_${selectedYear}_${String(selectedMonth).padStart(2, '0')}`;
    XLSX.writeFile(wb, `${slug}.xlsx`);
  };

  const handleDeleteVenta = async (venta) => {
    const canRestore = Boolean(venta.vehiculoId && venta.vehiculoId !== 'manual');
    const result = await Swal.fire({
      title: '¿Eliminar este registro de venta?',
      html: `<p style="font-size:14px;">${[venta.marca, venta.modelo, venta.patente]
        .filter(Boolean)
        .join(' · ')} — <strong>${formatCLP(venta.precio)}</strong></p>`,
      icon: 'warning',
      showDenyButton: canRestore,
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      denyButtonColor: '#1b3b8a',
      cancelButtonColor: '#6b7280',
      confirmButtonText: canRestore ? 'Eliminar y dejar Disponible' : 'Sí, eliminar',
      denyButtonText: 'Solo eliminar registro',
      cancelButtonText: 'Cancelar',
    });

    if (result.isDismissed) return;

    try {
      await eliminarVenta(venta, result.isConfirmed && canRestore);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title:
          result.isConfirmed && canRestore
            ? 'Venta eliminada y vehículo disponible nuevamente'
            : 'Registro de venta eliminado',
        showConfirmButton: false,
        timer: 2500,
      });
    } catch (err) {
      Swal.fire('Error', `No se pudo eliminar: ${err.message}`, 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
      <style>{`
        @media print {
          nav, .no-print { display: none !important; }
          body { background: #ffffff !important; color: #000000 !important; }
          #sales-report-print { padding: 0 !important; }
        }
      `}</style>

      {/* Cabecera */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <Link
            to="/"
            className="no-print inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-500 dark:text-zinc-400 hover:text-[#1b3b8a] dark:hover:text-blue-400 mb-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Volver al stock
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <TrendingUp className="w-7 h-7 text-[#1b3b8a] dark:text-blue-400" />
            Informe de Ventas Mensuales
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Resumen comercial de {periodoLabel} · {kpis.totalUnidades}{' '}
            {kpis.totalUnidades === 1 ? 'unidad vendida' : 'unidades vendidas'}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 bg-white dark:bg-[#14171d] hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 px-4 py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Imprimir
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 bg-[#1b3b8a] hover:bg-[#142c68] text-white px-4 py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" /> Exportar Excel
          </button>
        </div>
      </div>

      {/* Filtros de Período y Categoría */}
      <div className="no-print bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={goPrevMonth}
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 cursor-pointer"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-sm font-bold text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-[#1b3b8a] cursor-pointer"
          >
            <option value={0}>Todo el año</option>
            {MESES_LARGO.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-sm font-bold text-zinc-900 dark:text-white outline-none focus:ring-2 focus:ring-[#1b3b8a] cursor-pointer tabular-nums"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={goNextMonth}
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-80 text-zinc-700 dark:text-zinc-200 cursor-pointer"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-900 p-0.5 self-start md:self-auto">
          {[
            { key: 'todos', label: 'Todos' },
            { key: 'liviano', label: 'Livianos' },
            { key: 'pesado', label: 'Pesados' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilterTipo(opt.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                filterTipo === opt.key
                  ? 'bg-[#1b3b8a] text-white'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div id="sales-report-print" className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 border-l-4 border-l-[#1b3b8a] rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
              <span>Unidades Vendidas</span>
              <Calendar className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400" />
            </div>
            <p className="text-3xl font-extrabold text-zinc-900 dark:text-white tabular-nums">
              {kpis.totalUnidades}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{periodoLabel}</p>
          </div>

          <div className="bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 border-l-4 border-l-[#dc2626] rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
              <span>Total Vendido</span>
              <DollarSign className="w-4 h-4 text-[#dc2626]" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tabular-nums">
              {formatCLP(kpis.totalMonto)}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Suma de cierres del período</p>
          </div>

          <div className="bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
              <span>Ticket Promedio</span>
              <TrendingUp className="w-4 h-4 text-zinc-400" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tabular-nums">
              {formatCLP(kpis.ticketPromedio)}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Valor promedio por vehículo</p>
          </div>

          <div className="bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
              <span>Mix por Categoría</span>
              <Truck className="w-4 h-4 text-zinc-400" />
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <CarFront className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400" />
                <span className="text-xl font-extrabold text-zinc-900 dark:text-white tabular-nums">
                  {kpis.livianos}
                </span>
                <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Liv.</span>
              </div>
              <div className="h-5 w-px bg-zinc-200 dark:bg-zinc-700" />
              <div className="flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#dc2626]" />
                <span className="text-xl font-extrabold text-zinc-900 dark:text-white tabular-nums">
                  {kpis.pesados}
                </span>
                <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Pes.</span>
              </div>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
              Haz clic en un mes del gráfico para filtrar
            </p>
          </div>
        </div>

        {/* Gráfico Mensual del Año */}
        <section className="bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-extrabold text-zinc-900 dark:text-white">
                Evolución mensual {selectedYear}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Monto total cerrado por mes. Haz clic en una barra para ver ese mes.
              </p>
            </div>
            {selectedMonth !== 0 && (
              <button
                type="button"
                onClick={() => setSelectedMonth(0)}
                className="no-print text-xs font-bold text-[#1b3b8a] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Ver todo {selectedYear}
              </button>
            )}
          </div>

          <div className="grid grid-cols-12 gap-1.5 sm:gap-3 items-end h-48 pt-6 border-b border-zinc-200 dark:border-zinc-800">
            {monthlyStats.buckets.map((bucket) => {
              const isSelected = selectedMonth === bucket.month;
              const pct = bucket.total > 0 ? Math.max(8, Math.round((bucket.total / monthlyStats.maxTotal) * 100)) : 2;
              return (
                <button
                  key={bucket.month}
                  type="button"
                  onClick={() => setSelectedMonth(bucket.month)}
                  className="group flex flex-col items-center justify-end h-full cursor-pointer focus:outline-none"
                  title={`${MESES_LARGO[bucket.month - 1]} ${selectedYear}: ${formatCLP(bucket.total)} (${bucket.count} unid.)`}
                >
                  {bucket.count > 0 && (
                    <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-300 mb-1 tabular-nums">
                      {bucket.count}
                    </span>
                  )}
                  <div
                    className={`w-full rounded-t-md transition-all duration-200 ${
                      bucket.total === 0
                        ? 'bg-zinc-200 dark:bg-zinc-800'
                        : isSelected
                          ? 'bg-[#dc2626]'
                          : 'bg-[#1b3b8a] group-hover:bg-[#142c68]'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-12 gap-1.5 sm:gap-3 mt-2">
            {monthlyStats.buckets.map((bucket) => {
              const isSelected = selectedMonth === bucket.month;
              return (
                <span
                  key={bucket.month}
                  className={`text-center text-[11px] font-bold ${
                    isSelected
                      ? 'text-[#dc2626]'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {bucket.label}
                </span>
              );
            })}
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
            No se pudieron cargar las ventas: {error}
          </div>
        )}

        {/* Tabla Detallada */}
        <section className="bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-zinc-900 dark:text-white">
              Detalle de ventas — {periodoLabel}
            </h2>
            <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400 tabular-nums">
              {ventasFiltradas.length} {ventasFiltradas.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>

          {loading ? (
            <div className="flex justify-center py-14">
              <Loader2 className="w-8 h-8 text-[#1b3b8a] animate-spin" />
            </div>
          ) : ventasFiltradas.length === 0 ? (
            <div className="py-14 px-6 text-center">
              <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
                No hay ventas registradas en {periodoLabel}.
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Marca cualquier vehículo como <strong>Vendido</strong> desde el stock o regístralo al generar el contrato de compraventa.
              </p>
              <Link
                to="/"
                className="no-print mt-4 inline-flex items-center gap-2 bg-[#1b3b8a] hover:bg-[#142c68] text-white px-4 py-2 rounded-lg text-xs font-bold"
              >
                Ir al Stock
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-zinc-50 dark:bg-zinc-900/70 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                    <th className="py-3 px-4">Fecha</th>
                    <th className="py-3 px-4">Vehículo</th>
                    <th className="py-3 px-4">Patente</th>
                    <th className="py-3 px-4">Cat.</th>
                    <th className="py-3 px-4">Comprador</th>
                    <th className="py-3 px-4">Pago</th>
                    <th className="py-3 px-4 text-right">Monto</th>
                    <th className="no-print py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {ventasFiltradas.map((v) => (
                    <tr key={v.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40 transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap text-zinc-700 dark:text-zinc-300 font-semibold tabular-nums">
                        {formatFechaCorta(v.fechaVenta)}
                      </td>
                      <td className="py-3.5 px-4 min-w-[180px]">
                        <p className="font-bold text-zinc-900 dark:text-white leading-tight">
                          {[v.marca, v.modelo].filter(Boolean).join(' ') || 'Vehículo'}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {[v.anio, v.tipoVehiculo].filter(Boolean).join(' · ') || '-'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {v.patente ? <ChileanPlate patente={v.patente} size="sm" /> : <span className="text-zinc-400">-</span>}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                            v.tipoContrato === 'pesado'
                              ? 'bg-red-50 text-[#dc2626] dark:bg-red-950/40 dark:text-red-400 border border-red-200 dark:border-red-900/50'
                              : 'bg-blue-50 text-[#1b3b8a] dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-900/50'
                          }`}
                        >
                          {v.tipoContrato === 'pesado' ? 'Pesado' : 'Liviano'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 min-w-[160px]">
                        <p className="font-semibold text-zinc-800 dark:text-zinc-200 leading-tight">
                          {v.compradorNombre || '-'}
                        </p>
                        {v.compradorRut && (
                          <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400">{v.compradorRut}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-[180px]">
                        <p className="text-xs text-zinc-600 dark:text-zinc-300 line-clamp-2">
                          {v.formaPago || '-'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right font-extrabold text-zinc-900 dark:text-white tabular-nums">
                        {formatCLP(v.precio)}
                      </td>
                      <td className="no-print py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {v.vehiculoId && v.vehiculoId !== 'manual' && (
                            <>
                              <Link
                                to={`/vehiculo/${v.vehiculoId}`}
                                className="p-1.5 rounded-lg text-zinc-500 hover:text-[#1b3b8a] hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                                title="Ver ficha"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Link>
                              <Link
                                to={`/vehiculo/${v.vehiculoId}/venta`}
                                className="p-1.5 rounded-lg text-zinc-500 hover:text-[#1b3b8a] hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                                title="Abrir contrato PDF"
                              >
                                <FileCheck2 className="w-4 h-4" />
                              </Link>
                            </>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteVenta(v)}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-[#dc2626] hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                              title="Eliminar venta o restaurar vehículo"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-zinc-50 dark:bg-zinc-900/70 border-t border-zinc-200 dark:border-zinc-800 font-extrabold">
                    <td colSpan={6} className="py-3.5 px-4 text-right text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                      Total {periodoLabel}
                    </td>
                    <td className="py-3.5 px-4 text-right text-base text-[#1b3b8a] dark:text-blue-400 tabular-nums whitespace-nowrap">
                      {formatCLP(kpis.totalMonto)}
                    </td>
                    <td className="no-print py-3.5 px-4" />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>

        {/* Nota de restauración */}
        {canDelete && ventasFiltradas.length > 0 && (
          <p className="no-print text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Al eliminar un registro puedes elegir si el vehículo vuelve a aparecer como disponible en el catálogo.
          </p>
        )}
      </div>
    </div>
  );
}
