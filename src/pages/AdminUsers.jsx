import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  collection,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  ShieldCheck,
  UserPlus,
  Search,
  Edit3,
  Trash2,
  X,
  Check,
  Loader2,
  ArrowLeft,
  Crown,
  Users,
  UserCheck,
  UserX,
  Info,
  MessageCircle,
  Save,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { db } from '../config/firebase';
import { useAuthStore } from '../store/useAuthStore';
import {
  useSettingsStore,
  cleanWhatsAppNumber,
  buildGoogleMapsUrl,
  DEFAULT_FOOTER_DESCRIPTION,
} from '../store/useSettingsStore';
import { useCompanyStore } from '../store/useCompanyStore';
import { useVehicleStore } from '../store/useVehicleStore';
import CompanySettingsForm from '../components/CompanySettingsForm';
import {
  SUPER_ADMIN_EMAIL,
  PERMISSION_DEFS,
  ROLE_PRESETS,
  ROLE_META,
  ALL_PERMISSIONS_TRUE,
  normalizeEmail,
  isSuperAdminEmail,
  sanitizePermissions,
  detectRoleFromPermissions,
} from '../config/permissions';

const INITIAL_FORM = {
  email: '',
  displayName: '',
  notes: '',
  active: true,
  role: 'editor',
  permissions: { ...ROLE_PRESETS.editor.permissions },
};

