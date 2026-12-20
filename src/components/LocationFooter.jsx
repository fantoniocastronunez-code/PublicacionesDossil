import { Link } from 'react-router-dom';
import { MapPin, Clock, Phone, Mail, MessageCircle, Navigation, Settings } from 'lucide-react';
import {
  useSettingsStore,
  buildGoogleMapsUrl,
  cleanWhatsAppNumber,
  DEFAULT_FOOTER_DESCRIPTION,
} from '../store/useSettingsStore';
import { useAuthStore } from '../store/useAuthStore';

export default function LocationFooter() {
  const {
    whatsappNumber,
    descripcionEmpresa,
    direccion,
    comuna,
    ciudad,
    horario,
    googleMapsUrl,
    telefonoContacto,
    emailContacto,
    loaded,
  } = useSettingsStore();
  const isSuperAdmin = useAuthStore((s) => s.isSuperAdmin);

  const mapsHref = buildGoogleMapsUrl({ direccion, comuna, ciudad, googleMapsUrl });
  const waDigits = cleanWhatsAppNumber(whatsappNumber);
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent('Hola, quiero consultar sobre cómo llegar a Dossil Automotriz.')}`
    : null;

  const fullAddress = [direccion, comuna, ciudad].filter((x) => String(x || '').trim()).join(', ');
  const hasLocationInfo = Boolean(fullAddress || horario || telefonoContacto || emailContacto || mapsHref);

  // Si aún no se configura la dirección, no mostramos bloques vacíos al público
  if (loaded && !hasLocationInfo && !waHref && !isSuperAdmin) {
    return null;
  }

  return (
    <footer className="mt-12 bg-white dark:bg-[#111318] border-t border-zinc-200 dark:border-zinc-800 transition-colors print:hidden">
      <div className="flex h-[3px] w-full">
        <div className="w-2/3 bg-[#1b3b8a]" />
        <div className="w-1/3 bg-[#dc2626]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Identidad */}
          <div className="lg:col-span-4 space-y-3">
            <img
              src="/Logo-Automotriz-Dossil.png"
              alt="Dossil Automotriz"
              className="h-12 w-auto object-contain"
            />
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-sm whitespace-pre-wrap">
              {(descripcionEmpresa || '').trim() || DEFAULT_FOOTER_DESCRIPTION}
            </p>
          </div>

          {/* Datos para llegar */}
          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#1b3b8a] dark:text-blue-400">
              Cómo llegar a Dossil Automotriz
            </h3>

            {hasLocationInfo ? (
              <ul className="space-y-2.5 text-sm text-zinc-700 dark:text-zinc-300">
                {fullAddress && (
                  <li className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5" />
                    <span className="font-semibold">{fullAddress}</span>
                  </li>
                )}
                {horario && (
                  <li className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400 shrink-0 mt-0.5" />
                    <span>{horario}</span>
                  </li>
                )}
                {telefonoContacto && (
                  <li className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400 shrink-0" />
                    <a
                      href={`tel:${telefonoContacto.replace(/[^\d+]/g, '')}`}
                      className="hover:underline font-medium tabular-nums"
                    >
                      {telefonoContacto}
                    </a>
                  </li>
                )}
                {emailContacto && (
                  <li className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400 shrink-0" />
                    <a href={`mailto:${emailContacto}`} className="hover:underline break-all">
                      {emailContacto}
                    </a>
                  </li>
                )}
              </ul>
            ) : isSuperAdmin ? (
              <div className="rounded-lg border border-dashed border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/20 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
                <span>Aún no configuras la dirección y el enlace de Google Maps.</span>
                <Link
                  to="/admin/usuarios"
                  className="inline-flex items-center gap-1 font-bold underline shrink-0"
                >
                  <Settings className="w-3.5 h-3.5" /> Configurar
                </Link>
              </div>
            ) : null}
          </div>

          {/* Botones de acción: Google Maps + WhatsApp */}
          <div className="lg:col-span-3 flex flex-col gap-2.5">
            {mapsHref && (
              <a
                href={mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-[#1b3b8a] hover:bg-[#142c68] text-white font-bold text-sm px-5 py-3 rounded-lg transition-colors shadow-xs"
              >
                <Navigation className="w-4 h-4" />
                Abrir en Google Maps
              </a>
            )}
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-5 py-3 rounded-lg transition-colors shadow-xs"
              >
                <MessageCircle className="w-4 h-4" />
                Contactar por WhatsApp
              </a>
            )}
          </div>
        </div>

        <div className="mt-8 pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span>© {new Date().getFullYear()} Dossil Automotriz. Todos los derechos reservados.</span>
          <Link to="/compramos-tu-vehiculo" className="font-semibold text-[#dc2626] hover:underline">
            ¿Vendes tu vehículo? Cotiza aquí
          </Link>
        </div>
      </div>
    </footer>
  );
}
