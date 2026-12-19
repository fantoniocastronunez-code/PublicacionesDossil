import { create } from 'zustand';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

let unsubscribeSettings = null;

export function cleanWhatsAppNumber(raw = '') {
  return String(raw).replace(/\D/g, '').slice(0, 15);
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

export const useSettingsStore = create((set, get) => ({
  whatsappNumber: '',
  whatsappMessage: 'Hola, me interesa este vehículo:',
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
            loaded: true,
            error: null,
          });
        } else {
          set({
            whatsappNumber: '',
            whatsappMessage: 'Hola, me interesa este vehículo:',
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

  saveWhatsAppSettings: async ({ whatsappNumber, whatsappMessage }) => {
    const digits = cleanWhatsAppNumber(whatsappNumber);
    if (!/^\d{8,15}$/.test(digits)) {
      throw new Error('Ingresa un número de WhatsApp válido (incluye código de país, ej: 56963622812).');
    }
    set({ saving: true, error: null });
    try {
      const ref = doc(db, 'settings', 'general');
      await setDoc(
        ref,
        {
          whatsappNumber: digits,
          whatsappMessage: (whatsappMessage || '').trim().slice(0, 300),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      set({
        whatsappNumber: digits,
        whatsappMessage: (whatsappMessage || '').trim().slice(0, 300),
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
