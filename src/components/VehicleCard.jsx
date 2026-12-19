import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, KeyRound, ExternalLink, Globe, Share2, ArrowRight, Eye } from 'lucide-react';
import { useVehicleStore } from '../store/useVehicleStore';
import { useAuthStore } from '../store/useAuthStore';
import ChileanPlate from './ChileanPlate';

export default function VehicleCard({ vehiculo, selectable = false, isSelected = false, onSelect = () => {} }) {
  const { togglePagoPublicacion } = useVehicleStore();
  const { user, isSuperAdmin, isAuthorized, isActive, can } = useAuthStore();

  const isStaff = Boolean(user?.emailVerified && (isSuperAdmin || (isAuthorized && isActive)));
  const canTogglePago = can('togglePago') || can('edit');
  const canPublish = can('publish');
  const [updatingPago, setUpdatingPago] = useState(false);

  const togglePago = async () => {
    if (!canTogglePago) return;
    setUpdatingPago(true);
    try {
      await togglePagoPublicacion(vehiculo.id, !vehiculo.pagoPublicacion);
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingPago(false);
    }
  };

  const linksActivos = Object.values(vehiculo.publicaciones || {}).filter(Boolean).length;
  const imagenPrincipal =
    vehiculo.fotos?.[0] ||
    'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80&w=800';

  const marca = vehiculo.fichaTecnica?.marca || '';
  const modelo = vehiculo.fichaTecnica?.modelo || '';
  const anio = vehiculo.fichaTecnica?.anio || '';
  const marcaModelo = [marca, modelo].filter(Boolean).join(' ') || vehiculo.comercial?.tituloPublicacion || 'Vehículo';
  const tituloStaff = vehiculo.comercial?.tituloPublicacion || marcaModelo;
  const precioFormatted = vehiculo.comercial?.precio
    ? new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(vehiculo.comercial.precio)
    : null;

  // Vista pública de compra-venta (sin sesión o sin permisos de equipo):
  // Solo foto, marca (destacada), modelo, año y precio. Sin pagado/no pagado ni datos internos.
  if (!isStaff) {
    return (
      <Link
        to={`/vehiculo/${vehiculo.id}`}
        className="group bg-white dark:bg-gray-800/95 rounded-2xl shadow-sm hover:shadow-xl hover:shadow-indigo-500/10 border border-gray-200 dark:border-gray-700/80 hover:border-indigo-300 dark:hover:border-indigo-500/50 overflow-hidden transition-all duration-300 flex flex-col h-full transform hover:-translate-y-1"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-gray-100 dark:bg-gray-900">
          <img
            src={imagenPrincipal}
            alt={marcaModelo}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/30 to-transparent absolute opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
        </div>

        <div className="p-5 flex-grow flex flex-col">
          <div className="flex items-start justify-between gap-2.5">
            <h3
              className="text-xl sm:text-2xl font-black uppercase tracking-tight text-gray-900 dark:text-white leading-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors break-words"
              title={marca || marcaModelo}
            >
              {marca || marcaModelo}
            </h3>
            {anio && (
              <span className="shrink-0 inline-flex items-center gap-1 bg-gray-100 dark:bg-gray-700/80 text-gray-700 dark:text-gray-200 text-xs font-bold px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-600/70 mt-0.5">
                <Calendar className="w-3 h-3 text-gray-500 dark:text-gray-400" />
                {anio}
              </span>
            )}
          </div>

          {marca && modelo && (
            <p
              className="text-sm sm:text-base font-semibold text-gray-500 dark:text-gray-300/85 mt-1 line-clamp-2"
              title={modelo}
            >
              {modelo}
            </p>
          )}

          <div className="mt-auto pt-4">
            <div className="border-t border-gray-100 dark:border-gray-700/70 pt-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                {precioFormatted ? (
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 tracking-tight">
                      {precioFormatted}
                    </span>
                    {vehiculo.comercial?.masIva && (
                      <span className="text-[11px] font-bold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full">
                        + IVA
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                    Consultar precio
                  </span>
                )}
              </div>
              <span className="shrink-0 w-9 h-9 rounded-xl bg-gray-100 dark:bg-gray-700/70 group-hover:bg-indigo-600 text-gray-500 dark:text-gray-300 group-hover:text-white flex items-center justify-center transition-colors">
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  // Vista interna para equipo autorizado / Super Admin
  return (
    <div
      className={`group relative bg-white dark:bg-gray-800 rounded-2xl shadow-sm hover:shadow-xl border overflow-hidden transition-all duration-300 flex flex-col h-full transform hover:-translate-y-1 ${
        isSelected
          ? 'border-red-500 ring-2 ring-red-500 ring-opacity-50'
          : 'border-gray-200 dark:border-gray-700'
      }`}
    >
      {selectable && (
        <div className="absolute top-3 left-3 z-10">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onSelect(vehiculo.id)}
            className="w-6 h-6 rounded text-red-600 focus:ring-red-500 border-gray-300 cursor-pointer shadow-sm"
          />
        </div>
      )}

      <div className="absolute top-3 right-3 z-10 flex flex-col gap-2 items-end">
        {linksActivos > 0 && (
          <div className="bg-indigo-600/90 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm pointer-events-none">
            <Globe className="w-3 h-3" /> {linksActivos} Pub.
          </div>
        )}
        {canTogglePago ? (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              togglePago();
            }}
            disabled={updatingPago}
            className={`backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer ${
              vehiculo.pagoPublicacion
                ? 'bg-green-500/90 text-white hover:bg-green-600/90'
                : 'bg-red-500/90 text-white hover:bg-red-600/90'
            }`}
            title={vehiculo.pagoPublicacion ? 'Marcar como No Pagada' : 'Marcar como Pagada'}
          >
            {vehiculo.pagoPublicacion ? 'Pagada' : 'No Pagada'}
          </button>
        ) : (
          <span
            className={`backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm pointer-events-none ${
              vehiculo.pagoPublicacion ? 'bg-green-500/90 text-white' : 'bg-red-500/90 text-white'
            }`}
          >
            {vehiculo.pagoPublicacion ? 'Pagada' : 'No Pagada'}
          </span>
        )}
      </div>

      <Link
        to={`/vehiculo/${vehiculo.id}`}
        className="relative aspect-[4/3] overflow-hidden bg-gray-100 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 block"
      >
        <img
          src={imagenPrincipal}
          alt={tituloStaff}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </Link>

      <div className="p-5 flex-grow flex flex-col">
        <div className="flex justify-between items-start mb-2 gap-2">
          <Link
            to={`/vehiculo/${vehiculo.id}`}
            className="text-xl font-bold text-gray-900 dark:text-white leading-tight line-clamp-2 hover:text-indigo-600 transition-colors"
            title={tituloStaff}
          >
            {tituloStaff}
          </Link>
          <ChileanPlate patente={vehiculo.patente} size="sm" className="shrink-0 mt-0.5" />
        </div>

        {vehiculo.fichaTecnica?.tipoVehiculo && (
          <div className="mb-2">
            <span className="text-xs font-semibold bg-gray-100 dark:bg-gray-700/50 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-md border border-gray-200 dark:border-gray-600/50">
              {vehiculo.fichaTecnica.tipoVehiculo}
            </span>
          </div>
        )}

        {precioFormatted && (
          <div className="mb-4 flex items-end gap-2">
            <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{precioFormatted}</span>
            {vehiculo.comercial?.masIva && (
              <span className="text-xs font-bold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 px-2 py-1 rounded-full mb-1">
                + IVA
              </span>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 mt-auto mb-4 text-xs sm:text-sm">
          <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
            <Calendar className="w-4 h-4 shrink-0" /> {anio}
          </div>
          <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
            <KeyRound className="w-4 h-4 shrink-0" /> {vehiculo.fichaTecnica?.numeroMotor ? 'OK' : 'Pend.'}
          </div>
          <div className="flex items-center justify-end gap-1 text-gray-500 dark:text-gray-400" title="Visitas">
            <Eye className="w-4 h-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
            <span className="font-semibold">{Number(vehiculo.visitas || 0).toLocaleString('es-CL')}</span>
          </div>
        </div>

        <div className="flex gap-2">
          {canPublish && (
            <Link
              to={`/vehiculo/${vehiculo.id}/publicar`}
              className="flex items-center justify-center bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 font-medium px-4 py-2.5 rounded-xl transition-colors border border-green-100 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-800/80"
              title="Preparar Publicación"
            >
              <Share2 className="w-5 h-5" />
            </Link>
          )}
          <Link
            to={`/vehiculo/${vehiculo.id}`}
            className="flex-1 flex items-center justify-center gap-2 bg-gray-50 dark:bg-gray-700/50 text-indigo-600 dark:text-indigo-400 font-medium py-2.5 rounded-xl transition-colors border border-gray-100 dark:border-gray-600 hover:bg-indigo-50 dark:hover:bg-gray-700"
          >
            Ver Ficha <ExternalLink className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
