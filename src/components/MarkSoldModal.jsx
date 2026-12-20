import { useState } from 'react';
import { X, BadgeCheck, Loader2 } from 'lucide-react';
import Swal from 'sweetalert2';
import { useSalesStore } from '../store/useSalesStore';
import { useVehicleStore } from '../store/useVehicleStore';
import { useAuthStore } from '../store/useAuthStore';
import { formatCLPNumber, formatRutDisplay, getTodayISO } from '../utils/numberToWords';
import { detectContractType } from '../utils/contractType';
import ChileanPlate from './ChileanPlate';

const FORMAS_PAGO = [
  'Contado efectivo',
  'Transferencia electrónica',
  'Vale vista',
  'Pie + Crédito automotriz',
  'Financiamiento / Leasing',
  'Otro',
];

export default function MarkSoldModal({ vehiculo, onClose, onSuccess }) {
  const user = useAuthStore((s) => s.user);
  const { registrarVentaYMarcarVendido, saving } = useSalesStore();
  const liberarFotosVehiculo = useVehicleStore((s) => s.liberarFotosVehiculo);
  const hasFotos = Array.isArray(vehiculo?.fotos) && vehiculo.fotos.length > 0;

  const initialPrecio = vehiculo?.comercial?.precio
    ? String(vehiculo.comercial.precio).replace(/[^\d]/g, '')
    : '';

  const [form, setForm] = useState({
    precio: initialPrecio,
    fechaVenta: getTodayISO(),
    tipoContrato: detectContractType(vehiculo),
    formaPago: 'Transferencia electrónica',
    compradorNombre: '',
    compradorRut: '',
    notas: '',
    borrarFotos: hasFotos,
  });

  if (!vehiculo) return null;

  const nombreVehiculo =
    [vehiculo.fichaTecnica?.marca, vehiculo.fichaTecnica?.modelo, vehiculo.fichaTecnica?.anio]
      .filter(Boolean)
      .join(' ') || vehiculo.comercial?.tituloPublicacion || 'Vehículo';

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const ventaId = await registrarVentaYMarcarVendido({
        vehiculo,
        precio: form.precio,
        fechaVenta: form.fechaVenta,
        tipoContrato: form.tipoContrato,
        formaPago: form.formaPago,
        compradorNombre: form.compradorNombre,
        compradorRut: form.compradorRut,
        notas: form.notas,
        vendedorEmail: user?.email || '',
      });

      if (form.borrarFotos && hasFotos) {
        try {
          await liberarFotosVehiculo(vehiculo.id);
        } catch (imgErr) {
          console.warn('Venta registrada, pero no se pudieron borrar algunas fotos:', imgErr);
        }
      }

      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title:
          form.borrarFotos && hasFotos
            ? 'Vendido, datos conservados y fotos liberadas de Storage'
            : 'Vehículo marcado como vendido y registrado en el informe',
        showConfirmButton: false,
        timer: 3200,
      });

      if (typeof onSuccess === 'function') onSuccess(ventaId);
      onClose();
    } catch (err) {
      Swal.fire('Error', `No se pudo marcar como vendido: ${err.message}`, 'error');
    }
  };

  const inputClass =
    'w-full rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-white focus:ring-2 focus:ring-[#1b3b8a] focus:border-[#1b3b8a] outline-none transition-colors';
  const labelClass =
    'block text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 mb-1.5';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#14171d] border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl w-full max-w-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#dc2626] text-white flex items-center justify-center shrink-0">
              <BadgeCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-zinc-900 dark:text-white leading-tight">
                Marcar como Vendido
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                Se registrará en el Informe de Ventas Mensuales.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3">
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-zinc-900 dark:text-white truncate">
                {nombreVehiculo}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {form.tipoContrato === 'pesado' ? 'Vehículo Pesado' : 'Vehículo Liviano'}
              </p>
            </div>
            {vehiculo.patente && <ChileanPlate patente={vehiculo.patente} size="sm" />}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelClass}>
                Precio de venta final (CLP) <span className="text-[#dc2626]">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 font-bold text-sm">
                  $
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={formatCLPNumber(form.precio)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      precio: e.target.value.replace(/[^\d]/g, ''),
                    }))
                  }
                  placeholder="39.980.000"
                  className={`${inputClass} pl-7 font-bold tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>
                Fecha de venta <span className="text-[#dc2626]">*</span>
              </label>
              <input
                type="date"
                required
                value={form.fechaVenta}
                onChange={(e) => setForm((prev) => ({ ...prev, fechaVenta: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Categoría</label>
              <select
                value={form.tipoContrato}
                onChange={(e) => setForm((prev) => ({ ...prev, tipoContrato: e.target.value }))}
                className={inputClass}
              >
                <option value="liviano">Liviano</option>
                <option value="pesado">Pesado</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Forma de pago</label>
              <select
                value={form.formaPago}
                onChange={(e) => setForm((prev) => ({ ...prev, formaPago: e.target.value }))}
                className={inputClass}
              >
                {FORMAS_PAGO.map((fp) => (
                  <option key={fp} value={fp}>
                    {fp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Comprador (opcional)</label>
              <input
                type="text"
                value={form.compradorNombre}
                onChange={(e) => setForm((prev) => ({ ...prev, compradorNombre: e.target.value }))}
                placeholder="Nombre o empresa"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>RUT comprador (opcional)</label>
              <input
                type="text"
                value={form.compradorRut}
                onChange={(e) => setForm((prev) => ({ ...prev, compradorRut: e.target.value }))}
                onBlur={() =>
                  setForm((prev) => ({
                    ...prev,
                    compradorRut: formatRutDisplay(prev.compradorRut),
                  }))
                }
                placeholder="12.345.678-9"
                className={`${inputClass} font-mono`}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>Notas (opcional)</label>
              <input
                type="text"
                maxLength={300}
                value={form.notas}
                onChange={(e) => setForm((prev) => ({ ...prev, notas: e.target.value }))}
                placeholder="Ej: Retiro acordado el lunes, saldo pagado..."
                className={inputClass}
              />
            </div>

            {hasFotos && (
              <label className="sm:col-span-2 flex items-start gap-2.5 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.borrarFotos)}
                  onChange={(e) => setForm((prev) => ({ ...prev, borrarFotos: e.target.checked }))}
                  className="mt-0.5 w-4 h-4 rounded border-zinc-300 text-[#dc2626] focus:ring-[#dc2626] cursor-pointer shrink-0"
                />
                <div className="text-xs leading-snug">
                  <span className="font-bold text-zinc-900 dark:text-white block">
                    Borrar las {vehiculo.fotos.length} fotos para ahorrar almacenamiento
                  </span>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    Todos los datos del vehículo y la venta se conservan intactos y se mostrará el ícono de <strong>VENDIDO</strong>.
                  </span>
                </div>
              </label>
            )}
          </div>

          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 rounded-lg text-sm font-bold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-[#dc2626] hover:bg-[#b91c1c] text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <BadgeCheck className="w-4 h-4" />}
              Confirmar Vendido
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
