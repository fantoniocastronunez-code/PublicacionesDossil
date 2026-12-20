import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useVehicleStore } from '../store/useVehicleStore';
import { CheckCircle2, ChevronRight, UploadCloud, Loader2, ArrowLeft, ArrowRight, Trash2, Star, FileSpreadsheet, Link as LinkIcon, FileText, FolderOpen, Tag, Plus, X, Snowflake, Package } from 'lucide-react';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';
import { CATEGORIAS, TIPOS_VEHICULO, MARCAS_MODELOS } from '../data/catalog';
import { EQUIPMENT_GROUPS, sanitizeEquipamiento } from '../config/equipmentOptions';
import { SlidersHorizontal } from 'lucide-react';

const ETIQUETAS_SUGERIDAS = [
  '0 KM',
  '1 DUEÑO',
  'EXCELENTE ESTADO',
  'IMPECABLE',
  'CON GARANTÍA',
  'FULL EQUIPO',
  'MANTENCIONES AL DÍA',
  'LISTO PARA TRABAJAR',
];

const CARROCERIAS_SUGERIDAS = [
  'Furgón Carga General',
  'Furgón Refrigerado / Isotérmico',
  'Plano / Baranda',
  'Tolva',
  'Chasis Cabina',
  'Estanque',
  'Grúa / Pluma',
  'Doble Cabina',
  'Cabina Simple',
  'Furgón Cerrado',
  'Sedán',
  'Hatchback',
  'SUV',
];

const MARCAS_EQUIPO_FRIO = [
  'Thermo King',
  'Carrier',
  'Hwasung Thermo',
  'Thermal Master',
  'Dongin Thermo',
  'Zanotti',
  'Konvekta',
];

