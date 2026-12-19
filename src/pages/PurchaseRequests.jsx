import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  ClipboardCheck,
  Search,
  Loader2,
  ArrowLeft,
  MessageCircle,
  Phone,
  Mail,
  MapPin,
  FileText,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  X,
  Trash2,
  Calendar,
  Gauge,
  CarFront,
  Save,
  AlertTriangle,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { db } from '../config/firebase';
import { useAuthStore } from '../store/useAuthStore';
import { cleanWhatsAppNumber } from '../store/useSettingsStore';
import VehicleDamageMap from '../components/VehicleDamageMap';
import ChileanPlate from '../components/ChileanPlate';

const ESTADO_META = {
  pendiente: {
    label: 'Pendiente',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    icon: Clock,
  },
  en_revision: {
    label: 'En revisión',
    badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    icon: Eye,
  },
  aprobada: {
    label: 'Aprobada',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    icon: CheckCircle2,
  },
  rechazada: {
    label: 'Rechazada',
    badgeClass: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-red-200 dark:border-red-800',
    icon: XCircle,
  },
};

const FOTO_LABELS = [
  ['delantera', 'Delantera'],
  ['costadoPiloto', 'Costado Piloto'],
  ['costadoCopiloto', 'Costado Copiloto'],
  ['atras', 'Atrás'],
  ['interior', 'Interior'],
  ['motor', 'Motor'],
];

