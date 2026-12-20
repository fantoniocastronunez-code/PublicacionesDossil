import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CarFront,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Download,
  FileCheck2,
  Loader2,
  Printer,
  UserCheck,
  AlertCircle,
  Eye,
  FileText,
  Truck,
  BadgeCheck,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useVehicleStore } from '../store/useVehicleStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSalesStore } from '../store/useSalesStore';
import { useCompanyStore, isCompanyConfigured } from '../store/useCompanyStore';
import CompanySettingsForm from '../components/CompanySettingsForm';
import ChileanPlate from '../components/ChileanPlate';
import {
  buildContractData,
  detectContractType,
  generateSaleContractPdf,
} from '../utils/contractPdf';
import {
  formatCLPNumber,
  formatRutDisplay,
  getTodayISO,
  numeroAPalabrasCLP,
} from '../utils/numberToWords';

const PAYMENT_PRESETS = [
  {
    key: 'efectivo',
    label: 'Contado efectivo',
    text: 'en su totalidad al momento de firmar este contrato, en efectivo',
  },
  {
    key: 'transferencia',
    label: 'Transferencia electrónica',
    text: 'en su totalidad al momento de firmar este contrato, mediante transferencia electrónica bancaria',
  },
  {
    key: 'vale_vista',
    label: 'Vale vista',
    text: 'en su totalidad al momento de firmar este contrato, mediante vale vista bancario nominativo',
  },
  {
    key: 'pie_credito',
    label: 'Pie + Crédito',
    text: 'mediante pie pagado en este acto y saldo financiado a través de crédito automotriz aprobado',
  },
  {
    key: 'otro',
    label: 'Personalizado',
    text: '',
  },
];

const ESTADOS_CIVILES = [
  'soltero',
  'soltera',
  'casado',
  'casada',
  'divorciado',
  'divorciada',
  'viudo',
  'viuda',
  'conviviente civil',
];

const REGIONES_CHILE = [
  'Arica y Parinacota',
  'Tarapacá',
  'Antofagasta',
  'Atacama',
  'Coquimbo',
  'Valparaíso',
  'Metropolitana de Santiago',
  "Libertador General Bernardo O'Higgins",
  'Maule',
  'Ñuble',
  'Biobío',
  'La Araucanía',
  'Los Ríos',
  'Los Lagos',
  'Aysén del General Carlos Ibáñez del Campo',
  'Magallanes y de la Antártica Chilena',
];

const ESTADOS_CONSERVACION = ['perfecto', 'muy bueno', 'bueno', 'regular'];

