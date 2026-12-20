import { useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { v4 as uuidv4 } from 'uuid';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  UploadCloud,
  Camera,
  Trash2,
  Loader2,
  User,
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  AlertCircle,
  Plus,
  Wrench,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { db, storage } from '../config/firebase';
import { MARCAS_MODELOS } from '../data/catalog';
import { useSettingsStore, cleanWhatsAppNumber } from '../store/useSettingsStore';
import VehicleDamageMap, { VEHICLE_BODY_TYPES } from '../components/VehicleDamageMap';
import VehicleTypeSilhouette from '../components/VehicleTypeSilhouette';
import { compressImageFile } from '../utils/imageCompress';

const FOTO_SLOTS = [
  { key: 'delantera', label: 'Delantera', hint: 'Frente completo del vehículo' },
  { key: 'costadoPiloto', label: 'Costado Piloto', hint: 'Lateral izquierdo completo' },
  { key: 'costadoCopiloto', label: 'Costado Copiloto', hint: 'Lateral derecho completo' },
  { key: 'atras', label: 'Atrás', hint: 'Parte trasera completa' },
  { key: 'interior', label: 'Interior', hint: 'Tablero, asientos y cabina' },
  { key: 'motor', label: 'Motor', hint: 'Compartimento del motor' },
];

const STEPS = [
  { num: 1, label: 'Vehículo' },
  { num: 2, label: 'Estado' },
  { num: 3, label: 'Documentos' },
  { num: 4, label: 'Fotos' },
  { num: 5, label: 'Contacto' },
];

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export default function SellVehicle() {
  const whatsappNumber = useSettingsStore((s) => s.whatsappNumber);
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState(null);
  const [uploadStatus, setUploadStatus] = useState('');

  const [vehiculo, setVehiculo] = useState({
    marca: '',
    modelo: '',
    version: '',
    anio: '',
    kilometraje: '',
    patente: '',
    tipoKey: 'auto',
    tipoCarroceria: VEHICLE_BODY_TYPES.auto.carrocerias[0],
    precioEsperado: '',
    observaciones: '',
  });

  const [sinDanos, setSinDanos] = useState(false);
  const [danos, setDanos] = useState([]);

  // Documentos { file, name, size }
  const [docAnotaciones, setDocAnotaciones] = useState(null);
  const [docAutofact, setDocAutofact] = useState(null);

  // Fotos guiadas { file, preview }
  const [fotosSingle, setFotosSingle] = useState({
    delantera: null,
    costadoPiloto: null,
    costadoCopiloto: null,
    atras: null,
    interior: null,
    motor: null,
  });
  const [fotosDetalles, setFotosDetalles] = useState([]); // [{ id, file, preview }]

  const [contacto, setContacto] = useState({
    nombre: '',
    telefono: '',
    email: '',
    comuna: '',
  });

  const selectTipoVehiculo = (tipoKey) => {
    const info = VEHICLE_BODY_TYPES[tipoKey] || VEHICLE_BODY_TYPES.auto;
    setVehiculo((prev) => ({
      ...prev,
      tipoKey,
      tipoCarroceria: info.carrocerias[0],
    }));
  };

  const handleDocPick = (setter) => (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      Swal.fire('Archivo muy grande', 'El archivo no puede superar los 10 MB.', 'warning');
      return;
    }
    setter({ file, name: file.name, size: file.size });
  };

  const handleSingleFotoPick = (slotKey) => (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      Swal.fire('Formato inválido', 'Selecciona una imagen válida (JPG, PNG, WEBP).', 'warning');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      Swal.fire('Imagen muy grande', 'Cada foto no puede superar los 10 MB.', 'warning');
      return;
    }
    setFotosSingle((prev) => {
      if (prev[slotKey]?.preview) URL.revokeObjectURL(prev[slotKey].preview);
      return {
        ...prev,
        [slotKey]: { file, preview: URL.createObjectURL(file) },
      };
    });
  };

  const removeSingleFoto = (slotKey) => {
    setFotosSingle((prev) => {
      if (prev[slotKey]?.preview) URL.revokeObjectURL(prev[slotKey].preview);
      return { ...prev, [slotKey]: null };
    });
  };

  const handleDetallesPick = (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (files.length === 0) return;

    const valid = files.filter((f) => f.size <= MAX_FILE_BYTES);
    if (valid.length < files.length) {
      Swal.fire('Aviso', 'Algunas imágenes superaban los 10 MB y fueron omitidas.', 'info');
    }

    setFotosDetalles((prev) => {
      const remaining = Math.max(0, 15 - prev.length);
      const next = valid.slice(0, remaining).map((file) => ({
        id: `det_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        file,
        preview: URL.createObjectURL(file),
      }));
      return [...prev, ...next];
    });
  };

  const removeDetalleFoto = (id) => {
    setFotosDetalles((prev) => {
      const found = prev.find((p) => p.id === id);
      if (found?.preview) URL.revokeObjectURL(found.preview);
      return prev.filter((p) => p.id !== id);
    });
  };

  const validateStep1 = () => {
    if (!vehiculo.marca.trim() || !vehiculo.modelo.trim() || !vehiculo.anio.trim() || !vehiculo.kilometraje.trim()) {
      Swal.fire('Faltan datos', 'Completa marca, modelo, año y kilometraje para continuar.', 'warning');
      return false;
    }
    return true;
  };

  const nextStep = () => {
    if (step === 1 && !validateStep1()) return;
    setStep((prev) => Math.min(5, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const prevStep = () => {
    setStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const uploadFile = async (folderId, prefix, file) => {
    const processed = file?.type?.startsWith('image/') ? await compressImageFile(file) : file;
    const safeName = (processed.name || 'archivo').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
    const storageRef = ref(storage, `tasaciones/${folderId}/${prefix}_${uuidv4().slice(0, 8)}_${safeName}`);
    await uploadBytes(storageRef, processed, { contentType: processed.type || undefined });
    return getDownloadURL(storageRef);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!contacto.nombre.trim() || !contacto.telefono.trim()) {
      Swal.fire('Faltan datos de contacto', 'Ingresa tu nombre y número de teléfono o WhatsApp.', 'warning');
      return;
    }

    setSubmitting(true);
    const folderId = uuidv4();
    try {
      // 1. Subir documentos
      const documentosPayload = { anotaciones: null, autofact: null };
      if (docAnotaciones?.file) {
        setUploadStatus('Subiendo Certificado de Anotaciones...');
        const url = await uploadFile(folderId, 'anotaciones', docAnotaciones.file);
        documentosPayload.anotaciones = { name: docAnotaciones.name, url };
      }
      if (docAutofact?.file) {
        setUploadStatus('Subiendo Certificado Autofact...');
        const url = await uploadFile(folderId, 'autofact', docAutofact.file);
        documentosPayload.autofact = { name: docAutofact.name, url };
      }

      // 2. Subir fotos en orden
      const fotosPayload = {
        delantera: null,
        costadoPiloto: null,
        costadoCopiloto: null,
        atras: null,
        interior: null,
        motor: null,
        detalles: [],
      };

      for (const slot of FOTO_SLOTS) {
        const item = fotosSingle[slot.key];
        if (item?.file) {
          setUploadStatus(`Subiendo foto: ${slot.label}...`);
          fotosPayload[slot.key] = await uploadFile(folderId, slot.key, item.file);
        }
      }

      if (fotosDetalles.length > 0) {
        setUploadStatus(`Subiendo ${fotosDetalles.length} foto(s) de detalles...`);
        for (let i = 0; i < fotosDetalles.length; i++) {
          const url = await uploadFile(folderId, `detalle_${i + 1}`, fotosDetalles[i].file);
          fotosPayload.detalles.push(url);
        }
      }

      // 3. Guardar solicitud en Firestore
      setUploadStatus('Enviando solicitud...');
      const tipoInfo = VEHICLE_BODY_TYPES[vehiculo.tipoKey] || VEHICLE_BODY_TYPES.auto;
      const payload = {
        vehiculo: {
          marca: vehiculo.marca.trim().slice(0, 100),
          modelo: vehiculo.modelo.trim().slice(0, 100),
          version: vehiculo.version.trim().slice(0, 120),
          anio: String(vehiculo.anio).trim().slice(0, 20),
          kilometraje: String(vehiculo.kilometraje).trim().slice(0, 30),
          patente: vehiculo.patente.trim().toUpperCase().slice(0, 30),
          tipoVehiculo: tipoInfo.label.slice(0, 80),
          tipoCarroceria: vehiculo.tipoCarroceria.trim().slice(0, 80),
          precioEsperado: String(vehiculo.precioEsperado || '').replace(/[^0-9]/g, '').slice(0, 30),
          observaciones: vehiculo.observaciones.trim().slice(0, 2000),
        },
        sinDanos: Boolean(sinDanos),
        danos: danos.slice(0, 50).map((d) => ({
          id: String(d.id || ''),
          tipo: d.tipo === 'abolladura' ? 'abolladura' : 'raya',
          x: Number(d.x) || 0,
          y: Number(d.y) || 0,
          nota: String(d.nota || '').trim().slice(0, 120),
        })),
        documentos: documentosPayload,
        fotos: fotosPayload,
        contacto: {
          nombre: contacto.nombre.trim().slice(0, 120),
          telefono: contacto.telefono.trim().slice(0, 30),
          email: contacto.email.trim().toLowerCase().slice(0, 254),
          comuna: contacto.comuna.trim().slice(0, 100),
        },
        estado: 'pendiente',
        notasInternas: '',
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'tasaciones'), payload);
      setSubmittedId(docRef.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Error al enviar solicitud de compra:', err);
      const isStorageError = String(err?.code || '').startsWith('storage/');
      Swal.fire(
        'No se pudo enviar',
        isStorageError
          ? 'Hubo un problema al subir los archivos o fotos. Verifica tu conexión o intenta nuevamente.'
          : err.message || 'Ocurrió un error al enviar tu solicitud.',
        'error'
      );
    } finally {
      setSubmitting(false);
      setUploadStatus('');
    }
  };

  if (submittedId) {
    const waDigits = cleanWhatsAppNumber(whatsappNumber);
    const waNotifyUrl = waDigits
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
          `Hola Dossil Automotriz, acabo de enviar una solicitud para vender mi vehículo:\n*${vehiculo.marca} ${vehiculo.modelo} (${vehiculo.anio})*\nCódigo: ${submittedId.slice(0, 8).toUpperCase()}\nMi nombre: ${contacto.nombre}`
        )}`
      : null;

    return (
      <div className="max-w-2xl mx-auto py-12 px-4">
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-lg border border-gray-200 dark:border-gray-700 p-8 sm:p-10 text-center">
          <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-3xl font-black text-gray-900 dark:text-white mb-2">
            ¡Solicitud Recibida!
          </h1>
          <p className="text-gray-600 dark:text-gray-300 text-sm sm:text-base mb-6">
            Nuestro equipo de compras revisará los datos, fotos y documentos de tu{' '}
            <strong>
              {vehiculo.marca} {vehiculo.modelo} {vehiculo.anio}
            </strong>{' '}
            y se pondrá en contacto contigo a la brevedad.
          </p>

          <div className="inline-block bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl px-6 py-3 mb-8">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Código de solicitud
            </p>
            <p className="text-xl font-mono font-black text-indigo-600 dark:text-indigo-400">
              {submittedId.slice(0, 8).toUpperCase()}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            {waNotifyUrl && (
              <a
                href={waNotifyUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-bold shadow-sm transition-colors"
              >
                <MessageCircle className="w-5 h-5" />
                Avisar por WhatsApp
              </a>
            )}
            <Link
              to="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-bold shadow-sm transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              Volver al catálogo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const fotosSubidasCount =
    FOTO_SLOTS.filter((s) => fotosSingle[s.key]).length + fotosDetalles.length;
  const currentBodyType = VEHICLE_BODY_TYPES[vehiculo.tipoKey] || VEHICLE_BODY_TYPES.auto;

  return (
    <div className="max-w-4xl mx-auto px-2 sm:px-4 py-4 sm:py-8 transition-colors">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Volver al catálogo
      </Link>

      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800 mb-2">
          Compramos tu Vehículo
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-white tracking-tight">
          Véndenos tu vehículo
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm sm:text-base">
          Completa el formulario con las fotos, documentos y detalles estéticos para recibir una evaluación rápida.
        </p>
      </div>

      {/* Stepper */}
      <div className="flex items-center justify-between mb-6 overflow-x-auto pb-2 gap-1">
        {STEPS.map((s, idx) => {
          const active = step === s.num;
          const done = step > s.num;
          return (
            <div key={s.num} className="flex items-center flex-1 min-w-[64px]">
              <button
                type="button"
                onClick={() => {
                  if (s.num < step || (s.num === 2 && validateStep1())) setStep(s.num);
                }}
                className="flex flex-col items-center gap-1 cursor-pointer mx-auto"
              >
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${
                    done
                      ? 'bg-emerald-500 text-white'
                      : active
                        ? 'bg-indigo-600 text-white ring-4 ring-indigo-600/20'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {done ? <CheckCircle2 className="w-5 h-5" /> : s.num}
                </div>
                <span
                  className={`text-[11px] font-bold whitespace-nowrap ${
                    active ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {s.label}
                </span>
              </button>
              {idx < STEPS.length - 1 && (
                <div className={`h-1 flex-1 mx-1 rounded-full ${step > s.num ? 'bg-emerald-500' : 'bg-gray-200 dark:bg-gray-700'}`} />
              )}
            </div>
          );
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden"
      >
        {/* PASO 1: Datos del vehículo */}
        {step === 1 && (
          <div className="p-5 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900 dark:text-white mb-1">
                1. Datos del vehículo
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                El tipo de vehículo definirá el plano superior en el siguiente paso.
              </p>
            </div>

            {/* Selector visual de tipo de vehículo */}
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
                Tipo de vehículo <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                {Object.values(VEHICLE_BODY_TYPES).map((t) => {
                  const selected = vehiculo.tipoKey === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => selectTipoVehiculo(t.key)}
                      className={`px-3 py-3.5 rounded-xl border-2 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 ${
                        selected
                          ? 'border-[#1b3b8a] bg-[#1b3b8a]/8 dark:bg-[#1b3b8a]/25 text-[#1b3b8a] dark:text-blue-200 shadow-xs'
                          : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-500'
                      }`}
                    >
                      <VehicleTypeSilhouette type={t.key} className="w-16 h-8" />
                      <span className="text-xs font-extrabold">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Tipo de carrocería <span className="text-red-500">*</span>
                </label>
                <select
                  value={vehiculo.tipoCarroceria}
                  onChange={(e) => setVehiculo((p) => ({ ...p, tipoCarroceria: e.target.value }))}
                  className="w-full rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                >
                  {currentBodyType.carrocerias.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="Otro">Otro</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Patente (opcional)
                </label>
                <input
                  type="text"
                  maxLength={12}
                  value={vehiculo.patente}
                  onChange={(e) => setVehiculo((p) => ({ ...p, patente: e.target.value.toUpperCase() }))}
                  placeholder="EJ: AB1234"
                  className="w-full rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 px-3.5 py-2.5 text-sm font-mono text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Marca <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  list="sell-marcas"
                  required
                  value={vehiculo.marca}
                  onChange={(e) => setVehiculo((p) => ({ ...p, marca: e.target.value }))}
                  placeholder="Toyota, Ford, Chevrolet..."
                  className="w-full rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                />
                <datalist id="sell-marcas">
                  {Object.keys(MARCAS_MODELOS).map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Modelo <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  list="sell-modelos"
                  required
                  value={vehiculo.modelo}
                  onChange={(e) => setVehiculo((p) => ({ ...p, modelo: e.target.value }))}
                  placeholder="Ranger, Hilux, NQR..."
                  className="w-full rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                />
                <datalist id="sell-modelos">
                  {(MARCAS_MODELOS[vehiculo.marca] || []).map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Versión (opcional)
                </label>
                <input
                  type="text"
                  value={vehiculo.version}
                  onChange={(e) => setVehiculo((p) => ({ ...p, version: e.target.value }))}
                  placeholder="Ej: 3.0 V6 Limited AT"
                  className="w-full rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Año <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1980"
                    max="2027"
                    required
                    value={vehiculo.anio}
                    onChange={(e) => setVehiculo((p) => ({ ...p, anio: e.target.value }))}
                    placeholder="2022"
                    className="w-full rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Kilometraje <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={vehiculo.kilometraje}
                    onChange={(e) => setVehiculo((p) => ({ ...p, kilometraje: e.target.value }))}
                    placeholder="65000"
                    className="w-full rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Precio esperado ($) (opcional)
                </label>
                <input
                  type="number"
                  min="0"
                  value={vehiculo.precioEsperado}
                  onChange={(e) => setVehiculo((p) => ({ ...p, precioEsperado: e.target.value }))}
                  placeholder="Ej: 15000000"
                  className="w-full rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Observaciones adicionales (opcional)
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={vehiculo.observaciones}
                  onChange={(e) => setVehiculo((p) => ({ ...p, observaciones: e.target.value }))}
                  placeholder="Ej: Único dueño, mantenciones en concesionario, neumáticos nuevos..."
                  className="w-full rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none resize-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* PASO 2: Vista superior interactiva */}
        {step === 2 && (
          <div className="p-5 sm:p-8 space-y-5">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                <Wrench className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                2. Estado estético (vista superior)
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Marca sobre la vista superior de tu <strong>{currentBodyType.label}</strong> si presenta rayas o abolladuras.
              </p>
            </div>

            <VehicleDamageMap
              vehicleType={vehiculo.tipoKey}
              danos={danos}
              onChange={setDanos}
              sinDanos={sinDanos}
              onSinDanosChange={setSinDanos}
            />
          </div>
        )}

        {/* PASO 3: Documentos */}
        {step === 3 && (
          <div className="p-5 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">
                3. Documentos del vehículo
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Adjunta los certificados en formato PDF o imagen (máx. 10 MB cada uno).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Certificado de Anotaciones */}
              <div className="rounded-2xl border-2 border-dashed border-gray-300 dark:border-gray-600 p-5 flex flex-col justify-between bg-gray-50/70 dark:bg-gray-900/40">
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="p-2.5 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white text-sm sm:text-base">
                        Certificado de Anotaciones
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">PDF o foto legible</p>
                    </div>
                  </div>
                </div>

                {docAnotaciones ? (
                  <div className="mt-4 flex items-center justify-between gap-2 p-3 rounded-xl bg-white dark:bg-gray-800 border border-emerald-200 dark:border-emerald-800">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 truncate">
                        ✓ {docAnotaciones.name}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {(docAnotaciones.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDocAnotaciones(null)}
                      className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="mt-4 inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 px-4 rounded-xl text-sm font-bold cursor-pointer transition-colors">
                    <UploadCloud className="w-4 h-4" />
                    Adjuntar Certificado
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={handleDocPick(setDocAnotaciones)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Certificado Autofact */}
              <div className="rounded-2xl border-2 border-dashed border-gray-300 dark:border-gray-600 p-5 flex flex-col justify-between bg-gray-50/70 dark:bg-gray-900/40">
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white text-sm sm:text-base">
                        Certificado Autofact
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">PDF o foto legible</p>
                    </div>
                  </div>
                </div>

                {docAutofact ? (
                  <div className="mt-4 flex items-center justify-between gap-2 p-3 rounded-xl bg-white dark:bg-gray-800 border border-emerald-200 dark:border-emerald-800">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 truncate">
                        ✓ {docAutofact.name}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {(docAutofact.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDocAutofact(null)}
                      className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="mt-4 inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-4 rounded-xl text-sm font-bold cursor-pointer transition-colors">
                    <UploadCloud className="w-4 h-4" />
                    Adjuntar Autofact
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={handleDocPick(setDocAutofact)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/40 text-xs sm:text-sm text-blue-800 dark:text-blue-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>Si aún no tienes alguno de los certificados a mano, puedes continuar y enviarlos después por WhatsApp.</p>
            </div>
          </div>
        )}

        {/* PASO 4: Fotos guiadas en orden */}
        {step === 4 && (
          <div className="p-5 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">
                4. Fotografías en orden
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Sube las fotos siguiendo el orden indicado para una evaluación más rápida y precisa.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {FOTO_SLOTS.map((slot, idx) => {
                const item = fotosSingle[slot.key];
                return (
                  <div
                    key={slot.key}
                    className={`rounded-2xl border-2 overflow-hidden transition-colors ${
                      item
                        ? 'border-emerald-400 dark:border-emerald-700 bg-white dark:bg-gray-900'
                        : 'border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900/50'
                    }`}
                  >
                    <div className="px-3.5 py-2 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                      <span className="text-xs font-extrabold text-gray-900 dark:text-white">
                        {idx + 1}. {slot.label}
                      </span>
                      {item && (
                        <button
                          type="button"
                          onClick={() => removeSingleFoto(slot.key)}
                          className="text-red-500 hover:text-red-600 cursor-pointer"
                          aria-label={`Quitar foto ${slot.label}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {item ? (
                      <label className="relative aspect-[4/3] block cursor-pointer group">
                        <img
                          src={item.preview}
                          alt={slot.label}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">
                          Cambiar foto
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleSingleFotoPick(slot.key)}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <label className="aspect-[4/3] flex flex-col items-center justify-center gap-2 p-4 text-center cursor-pointer hover:bg-indigo-50/60 dark:hover:bg-indigo-950/20 transition-colors">
                        <Camera className="w-8 h-8 text-gray-400" />
                        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          Subir {slot.label}
                        </span>
                        <span className="text-[11px] text-gray-400">{slot.hint}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleSingleFotoPick(slot.key)}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Fotos de detalles (múltiples) */}
            <div className="rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-700/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white text-sm sm:text-base">
                    7. Detalles (opcional, múltiples fotos)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Rayas, abolladuras, neumáticos, kilometraje en tablero, etc. (máx. 15 fotos).
                  </p>
                </div>
                <label className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors shrink-0">
                  <Plus className="w-4 h-4" />
                  Agregar fotos de detalles
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleDetallesPick}
                    className="hidden"
                  />
                </label>
              </div>

              {fotosDetalles.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {fotosDetalles.map((img) => (
                    <div
                      key={img.id}
                      className="relative aspect-square rounded-xl overflow-hidden bg-gray-200 dark:bg-gray-800 border border-gray-300 dark:border-gray-600"
                    >
                      <img src={img.preview} alt="Detalle" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeDetalleFoto(img.id)}
                        className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full shadow cursor-pointer"
                        aria-label="Eliminar foto de detalle"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PASO 5: Datos de contacto y resumen */}
        {step === 5 && (
          <div className="p-5 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">
                5. Datos de contacto
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Usaremos estos datos para contactarte con nuestra oferta de compra.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Nombre completo <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={contacto.nombre}
                    onChange={(e) => setContacto((p) => ({ ...p, nombre: e.target.value }))}
                    placeholder="Ej: Pedro González"
                    className="w-full rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 pl-10 pr-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Teléfono / WhatsApp <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    maxLength={30}
                    value={contacto.telefono}
                    onChange={(e) => setContacto((p) => ({ ...p, telefono: e.target.value }))}
                    placeholder="+56 9 1234 5678"
                    className="w-full rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 pl-10 pr-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Correo electrónico (opcional)
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    maxLength={254}
                    value={contacto.email}
                    onChange={(e) => setContacto((p) => ({ ...p, email: e.target.value }))}
                    placeholder="correo@ejemplo.com"
                    className="w-full rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 pl-10 pr-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Comuna / Ciudad (opcional)
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    maxLength={100}
                    value={contacto.comuna}
                    onChange={(e) => setContacto((p) => ({ ...p, comuna: e.target.value }))}
                    placeholder="Ej: Maipú, Santiago"
                    className="w-full rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 pl-10 pr-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Resumen */}
            <div className="rounded-2xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 p-4 sm:p-5 space-y-2 text-sm">
              <p className="font-extrabold text-gray-900 dark:text-white mb-2">Resumen de tu solicitud</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-gray-600 dark:text-gray-300">
                <p><strong>Vehículo:</strong> {vehiculo.marca} {vehiculo.modelo} {vehiculo.version}</p>
                <p><strong>Año / Km:</strong> {vehiculo.anio} · {Number(vehiculo.kilometraje || 0).toLocaleString('es-CL')} km</p>
                <p><strong>Tipo:</strong> {currentBodyType.label} ({vehiculo.tipoCarroceria})</p>
                <p><strong>Detalles marcados:</strong> {sinDanos ? 'Sin daños' : `${danos.length} marca(s)`}</p>
                <p><strong>Documentos:</strong> {(docAnotaciones ? 1 : 0) + (docAutofact ? 1 : 0)} de 2 adjuntados</p>
                <p><strong>Fotos:</strong> {fotosSubidasCount} foto(s) adjuntadas</p>
              </div>
            </div>
          </div>
        )}

        {/* Footer navegación */}
        <div className="px-5 sm:px-8 py-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              disabled={submitting}
              onClick={prevStep}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              <ArrowLeft className="w-4 h-4" /> Anterior
            </button>
          ) : (
            <div />
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={nextStep}
              className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              Continuar <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl text-sm font-bold shadow-md transition-colors cursor-pointer disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {uploadStatus || 'Enviando...'}
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Enviar Solicitud de Compra
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
