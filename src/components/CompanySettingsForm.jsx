import { useEffect, useState } from 'react';
import { Building2, Save, Loader2, CheckCircle2 } from 'lucide-react';
import Swal from 'sweetalert2';
import { useCompanyStore, isCompanyConfigured } from '../store/useCompanyStore';
import { useAuthStore } from '../store/useAuthStore';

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

export default function CompanySettingsForm({ compact = false, onSaved = null }) {
  const user = useAuthStore((s) => s.user);
  const { company, saving, saveCompany } = useCompanyStore();
  const [form, setForm] = useState(company);

  useEffect(() => {
    setForm(company);
  }, [company]);

  const configured = isCompanyConfigured(company);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await saveCompany(form, user?.email || '');
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Datos de la empresa guardados',
        showConfirmButton: false,
        timer: 2500,
      });
      if (typeof onSaved === 'function') onSaved();
    } catch (err) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  const inputClass =
    'w-full rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white focus:ring-2 focus:ring-[#1b3b8a] focus:border-[#1b3b8a] outline-none transition-colors';
  const labelClass =
    'block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5';

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 rounded-xl ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#1b3b8a] text-white flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white leading-tight">
              Datos de la Empresa (Parte Vendedora)
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              Se utilizan automáticamente en todos los contratos de compraventa PDF.
            </p>
          </div>
        </div>

        {configured ? (
          <span className="self-start sm:self-center inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" /> Configurada
          </span>
        ) : (
          <span className="self-start sm:self-center text-xs font-bold px-3 py-1 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            Faltan datos
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className={labelClass}>
            Razón Social / Nombre Empresa <span className="text-[#dc2626]">*</span>
          </label>
          <input
            type="text"
            required
            maxLength={200}
            value={form.razonSocial}
            onChange={handleChange('razonSocial')}
            placeholder="Ej: AUTOMOTRIZ DOSSIL LIMITADA"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>
            RUT Empresa <span className="text-[#dc2626]">*</span>
          </label>
          <input
            type="text"
            required
            maxLength={30}
            value={form.rut}
            onChange={handleChange('rut')}
            placeholder="Ej: 76.123.456-7"
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label className={labelClass}>Ciudad de Firma por Defecto</label>
          <input
            type="text"
            maxLength={100}
            value={form.ciudadFirma}
            onChange={handleChange('ciudadFirma')}
            placeholder="Ej: Santiago"
            className={inputClass}
          />
        </div>

        <div className="md:col-span-2">
          <label className={labelClass}>Domicilio Comercial</label>
          <input
            type="text"
            maxLength={200}
            value={form.domicilio}
            onChange={handleChange('domicilio')}
            placeholder="Ej: Av. Américo Vespucio 1234"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Comuna</label>
          <input
            type="text"
            maxLength={100}
            value={form.comuna}
            onChange={handleChange('comuna')}
            placeholder="Ej: Maipú"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Región</label>
          <input
            type="text"
            list="regiones-chile-empresa"
            maxLength={100}
            value={form.region}
            onChange={handleChange('region')}
            placeholder="Ej: Metropolitana de Santiago"
            className={inputClass}
          />
          <datalist id="regiones-chile-empresa">
            {REGIONES_CHILE.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </div>

        <div className="md:col-span-2 pt-3 border-t border-zinc-200 dark:border-zinc-800">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#1b3b8a] dark:text-blue-400">
            Representante Legal
          </p>
        </div>

        <div className="md:col-span-2">
          <label className={labelClass}>Nombre Completo Representante Legal</label>
          <input
            type="text"
            maxLength={160}
            value={form.representanteNombre}
            onChange={handleChange('representanteNombre')}
            placeholder="Ej: Juan Pérez González"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Cédula de Identidad (RUT)</label>
          <input
            type="text"
            maxLength={30}
            value={form.representanteRut}
            onChange={handleChange('representanteRut')}
            placeholder="Ej: 12.345.678-9"
            className={`${inputClass} font-mono`}
          />
        </div>

        <div>
          <label className={labelClass}>Nacionalidad</label>
          <input
            type="text"
            maxLength={80}
            value={form.representanteNacionalidad}
            onChange={handleChange('representanteNacionalidad')}
            placeholder="chilena"
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-zinc-200 dark:border-zinc-800 flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 bg-[#1b3b8a] hover:bg-[#142c68] text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Guardar Datos de Empresa
        </button>
      </div>
    </form>
  );
}