export default function AdminUsers() {
  const { user } = useAuthStore();
  const {
    whatsappNumber: savedWaNumber,
    whatsappMessage: savedWaMessage,
    descripcionEmpresa: savedDescripcionEmpresa,
    direccion: savedDireccion,
    comuna: savedComuna,
    ciudad: savedCiudad,
    horario: savedHorario,
    googleMapsUrl: savedMapsUrl,
    telefonoContacto: savedTelefono,
    emailContacto: savedEmailContacto,
    saving: savingWa,
    saveWhatsAppSettings,
  } = useSettingsStore();
  const subscribeCompany = useCompanyStore((s) => s.subscribeCompany);
  const migrateLegacyPrivateFields = useVehicleStore((s) => s.migrateLegacyPrivateFields);
  const [migratingSecurity, setMigratingSecurity] = useState(false);

  const handleMigratePrivateFields = async () => {
    const confirm = await Swal.fire({
      title: '¿Proteger datos sensibles del stock?',
      html: '<p style="font-size:14px;">Se moverán <strong>VIN</strong>, <strong>N° Motor</strong>, <strong>Documento PDF</strong> y <strong>Estado de Pago</strong> a la subcolección privada <code>privado/datos</code> (invisible para visitantes sin sesión) y se eliminarán del documento público.</p>',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#1b3b8a',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, proteger ahora',
      cancelButtonText: 'Cancelar',
    });
    if (!confirm.isConfirmed) return;

    setMigratingSecurity(true);
    try {
      const res = await migrateLegacyPrivateFields();
      Swal.fire({
        icon: 'success',
        title: 'Datos protegidos correctamente',
        html: `<p style="font-size:14px;">Total revisados: <strong>${res.total}</strong><br/>Migrados ahora: <strong>${res.migrated}</strong><br/>Ya protegidos: <strong>${res.alreadyClean}</strong></p>`,
        confirmButtonColor: '#1b3b8a',
      });
    } catch (err) {
      Swal.fire('Error', `No se pudo completar la migración: ${err.message}`, 'error');
    } finally {
      setMigratingSecurity(false);
    }
  };

  useEffect(() => {
    const unsub = subscribeCompany();
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [subscribeCompany]);

  const [waNumber, setWaNumber] = useState('');
  const [waMessage, setWaMessage] = useState('Hola, me interesa este vehículo:');
  const [locDescripcion, setLocDescripcion] = useState(DEFAULT_FOOTER_DESCRIPTION);
  const [locDireccion, setLocDireccion] = useState('');
  const [locComuna, setLocComuna] = useState('');
  const [locCiudad, setLocCiudad] = useState('');
  const [locHorario, setLocHorario] = useState('');
  const [locMapsUrl, setLocMapsUrl] = useState('');
  const [locTelefono, setLocTelefono] = useState('');
  const [locEmail, setLocEmail] = useState('');

  useEffect(() => {
    setWaNumber(savedWaNumber || '');
  }, [savedWaNumber]);

  useEffect(() => {
    setWaMessage(savedWaMessage || 'Hola, me interesa este vehículo:');
  }, [savedWaMessage]);

  useEffect(() => {
    setLocDescripcion(savedDescripcionEmpresa ?? DEFAULT_FOOTER_DESCRIPTION);
    setLocDireccion(savedDireccion || '');
    setLocComuna(savedComuna || '');
    setLocCiudad(savedCiudad || '');
    setLocHorario(savedHorario || '');
    setLocMapsUrl(savedMapsUrl || '');
    setLocTelefono(savedTelefono || '');
    setLocEmail(savedEmailContacto || '');
  }, [savedDescripcionEmpresa, savedDireccion, savedComuna, savedCiudad, savedHorario, savedMapsUrl, savedTelefono, savedEmailContacto]);

  const handleSaveWhatsApp = async (e) => {
    e.preventDefault();
    try {
      await saveWhatsAppSettings({
        whatsappNumber: waNumber,
        whatsappMessage: waMessage,
        descripcionEmpresa: locDescripcion,
        direccion: locDireccion,
        comuna: locComuna,
        ciudad: locCiudad,
        horario: locHorario,
        googleMapsUrl: locMapsUrl,
        telefonoContacto: locTelefono,
        emailContacto: locEmail,
        updatedBy: user?.email || SUPER_ADMIN_EMAIL,
      });
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Contacto y ubicación guardados',
        showConfirmButton: false,
        timer: 2500,
      });
    } catch (err) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  const previewMapsLink = buildGoogleMapsUrl({
    direccion: locDireccion,
    comuna: locComuna,
    ciudad: locCiudad,
    googleMapsUrl: locMapsUrl,
  });

  const previewWaDigits = cleanWhatsAppNumber(waNumber);
  const previewWaLink =
    /^\d{8,15}$/.test(previewWaDigits)
      ? `https://wa.me/${previewWaDigits}?text=${encodeURIComponent(
          `${(waMessage || 'Hola, me interesa este vehículo:').trim()}\n*Ford Ranger (2025) - $39.980.000*\n${window.location.origin}/vehiculo/ejemplo`
        )}`
      : null;

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmail, setEditingEmail] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const colRef = collection(db, 'authorized_users');
    const unsubscribe = onSnapshot(
      colRef,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        list.sort((a, b) => (a.email || a.id).localeCompare(b.email || b.id));
        setUsers(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('Error al cargar usuarios autorizados:', err);
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const openCreateModal = () => {
    setEditingEmail(null);
    setForm({
      ...INITIAL_FORM,
      permissions: { ...ROLE_PRESETS.editor.permissions },
    });
    setIsModalOpen(true);
  };

  const openEditModal = (entry) => {
    const perms = sanitizePermissions(entry.permissions);
    const detected = entry.role && ROLE_META[entry.role] ? entry.role : detectRoleFromPermissions(perms);
    setEditingEmail(entry.email || entry.id);
    setForm({
      email: entry.email || entry.id,
      displayName: entry.displayName || '',
      notes: entry.notes || '',
      active: entry.active !== false,
      role: detected,
      permissions: perms,
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setIsModalOpen(false);
    setEditingEmail(null);
  };

  const applyPreset = (presetKey) => {
    const preset = ROLE_PRESETS[presetKey];
    if (!preset?.permissions) {
      setForm((prev) => ({ ...prev, role: 'custom' }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      role: presetKey,
      permissions: { ...preset.permissions },
    }));
  };

  const togglePermission = (key) => {
    setForm((prev) => {
      const nextPerms = {
        ...prev.permissions,
        [key]: !prev.permissions[key],
      };
      return {
        ...prev,
        permissions: nextPerms,
        role: detectRoleFromPermissions(nextPerms),
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const emailNormalized = normalizeEmail(editingEmail || form.email);

    if (!emailNormalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalized)) {
      Swal.fire('Correo inválido', 'Ingresa un correo electrónico válido.', 'warning');
      return;
    }

    if (isSuperAdminEmail(emailNormalized)) {
      Swal.fire(
        'Super Admin protegido',
        `${SUPER_ADMIN_EMAIL} siempre tiene todos los permisos y no requiere ser modificado.`,
        'info'
      );
      return;
    }

    setSaving(true);
    try {
      const docRef = doc(db, 'authorized_users', emailNormalized);
      const perms = sanitizePermissions(form.permissions);
      const role = detectRoleFromPermissions(perms);

      const basePayload = {
        email: emailNormalized,
        displayName: form.displayName.trim().slice(0, 120),
        notes: form.notes.trim().slice(0, 500),
        role,
        active: Boolean(form.active),
        permissions: perms,
        updatedBy: normalizeEmail(user?.email || SUPER_ADMIN_EMAIL),
        updatedAt: serverTimestamp(),
      };

      if (editingEmail) {
        await updateDoc(docRef, basePayload);
      } else {
        await setDoc(docRef, {
          ...basePayload,
          createdAt: serverTimestamp(),
        });
      }

      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: editingEmail ? 'Permisos actualizados' : 'Usuario autorizado agregado',
        showConfirmButton: false,
        timer: 2500,
      });

      setIsModalOpen(false);
      setEditingEmail(null);
    } catch (err) {
      console.error('Error al guardar usuario:', err);
      Swal.fire('Error', `No se pudo guardar: ${err.message}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (entry) => {
    const emailNormalized = normalizeEmail(entry.email || entry.id);
    if (isSuperAdminEmail(emailNormalized)) return;

    const nextActive = !(entry.active !== false);
    try {
      await updateDoc(doc(db, 'authorized_users', emailNormalized), {
        active: nextActive,
        updatedBy: normalizeEmail(user?.email || SUPER_ADMIN_EMAIL),
        updatedAt: serverTimestamp(),
      });
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: nextActive ? 'Usuario reactivado' : 'Acceso suspendido',
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (err) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  const handleDelete = async (entry) => {
    const emailNormalized = normalizeEmail(entry.email || entry.id);
    if (isSuperAdminEmail(emailNormalized)) return;

    const result = await Swal.fire({
      title: '¿Eliminar autorización?',
      text: `Se quitarán todos los permisos a ${emailNormalized}.`,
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

    if (!result.isConfirmed) return;

    try {
      await deleteDoc(doc(db, 'authorized_users', emailNormalized));
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Acceso eliminado',
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (err) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  const nonSuperUsers = users.filter((u) => !isSuperAdminEmail(u.email || u.id));
  const filteredUsers = nonSuperUsers.filter((u) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.email || u.id || '').toLowerCase().includes(q) ||
      (u.displayName || '').toLowerCase().includes(q) ||
      (u.notes || '').toLowerCase().includes(q)
    );
  });

  const activeCount = nonSuperUsers.filter((u) => u.active !== false).length;
  const pausedCount = nonSuperUsers.length - activeCount;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 transition-colors">
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Volver al stock
          </Link>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-3 tracking-tight">
            <ShieldCheck className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
            Panel de Usuarios y Permisos
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
            Administra los correos autorizados y qué acciones puede realizar cada persona dentro de la app.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-sm hover:shadow-md transition-all cursor-pointer shrink-0"
        >
          <UserPlus className="w-5 h-5" />
          Agregar Correo
        </button>
      </div>

      {/* Super Admin fixed card — plana y sobria con acento Dossil */}
      <div className="mb-6 bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 border-l-4 border-l-[#dc2626] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-[#1b3b8a] text-white flex items-center justify-center shrink-0">
            <Crown className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-gray-900 dark:text-white font-mono text-sm sm:text-base">
                {SUPER_ADMIN_EMAIL}
              </span>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${ROLE_META.superadmin.badgeClass}`}>
                Super Admin
              </span>
            </div>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 mt-0.5">
              Acceso total e irrevocable. Solo esta cuenta puede agregar, editar o eliminar correos autorizados.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PERMISSION_DEFS.map((p) => (
            <span
              key={p.key}
              className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white/80 dark:bg-gray-800/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60"
            >
              {p.label.split(' ')[0]}
            </span>
          ))}
        </div>
      </div>

      {/* Configuración de WhatsApp de Contacto */}
      <form
        onSubmit={handleSaveWhatsApp}
        className="mb-6 bg-white dark:bg-gray-800 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-5 sm:p-6 shadow-sm"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <MessageCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-gray-900 dark:text-white leading-tight">
                WhatsApp, Dirección y Google Maps
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                Información pública para que los clientes te contacten y sepan cómo llegar a la automotora.
              </p>
            </div>
          </div>
          {savedWaNumber ? (
            <span className="self-start sm:self-center text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-mono">
              +{savedWaNumber}
            </span>
          ) : (
            <span className="self-start sm:self-center text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              Sin configurar
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="wa-number"
              className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5"
            >
              Número de WhatsApp (con código de país)
            </label>
            <input
              id="wa-number"
              type="tel"
              required
              value={waNumber}
              onChange={(e) => setWaNumber(e.target.value)}
              placeholder="Ej: 56963622812"
              className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm font-mono text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
            />
            <p className="text-[11px] text-gray-400 mt-1">
              Chile: <code>569</code> + 8 dígitos (sin signos, se limpia automáticamente).
            </p>
          </div>

          <div>
            <label
              htmlFor="wa-message"
              className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5"
            >
              Mensaje inicial (opcional)
            </label>
            <input
              id="wa-message"
              type="text"
              maxLength={300}
              value={waMessage}
              onChange={(e) => setWaMessage(e.target.value)}
              placeholder="Hola, me interesa este vehículo:"
              className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div className="md:col-span-2 pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1b3b8a] dark:text-blue-400">
            <MapPin className="w-4 h-4 text-[#dc2626]" />
            <span>Datos para llegar (pie de página público)</span>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
              Texto descriptivo bajo el logo (pie de página)
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={locDescripcion}
              onChange={(e) => setLocDescripcion(e.target.value)}
              placeholder={DEFAULT_FOOTER_DESCRIPTION}
              className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-[#1b3b8a] outline-none"
            />
            <p className="text-[11px] text-gray-400 mt-1 tabular-nums">
              {locDescripcion.length}/400 caracteres
            </p>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
              Dirección
            </label>
            <input
              type="text"
              maxLength={200}
              value={locDireccion}
              onChange={(e) => setLocDireccion(e.target.value)}
              placeholder="Ej: Av. Américo Vespucio 1234"
              className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-[#1b3b8a] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
              Comuna
            </label>
            <input
              type="text"
              maxLength={100}
              value={locComuna}
              onChange={(e) => setLocComuna(e.target.value)}
              placeholder="Ej: Maipú"
              className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-[#1b3b8a] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
              Ciudad
            </label>
            <input
              type="text"
              maxLength={100}
              value={locCiudad}
              onChange={(e) => setLocCiudad(e.target.value)}
              placeholder="Ej: Santiago"
              className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-[#1b3b8a] outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
              Horario de atención
            </label>
            <input
              type="text"
              maxLength={200}
              value={locHorario}
              onChange={(e) => setLocHorario(e.target.value)}
              placeholder="Ej: Lun a Vie 9:00 - 18:30 · Sáb 10:00 - 14:00"
              className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-[#1b3b8a] outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
              Enlace directo Google Maps (opcional)
            </label>
            <input
              type="url"
              maxLength={1000}
              value={locMapsUrl}
              onChange={(e) => setLocMapsUrl(e.target.value)}
              placeholder="https://maps.app.goo.gl/... (si lo dejas vacío se genera con la dirección)"
              className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-[#1b3b8a] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
              Teléfono visible (opcional)
            </label>
            <input
              type="tel"
              maxLength={40}
              value={locTelefono}
              onChange={(e) => setLocTelefono(e.target.value)}
              placeholder="Ej: +56 9 6362 2812"
              className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-[#1b3b8a] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
              Correo público (opcional)
            </label>
            <input
              type="email"
              maxLength={160}
              value={locEmail}
              onChange={(e) => setLocEmail(e.target.value)}
              placeholder="Ej: contacto@dossil.cl"
              className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-[#1b3b8a] outline-none"
            />
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            {previewWaLink ? (
              <a
                href={previewWaLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                <ExternalLink className="w-4 h-4" />
                Probar WhatsApp
              </a>
            ) : (
              <span className="text-xs text-gray-400">
                Ingresa al menos 8 dígitos para probar WhatsApp.
              </span>
            )}
            {previewMapsLink && (
              <a
                href={previewMapsLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1b3b8a] dark:text-blue-400 hover:underline"
              >
                <MapPin className="w-4 h-4" />
                Probar Google Maps
              </a>
            )}
          </div>

          <button
            type="submit"
            disabled={savingWa}
            className="inline-flex items-center gap-2 bg-[#1b3b8a] hover:bg-[#142c68] text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
          >
            {savingWa ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Guardar Contacto y Ubicación
          </button>
        </div>
      </form>

      {/* Datos de la Empresa (Parte Vendedora) para Contratos de Compraventa PDF */}
      <div className="mb-6">
        <CompanySettingsForm />
      </div>

      {/* Seguridad y privacidad de VIN / N° Motor / Documentos */}
      <div className="mb-6 bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 border-l-4 border-l-[#1b3b8a] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#1b3b8a] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-zinc-900 dark:text-white leading-tight">
              Blindaje de VIN, N° Motor y Documentos
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
              Ejecuta esto una sola vez para mover los datos sensibles de vehículos antiguos a la colección privada (los nuevos y editados ya se guardan privados automáticamente).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleMigratePrivateFields}
          disabled={migratingSecurity}
          className="self-start sm:self-center inline-flex items-center gap-2 bg-[#1b3b8a] hover:bg-[#142c68] text-white px-4 py-2.5 rounded-lg text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer shrink-0"
        >
          {migratingSecurity ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
          {migratingSecurity ? 'Protegiendo...' : 'Proteger registros existentes'}
        </button>
      </div>

      {/* Info notice */}
      <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/40 text-blue-800 dark:text-blue-200 text-sm">
        <Info className="w-5 h-5 shrink-0 mt-0.5" />
        <p>
          Los permisos se aplican en tiempo real apenas el usuario inicia sesión con ese mismo correo. Si usa <strong>Correo y Contraseña</strong>, primero deberá confirmar el enlace de verificación enviado a su email. Con <strong>Google</strong> queda verificado al instante.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Autorizados
            </p>
            <p className="text-2xl font-black text-gray-900 dark:text-white">{nonSuperUsers.length}</p>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Activos
            </p>
            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{activeCount}</p>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
            <UserX className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Suspendidos
            </p>
            <p className="text-2xl font-black text-amber-600 dark:text-amber-400">{pausedCount}</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar por correo, nombre o nota..."
          className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none transition-colors"
        />
      </div>

      {/* Error */}
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
          Error al cargar los usuarios autorizados: {error}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 py-14 px-6 text-center">
          <Users className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
            {searchTerm ? 'Sin coincidencias' : 'Aún no hay correos agregados'}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
            {searchTerm
              ? 'Prueba buscando con otro término.'
              : 'Agrega los correos de tu equipo y define exactamente qué permisos tendrá cada uno.'}
          </p>
          {!searchTerm && (
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-bold transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" /> Agregar primer correo
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredUsers.map((entry) => {
            const emailKey = entry.email || entry.id;
            const perms = sanitizePermissions(entry.permissions);
            const active = entry.active !== false;
            const roleKey = entry.role && ROLE_META[entry.role] ? entry.role : detectRoleFromPermissions(perms);
            const roleInfo = ROLE_META[roleKey] || ROLE_META.custom;
            const enabledPerms = PERMISSION_DEFS.filter((p) => perms[p.key]);

            return (
              <div
                key={emailKey}
                className={`bg-white dark:bg-gray-800 rounded-2xl border p-5 transition-all ${
                  active
                    ? 'border-gray-200 dark:border-gray-700'
                    : 'border-amber-200 dark:border-amber-900/50 opacity-80'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap mb-1">
                      <span className="font-bold text-gray-900 dark:text-white text-base break-all">
                        {emailKey}
                      </span>
                      <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${roleInfo.badgeClass}`}>
                        {roleInfo.label}
                      </span>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                          active
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        {active ? 'Activo' : 'Suspendido'}
                      </span>
                    </div>

                    {(entry.displayName || entry.notes) && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                        {entry.displayName && <span className="font-medium text-gray-700 dark:text-gray-300">{entry.displayName}</span>}
                        {entry.displayName && entry.notes && ' · '}
                        {entry.notes}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {enabledPerms.length > 0 ? (
                        enabledPerms.map((p) => (
                          <span
                            key={p.key}
                            className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-700/70 text-gray-700 dark:text-gray-200"
                          >
                            <Check className="w-3 h-3 text-emerald-500" />
                            {p.label}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs italic text-gray-400">Sin permisos activos</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleToggleActive(entry)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100'
                          : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      {active ? 'Suspender' : 'Activar'}
                    </button>
                    <button
                      onClick={() => openEditModal(entry)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Editar
                    </button>
                    <button
                      onClick={() => handleDelete(entry)}
                      className="p-2 rounded-xl text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 hover:bg-red-100 transition-colors cursor-pointer"
                      title="Eliminar usuario"
                      aria-label="Eliminar usuario"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Agregar / Editar */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={closeModal}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {editingEmail ? 'Editar Permisos de Usuario' : 'Agregar Correo Autorizado'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Correo electrónico <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    disabled={Boolean(editingEmail)}
                    value={form.email}
                    onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="vendedor@dossil.cl"
                    className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Nombre / Alias (opcional)
                  </label>
                  <input
                    type="text"
                    value={form.displayName}
                    onChange={(e) => setForm((prev) => ({ ...prev, displayName: e.target.value }))}
                    placeholder="Ej: María Gómez"
                    className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Nota (opcional)
                  </label>
                  <input
                    type="text"
                    value={form.notes}
                    onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                    placeholder="Ej: Ventas Maipú"
                    className="w-full rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-300 dark:border-gray-600 px-4 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                  />
                </div>
              </div>

              {/* Estado activo */}
              <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700">
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white">Cuenta activa</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Si lo desactivas, se pausarán todos sus permisos sin borrar su configuración.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.active}
                  onClick={() => setForm((prev) => ({ ...prev, active: !prev.active }))}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer ${
                    form.active ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      form.active ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Role presets */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-bold text-gray-900 dark:text-white">
                    Plantilla de rol rápida
                  </label>
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${ROLE_META[form.role]?.badgeClass || ROLE_META.custom.badgeClass}`}>
                    {ROLE_META[form.role]?.label || 'Personalizado'}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {['admin', 'editor', 'publisher', 'viewer'].map((presetKey) => {
                    const preset = ROLE_PRESETS[presetKey];
                    const selected = form.role === presetKey;
                    return (
                      <button
                        key={presetKey}
                        type="button"
                        onClick={() => applyPreset(presetKey)}
                        className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 ring-1 ring-indigo-600'
                            : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                        }`}
                      >
                        <p className="text-xs font-bold text-gray-900 dark:text-white">{preset.label}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Individual permissions */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-bold text-gray-900 dark:text-white">
                    Permisos individuales
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        role: 'admin',
                        permissions: { ...ALL_PERMISSIONS_TRUE },
                      }))
                    }
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Marcar todos
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PERMISSION_DEFS.map((perm) => {
                    const checked = Boolean(form.permissions[perm.key]);
                    return (
                      <label
                        key={perm.key}
                        className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                          checked
                            ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/50 dark:bg-indigo-900/20'
                            : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePermission(perm.key)}
                          className="mt-0.5 w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-gray-300 cursor-pointer"
                        />
                        <div>
                          <p className="text-sm font-bold text-gray-900 dark:text-white leading-snug">
                            {perm.label}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug mt-0.5">
                            {perm.description}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingEmail ? 'Guardar Cambios' : 'Autorizar Correo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
