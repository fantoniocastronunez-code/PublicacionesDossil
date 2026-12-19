import { create } from 'zustand';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { normalizeEmail } from '../config/permissions';

let unsubscribeCompany = null;

export const EMPTY_COMPANY = {
  razonSocial: '',
  rut: '',
  domicilio: '',
  comuna: '',
  region: '',
  representanteNombre: '',
  representanteRut: '',
  representanteNacionalidad: 'chilena',
  ciudadFirma: '',
};

export function isCompanyConfigured(company) {
  return Boolean(
    company?.razonSocial?.trim() &&
      company?.rut?.trim() &&
      company?.domicilio?.trim() &&
      company?.comuna?.trim() &&
      company?.region?.trim() &&
      company?.representanteNombre?.trim() &&
      company?.representanteRut?.trim()
  );
}

export const useCompanyStore = create((set) => ({
  company: { ...EMPTY_COMPANY },
  loaded: false,
  saving: false,
  error: null,

  subscribeCompany: () => {
    if (!db) {
      set({ loaded: true });
      return () => {};
    }
    if (unsubscribeCompany) return () => {};

    const ref = doc(db, 'settings', 'empresa');
    unsubscribeCompany = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() || {};
          set({
            company: {
              razonSocial: data.razonSocial || '',
              rut: data.rut || '',
              domicilio: data.domicilio || '',
              comuna: data.comuna || '',
              region: data.region || '',
              representanteNombre: data.representanteNombre || '',
              representanteRut: data.representanteRut || '',
              representanteNacionalidad: data.representanteNacionalidad || 'chilena',
              ciudadFirma: data.ciudadFirma || '',
            },
            loaded: true,
            error: null,
          });
        } else {
          set({
            company: { ...EMPTY_COMPANY },
            loaded: true,
            error: null,
          });
        }
      },
      (err) => {
        console.warn('No se pudo cargar settings/empresa:', err);
        set({ loaded: true, error: err.message });
      }
    );

    return () => {
      if (unsubscribeCompany) {
        unsubscribeCompany();
        unsubscribeCompany = null;
      }
    };
  },

  resetCompany: () => {
    if (unsubscribeCompany) {
      unsubscribeCompany();
      unsubscribeCompany = null;
    }
    set({ company: { ...EMPTY_COMPANY }, loaded: false, error: null });
  },

  saveCompany: async (data, updatedByEmail = '') => {
    const razonSocial = String(data?.razonSocial || '').trim().slice(0, 200);
    const rut = String(data?.rut || '').trim().slice(0, 30);

    if (!razonSocial) {
      throw new Error('La Razón Social o nombre de la empresa es obligatoria.');
    }
    if (!rut) {
      throw new Error('El RUT de la empresa es obligatorio.');
    }

    const payload = {
      razonSocial,
      rut,
      domicilio: String(data?.domicilio || '').trim().slice(0, 200),
      comuna: String(data?.comuna || '').trim().slice(0, 100),
      region: String(data?.region || '').trim().slice(0, 100),
      representanteNombre: String(data?.representanteNombre || '').trim().slice(0, 160),
      representanteRut: String(data?.representanteRut || '').trim().slice(0, 30),
      representanteNacionalidad: String(data?.representanteNacionalidad || 'chilena').trim().slice(0, 80),
      ciudadFirma: String(data?.ciudadFirma || '').trim().slice(0, 100),
      updatedBy: normalizeEmail(updatedByEmail),
      updatedAt: serverTimestamp(),
    };

    set({ saving: true, error: null });
    try {
      const ref = doc(db, 'settings', 'empresa');
      await setDoc(ref, payload, { merge: true });
      set({
        company: {
          razonSocial: payload.razonSocial,
          rut: payload.rut,
          domicilio: payload.domicilio,
          comuna: payload.comuna,
          region: payload.region,
          representanteNombre: payload.representanteNombre,
          representanteRut: payload.representanteRut,
          representanteNacionalidad: payload.representanteNacionalidad,
          ciudadFirma: payload.ciudadFirma,
        },
        saving: false,
      });
    } catch (err) {
      set({ saving: false, error: err.message });
      throw err;
    }
  },
}));
