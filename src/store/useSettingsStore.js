import { create } from 'zustand';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

let unsubscribeSettings = null;

export function cleanWhatsAppNumber(raw = '') {
  return String(raw).replace(/\D/g, '').slice(0, 15);
}

export function buildGoogleMapsUrl({ direccion = '', comuna = '', ciudad = '', googleMapsUrl = '' } = {}) {
  const manual = String(googleMapsUrl || '').trim();
  if (/^https?:\/\//i.test(manual)) return manual;
  const query = [direccion, comuna, ciudad, 'Chile'].filter((x) => String(x || '').trim()).join(', ');
  if (!query || query === 'Chile') return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function buildVehicleWhatsAppUrl({ vehiculo, whatsappNumber, whatsappMessage }) {
  const digits = cleanWhatsAppNumber(whatsappNumber);
  if (!digits || !vehiculo?.id) return null;

  const marca = vehiculo.fichaTecnica?.marca || '';
  const modelo = vehiculo.fichaTecnica?.modelo || '';
  const anio = vehiculo.fichaTecnica?.anio || '';
  const nombre = [marca, modelo].filter(Boolean).join(' ') || vehiculo.comercial?.tituloPublicacion || 'este vehículo';
  const precio = vehiculo.comercial?.precio
    ? new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(vehiculo.comercial.precio)
    : '';
  const masIva = vehiculo.comercial?.masIva ? ' + IVA' : '';

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = `${origin}/vehiculo/${vehiculo.id}`;

  const greeting = (whatsappMessage || 'Hola, me interesa este vehículo:').trim();
  const details = `${nombre}${anio ? ` (${anio})` : ''}${precio ? ` - ${precio}${masIva}` : ''}`;
  const fullText = `${greeting}\n*${details}*\n${url}`;

  return `https://wa.me/${digits}?text=${encodeURIComponent(fullText)}`;
}

export const DEFAULT_FOOTER_DESCRIPTION =
  'Compra y venta de vehículos livianos, comerciales, camiones y equipos de frío. Visítanos o contáctanos directo por WhatsApp.';

export const useSettingsStore = create((set, get) => ({
  whatsappNumber: '',
  whatsappMessage: 'Hola, me interesa este vehículo:',
  descripcionEmpresa: DEFAULT_FOOTER_DESCRIPTION,
  direccion: '',
  comuna: '',
  ciudad: '',
  horario: '',
  googleMapsUrl: '',
  telefonoContacto: '',
  emailContacto: '',
  loaded: false,
  saving: false,
  error: null,

  initSettings: () => {
    if (!db) {
      set({ loaded: true });
      return () => {};
    }
    if (unsubscribeSettings) return () => {};

    const ref = doc(db, 'settings', 'general');
    unsubscribeSettings = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          set({
            whatsappNumber: cleanWhatsAppNumber(data?.whatsappNumber || ''),
            whatsappMessage: data?.whatsappMessage || 'Hola, me interesa este vehículo:',
            descripcionEmpresa: data?.descripcionEmpresa ?? DEFAULT_FOOTER_DESCRIPTION,
            direccion: data?.direccion || '',
            comuna: data?.comuna || '',
            ciudad: data?.ciudad || '',
            horario: data?.horario || '',
            googleMapsUrl: data?.googleMapsUrl || '',
            telefonoContacto: data?.telefonoContacto || '',
            emailContacto: data?.emailContacto || '',
            loaded: true,
            error: null,
          });
        } else {
          set({
            whatsappNumber: '',
            whatsappMessage: 'Hola, me interesa este vehículo:',
            descripcionEmpresa: DEFAULT_FOOTER_DESCRIPTION,
            direccion: '',
            comuna: '',
            ciudad: '',
            horario: '',
            googleMapsUrl: '',
            telefonoContacto: '',
            emailContacto: '',
            loaded: true,
            error: null,
          });
        }
      },
      (err) => {
        console.warn('No se pudo cargar settings/general:', err);
        set({ loaded: true, error: err.message });
      }
    );

    return () => {
      if (unsubscribeSettings) {
        unsubscribeSettings();
        unsubscribeSettings = null;
      }
    };
  },

  saveWhatsAppSettings: async ({
    whatsappNumber,
    whatsappMessage,
    descripcionEmpresa,
    direccion,
    comuna,
    ciudad,
    horario,
    googleMapsUrl,
    telefonoContacto,
    emailContacto,
    updatedBy,
  }) => {
    const digits = cleanWhatsAppNumber(whatsappNumber);
    if (!/^\d{8,15}$/.test(digits)) {
      throw new Error('Ingresa un número de WhatsApp válido (incluye código de país, ej: 56963622812).');
    }

    const payload = {
      whatsappNumber: digits,
      whatsappMessage: String(whatsappMessage || '').trim().slice(0, 300),
      descripcionEmpresa: String(descripcionEmpresa ?? get().descripcionEmpresa ?? '').trim().slice(0, 400),
      direccion: String(direccion ?? get().direccion ?? '').trim().slice(0, 200),
      comuna: String(comuna ?? get().comuna ?? '').trim().slice(0, 100),
      ciudad: String(ciudad ?? get().ciudad ?? '').trim().slice(0, 100),
      horario: String(horario ?? get().horario ?? '').trim().slice(0, 200),
      googleMapsUrl: String(googleMapsUrl ?? get().googleMapsUrl ?? '').trim().slice(0, 1000),
      telefonoContacto: String(telefonoContacto ?? get().telefonoContacto ?? '').trim().slice(0, 40),
      emailContacto: String(emailContacto ?? get().emailContacto ?? '').trim().slice(0, 160),
      ...(updatedBy ? { updatedBy: String(updatedBy).trim().toLowerCase().slice(0, 200) } : {}),
      updatedAt: serverTimestamp(),
    };

    set({ saving: true, error: null });
    try {
      const ref = doc(db, 'settings', 'general');
      await setDoc(ref, payload, { merge: true });
      set({
        whatsappNumber: payload.whatsappNumber,
        whatsappMessage: payload.whatsappMessage,
        descripcionEmpresa: payload.descripcionEmpresa || DEFAULT_FOOTER_DESCRIPTION,
        direccion: payload.direccion,
        comuna: payload.comuna,
        ciudad: payload.ciudad,
        horario: payload.horario,
        googleMapsUrl: payload.googleMapsUrl,
        telefonoContacto: payload.telefonoContacto,
        emailContacto: payload.emailContacto,
        saving: false,
      });
    } catch (err) {
      set({ saving: false, error: err.message });
      throw err;
    }
  },

  getWhatsAppUrl: (vehiculo) => {
    const { whatsappNumber, whatsappMessage } = get();
    return buildVehicleWhatsAppUrl({ vehiculo, whatsappNumber, whatsappMessage });
  },
}));