export default function GenerateSale() {
  const { id } = useParams();
  const { vehiculos, loading: loadingVehicles, fetchVehiculos, liberarFotosVehiculo } = useVehicleStore();
  const { isSuperAdmin, profile, user, can } = useAuthStore();
  const { registrarVentaYMarcarVendido, saving: savingSale } = useSalesStore();
  const { company, loaded: companyLoaded, subscribeCompany } = useCompanyStore();

  const canManageCompany = Boolean(isSuperAdmin || profile?.role === 'admin');
  const canToggleSold = Boolean(isSuperAdmin || can('edit') || can('publish') || can('togglePago'));
  const companyReady = isCompanyConfigured(company);

  const [showCompanyEditor, setShowCompanyEditor] = useState(false);
  const [activePaymentPreset, setActivePaymentPreset] = useState('efectivo');
  const [mobileTab, setMobileTab] = useState('form'); // 'form' | 'preview'
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [autoDetectedType, setAutoDetectedType] = useState(false);

  const vehiculo = useMemo(() => vehiculos.find((v) => v.id === id), [vehiculos, id]);

  const [form, setForm] = useState({
    tipoContrato: 'liviano', // 'liviano' | 'pesado'
    ciudadFirma: '',
    fechaContrato: getTodayISO(),
    // Comprador
    compradorTipo: 'natural',
    compradorNombre: '',
    compradorNacionalidad: 'chilena',
    compradorEstadoCivil: 'soltero',
    compradorProfesion: '',
    compradorRut: '',
    compradorDomicilio: '',
    compradorComuna: '',
    compradorRegion: 'Metropolitana de Santiago',
    compradorRepNombre: '',
    compradorRepRut: '',
    compradorRepNacionalidad: 'chilena',
    // Vehículo
    tipoVehiculo: '',
    marca: '',
    modelo: '',
    color: '',
    anio: '',
    numeroMotor: '',
    vin: '',
    pesoBruto: '',
    ejes: '',
    potenciaMotor: '',
    traccion: '',
    tipoCarroceria: '',
    patente: '',
    fechaInscripcion: '',
    estadoConservacion: 'perfecto',
    // Precio y pago
    precio: '',
    formaPagoTexto: PAYMENT_PRESETS[0].text,
    // Cláusula 6 opcional
    clausula6Titulo: 'OTRAS ESTIPULACIONES.',
    clausula6Texto: '',
    // Constancia Notario
    permisoCiudad: '',
    permisoAnio: String(new Date().getFullYear()),
  });

  // Cargar vehículos si se entra directamente por URL
  useEffect(() => {
    if (vehiculos.length === 0) {
      fetchVehiculos();
    }
  }, [vehiculos.length, fetchVehiculos]);

  // Suscribir a settings/empresa (ruta protegida para staff autenticado)
  useEffect(() => {
    const unsub = subscribeCompany();
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [subscribeCompany]);

  // Pre-rellenar datos del vehículo desde stock
  useEffect(() => {
    if (!vehiculo) return;
    const ft = vehiculo.fichaTecnica || {};
    const com = vehiculo.comercial || {};
    const modeloCompleto = [ft.modelo, ft.version].filter(Boolean).join(' ').trim();
    const rawPrecio = com.precio ? String(com.precio).replace(/[^\d]/g, '') : '';

    setForm((prev) => ({
      ...prev,
      tipoContrato: !autoDetectedType ? detectContractType(vehiculo) : prev.tipoContrato,
      tipoVehiculo: prev.tipoVehiculo || ft.tipoVehiculo || '',
      marca: prev.marca || ft.marca || '',
      modelo: prev.modelo || modeloCompleto || ft.modelo || '',
      color: prev.color || ft.color || '',
      anio: prev.anio || (ft.anio ? String(ft.anio) : ''),
      numeroMotor: prev.numeroMotor || ft.numeroMotor || '',
      vin: prev.vin || ft.vin || '',
      tipoCarroceria: prev.tipoCarroceria || ft.tipoCarroceria || '',
      patente: prev.patente || (vehiculo.patente ? String(vehiculo.patente).toUpperCase() : ''),
      precio: prev.precio || rawPrecio,
      pesoBruto: prev.pesoBruto || (ft.capacidadCarga ? String(ft.capacidadCarga).replace(/[^\d.,]/g, '') : ''),
    }));
    if (!autoDetectedType) {
      setAutoDetectedType(true);
    }
  }, [vehiculo, autoDetectedType]);

  // Pre-rellenar ciudad de firma desde empresa
  useEffect(() => {
    if (company?.ciudadFirma) {
      setForm((prev) => ({
        ...prev,
        ciudadFirma: prev.ciudadFirma || company.ciudadFirma,
        permisoCiudad: prev.permisoCiudad || company.ciudadFirma,
      }));
    }
  }, [company?.ciudadFirma]);

  // Abrir editor automáticamente si falta configurar empresa y el usuario es Admin / Super Admin
  useEffect(() => {
    if (companyLoaded && !companyReady && canManageCompany) {
      setShowCompanyEditor(true);
    }
  }, [companyLoaded, companyReady, canManageCompany]);

  const contract = useMemo(() => buildContractData(form, company), [form, company]);

  const precioPalabrasPreview = useMemo(() => {
    const digits = String(form.precio || '').replace(/[^\d]/g, '');
    return digits ? numeroAPalabrasCLP(digits) : '';
  }, [form.precio]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handlePrecioChange = (e) => {
    const digits = e.target.value.replace(/[^\d]/g, '');
    setForm((prev) => ({ ...prev, precio: digits }));
  };

  const handleRutBlur = (field) => () => {
    setForm((prev) => ({ ...prev, [field]: formatRutDisplay(prev[field]) }));
  };

  const handlePresetClick = (preset) => {
    setActivePaymentPreset(preset.key);
    if (preset.key !== 'otro') {
      setForm((prev) => ({ ...prev, formaPagoTexto: preset.text }));
    }
  };

  const handleDownloadPdf = async () => {
    const missing = [];
    if (!companyReady) missing.push('Datos de la Empresa (Parte Vendedora)');
    if (!form.compradorNombre.trim()) missing.push('Nombre / Razón Social del comprador');
    if (!form.compradorRut.trim()) missing.push('RUT / C.I. del comprador');
    if (!form.precio.trim()) missing.push('Precio de venta');

    if (missing.length > 0) {
      const result = await Swal.fire({
        icon: 'warning',
        title: 'Faltan datos por completar',
        html: `<p style="font-size:14px;margin-bottom:8px;">Estos campos aparecerán en blanco si descargas ahora:</p><ul style="text-align:left;font-size:13px;padding-left:20px;">${missing
          .map((m) => `<li>• ${m}</li>`)
          .join('')}</ul>`,
        showCancelButton: true,
        confirmButtonColor: '#1b3b8a',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Descargar igual',
        cancelButtonText: 'Completar datos',
      });
      if (!result.isConfirmed) return;
    }

    setGeneratingPdf(true);
    try {
      const fileName = generateSaleContractPdf(form, company);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: `PDF generado: ${fileName}`,
        showConfirmButton: false,
        timer: 3000,
      });
    } catch (err) {
      console.error('Error al generar contrato PDF:', err);
      Swal.fire('Error', `No se pudo generar el PDF: ${err.message}`, 'error');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handlePrint = () => {
    setMobileTab('preview');
    setTimeout(() => window.print(), 150);
  };

  const handleRegisterSaleAndDownload = async () => {
    if (!vehiculo) return;
    if (vehiculo.vendido === true) {
      await handleDownloadPdf();
      return;
    }

    const hasFotos = Array.isArray(vehiculo.fotos) && vehiculo.fotos.length > 0;
    const result = await Swal.fire({
      title: '¿Registrar como Vendido y descargar PDF?',
      text: hasFotos
        ? 'El vehículo pasará a estado VENDIDO y se agregará al Informe de Ventas Mensuales. Puedes borrar sus fotos para ahorrar almacenamiento manteniendo todos los datos.'
        : 'El vehículo pasará a estado VENDIDO y se agregará automáticamente al Informe de Ventas Mensuales.',
      icon: 'question',
      showDenyButton: hasFotos,
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      denyButtonColor: '#1b3b8a',
      cancelButtonColor: '#6b7280',
      confirmButtonText: hasFotos ? 'Vender, PDF y borrar fotos' : 'Sí, registrar venta y descargar',
      denyButtonText: 'Vender, PDF y conservar fotos',
      cancelButtonText: 'Cancelar',
    });
    if (result.isDismissed) return;

    setGeneratingPdf(true);
    try {
      await registrarVentaYMarcarVendido({
        vehiculo,
        precio: form.precio || vehiculo.comercial?.precio || 0,
        fechaVenta: form.fechaContrato || getTodayISO(),
        tipoContrato: form.tipoContrato,
        formaPago: form.formaPagoTexto || '',
        compradorNombre: form.compradorNombre || '',
        compradorRut: form.compradorRut || '',
        notas: form.clausula6Texto ? form.clausula6Texto.slice(0, 300) : 'Registrada desde Contrato PDF',
        vendedorEmail: user?.email || '',
      });
      if (hasFotos && result.isConfirmed) {
        try {
          await liberarFotosVehiculo(vehiculo.id);
        } catch (imgErr) {
          console.warn('Venta registrada, pero no se pudieron borrar algunas fotos:', imgErr);
        }
      }
      const fileName = generateSaleContractPdf(form, company);
      Swal.fire({
        icon: 'success',
        title: 'Venta registrada y PDF generado',
        text:
          hasFotos && result.isConfirmed
            ? `Se descargó ${fileName}, los datos quedaron guardados y se liberaron las fotos de Storage.`
            : `Se descargó ${fileName} y la venta ya aparece en el informe mensual.`,
        confirmButtonColor: '#1b3b8a',
      });
    } catch (err) {
      console.error('Error al registrar venta:', err);
      Swal.fire('Error', `No se pudo registrar la venta: ${err.message}`, 'error');
    } finally {
      setGeneratingPdf(false);
    }
  };

  if (loadingVehicles && !vehiculo) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-10 h-10 text-[#1b3b8a] animate-spin" />
        <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Cargando vehículo...</p>
      </div>
    );
  }

  if (!vehiculo) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center">
        <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-white mb-2">
          Vehículo no encontrado
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
          No se encontró este vehículo en el stock para generar el contrato de venta.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-[#1b3b8a] hover:bg-[#142c68] text-white px-5 py-2.5 rounded-lg font-bold text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Volver al stock
        </Link>
      </div>
    );
  }

  const inputClass =
    'w-full rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white focus:ring-2 focus:ring-[#1b3b8a] focus:border-[#1b3b8a] outline-none transition-colors';
  const labelClass =
    'block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5';
  const cardClass =
    'bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 sm:p-6';

  return (
    <div className="space-y-6">
      {/* Estilos de impresión para imprimir únicamente la hoja del contrato */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #contract-print-area, #contract-print-area * { visibility: visible !important; }
          #contract-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 18mm 20mm !important;
            border: none !important;
            box-shadow: none !important;
            background: #ffffff !important;
            color: #000000 !important;
          }
          @page { size: letter; margin: 0; }
        }
      `}</style>

      {/* Cabecera */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div className="space-y-1.5">
          <Link
            to={`/vehiculo/${id}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-500 dark:text-zinc-400 hover:text-[#1b3b8a] dark:hover:text-blue-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Volver a la ficha del vehículo
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2.5">
              <FileCheck2 className="w-7 h-7 text-[#dc2626]" />
              Generar Venta — Contrato PDF
            </h1>
            {vehiculo.patente && <ChileanPlate patente={vehiculo.patente} size="sm" />}
            {vehiculo.vendido === true && (
              <span className="inline-flex items-center gap-1 bg-[#dc2626] text-white text-xs font-extrabold uppercase px-2.5 py-1 rounded">
                <BadgeCheck className="w-3.5 h-3.5" /> Vendido
              </span>
            )}
          </div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {[vehiculo.fichaTecnica?.marca, vehiculo.fichaTecnica?.modelo, vehiculo.fichaTecnica?.anio]
              .filter(Boolean)
              .join(' ')}{' '}
            · Completa los datos del comprador y la forma de pago para descargar el contrato listo para notaría.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 bg-white dark:bg-[#14171d] hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 px-4 py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Imprimir
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={generatingPdf || savingSale}
            className="inline-flex items-center gap-2 bg-[#1b3b8a] hover:bg-[#142c68] text-white px-4 py-2.5 rounded-lg text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {generatingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {vehiculo.vendido === true ? 'Descargar Contrato PDF' : 'Solo PDF'}
          </button>
          {canToggleSold && vehiculo.vendido !== true && (
            <button
              type="button"
              onClick={handleRegisterSaleAndDownload}
              disabled={generatingPdf || savingSale}
              className="inline-flex items-center gap-2 bg-[#dc2626] hover:bg-[#b91c1c] text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {savingSale ? <Loader2 className="w-4 h-4 animate-spin" /> : <BadgeCheck className="w-4 h-4" />}
              Registrar Vendido y PDF
            </button>
          )}
        </div>
      </div>

      {/* Selector de Tipo de Contrato: Liviano vs Pesado */}
      <div className="bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold text-zinc-900 dark:text-white">
              Tipo de contrato a generar
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Se detectó automáticamente según la ficha del vehículo. Puedes cambiarlo si lo necesitas.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full md:w-auto">
            <button
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, tipoContrato: 'liviano' }))}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-left transition-colors cursor-pointer ${
                form.tipoContrato === 'liviano'
                  ? 'bg-[#1b3b8a] border-[#1b3b8a] text-white'
                  : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:border-zinc-400'
              }`}
            >
              <CarFront className="w-5 h-5 shrink-0" />
              <div className="leading-tight">
                <span className="block text-sm font-extrabold">Vehículo Liviano</span>
                <span
                  className={`block text-[11px] mt-0.5 ${
                    form.tipoContrato === 'liviano' ? 'text-blue-100' : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  7 campos básicos (auto, SUV, camioneta)
                </span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, tipoContrato: 'pesado' }))}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-left transition-colors cursor-pointer ${
                form.tipoContrato === 'pesado'
                  ? 'bg-[#1b3b8a] border-[#1b3b8a] text-white'
                  : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:border-zinc-400'
              }`}
            >
              <Truck className="w-5 h-5 shrink-0" />
              <div className="leading-tight">
                <span className="block text-sm font-extrabold">Vehículo Pesado</span>
                <span
                  className={`block text-[11px] mt-0.5 ${
                    form.tipoContrato === 'pesado' ? 'text-blue-100' : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  12 campos (+ peso, ejes, potencia, tracción, carrocería)
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Selector móvil: Formulario / Vista Previa */}
      <div className="flex lg:hidden bg-zinc-200/70 dark:bg-zinc-800 p-1 rounded-lg">
        <button
          type="button"
          onClick={() => setMobileTab('form')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-sm font-bold rounded-md transition-colors cursor-pointer ${
            mobileTab === 'form'
              ? 'bg-white dark:bg-[#14171d] text-zinc-900 dark:text-white shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <FileText className="w-4 h-4" /> Datos del contrato
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('preview')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-sm font-bold rounded-md transition-colors cursor-pointer ${
            mobileTab === 'preview'
              ? 'bg-white dark:bg-[#14171d] text-zinc-900 dark:text-white shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <Eye className="w-4 h-4" /> Vista previa
        </button>
      </div>

      {/* Datos de la Empresa (Parte Vendedora) */}
      <div className="space-y-3">
        <div
          className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            companyReady
              ? 'bg-white dark:bg-[#14171d] border-zinc-200 dark:border-zinc-800'
              : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
          }`}
        >
          <div className="flex items-start gap-3">
            {companyReady ? (
              <Building2 className="w-5 h-5 text-[#1b3b8a] dark:text-blue-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            )}
            <div className="text-sm">
              {companyReady ? (
                <>
                  <p className="font-bold text-zinc-900 dark:text-white">
                    Parte Vendedora: {company.razonSocial}{' '}
                    <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                      (RUT {company.rut})
                    </span>
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Representada por {company.representanteNombre} (C.I. {company.representanteRut}) ·{' '}
                    {company.domicilio}, {company.comuna}, {company.region}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-bold text-amber-900 dark:text-amber-200">
                    Faltan los datos de la empresa (Parte Vendedora)
                  </p>
                  <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                    {canManageCompany
                      ? 'Complétalos una sola vez aquí abajo para que todos los contratos los usen automáticamente.'
                      : 'Solicita a un Administrador o Super Admin que configure los datos de la empresa.'}
                  </p>
                </>
              )}
            </div>
          </div>

          {canManageCompany && (
            <button
              type="button"
              onClick={() => setShowCompanyEditor((v) => !v)}
              className="self-start sm:self-center inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-lg bg-[#1b3b8a] hover:bg-[#142c68] text-white transition-colors cursor-pointer shrink-0"
            >
              {showCompanyEditor ? (
                <>
                  Ocultar editor <ChevronUp className="w-4 h-4" />
                </>
              ) : (
                <>
                  {companyReady ? 'Editar empresa' : 'Configurar empresa'} <ChevronDown className="w-4 h-4" />
                </>
              )}
            </button>
          )}
        </div>

        {canManageCompany && showCompanyEditor && (
          <CompanySettingsForm
            compact
            onSaved={() => setShowCompanyEditor(false)}
          />
        )}
      </div>

      {/* Layout Principal: Formulario + Vista Previa del Contrato */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Columna Izquierda: Formulario */}
        <div className={`xl:col-span-6 space-y-5 ${mobileTab === 'preview' ? 'hidden lg:block' : ''}`}>
          {/* 1. Lugar y Fecha */}
          <section className={cardClass}>
            <h2 className="text-base font-extrabold text-zinc-900 dark:text-white mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400" />
              1. Lugar y fecha de firma
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Ciudad de firma</label>
                <input
                  type="text"
                  value={form.ciudadFirma}
                  onChange={handleChange('ciudadFirma')}
                  placeholder="Ej: Santiago"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Fecha del contrato</label>
                <input
                  type="date"
                  value={form.fechaContrato}
                  onChange={handleChange('fechaContrato')}
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* 2. Datos del Comprador */}
          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400" />
                2. Datos del Comprador
              </h2>
              <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-900 p-0.5">
                {[
                  { key: 'natural', label: 'Persona Natural' },
                  { key: 'juridica', label: 'Empresa' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, compradorTipo: opt.key }))}
                    className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                      form.compradorTipo === opt.key
                        ? 'bg-[#1b3b8a] text-white'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className={labelClass}>
                  {form.compradorTipo === 'juridica' ? 'Razón Social Compradora' : 'Nombre Completo Comprador'}{' '}
                  <span className="text-[#dc2626]">*</span>
                </label>
                <input
                  type="text"
                  value={form.compradorNombre}
                  onChange={handleChange('compradorNombre')}
                  placeholder={
                    form.compradorTipo === 'juridica' ? 'Ej: TRANSPORTES EJEMPLO SPA' : 'Ej: Carlos Andrés Soto Díaz'
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {form.compradorTipo === 'juridica' ? 'RUT Empresa' : 'Cédula de Identidad (RUT)'}{' '}
                  <span className="text-[#dc2626]">*</span>
                </label>
                <input
                  type="text"
                  value={form.compradorRut}
                  onChange={handleChange('compradorRut')}
                  onBlur={handleRutBlur('compradorRut')}
                  placeholder="Ej: 15.678.901-2"
                  className={`${inputClass} font-mono`}
                />
              </div>

              {form.compradorTipo === 'natural' ? (
                <>
                  <div>
                    <label className={labelClass}>Nacionalidad</label>
                    <input
                      type="text"
                      value={form.compradorNacionalidad}
                      onChange={handleChange('compradorNacionalidad')}
                      placeholder="chilena"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Estado civil</label>
                    <select
                      value={form.compradorEstadoCivil}
                      onChange={handleChange('compradorEstadoCivil')}
                      className={inputClass}
                    >
                      {ESTADOS_CIVILES.map((ec) => (
                        <option key={ec} value={ec}>
                          {ec}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Profesión u ocupación</label>
                    <input
                      type="text"
                      value={form.compradorProfesion}
                      onChange={handleChange('compradorProfesion')}
                      placeholder="Ej: Ingeniero comercial"
                      className={inputClass}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className={labelClass}>Nacionalidad representante</label>
                    <input
                      type="text"
                      value={form.compradorRepNacionalidad}
                      onChange={handleChange('compradorRepNacionalidad')}
                      placeholder="chilena"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Nombre representante legal</label>
                    <input
                      type="text"
                      value={form.compradorRepNombre}
                      onChange={handleChange('compradorRepNombre')}
                      placeholder="Nombre completo"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>RUT representante legal</label>
                    <input
                      type="text"
                      value={form.compradorRepRut}
                      onChange={handleChange('compradorRepRut')}
                      onBlur={handleRutBlur('compradorRepRut')}
                      placeholder="12.345.678-9"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                </>
              )}

              <div className="sm:col-span-2">
                <label className={labelClass}>Domicilio</label>
                <input
                  type="text"
                  value={form.compradorDomicilio}
                  onChange={handleChange('compradorDomicilio')}
                  placeholder="Ej: Av. Providencia 1234, depto 502"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Comuna</label>
                <input
                  type="text"
                  value={form.compradorComuna}
                  onChange={handleChange('compradorComuna')}
                  placeholder="Ej: Providencia"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Región</label>
                <input
                  type="text"
                  list="regiones-chile-comprador"
                  value={form.compradorRegion}
                  onChange={handleChange('compradorRegion')}
                  placeholder="Metropolitana de Santiago"
                  className={inputClass}
                />
                <datalist id="regiones-chile-comprador">
                  {REGIONES_CHILE.map((r) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
              </div>
            </div>
          </section>

          {/* 3. Datos del Vehículo (pre-llenados desde stock) */}
          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <h2 className="text-base font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
                {form.tipoContrato === 'pesado' ? (
                  <Truck className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400" />
                ) : (
                  <CarFront className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400" />
                )}
                3. Individualización del vehículo
              </h2>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                {form.tipoContrato === 'pesado' ? 'Formato Pesado (12 campos)' : 'Formato Liviano (7 campos)'}
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              {form.tipoContrato === 'pesado'
                ? 'Precargados desde el stock. Completa color, peso bruto, ejes, potencia, tracción, carrocería e inscripción.'
                : 'Precargados desde el stock. Completa color, fecha de inscripción y datos del permiso de circulación.'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Tipo de vehículo</label>
                <input
                  type="text"
                  value={form.tipoVehiculo}
                  onChange={handleChange('tipoVehiculo')}
                  placeholder={form.tipoContrato === 'pesado' ? 'Ej: Camión' : 'Ej: Camioneta / SUV / Automóvil'}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Marca</label>
                <input
                  type="text"
                  value={form.marca}
                  onChange={handleChange('marca')}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Modelo</label>
                <input
                  type="text"
                  value={form.modelo}
                  onChange={handleChange('modelo')}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Color</label>
                <input
                  type="text"
                  value={form.color}
                  onChange={handleChange('color')}
                  placeholder="Ej: Blanco"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Año de fabricación</label>
                <input
                  type="text"
                  value={form.anio}
                  onChange={handleChange('anio')}
                  className={`${inputClass} tabular-nums`}
                />
              </div>
              <div>
                <label className={labelClass}>Patente</label>
                <input
                  type="text"
                  value={form.patente}
                  onChange={(e) => setForm((prev) => ({ ...prev, patente: e.target.value.toUpperCase() }))}
                  className={`${inputClass} font-mono uppercase`}
                />
              </div>
              <div>
                <label className={labelClass}>Número de motor</label>
                <input
                  type="text"
                  value={form.numeroMotor}
                  onChange={handleChange('numeroMotor')}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>Número de chasis (VIN)</label>
                <input
                  type="text"
                  value={form.vin}
                  onChange={(e) => setForm((prev) => ({ ...prev, vin: e.target.value.toUpperCase() }))}
                  placeholder="Ej: 8AFBR01K2RJ406473"
                  className={`${inputClass} font-mono uppercase`}
                />
              </div>
              {form.tipoContrato === 'pesado' && (
                <>
                  <div>
                    <label className={labelClass}>Peso bruto vehicular (kg)</label>
                    <input
                      type="text"
                      value={form.pesoBruto}
                      onChange={handleChange('pesoBruto')}
                      placeholder="Ej: 7.500"
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>N° y disposición de ejes</label>
                    <input
                      type="text"
                      value={form.ejes}
                      onChange={handleChange('ejes')}
                      placeholder="Ej: 2 ejes, 4 ruedas simples / 2 dobles"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Potencia del motor</label>
                    <input
                      type="text"
                      value={form.potenciaMotor}
                      onChange={handleChange('potenciaMotor')}
                      placeholder="Ej: 155 HP"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Tipo de tracción</label>
                    <input
                      type="text"
                      value={form.traccion}
                      onChange={handleChange('traccion')}
                      placeholder="Ej: 4x2 / 4x4"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Tipo de carrocería</label>
                    <input
                      type="text"
                      value={form.tipoCarroceria}
                      onChange={handleChange('tipoCarroceria')}
                      placeholder="Ej: Furgón isotérmico"
                      className={inputClass}
                    />
                  </div>
                </>
              )}
              <div>
                <label className={labelClass}>Fecha de inscripción RNVM</label>
                <input
                  type="date"
                  value={form.fechaInscripcion}
                  onChange={handleChange('fechaInscripcion')}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Estado de conservación</label>
                <input
                  type="text"
                  list="estados-conservacion"
                  value={form.estadoConservacion}
                  onChange={handleChange('estadoConservacion')}
                  placeholder="perfecto"
                  className={inputClass}
                />
                <datalist id="estados-conservacion">
                  {ESTADOS_CONSERVACION.map((ec) => (
                    <option key={ec} value={ec} />
                  ))}
                </datalist>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelClass}>Permiso ciudad</label>
                  <input
                    type="text"
                    value={form.permisoCiudad}
                    onChange={handleChange('permisoCiudad')}
                    placeholder="Santiago"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Permiso año</label>
                  <input
                    type="text"
                    value={form.permisoAnio}
                    onChange={handleChange('permisoAnio')}
                    placeholder="2026"
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 4. Precio y Forma de Pago */}
          <section className={cardClass}>
            <h2 className="text-base font-extrabold text-zinc-900 dark:text-white mb-4 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400" />
              4. Precio y forma de pago
            </h2>

            <div className="space-y-4">
              <div>
                <label className={labelClass}>
                  Precio de venta (CLP) <span className="text-[#dc2626]">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 font-bold text-sm">
                    $
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatCLPNumber(form.precio)}
                    onChange={handlePrecioChange}
                    placeholder="39.980.000"
                    className={`${inputClass} pl-8 font-bold tabular-nums text-base`}
                  />
                </div>
                {precioPalabrasPreview && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5">
                    En palabras:{' '}
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                      ({precioPalabrasPreview})
                    </span>
                  </p>
                )}
              </div>

              <div>
                <label className={labelClass}>Modalidad de pago rápida</label>
                <div className="flex flex-wrap gap-2">
                  {PAYMENT_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => handlePresetClick(preset)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        activePaymentPreset === preset.key
                          ? 'bg-[#1b3b8a] text-white border-[#1b3b8a]'
                          : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelClass}>Redacción forma de pago (Cláusula 3)</label>
                <textarea
                  rows={3}
                  value={form.formaPagoTexto}
                  onChange={(e) => {
                    setActivePaymentPreset('otro');
                    setForm((prev) => ({ ...prev, formaPagoTexto: e.target.value }));
                  }}
                  placeholder="Describe exactamente cómo se paga el precio..."
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* 5. Cláusula 6 opcional */}
          <section className={cardClass}>
            <h2 className="text-base font-extrabold text-zinc-900 dark:text-white mb-1">
              5. Cláusula adicional (opcional)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Si la dejas vacía, las cláusulas siguientes se renumeran automáticamente del 6 al 8.
            </p>
            <div className="space-y-3">
              <div>
                <label className={labelClass}>Título cláusula 6</label>
                <input
                  type="text"
                  value={form.clausula6Titulo}
                  onChange={handleChange('clausula6Titulo')}
                  placeholder="Ej: OTRAS ESTIPULACIONES."
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Contenido cláusula 6</label>
                <textarea
                  rows={3}
                  value={form.clausula6Texto}
                  onChange={handleChange('clausula6Texto')}
                  placeholder="Ej: Garantías, acuerdos especiales de entrega, retención de documentos..."
                  className={inputClass}
                />
              </div>
            </div>
          </section>
        </div>

        {/* Columna Derecha: Vista previa fiel del documento */}
        <div className={`xl:col-span-6 xl:sticky xl:top-20 ${mobileTab === 'form' ? 'hidden lg:block' : ''}`}>
          <div className="bg-zinc-200/70 dark:bg-zinc-900 p-3 sm:p-5 rounded-xl border border-zinc-300 dark:border-zinc-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Vista previa ·{' '}
                {contract.tipoContrato === 'pesado' ? 'Vehículo Pesado' : 'Vehículo Liviano'} (Carta)
              </span>
              <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                Se actualiza en vivo
              </span>
            </div>

            <div
              id="contract-print-area"
              className="bg-white text-zinc-950 rounded-md shadow-sm border border-zinc-300 p-6 sm:p-9 text-[12.5px] leading-relaxed font-sans space-y-3.5 max-h-[78vh] xl:max-h-[calc(100vh-11rem)] overflow-y-auto"
            >
              <h2 className="text-center font-extrabold text-[15px] tracking-wide mb-5">
                CONTRATO DE COMPRAVENTA DE VEHÍCULO
              </h2>

              <p>
                En {contract.ciudad}, a {contract.fechaTexto}, comparecen, por una parte{' '}
                {contract.razonSocial}, Rol Único Tributario número {contract.rutEmpresa}, con domicilio en{' '}
                {contract.domicilioEmpresa}, comuna de {contract.comunaEmpresa}, región{' '}
                {contract.regionEmpresa}, en adelante la <strong>"PARTE VENDEDORA"</strong>, representada
                legalmente por {contract.repNombre}, mayor de edad, de nacionalidad:{' '}
                {contract.repNacionalidad}, Cédula Nacional de Identidad, número {contract.repRut}, del mismo
                domicilio de su representada; y, por la otra, {contract.comparecenciaComprador}, en adelante
                la <strong>"PARTE COMPRADORA"</strong>;
              </p>

              <p>Los comparecientes han convenido en el siguiente contrato de compraventa:</p>

              <div className="pt-1 space-y-1.5">
                <p className="font-bold">1.- OBJETO DEL CONTRATO.</p>
                <p>
                  La Vendedora vende, cede y transfiere a la Compradora, quien compra y acepta para sí el
                  vehículo que a continuación se individualiza:
                </p>
                <ul className="pl-5 space-y-0.5">
                  {contract.vehiculoItems.map((item) => (
                    <li key={item.label}>
                      - {item.label}: {item.value}
                    </li>
                  ))}
                </ul>
                <p className="pt-1">
                  El vehículo se encuentra inscrito en el Registro Nacional de Vehículos Motorizados, bajo el
                  número (patente) <strong>{contract.patente}</strong>, de fecha{' '}
                  {contract.fechaInscripcion}.
                </p>
              </div>

              <div className="pt-1 space-y-1">
                <p className="font-bold">2.- ESTADO DE CONSERVACIÓN DEL VEHÍCULO.</p>
                <p>
                  El vehículo se encuentra en estado de funcionamiento y conservación{' '}
                  <strong>{contract.estadoConservacion}</strong>, que la PARTE COMPRADORA declara conocer, sin
                  derecho a ningún reclamo posterior.
                </p>
              </div>

              <div className="pt-1 space-y-1">
                <p className="font-bold">3.- PRECIO.</p>
                <p>
                  El precio de la venta es la cantidad de{' '}
                  <strong>${contract.precioFormatted}.-</strong> ({contract.precioPalabras}), que la PARTE
                  COMPRADORA paga a la PARTE VENDEDORA de la siguiente forma:{' '}
                  <strong>{contract.formaPagoTexto}</strong>, lo que PARTE VENDEDORA acepta, declarando
                  recibir el pago a su entera satisfacción.
                </p>
              </div>

              <div className="pt-1 space-y-1">
                <p className="font-bold">4.- FECHA DE ENTREGA DEL VEHÍCULO.</p>
                <p>
                  La PARTE COMPRADORA declara recibir en este acto el vehículo previamente individualizado y en
                  el estado de conservación declarado en este contrato.
                </p>
              </div>

              <div className="pt-1 space-y-1">
                <p className="font-bold">5.- ENTREGA DE DOCUMENTOS.</p>
                <p>
                  La PARTE VENDEDORA se obliga a entregar a la PARTE COMPRADORA, junto con el vehículo
                  individualizado en este contrato, los siguientes documentos:
                </p>
                <ul className="pl-5 space-y-0.5">
                  <li>- Permiso de circulación vigente.</li>
                  <li>- Seguro Obligatorio de Accidentes Personales.</li>
                  <li>- Certificado de Revisión Técnica vigente.</li>
                </ul>
              </div>

              {contract.hasClausula6 && (
                <div className="pt-1 space-y-1">
                  <p className="font-bold">
                    6.-{' '}
                    {contract.clausula6Titulo.toUpperCase().endsWith('.')
                      ? contract.clausula6Titulo.toUpperCase()
                      : `${contract.clausula6Titulo.toUpperCase()}.`}
                  </p>
                  <p className="whitespace-pre-wrap">{contract.clausula6Texto}</p>
                </div>
              )}

              <div className="pt-1 space-y-1">
                <p className="font-bold">{contract.numGastos}.- GASTOS DEL CONTRATO.</p>
                <p>
                  Los gastos derivados del presente contrato de compraventa, serán de cargo exclusivo de la
                  PARTE COMPRADORA, quien debe efectuar la inscripción de esta compraventa en el Registro
                  Nacional de Vehículos Motorizados, dentro del plazo legal de 30 días.
                </p>
              </div>

              <div className="pt-1 space-y-1">
                <p className="font-bold">{contract.numFacultad}.- FACULTAD PARA INSCRIBIR.</p>
                <p>
                  Se faculta al portador de la copia autorizada de este contrato para requerir su inscripción
                  en el Registro Nacional de Vehículos Motorizados.
                </p>
              </div>

              <div className="pt-1 space-y-1.5">
                <p className="font-bold">{contract.numCopias}.- COPIAS.</p>
                <p>
                  El presente contrato se firma en, al menos, 3 (tres) ejemplares de igual tenor y fecha,
                  quedando 1 (una) copia en poder de la PARTE VENDEDORA, 1 (una) copia en poder de la PARTE
                  COMPRADORA y 1 (una) debe ser presentada para su inscripción en el Registro Nacional de
                  Vehículos Motorizados.
                </p>
                <p>
                  El Notario que suscribe deja constancia que para autorizar esta compraventa tuvo a la vista
                  el Permiso de Circulación de la ciudad {contract.permisoCiudad}, del año{' '}
                  {contract.permisoAnio}, el Certificado de Inscripción en el Registro Nacional de Vehículos
                  Motorizados y el Certificado de Registro de Multas del Tránsito No Pagadas, todos a nombre
                  de la PARTE VENDEDORA.
                </p>
              </div>

              <p className="pt-2">En comprobante, firman:</p>

              <div className="pt-8 space-y-8">
                <div>
                  <div className="w-52 border-t border-zinc-900 mb-1.5" />
                  <p className="font-bold">(Firma Vendedora)</p>
                  <p>{contract.repNombre}</p>
                  <p>Cédula Nacional de Identidad número {contract.repRut}</p>
                  <p>{contract.razonSocial}</p>
                </div>

                <div>
                  <div className="w-52 border-t border-zinc-900 mb-1.5" />
                  <p className="font-bold">(Firma Compradora)</p>
                  {contract.esPersonaJuridica ? (
                    <>
                      <p>{contract.compRepNombre}</p>
                      <p>Cédula Nacional de Identidad número {contract.compRepRut}</p>
                      <p>
                        {contract.compNombre} (RUT {contract.compRut})
                      </p>
                    </>
                  ) : (
                    <>
                      <p>{contract.compNombre}</p>
                      <p>Cédula Nacional de Identidad número {contract.compRut}</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