function getDateText(ts) {
  if (!ts) return '-';
  const d = typeof ts?.toDate === 'function' ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getDocUrl(val) {
  if (!val) return null;
  if (typeof val === 'string') return val;
  return val.url || null;
}

function getDocName(val, fallback) {
  if (!val) return fallback;
  if (typeof val === 'string') return fallback;
  return val.name || fallback;
}

function detectDamageTypeKey(item) {
  if (item?.vehiculo?.tipoKey) return item.vehiculo.tipoKey;
  const label = (item?.vehiculo?.tipoVehiculo || '').toLowerCase();
  if (label.includes('camión') || label.includes('camion')) return 'camion';
  if (label.includes('camioneta') || label.includes('pickup')) return 'camioneta';
  if (label.includes('furg') || label.includes('van')) return 'furgon';
  if (label.includes('suv')) return 'suv';
  return 'auto';
}

export default function PurchaseRequests() {
  const { isSuperAdmin, can } = useAuthStore();
  const canDelete = isSuperAdmin || can('delete');

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterEstado, setFilterEstado] = useState('todas');

  const [selected, setSelected] = useState(null);
  const [notasInternas, setNotasInternas] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [lightboxImg, setLightboxImg] = useState(null);

  useEffect(() => {
    const colRef = collection(db, 'tasaciones');
    const unsubscribe = onSnapshot(
      colRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => {
          const ta = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : 0;
          const tb = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : 0;
          return tb - ta;
        });
        setRequests(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('Error al cargar tasaciones:', err);
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const openDetail = (item) => {
    setSelected(item);
    setNotasInternas(item.notasInternas || '');
  };

  const updateEstado = async (item, nuevoEstado) => {
    try {
      await updateDoc(doc(db, 'tasaciones', item.id), {
        estado: nuevoEstado,
        updatedAt: serverTimestamp(),
      });
      if (selected?.id === item.id) {
        setSelected((prev) => (prev ? { ...prev, estado: nuevoEstado } : null));
      }
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: `Estado actualizado a ${ESTADO_META[nuevoEstado]?.label || nuevoEstado}`,
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (err) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  const saveNotas = async () => {
    if (!selected) return;
    setSavingNotes(true);
    try {
      await updateDoc(doc(db, 'tasaciones', selected.id), {
        notasInternas: notasInternas.trim().slice(0, 2000),
        updatedAt: serverTimestamp(),
      });
      setSelected((prev) => (prev ? { ...prev, notasInternas: notasInternas.trim() } : null));
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Notas internas guardadas',
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (err) {
      Swal.fire('Error', err.message, 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleDelete = async (item) => {
    const res = await Swal.fire({
      title: '¿Eliminar solicitud?',
      text: `Se eliminará la tasación de ${item.vehiculo?.marca || ''} ${item.vehiculo?.modelo || ''}.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      customClass: { popup: 'rounded-2xl' },
    });
    if (!res.isConfirmed) return;

    try {
      await deleteDoc(doc(db, 'tasaciones', item.id));
      if (selected?.id === item.id) setSelected(null);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Solicitud eliminada',
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (err) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  const buildSellerWhatsApp = (item) => {
    let digits = cleanWhatsAppNumber(item?.contacto?.telefono || '');
    if (!digits) return null;
    if (digits.length === 9 && digits.startsWith('9')) digits = `56${digits}`;
    const v = item?.vehiculo || {};
    const msg = `Hola ${item?.contacto?.nombre || ''}, te escribimos de *Dossil Automotriz* respecto a tu solicitud de venta de *${v.marca || ''} ${v.modelo || ''} ${v.anio || ''}* (Código ${item.id.slice(0, 8).toUpperCase()}).`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
  };

  const filtered = requests.filter((r) => {
    const matchesEstado = filterEstado === 'todas' || r.estado === filterEstado;
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      (r.vehiculo?.marca || '').toLowerCase().includes(q) ||
      (r.vehiculo?.modelo || '').toLowerCase().includes(q) ||
      (r.vehiculo?.patente || '').toLowerCase().includes(q) ||
      (r.contacto?.nombre || '').toLowerCase().includes(q) ||
      (r.contacto?.telefono || '').toLowerCase().includes(q);
    return matchesEstado && matchesQ;
  });

  const countEstado = (st) => requests.filter((r) => r.estado === st).length;

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-6">
      <div className="mb-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Volver al stock
        </Link>
        <h1 className="text-3xl font-black text-gray-900 dark:text-white flex items-center gap-3 tracking-tight">
          <ClipboardCheck className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
          Solicitudes de Compra (Tasaciones)
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
          Revisa los vehículos enviados desde &ldquo;Compramos tu Vehículo&rdquo;, evalúa daños/fotos/documentos y contacta al vendedor.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
          <p className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Total</p>
          <p className="text-2xl font-black text-gray-900 dark:text-white mt-1">{requests.length}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-amber-200 dark:border-amber-800/50 p-4">
          <p className="text-xs font-bold uppercase text-amber-600 dark:text-amber-400">Pendientes</p>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{countEstado('pendiente')}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-blue-200 dark:border-blue-800/50 p-4">
          <p className="text-xs font-bold uppercase text-blue-600 dark:text-blue-400">En revisión</p>
          <p className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">{countEstado('en_revision')}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-emerald-200 dark:border-emerald-800/50 p-4">
          <p className="text-xs font-bold uppercase text-emerald-600 dark:text-emerald-400">Aprobadas</p>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{countEstado('aprobada')}</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por marca, modelo, patente, nombre o teléfono..."
            className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
          />
        </div>
        <select
          value={filterEstado}
          onChange={(e) => setFilterEstado(e.target.value)}
          className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-4 py-2.5 text-sm font-bold text-gray-700 dark:text-gray-200 outline-none cursor-pointer"
        >
          <option value="todas">Todos los estados</option>
          <option value="pendiente">Pendientes</option>
          <option value="en_revision">En revisión</option>
          <option value="aprobada">Aprobadas</option>
          <option value="rechazada">Rechazadas</option>
        </select>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
          Error al cargar solicitudes: {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 py-16 text-center px-4">
          <ClipboardCheck className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <p className="text-lg font-bold text-gray-900 dark:text-white">No hay solicitudes para mostrar</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Las nuevas solicitudes enviadas desde el botón &ldquo;Compramos tu Vehículo&rdquo; aparecerán aquí en tiempo real.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map((item) => {
            const meta = ESTADO_META[item.estado] || ESTADO_META.pendiente;
            const StatusIcon = meta.icon;
            const thumb = item.fotos?.delantera || item.fotos?.detalles?.[0] || null;
            const docsCount = (getDocUrl(item.documentos?.anotaciones) ? 1 : 0) + (getDocUrl(item.documentos?.autofact) ? 1 : 0);
            const danosCount = Array.isArray(item.danos) ? item.danos.length : 0;
            const waUrl = buildSellerWhatsApp(item);

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row"
              >
                <button
                  type="button"
                  onClick={() => openDetail(item)}
                  className="w-full md:w-64 shrink-0 aspect-[4/3] md:aspect-auto bg-gray-100 dark:bg-gray-900 overflow-hidden cursor-pointer block"
                >
                  {thumb ? (
                    <img src={thumb} alt={item.vehiculo?.modelo || 'Vehículo'} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <div className="w-full h-full min-h-[160px] flex items-center justify-center text-gray-400">
                      <CarFront className="w-10 h-10" />
                    </div>
                  )}
                </button>

                <div className="flex-1 p-5 flex flex-col justify-between min-w-0">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-lg sm:text-xl font-black uppercase text-gray-900 dark:text-white">
                            {item.vehiculo?.marca} {item.vehiculo?.modelo}
                          </span>
                          <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}>
                            <StatusIcon className="w-3.5 h-3.5" />
                            {meta.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          Recibida: {getDateText(item.createdAt)} · Código{' '}
                          <span className="font-mono font-bold">{item.id.slice(0, 8).toUpperCase()}</span>
                        </p>
                      </div>
                      {item.vehiculo?.patente && <ChileanPlate patente={item.vehiculo.patente} size="sm" />}
                    </div>

                    <div className="flex flex-wrap gap-2 mt-3 text-xs font-semibold">
                      <span className="inline-flex items-center gap-1 bg-gray-100 dark:bg-gray-700/70 text-gray-700 dark:text-gray-200 px-2.5 py-1 rounded-lg">
                        <Calendar className="w-3.5 h-3.5" /> {item.vehiculo?.anio}
                      </span>
                      <span className="inline-flex items-center gap-1 bg-gray-100 dark:bg-gray-700/70 text-gray-700 dark:text-gray-200 px-2.5 py-1 rounded-lg">
                        <Gauge className="w-3.5 h-3.5" /> {Number(item.vehiculo?.kilometraje || 0).toLocaleString('es-CL')} km
                      </span>
                      <span className="inline-flex items-center gap-1 bg-gray-100 dark:bg-gray-700/70 text-gray-700 dark:text-gray-200 px-2.5 py-1 rounded-lg">
                        <CarFront className="w-3.5 h-3.5" /> {item.vehiculo?.tipoVehiculo} · {item.vehiculo?.tipoCarroceria}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${
                          item.sinDanos || danosCount === 0
                            ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {item.sinDanos ? 'Sin daños' : `${danosCount} marca(s)`}
                      </span>
                      <span className="inline-flex items-center gap-1 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 px-2.5 py-1 rounded-lg">
                        <FileText className="w-3.5 h-3.5" /> {docsCount}/2 docs
                      </span>
                    </div>

                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-3">
                      <strong>Vendedor:</strong> {item.contacto?.nombre} ·{' '}
                      <span className="font-mono">{item.contacto?.telefono}</span>
                      {item.vehiculo?.precioEsperado && (
                        <>
                          {' '}· <strong>Espera:</strong>{' '}
                          <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                            {new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(item.vehiculo.precioEsperado)}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          WhatsApp
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openDetail(item)}
                        className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                        Revisar todo
                      </button>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-2 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer"
                        title="Eliminar solicitud"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal detalle completo */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl border border-gray-200 dark:border-gray-700 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header modal */}
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white truncate">
                  {selected.vehiculo?.marca} {selected.vehiculo?.modelo} {selected.vehiculo?.anio}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {selected.vehiculo?.tipoVehiculo} · {selected.vehiculo?.tipoCarroceria} · Código{' '}
                  <span className="font-mono font-bold">{selected.id.slice(0, 8).toUpperCase()}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 sm:p-6 space-y-6">
              {/* Barra de acciones de estado */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase text-gray-500 mr-1">Estado:</span>
                  {['pendiente', 'en_revision', 'aprobada', 'rechazada'].map((st) => {
                    const m = ESTADO_META[st];
                    const active = selected.estado === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => updateEstado(selected, st)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          active
                            ? `${m.badgeClass} ring-2 ring-offset-1 ring-indigo-500/40`
                            : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100'
                        }`}
                      >
                        {st === 'aprobada' ? '✓ Aprobar compra' : m.label}
                      </button>
                    );
                  })}
                </div>

                {buildSellerWhatsApp(selected) && (
                  <a
                    href={buildSellerWhatsApp(selected)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Contactar vendedor
                  </a>
                )}
              </div>

              {/* Datos contacto + vehículo */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-gray-200 dark:border-gray-700 space-y-2 text-sm">
                  <h3 className="font-extrabold text-gray-900 dark:text-white mb-2">Datos del vehículo</h3>
                  <p><strong>Marca / Modelo:</strong> {selected.vehiculo?.marca} {selected.vehiculo?.modelo}</p>
                  {selected.vehiculo?.version && <p><strong>Versión:</strong> {selected.vehiculo.version}</p>}
                  <p><strong>Año / Km:</strong> {selected.vehiculo?.anio} · {Number(selected.vehiculo?.kilometraje || 0).toLocaleString('es-CL')} km</p>
                  <p><strong>Tipo / Carrocería:</strong> {selected.vehiculo?.tipoVehiculo} · {selected.vehiculo?.tipoCarroceria}</p>
                  {selected.vehiculo?.patente && (
                    <div className="pt-1">
                      <ChileanPlate patente={selected.vehiculo.patente} size="sm" />
                    </div>
                  )}
                  {selected.vehiculo?.precioEsperado && (
                    <p>
                      <strong>Precio esperado:</strong>{' '}
                      <span className="font-black text-indigo-600 dark:text-indigo-400">
                        {new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(selected.vehiculo.precioEsperado)}
                      </span>
                    </p>
                  )}
                  {selected.vehiculo?.observaciones && (
                    <p className="text-gray-600 dark:text-gray-300 pt-1 border-t border-gray-100 dark:border-gray-700">
                      <strong>Observaciones:</strong> {selected.vehiculo.observaciones}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-2xl border border-gray-200 dark:border-gray-700 space-y-2.5 text-sm">
                  <h3 className="font-extrabold text-gray-900 dark:text-white mb-2">Datos de contacto</h3>
                  <p className="font-bold text-base text-gray-900 dark:text-white">{selected.contacto?.nombre}</p>
                  <a href={`tel:${selected.contacto?.telefono}`} className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 hover:underline font-mono">
                    <Phone className="w-4 h-4" /> {selected.contacto?.telefono}
                  </a>
                  {selected.contacto?.email && (
                    <a href={`mailto:${selected.contacto.email}`} className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:underline break-all">
                      <Mail className="w-4 h-4 shrink-0" /> {selected.contacto.email}
                    </a>
                  )}
                  {selected.contacto?.comuna && (
                    <p className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                      <MapPin className="w-4 h-4 shrink-0" /> {selected.contacto.comuna}
                    </p>
                  )}

                  {/* Documentos */}
                  <div className="pt-3 border-t border-gray-100 dark:border-gray-700 flex flex-wrap gap-2">
                    {getDocUrl(selected.documentos?.anotaciones) ? (
                      <a
                        href={getDocUrl(selected.documentos.anotaciones)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-indigo-100"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {getDocName(selected.documentos.anotaciones, 'Cert. Anotaciones')}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-xs text-gray-400 italic">Sin cert. anotaciones</span>
                    )}
                    {getDocUrl(selected.documentos?.autofact) ? (
                      <a
                        href={getDocUrl(selected.documentos.autofact)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-emerald-100"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {getDocName(selected.documentos.autofact, 'Autofact')}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-xs text-gray-400 italic">Sin Autofact</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Mapa de daños */}
              <div>
                <h3 className="font-extrabold text-gray-900 dark:text-white mb-3">
                  Inspección visual de rayas y abolladuras
                </h3>
                <VehicleDamageMap
                  vehicleType={detectDamageTypeKey(selected)}
                  danos={Array.isArray(selected.danos) ? selected.danos : []}
                  sinDanos={Boolean(selected.sinDanos)}
                  readOnly
                />
              </div>

              {/* Galería ordenada */}
              <div>
                <h3 className="font-extrabold text-gray-900 dark:text-white mb-3">
                  Fotografías enviadas
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {FOTO_LABELS.map(([key, label]) => {
                    const url = selected.fotos?.[key];
                    return (
                      <div key={key} className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-900">
                        <div className="px-2.5 py-1 text-[11px] font-bold text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
                          {label}
                        </div>
                        {url ? (
                          <button
                            type="button"
                            onClick={() => setLightboxImg(url)}
                            className="aspect-[4/3] w-full block cursor-zoom-in"
                          >
                            <img src={url} alt={label} className="w-full h-full object-cover" />
                          </button>
                        ) : (
                          <div className="aspect-[4/3] flex items-center justify-center text-xs text-gray-400">
                            No enviada
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {Array.isArray(selected.fotos?.detalles) && selected.fotos.detalles.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs font-bold uppercase text-gray-500 mb-2">
                      Detalles adicionales ({selected.fotos.detalles.length})
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {selected.fotos.detalles.map((url, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setLightboxImg(url)}
                          className="aspect-square rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 cursor-zoom-in"
                        >
                          <img src={url} alt={`Detalle ${idx + 1}`} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Notas internas */}
              <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/40">
                <label className="block text-sm font-bold text-gray-900 dark:text-white mb-2">
                  Notas internas del equipo (solo visible para Admin / Vendedores)
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={notasInternas}
                  onChange={(e) => setNotasInternas(e.target.value)}
                  placeholder="Ej: Tasado en $14.000.000, pendiente revisión mecánica..."
                  className="w-full rounded-xl bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                />
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    disabled={savingNotes}
                    onClick={saveNotas}
                    className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {savingNotes ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Guardar nota
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox foto */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4"
          onClick={() => setLightboxImg(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            className="absolute top-4 right-4 bg-white/15 hover:bg-white/25 text-white p-2.5 rounded-full cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImg}
            alt="Vista ampliada"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[90vh] object-contain rounded-lg"
          />
        </div>
      )}
    </div>
  );
}
