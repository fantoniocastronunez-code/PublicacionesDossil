import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useVehicleStore } from '../store/useVehicleStore';
import { useAuthStore } from '../store/useAuthStore';
import VehicleCard from '../components/VehicleCard';
import { Plus, Search, RefreshCw, CheckSquare, Trash2, X, ArrowDownUp, MessageCircle, Store, Camera, ShieldAlert } from 'lucide-react';
import Swal from 'sweetalert2';
import * as htmlToImage from 'html-to-image';
import { getFechaMillis } from '../utils/dateUtils';
import { SUPER_ADMIN_EMAIL } from '../config/permissions';

export default function Home() {
  const { vehiculos, fetchVehiculos, loading, deleteMultipleVehiculos } = useVehicleStore();
  const { user, authInitialized, isAuthorized, isActive, isSuperAdmin, can } = useAuthStore();
  const canDelete = can('delete');
  const canReporte = can('reporte');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [sortBy, setSortBy] = useState('fecha');
  const [sortOrder, setSortOrder] = useState('desc');
  const [filtroPago, setFiltroPago] = useState('todas');

  const reporteRef = useRef(null);
  const [generandoReporte, setGenerandoReporte] = useState(false);

  useEffect(() => {
    fetchVehiculos();
  }, [fetchVehiculos]);

  const handleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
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
        cancelButton: 'rounded-xl px-4 py-2 font-bold'
      }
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
        customClass: { popup: 'rounded-2xl' }
      });
    }
  };

  const generarReporteWhatsApp = async () => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const vehiculosHoy = vehiculos.filter(v => {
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
        }
      });

      if (blob) {
        await navigator.clipboard.write([
          new window.ClipboardItem({ 'image/png': blob })
        ]);
        Swal.fire({
          title: '¡Reporte Copiado!',
          text: 'La imagen del reporte diario está en tu portapapeles lista para pegar.',
          icon: 'success',
          timer: 3000,
          showConfirmButton: false,
          customClass: { popup: 'rounded-2xl' }
        });
      }
    } catch (err) {
      console.error('Error al generar imagen', err);
      Swal.fire('Error', 'No se pudo generar la imagen.', 'error');
    } finally {
      setGenerandoReporte(false);
    }
  };

  // Obtener los vehiculos de hoy para renderizarlos en el reporte oculto
  const getVehiculosHoy = () => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    return vehiculos.filter(v => {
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

  const filteredVehiculos = vehiculos.filter(v => {
    const matchesSearch =
      v.patente.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.fichaTecnica?.marca?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.fichaTecnica?.modelo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.fichaTecnica?.version?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.comercial?.tituloPublicacion?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFiltroPago =
      filtroPago === 'todas' ||
      (filtroPago === 'no-pagadas' && !v.pagoPublicacion) ||
      (filtroPago === 'pagadas' && v.pagoPublicacion);

    return matchesSearch && matchesFiltroPago;
  });

  const sortedVehiculos = [...filteredVehiculos].sort((a, b) => {
    let comparison = 0;
    if (sortBy === 'fecha') {
      const dateA = getFechaMillis(a.fechaIngreso);
      const dateB = getFechaMillis(b.fechaIngreso);
      comparison = dateA - dateB;
    } else if (sortBy === 'precio') {
      const priceA = Number(a.comercial?.precio) || 0;
      const priceB = Number(b.comercial?.precio) || 0;
      comparison = priceA - priceB;
    } else if (sortBy === 'marca') {
      const marcaA = (a.fichaTecnica?.marca || '').toLowerCase();
      const marcaB = (b.fichaTecnica?.marca || '').toLowerCase();
      comparison = marcaA.localeCompare(marcaB);
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 transition-colors">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Stock Actualizado</h1>
      </div>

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
                Estás viendo el catálogo en modo solo lectura. Tu correo <strong>{user.email}</strong> aún no tiene permisos asignados por el administrador ({SUPER_ADMIN_EMAIL}).
              </p>
            ) : (
              <p>
                Tu cuenta <strong>{user.email}</strong> se encuentra suspendida temporalmente. Contacta al administrador ({SUPER_ADMIN_EMAIL}).
              </p>
            )}
          </div>
        </div>
      )}

      <div className="mb-8">
        <div className="relative max-w-2xl mx-auto shadow-sm rounded-2xl overflow-hidden focus-within:shadow-md transition-shadow">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-6 w-6 text-gray-400 dark:text-gray-500" />
          </div>
          <input
            type="text"
            className="block w-full pl-12 pr-4 py-4 text-lg border-0 ring-1 ring-inset ring-gray-200 dark:ring-gray-700 focus:ring-2 focus:ring-inset focus:ring-indigo-600 outline-none rounded-2xl bg-white dark:bg-gray-800 dark:text-white transition-colors"
            placeholder="Revisar patente (ej. AB123CD)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="mb-8 border-b border-gray-200 dark:border-gray-800 pb-4 flex flex-col sm:flex-row justify-between sm:items-end gap-4 transition-colors">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {searchTerm ? 'Resultados de búsqueda' : 'Últimos ingresos'}
          </h2>
          <span className="text-gray-500 dark:text-gray-400 font-medium">{sortedVehiculos.length} vehículos</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">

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

          <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1 sm:mr-2">
            <div className="flex items-center px-2 text-gray-500 dark:text-gray-400">
              <ArrowDownUp className="w-4 h-4 mr-1" />
              <span className="text-sm font-medium hidden sm:inline">Ordenar:</span>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-sm font-bold text-gray-700 dark:text-gray-300 outline-none cursor-pointer py-1"
            >
              <option value="fecha" className="text-gray-900">Fecha</option>
              <option value="precio" className="text-gray-900">Precio</option>
              <option value="marca" className="text-gray-900">Marca</option>
            </select>
            <button
              onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
              className="px-2 py-1 ml-1 text-xs font-bold bg-white dark:bg-gray-700 rounded shadow-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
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
                className="flex items-center gap-1.5 bg-red-100 text-red-600 hover:bg-red-200 px-3 py-2 rounded-lg font-bold transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" /> Eliminar
              </button>
              <button
                onClick={() => { setIsSelectionMode(false); setSelectedIds([]); }}
                className="flex items-center gap-1.5 bg-gray-100 text-gray-600 hover:bg-gray-200 px-3 py-2 rounded-lg font-bold transition-colors"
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
                  className="flex items-center gap-1.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50 px-3 py-2 rounded-lg font-bold transition-colors disabled:opacity-50"
                  title="Generar reporte como imagen de los vehículos ingresados hoy"
                >
                  {generandoReporte ? <Camera className="w-4 h-4 animate-pulse" /> : <Camera className="w-4 h-4" />}
                  {generandoReporte ? 'Generando...' : 'Reporte Diario'}
                </button>
              )}
              {canDelete && (
                <button
                  onClick={() => setIsSelectionMode(true)}
                  className="flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 px-3 py-2 rounded-lg font-bold transition-colors"
                >
                  <CheckSquare className="w-4 h-4" /> Seleccionar Varios
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {sortedVehiculos.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {sortedVehiculos.map(vehiculo => (
            <VehicleCard
              key={vehiculo.id}
              vehiculo={vehiculo}
              selectable={isSelectionMode}
              isSelected={selectedIds.includes(vehiculo.id)}
              onSelect={handleSelect}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 transition-colors">
          <p className="text-gray-500 dark:text-gray-400 text-lg">No se encontraron vehículos que coincidan con la búsqueda.</p>
        </div>
      )}

      {/* OFF-SCREEN CARD PARA EXPORTACION REPORTE DIARIO */}
      <div className="fixed top-[-9999px] left-[-9999px] opacity-0 pointer-events-none">
        <div ref={reporteRef} className="w-[600px] rounded-[24px] p-6 flex flex-col justify-center" style={{ backgroundColor: '#111621' }}>
          <div className="text-center mb-6 mt-2">
            <h3 className="text-3xl text-[#ffffff] font-black tracking-tight">
              Reporte Diario
            </h3>
            <p className="text-lg text-[#e0e5eb] mt-2 font-bold capitalize">
              {new Date().toLocaleDateString('es-CL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>

          <div className="space-y-3 px-2">
            {vehiculosHoyParaReporte.map((v, index) => {
              const { marca = '', modelo = '', anio = '' } = v.fichaTecnica || {};
              const titulo = v.comercial?.tituloPublicacion || `${marca} ${modelo} ${anio}`;
              const { webNativa, mercadoLibre, autosUsados, fbMarketplace } = v.publicaciones || {};

              return (
                <div key={v.id} className="border border-[#252b36] p-4 rounded-[16px]" style={{ backgroundColor: '#181c25' }}>
                  <h4 className="text-lg font-bold text-white mb-3">{index + 1}. {titulo}</h4>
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