export default function AddVehicle() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { addVehiculo, updateVehiculo, addMultipleVehiculos, vehiculos, loading } = useVehicleStore();
  const [step, setStep] = useState(1);
  const fileInputRef = useRef(null);
  const [isUploadingExcel, setIsUploadingExcel] = useState(false);
  const [nuevaEtiqueta, setNuevaEtiqueta] = useState('');

  const [formData, setFormData] = useState({
    patente: '',
    fichaTecnica: {
      categoria: 'Liviano',
      tipoVehiculo: 'Auto (Sedán/Hatchback)',
      marca: '',
      modelo: '',
      version: '',
      anio: '',
      color: '',
      kilometraje: '',
      vin: '',
      numeroMotor: '',
      tipoCarroceria: '',
      capacidadCarga: '',
      cantidadPallets: '',
      tieneEquipoFrio: false,
      marcaEquipoFrio: '',
      temperaturaFrio: '',
      medidasCarroceria: ''
    },
    comercial: { tituloPublicacion: '', descripcion: '', precio: '', masIva: false },
    publicaciones: { webNativa: '', mercadoLibre: '', autosUsados: '', fbMarketplace: '' },
    etiquetas: [],
    equipamiento: [],
    destacado: false
  });

  const [imagenes, setImagenes] = useState([]); // { id, url, file }
  const [documentoPdf, setDocumentoPdf] = useState(null); // { name, file, url }

  const dragItem = useRef(null);
  const dragOverItem = useRef(null);

  useEffect(() => {
    if (id) {
      const vehiculoExistente = vehiculos.find(v => v.id === id);
      if (vehiculoExistente) {
        setFormData({
          patente: vehiculoExistente.patente || '',
          fichaTecnica: {
            categoria: vehiculoExistente.fichaTecnica?.categoria || 'Liviano',
            tipoVehiculo: vehiculoExistente.fichaTecnica?.tipoVehiculo || 'Auto (Sedán/Hatchback)',
            marca: vehiculoExistente.fichaTecnica?.marca || '',
            modelo: vehiculoExistente.fichaTecnica?.modelo || '',
            version: vehiculoExistente.fichaTecnica?.version || '',
            anio: vehiculoExistente.fichaTecnica?.anio || '',
            color: vehiculoExistente.fichaTecnica?.color || '',
            kilometraje: vehiculoExistente.fichaTecnica?.kilometraje || '',
            vin: vehiculoExistente.fichaTecnica?.vin || '',
            numeroMotor: vehiculoExistente.fichaTecnica?.numeroMotor || '',
            tipoCarroceria: vehiculoExistente.fichaTecnica?.tipoCarroceria || '',
            capacidadCarga: vehiculoExistente.fichaTecnica?.capacidadCarga || '',
            cantidadPallets: vehiculoExistente.fichaTecnica?.cantidadPallets || '',
            tieneEquipoFrio: Boolean(vehiculoExistente.fichaTecnica?.tieneEquipoFrio),
            marcaEquipoFrio: vehiculoExistente.fichaTecnica?.marcaEquipoFrio || '',
            temperaturaFrio: vehiculoExistente.fichaTecnica?.temperaturaFrio || '',
            medidasCarroceria: vehiculoExistente.fichaTecnica?.medidasCarroceria || ''
          },
          comercial: {
            tituloPublicacion: vehiculoExistente.comercial?.tituloPublicacion || '',
            descripcion: vehiculoExistente.comercial?.descripcion || '',
            precio: vehiculoExistente.comercial?.precio || '',
            masIva: vehiculoExistente.comercial?.masIva || false
          },
          publicaciones: {
            webNativa: vehiculoExistente.publicaciones?.webNativa || '',
            mercadoLibre: vehiculoExistente.publicaciones?.mercadoLibre || '',
            autosUsados: vehiculoExistente.publicaciones?.autosUsados || '',
            fbMarketplace: vehiculoExistente.publicaciones?.fbMarketplace || ''
          },
          etiquetas: Array.isArray(vehiculoExistente.etiquetas) ? vehiculoExistente.etiquetas : [],
          equipamiento: sanitizeEquipamiento([
            ...(Array.isArray(vehiculoExistente.equipamiento) ? vehiculoExistente.equipamiento : []),
            ...(vehiculoExistente.fichaTecnica?.tieneEquipoFrio ? ['equipo_frio'] : []),
          ]),
          destacado: Boolean(vehiculoExistente.destacado)
        });

        if (vehiculoExistente.fotos) {
          setImagenes(vehiculoExistente.fotos.map((url, i) => ({
            id: `old_${i}_${Math.random()}`,
            url,
            file: null
          })));
        }

        if (vehiculoExistente.documento) {
          setDocumentoPdf({
            name: 'Documento adjunto',
            url: vehiculoExistente.documento,
            file: null
          });
        }
      }
    }
  }, [id, vehiculos]);

  const handleDocumentoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setDocumentoPdf({
        name: file.name,
        file: file,
        url: null
      });
    }
  };

  const eliminarDocumento = () => {
    setDocumentoPdf(null);
  };

  const handleFichaChange = (e) => {
    const { name, value } = e.target;
    if (name === 'patente') {
      setFormData(prev => ({ ...prev, patente: value.toUpperCase() }));
    } else if (name === 'categoria') {
      setFormData(prev => ({
        ...prev,
        fichaTecnica: {
          ...prev.fichaTecnica,
          categoria: value,
          tipoVehiculo: TIPOS_VEHICULO[value]?.[0] || 'Otro'
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        fichaTecnica: { ...prev.fichaTecnica, [name]: value }
      }));
    }
  };

  const handleComercialChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      comercial: { ...prev.comercial, [name]: type === 'checkbox' ? checked : value }
    }));
  };

  const handleLinksChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      publicaciones: { ...prev.publicaciones, [name]: value }
    }));
  };

  const handleFotoUpload = (e) => {
    const files = Array.from(e.target.files).filter(file => file.type.startsWith('image/'));
    const nuevasImagenes = files.map(file => ({
      id: `new_${Date.now()}_${Math.random()}`,
      url: URL.createObjectURL(file),
      file
    }));
    setImagenes(prev => [...prev, ...nuevasImagenes]);
    e.target.value = null;
  };

  const moverIzquierda = (index) => {
    if (index === 0) return;
    setImagenes(prev => {
      const nuevas = [...prev];
      [nuevas[index - 1], nuevas[index]] = [nuevas[index], nuevas[index - 1]];
      return nuevas;
    });
  };

  const moverDerecha = (index) => {
    setImagenes(prev => {
      if (index === prev.length - 1) return prev;
      const nuevas = [...prev];
      [nuevas[index], nuevas[index + 1]] = [nuevas[index + 1], nuevas[index]];
      return nuevas;
    });
  };

  const eliminarFoto = (index) => {
    setImagenes(prev => prev.filter((_, i) => i !== index));
  };

  const toggleEtiqueta = (tag) => {
    const clean = tag.trim().toUpperCase().slice(0, 40);
    if (!clean) return;
    setFormData(prev => {
      const current = Array.isArray(prev.etiquetas) ? prev.etiquetas : [];
      if (current.includes(clean)) {
        return { ...prev, etiquetas: current.filter(t => t !== clean) };
      }
      if (current.length >= 6) {
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'info',
          title: 'Máximo 6 notas por publicación',
          showConfirmButton: false,
          timer: 2000
        });
        return prev;
      }
      return { ...prev, etiquetas: [...current, clean] };
    });
  };

  const agregarEtiquetaManual = () => {
    const clean = nuevaEtiqueta.trim().toUpperCase().slice(0, 40);
    if (!clean) return;
    setFormData(prev => {
      const current = Array.isArray(prev.etiquetas) ? prev.etiquetas : [];
      if (current.includes(clean)) return prev;
      if (current.length >= 6) {
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'info',
          title: 'Máximo 6 notas por publicación',
          showConfirmButton: false,
          timer: 2000
        });
        return prev;
      }
      return { ...prev, etiquetas: [...current, clean] };
    });
    setNuevaEtiqueta('');
  };

  const handleDragStart = (e, position) => {
    dragItem.current = position;
  };

  const handleDragEnter = (e, position) => {
    dragOverItem.current = position;
  };

  const handleDragEnd = () => {
    if (dragItem.current === null || dragOverItem.current === null) {
      dragItem.current = null;
      dragOverItem.current = null;
      return;
    }
    if (dragItem.current === dragOverItem.current) {
      dragItem.current = null;
      dragOverItem.current = null;
      return;
    }

    setImagenes(prev => {
      if (dragItem.current >= prev.length || dragOverItem.current >= prev.length) {
        return prev;
      }
      const copy = [...prev];
      const dragItemContent = copy[dragItem.current];
      copy.splice(dragItem.current, 1);
      copy.splice(dragOverItem.current, 0, dragItemContent);
      return copy;
    });

    dragItem.current = null;
    dragOverItem.current = null;
  };

  const procesarJSONExcel = async (rows) => {
    if (!rows || rows.length < 2) {
      throw new Error("El archivo está vacío o no tiene el formato correcto.");
    }

    const dataRows = rows.slice(1).filter(row => row && row.length > 0 && row.some(cell => cell !== undefined && cell !== null && String(cell).trim() !== ''));

    const vehiculosToUpload = dataRows.map(row => {
      let precioRaw = String(row[7] || '');
      let precioLimpio = precioRaw.replace(/[^0-9]/g, '');

      return {
        patente: String(row[6] || '').toUpperCase().trim(),
        fichaTecnica: {
          categoria: String(row[3] || 'Liviano').toUpperCase().trim() === 'PESADO' ? 'Pesado' : 'Liviano',
          tipoVehiculo: String(row[4] || '').trim(),
          marca: String(row[0] || '').trim(),
          modelo: String(row[1] || '').trim(),
          version: String(row[5] || '').trim(),
          anio: String(row[2] || '').trim(),
          kilometraje: String(row[13] || '').trim(),
          vin: String(row[11] || '').trim(),
          numeroMotor: String(row[12] || '').trim()
        },
        comercial: {
          tituloPublicacion: String(row[9] || '').trim(),
          descripcion: String(row[10] || '').trim(),
          precio: precioLimpio,
          masIva: String(row[8] || '').toUpperCase().trim() === 'SI'
        },
        publicaciones: {
          webNativa: '',
          mercadoLibre: '',
          autosUsados: '',
          fbMarketplace: ''
        }
      };
    });

    if (vehiculosToUpload.length === 0) {
      throw new Error("No se encontraron vehículos válidos en el archivo.");
    }

    await addMultipleVehiculos(vehiculosToUpload);
    return vehiculosToUpload.length;
  };

  const handleGoogleSheetsLink = async () => {
    const { value: url } = await Swal.fire({
      title: 'Importar GSheets',
      input: 'url',
      inputLabel: 'Enlace de Google Sheets público',
      inputPlaceholder: 'https://docs.google.com/spreadsheets/...',
      showCancelButton: true,
      confirmButtonText: 'Importar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#10b981',
      customClass: { popup: 'rounded-2xl', confirmButton: 'rounded-xl', cancelButton: 'rounded-xl' }
    });
    if (!url) return;

    const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (!match || !match[1]) {
      Swal.fire('Enlace inválido', 'Asegúrate de copiar el enlace completo desde Google Sheets.', 'error');
      return;
    }

    const spreadsheetId = match[1];
    const exportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=xlsx`;

    setIsUploadingExcel(true);
    try {
      const response = await fetch(exportUrl);
      if (!response.ok) {
        throw new Error("No se pudo descargar el archivo. Verifica que tenga permisos de lectura públicos.");
      }

      const data = await response.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      const count = await procesarJSONExcel(rows);
      await Swal.fire({
        title: '¡Carga exitosa!',
        text: `Se agregaron ${count} vehículos desde Google Sheets.`,
        icon: 'success',
        confirmButtonColor: '#10b981',
        customClass: { popup: 'rounded-2xl' }
      });
      navigate('/');

    } catch (error) {
      Swal.fire('Error', 'Error al importar desde Google Sheets: ' + error.message, 'error');
    } finally {
      setIsUploadingExcel(false);
    }
  };

  const handleExcelUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploadingExcel(true);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      const count = await procesarJSONExcel(rows);
      await Swal.fire({
        title: '¡Carga masiva exitosa!',
        text: `Se agregaron ${count} vehículos al inventario.`,
        icon: 'success',
        confirmButtonColor: '#10b981',
        customClass: { popup: 'rounded-2xl' }
      });
      navigate('/');

    } catch (error) {
      Swal.fire('Error', 'Error al procesar el Excel: ' + error.message, 'error');
    } finally {
      setIsUploadingExcel(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const guardarVehiculo = async (e) => {
    e.preventDefault();
    try {
      if (id) {
        await updateVehiculo(id, formData, imagenes, documentoPdf);
      } else {
        await addVehiculo(formData, imagenes, documentoPdf);
      }

      const { error } = useVehicleStore.getState();
      if (error) {
        if (error.message) {
          Swal.fire('Atención', error.message, 'warning');
        } else {
          Swal.fire('Atención', String(error), 'warning');
        }
        return; // Detiene la navegación
      }
      navigate('/');
    } catch (err) {
      console.error(err);
      Swal.fire('Error inesperado', err.message, 'error');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 transition-colors">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-2">
            {id ? 'Editar Vehículo' : 'Agregar Vehículo Nuevo'}
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            {id ? 'Modifica los datos del vehículo existente.' : 'Completa la información para ingresar un nuevo vehículo al inventario.'}
          </p>
        </div>

        {!id && (
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <button
              onClick={handleGoogleSheetsLink}
              disabled={isUploadingExcel || loading}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-xl font-bold transition-all shadow-sm disabled:opacity-70 w-full sm:w-auto justify-center"
            >
              {isUploadingExcel ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Importando...</>
              ) : (
                <><LinkIcon className="w-5 h-5" /> Importar GSheets</>
              )}
            </button>
            <span className="text-gray-300 dark:text-gray-600 hidden sm:block">o</span>
            <div>
              <input
                type="file"
                accept=".xlsx, .xls"
                className="hidden"
                ref={fileInputRef}
                onChange={handleExcelUpload}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingExcel || loading}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-bold transition-all shadow-sm disabled:opacity-70 w-full sm:w-auto justify-center"
              >
                {isUploadingExcel ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Subiendo...</>
                ) : (
                  <><FileSpreadsheet className="w-5 h-5" /> Subir Excel Local</>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-between mb-8">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center">
            <div className={`flex items-center justify-center w-10 h-10 rounded-full font-bold transition-colors ${step >= i ? 'bg-indigo-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'}`}>
              {step > i ? <CheckCircle2 className="w-6 h-6" /> : i}
            </div>
            {i < 3 && <div className={`w-16 sm:w-32 h-1 mx-2 transition-colors ${step > i ? 'bg-indigo-600' : 'bg-gray-200 dark:bg-gray-700'}`} />}
          </div>
        ))}
      </div>

      <form onSubmit={step === 3 ? guardarVehiculo : (e) => { e.preventDefault(); setStep(step + 1); }} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden transition-colors">

        {step === 1 && (
          <div className="p-8">
            <h2 className="text-xl font-bold mb-6 text-gray-800 dark:text-gray-100">1. Ficha Técnica</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="col-span-1 sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Patente <span className="text-red-500">*</span></label>
                <input type="text" name="patente" value={formData.patente} onChange={handleFichaChange} required className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="EJ: AB123CD" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Categoría <span className="text-red-500">*</span></label>
                <select name="categoria" value={formData.fichaTecnica.categoria} onChange={handleFichaChange} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors">
                  {CATEGORIAS.map(c => <option key={c} value={c} className="text-gray-900">{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tipo de Vehículo <span className="text-red-500">*</span></label>
                <select name="tipoVehiculo" value={formData.fichaTecnica.tipoVehiculo} onChange={handleFichaChange} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors">
                  {(TIPOS_VEHICULO[formData.fichaTecnica.categoria] || []).map(t => <option key={t} value={t} className="text-gray-900">{t}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Marca <span className="text-red-500">*</span></label>
                <input type="text" name="marca" list="marcas-list" value={formData.fichaTecnica.marca} onChange={handleFichaChange} required className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="Toyota" />
                <datalist id="marcas-list">
                  {Object.keys(MARCAS_MODELOS).map(m => <option key={m} value={m} />)}
                </datalist>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Modelo <span className="text-red-500">*</span></label>
                <input type="text" name="modelo" list="modelos-list" value={formData.fichaTecnica.modelo} onChange={handleFichaChange} required className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="Yaris" />
                <datalist id="modelos-list">
                  {(MARCAS_MODELOS[formData.fichaTecnica.marca] || []).map(m => <option key={m} value={m} />)}
                </datalist>
              </div>
              <div className="col-span-1 sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Versión (Opcional)</label>
                <input type="text" name="version" value={formData.fichaTecnica.version} onChange={handleFichaChange} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="GLI 1.5 AT" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Año (Opcional)</label>
                <input type="number" name="anio" value={formData.fichaTecnica.anio} onChange={handleFichaChange} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="2024" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Kilometraje (Opcional)</label>
                <input type="number" name="kilometraje" value={formData.fichaTecnica.kilometraje || ''} onChange={handleFichaChange} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="Ej: 85000" />
              </div>
              <div className="col-span-1 sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Color (Opcional)</label>
                <input
                  type="text"
                  name="color"
                  list="colores-vehiculo-list"
                  maxLength={60}
                  value={formData.fichaTecnica.color || ''}
                  onChange={handleFichaChange}
                  className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors"
                  placeholder="Ej: Blanco, Gris Plata, Negro..."
                />
                <datalist id="colores-vehiculo-list">
                  <option value="Blanco" />
                  <option value="Negro" />
                  <option value="Gris" />
                  <option value="Gris Plata" />
                  <option value="Rojo" />
                  <option value="Azul" />
                  <option value="Verde" />
                  <option value="Amarillo" />
                  <option value="Naranjo" />
                  <option value="Café" />
                  <option value="Beige" />
                  <option value="Burdeo" />
                </datalist>
              </div>
              <div className="col-span-1 sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">VIN (Opcional)</label>
                <input type="text" name="vin" value={formData.fichaTecnica.vin} onChange={handleFichaChange} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="Número de chasis" />
              </div>
              <div className="col-span-1 sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Número de Motor (Opcional)</label>
                <input type="text" name="numeroMotor" value={formData.fichaTecnica.numeroMotor} onChange={handleFichaChange} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="Número de motor" />
              </div>
              </div>

              <h2 className="text-xl font-bold mt-10 mb-2 text-gray-800 dark:text-gray-100 border-t border-gray-200 dark:border-gray-700 pt-8 flex items-center gap-2">
                <Package className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                Carrocería, Carga y Equipo de Frío
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-6">
                Estos datos ayudan al <strong>Asistente IA</strong> a recomendar el vehículo exacto según la carga, medidas y temperatura que necesite el cliente.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tipo de Carrocería (Opcional)</label>
                  <input
                    type="text"
                    name="tipoCarroceria"
                    list="carrocerias-list"
                    value={formData.fichaTecnica.tipoCarroceria || ''}
                    onChange={handleFichaChange}
                    maxLength={120}
                    className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors"
                    placeholder="Ej: Furgón Carga General, Plano, Refrigerado..."
                  />
                  <datalist id="carrocerias-list">
                    {CARROCERIAS_SUGERIDAS.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Capacidad de Carga (kg) (Opcional)</label>
                  <input
                    type="number"
                    min="0"
                    name="capacidadCarga"
                    value={formData.fichaTecnica.capacidadCarga || ''}
                    onChange={handleFichaChange}
                    className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors"
                    placeholder="Ej: 6500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cantidad de Pallets (Opcional)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    name="cantidadPallets"
                    value={formData.fichaTecnica.cantidadPallets || ''}
                    onChange={handleFichaChange}
                    className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors"
                    placeholder="Ej: 11"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Medidas de Carrocería (Largo × Ancho × Alto) (Opcional)</label>
                  <input
                    type="text"
                    name="medidasCarroceria"
                    maxLength={160}
                    value={formData.fichaTecnica.medidasCarroceria || ''}
                    onChange={handleFichaChange}
                    className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors"
                    placeholder="Ej: 6.40 x 2.25 x 2.44 mts"
                  />
                </div>

                <div className="col-span-1 sm:col-span-2 p-4 rounded-xl bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200 dark:border-sky-800/50 space-y-4">
                  <label className="flex items-center justify-between gap-4 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <Snowflake className={`w-5 h-5 ${formData.fichaTecnica.tieneEquipoFrio ? 'text-sky-500' : 'text-gray-400'}`} />
                      <div>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">¿Tiene equipo de frío?</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Activa esta opción si cuenta con cámara refrigerada o congelador.</p>
                      </div>
                    </div>
                    <div className="relative shrink-0">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.fichaTecnica.tieneEquipoFrio)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setFormData((prev) => {
                            const nextEquip = checked
                              ? sanitizeEquipamiento([...(prev.equipamiento || []), 'equipo_frio'])
                              : (prev.equipamiento || []).filter((k) => k !== 'equipo_frio');
                            return {
                              ...prev,
                              equipamiento: nextEquip,
                              fichaTecnica: {
                                ...prev.fichaTecnica,
                                tieneEquipoFrio: checked,
                                marcaEquipoFrio: checked ? prev.fichaTecnica.marcaEquipoFrio : '',
                                temperaturaFrio: checked ? prev.fichaTecnica.temperaturaFrio : '',
                              },
                            };
                          });
                        }}
                        className="sr-only"
                      />
                      <div className={`block w-14 h-8 rounded-full transition-colors ${formData.fichaTecnica.tieneEquipoFrio ? 'bg-sky-500' : 'bg-gray-300 dark:bg-gray-600'}`}></div>
                      <div className={`absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${formData.fichaTecnica.tieneEquipoFrio ? 'translate-x-6' : ''}`}></div>
                    </div>
                  </label>

                  {formData.fichaTecnica.tieneEquipoFrio && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-sky-900 dark:text-sky-200 mb-1">
                          Marca del Equipo de Frío
                        </label>
                        <input
                          type="text"
                          name="marcaEquipoFrio"
                          list="marcas-frio-list"
                          maxLength={80}
                          value={formData.fichaTecnica.marcaEquipoFrio || ''}
                          onChange={handleFichaChange}
                          className="w-full rounded-lg bg-white dark:bg-gray-900 border border-sky-300 dark:border-sky-700 px-4 py-2 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-sky-500 outline-none"
                          placeholder="Ej: Thermo King, Carrier..."
                        />
                        <datalist id="marcas-frio-list">
                          {MARCAS_EQUIPO_FRIO.map((m) => (
                            <option key={m} value={m} />
                          ))}
                        </datalist>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-sky-900 dark:text-sky-200 mb-1">
                          ¿A cuántos grados enfría?
                        </label>
                        <input
                          type="text"
                          name="temperaturaFrio"
                          maxLength={60}
                          value={formData.fichaTecnica.temperaturaFrio || ''}
                          onChange={handleFichaChange}
                          className="w-full rounded-lg bg-white dark:bg-gray-900 border border-sky-300 dark:border-sky-700 px-4 py-2 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-sky-500 outline-none"
                          placeholder="Ej: -18°C, -20°C o 0°C a 5°C"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Switches de Equipamiento y Características */}
              <div className="mt-10 pt-8 border-t border-gray-200 dark:border-gray-700">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                    <SlidersHorizontal className="w-5 h-5 text-[#1b3b8a] dark:text-blue-400" />
                    Equipamiento y Características
                  </h2>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 tabular-nums">
                    {(formData.equipamiento || []).length} seleccionados
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-5">
                  Activa las características del vehículo. Se mostrarán en la ficha técnica y ayudarán al <strong>Asistente IA</strong> a recomendarlo.
                </p>

                <div className="space-y-5">
                  {EQUIPMENT_GROUPS.map((group) => (
                    <div key={group.key}>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2.5">
                        {group.title}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {group.items.map((item) => {
                          const isOn = (formData.equipamiento || []).includes(item.key);
                          const handleToggleEquip = () => {
                            setFormData((prev) => {
                              const current = Array.isArray(prev.equipamiento) ? prev.equipamiento : [];
                              const nextChecked = !current.includes(item.key);
                              const nextEquip = nextChecked
                                ? sanitizeEquipamiento([...current, item.key])
                                : current.filter((k) => k !== item.key);
                              const nextFicha = item.syncFrio
                                ? {
                                    ...prev.fichaTecnica,
                                    tieneEquipoFrio: nextChecked,
                                    marcaEquipoFrio: nextChecked ? prev.fichaTecnica.marcaEquipoFrio : '',
                                    temperaturaFrio: nextChecked ? prev.fichaTecnica.temperaturaFrio : '',
                                  }
                                : prev.fichaTecnica;
                              return { ...prev, equipamiento: nextEquip, fichaTecnica: nextFicha };
                            });
                          };
                          return (
                            <button
                              key={item.key}
                              type="button"
                              role="switch"
                              aria-checked={isOn}
                              onClick={handleToggleEquip}
                              className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                                isOn
                                  ? 'bg-[#1b3b8a]/8 dark:bg-[#1b3b8a]/25 border-[#1b3b8a] dark:border-blue-500'
                                  : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400'
                              }`}
                            >
                              <span
                                className={`text-xs sm:text-sm font-semibold leading-tight ${
                                  isOn ? 'text-[#1b3b8a] dark:text-blue-200' : 'text-zinc-700 dark:text-zinc-300'
                                }`}
                              >
                                {item.label}
                              </span>
                              <span
                                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                                  isOn ? 'bg-[#1b3b8a]' : 'bg-zinc-300 dark:bg-zinc-600'
                                }`}
                              >
                                <span
                                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                                    isOn ? 'translate-x-4.5' : 'translate-x-0.5'
                                  }`}
                                />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <h2 className="text-xl font-bold mt-10 mb-6 text-gray-800 dark:text-gray-100 border-t border-gray-200 dark:border-gray-700 pt-8">Datos Comerciales</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="col-span-1 sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Título de la Publicación (Opcional)</label>
                  <input type="text" name="tituloPublicacion" value={formData.comercial.tituloPublicacion} onChange={handleComercialChange} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="Ej: Toyota Yaris 1.5 GLI AT Excelente Estado" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Precio ($) (Opcional)</label>
                  <input type="number" name="precio" value={formData.comercial.precio} onChange={handleComercialChange} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="Ej: 12500000" />
                </div>
                <div className="flex items-center sm:mt-6">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <div className="relative">
                      <input type="checkbox" name="masIva" checked={formData.comercial.masIva} onChange={handleComercialChange} className="sr-only" />
                      <div className={`block w-14 h-8 rounded-full transition-colors ${formData.comercial.masIva ? 'bg-indigo-600' : 'bg-gray-300 dark:bg-gray-600'}`}></div>
                      <div className={`absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${formData.comercial.masIva ? 'transform translate-x-6' : ''}`}></div>
                    </div>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Aplica +IVA</span>
                  </label>
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <Star className={`w-5 h-5 ${formData.destacado ? 'text-amber-500 fill-amber-500' : 'text-amber-600 dark:text-amber-400'}`} />
                      <div>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">Mostrar en Vehículos Destacados</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Aparecerá en el carrusel grande de la parte superior del catálogo.</p>
                      </div>
                    </div>
                    <div className="relative shrink-0">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.destacado)}
                        onChange={(e) => setFormData(prev => ({ ...prev, destacado: e.target.checked }))}
                        className="sr-only"
                      />
                      <div className={`block w-14 h-8 rounded-full transition-colors ${formData.destacado ? 'bg-amber-500' : 'bg-gray-300 dark:bg-gray-600'}`}></div>
                      <div className={`absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${formData.destacado ? 'translate-x-6' : ''}`}></div>
                    </div>
                  </label>
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción (Opcional)</label>
                  <textarea name="descripcion" value={formData.comercial.descripcion} onChange={handleComercialChange} rows={4} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors resize-none" placeholder="Detalles, estado general, equipamiento adicional..."></textarea>
                </div>
              </div>

              <h2 className="text-xl font-bold mt-10 mb-6 text-gray-800 dark:text-gray-100 border-t border-gray-200 dark:border-gray-700 pt-8">Documento Adjunto</h2>
              <div className="grid grid-cols-1 gap-6">
                <div className="col-span-1">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Autofact / Certificado de Anotaciones Vigentes (PDF, opcional)
                  </label>
                  {!documentoPdf ? (
                    <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-6 text-center hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer relative">
                      <FileText className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">Haz clic para subir archivo</p>
                      <p className="text-xs text-gray-400 mt-1">PDF, DOC, DOCX hasta 5MB</p>
                      <input type="file" accept=".pdf,.doc,.docx" onChange={handleDocumentoUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" title="" />
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="w-6 h-6 text-indigo-500" />
                        <div className="flex flex-col items-start">
                          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 max-w-[200px] sm:max-w-xs truncate">{documentoPdf?.name}</p>
                          {documentoPdf?.url && <a href={documentoPdf.url} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline">Ver documento subido</a>}
                        </div>
                      </div>
                      <button type="button" onClick={eliminarDocumento} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors" title="Eliminar documento">
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
        )}

            {step === 2 && (
              <div className="p-8">
                <h2 className="text-xl font-bold mb-6 text-gray-800 dark:text-gray-100">2. Fotografías y Notas Destacadas</h2>

                {/* Notas importantes para la foto principal */}
                <div className="mb-8 p-5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/50">
                  <div className="flex items-center gap-2 mb-1">
                    <Tag className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">
                      Notas importantes sobre la foto principal
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Estas etiquetas aparecerán destacadas sobre la foto principal en el catálogo (máx. 6).
                  </p>

                  {/* Sugerencias rápidas */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {ETIQUETAS_SUGERIDAS.map((tag) => {
                      const active = (formData.etiquetas || []).includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleEtiqueta(tag)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            active
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                              : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 hover:border-indigo-400'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}{tag}
                        </button>
                      );
                    })}
                  </div>

                  {/* Input personalizado */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={nuevaEtiqueta}
                      maxLength={40}
                      onChange={(e) => setNuevaEtiqueta(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          agregarEtiquetaManual();
                        }
                      }}
                      placeholder="Ej: UN SOLO DUEÑO, FACTURABLE, BENCINA..."
                      className="flex-1 rounded-xl bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 px-3.5 py-2 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-600 outline-none"
                    />
                    <button
                      type="button"
                      onClick={agregarEtiquetaManual}
                      className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" /> Agregar
                    </button>
                  </div>

                  {/* Etiquetas seleccionadas */}
                  {(formData.etiquetas || []).length > 0 && (
                    <div className="mt-4 pt-3 border-t border-indigo-200/60 dark:border-indigo-800/40 flex flex-wrap gap-2 items-center">
                      <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 mr-1">Activas:</span>
                      {formData.etiquetas.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1.5 bg-amber-400 text-neutral-950 text-xs font-black uppercase tracking-wide px-2.5 py-1 rounded-lg shadow-sm"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => toggleEtiqueta(tag)}
                            className="hover:text-red-700 cursor-pointer"
                            aria-label={`Quitar ${tag}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-8 text-center hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer relative">
                    <UploadCloud className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-600 dark:text-gray-300 font-medium">Fotos Sueltas</p>
                    <p className="text-xs text-gray-400 mt-1">Selecciona uno o más archivos</p>
                    <input type="file" multiple accept="image/*" onChange={handleFotoUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" title="Seleccionar fotos" />
                  </div>

                  <div className="flex-1 border-2 border-dashed border-indigo-300 dark:border-indigo-700/50 rounded-xl p-8 text-center hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors cursor-pointer relative bg-indigo-50/30 dark:bg-indigo-900/10">
                    <FolderOpen className="w-10 h-10 text-indigo-400 mx-auto mb-2" />
                    <p className="text-indigo-600 dark:text-indigo-400 font-bold">Seleccionar Carpeta</p>
                    <p className="text-xs text-indigo-400/70 mt-1">Sube todas las fotos de una carpeta</p>
                    <input type="file" webkitdirectory="true" directory="true" multiple accept="image/*" onChange={handleFotoUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" title="Seleccionar carpeta de fotos" />
                  </div>
                </div>

                {imagenes.length > 0 && (
                  <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {imagenes.map((img, idx) => {
                      if (!img) return null;
                      return (
                        <div
                          key={img?.id || idx}
                          draggable
                          onDragStart={(e) => handleDragStart(e, idx)}
                          onDragEnter={(e) => handleDragEnter(e, idx)}
                          onDragEnd={handleDragEnd}
                          onDragOver={(e) => e.preventDefault()}
                          className={`relative aspect-[4/3] rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-900 border-2 transition-all group cursor-move ${idx === 0 ? 'border-indigo-500 shadow-md ring-2 ring-indigo-500/20' : 'border-gray-200 dark:border-gray-700'}`}
                        >
                          <img src={img?.url} alt={`Preview ${idx}`} className="w-full h-full object-cover pointer-events-none" />

                          {idx === 0 && (
                            <div className="absolute top-2 left-2 bg-indigo-600 text-white text-xs font-bold px-2 py-1 rounded shadow flex items-center gap-1 z-10 pointer-events-none">
                              <Star className="w-3 h-3 fill-white" /> Portada
                            </div>
                          )}

                          {idx === 0 && (formData.etiquetas || []).length > 0 && (
                            <div className="absolute top-10 left-2 right-2 flex flex-wrap gap-1 z-10 pointer-events-none">
                              {formData.etiquetas.slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="bg-amber-400/95 text-neutral-950 text-[10px] font-black uppercase tracking-wide px-2 py-0.5 rounded shadow"
                                >
                                  {tag}
                                </span>
                              ))}
                              {formData.etiquetas.length > 3 && (
                                <span className="bg-gray-900/85 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                                  +{formData.etiquetas.length - 3}
                                </span>
                              )}
                            </div>
                          )}

                          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent p-2 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="flex gap-1">
                              <button type="button" onClick={() => moverIzquierda(idx)} disabled={idx === 0} className="p-1.5 bg-white/20 hover:bg-white/40 disabled:opacity-30 rounded backdrop-blur-sm text-white transition-colors" title="Mover a la izquierda">
                                <ArrowLeft className="w-4 h-4" />
                              </button>
                              <button type="button" onClick={() => moverDerecha(idx)} disabled={idx === imagenes.length - 1} className="p-1.5 bg-white/20 hover:bg-white/40 disabled:opacity-30 rounded backdrop-blur-sm text-white transition-colors" title="Mover a la derecha">
                                <ArrowRight className="w-4 h-4" />
                              </button>
                            </div>
                            <button type="button" onClick={() => eliminarFoto(idx)} className="p-1.5 bg-red-500/80 hover:bg-red-500 text-white rounded backdrop-blur-sm transition-colors" title="Eliminar foto">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="p-8">
                <h2 className="text-xl font-bold mb-6 text-gray-800 dark:text-gray-100">3. Enlaces de Publicación</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Web Empresa</label>
                    <input type="url" name="webNativa" value={formData.publicaciones.webNativa} onChange={handleLinksChange} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="https://" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">MercadoLibre</label>
                    <input type="url" name="mercadoLibre" value={formData.publicaciones.mercadoLibre} onChange={handleLinksChange} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="https://" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Autosusados.cl</label>
                    <input type="url" name="autosUsados" value={formData.publicaciones.autosUsados} onChange={handleLinksChange} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="https://" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Facebook Marketplace</label>
                    <input type="url" name="fbMarketplace" value={formData.publicaciones.fbMarketplace} onChange={handleLinksChange} className="w-full rounded-lg bg-transparent border-gray-300 dark:border-gray-600 ring-1 ring-gray-300 dark:ring-gray-600 px-4 py-2 focus:ring-2 focus:ring-indigo-600 dark:text-white outline-none transition-colors" placeholder="https://" />
                  </div>
                </div>
              </div>
            )}

            <div className="bg-gray-50 dark:bg-gray-900/50 p-6 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center transition-colors">
              {step > 1 ? (
                <button type="button" onClick={() => setStep(step - 1)} disabled={loading} className="px-6 py-2.5 text-gray-600 dark:text-gray-400 font-medium hover:text-gray-900 dark:hover:text-white transition-colors disabled:opacity-50">
                  Volver
                </button>
              ) : <div></div>}

              <button type="submit" disabled={loading} className="bg-indigo-600 text-white px-8 py-2.5 rounded-xl font-bold hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:opacity-70">
                {loading ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Guardando...</>
                ) : (
                  <>{step === 3 ? (id ? 'Actualizar Vehículo' : 'Guardar Vehículo') : 'Continuar'} <ChevronRight className="w-5 h-5" /></>
                )}
              </button>
            </div>
          </form>
    </div>
  );
}
