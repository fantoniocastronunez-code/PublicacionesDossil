import { create } from 'zustand';
import { db, storage } from '../config/firebase';
import { collection, getDocs, addDoc, doc, updateDoc, serverTimestamp, writeBatch, increment } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { v4 as uuidv4 } from 'uuid';
import { getFechaMillis } from '../utils/dateUtils';
import { sanitizeEquipamiento } from '../config/equipmentOptions';

const sanitizeEtiquetas = (tags) => {
  if (!Array.isArray(tags)) return [];
  return tags
    .filter((t) => typeof t === 'string')
    .map((t) => t.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);
};

const withTimeout = (promise, ms = 15000) => {
  return Promise.race([
    promise,
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error("La operación tardó demasiado. Revisa tu conexión a internet o las Reglas de Seguridad en Firebase.")), ms)
    )
  ]);
};

export const useVehicleStore = create((set, get) => ({
  vehiculos: [],
  loading: false,
  error: null,

  fetchVehiculos: async () => {
    set({ loading: true, error: null });
    try {
      const querySnapshot = await withTimeout(getDocs(collection(db, "vehiculos")));
      const vehiculosData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      vehiculosData.sort((a, b) => getFechaMillis(b.fechaIngreso) - getFechaMillis(a.fechaIngreso));
      set({ vehiculos: vehiculosData, loading: false });
    } catch (error) {
      console.error("Error al obtener vehículos: ", error);
      set({ error: error.message, loading: false });
    }
  },

  addVehiculo: async (nuevoVehiculo, imagenes, documentoPdf) => {
    set({ loading: true, error: null });
    try {
      const urlsFotos = [];
      let urlDocumento = null;

      if (imagenes && imagenes.length > 0) {
        for (const img of imagenes) {
          if (!img) continue; // Previene el error Cannot read properties of undefined

          if (img.file) {
            const fileRef = ref(storage, `vehiculos/${uuidv4()}_${img.file.name}`);
            await uploadBytes(fileRef, img.file);
            const downloadUrl = await getDownloadURL(fileRef);
            urlsFotos.push(downloadUrl);
          } else if (img.url) {
            urlsFotos.push(img.url);
          }
        }
      }

      if (documentoPdf && documentoPdf.file) {
        const docRef = ref(storage, `docs/${uuidv4()}_${documentoPdf.file.name}`);
        await uploadBytes(docRef, documentoPdf.file);
        urlDocumento = await getDownloadURL(docRef);
      }

      // 2. Guardar datos en Firestore
      const vehiculoParaGuardar = {
        ...nuevoVehiculo,
        fotos: urlsFotos,
        documento: urlDocumento,
        etiquetas: sanitizeEtiquetas(nuevoVehiculo.etiquetas),
        equipamiento: sanitizeEquipamiento(nuevoVehiculo.equipamiento),
        destacado: Boolean(nuevoVehiculo.destacado),
        fechaIngreso: serverTimestamp()
      };
      
      delete vehiculoParaGuardar.fotos_temporales;

      const docRef = await withTimeout(addDoc(collection(db, "vehiculos"), vehiculoParaGuardar));
      
      // 3. Actualizar el estado local (optimista)
      set(state => ({
        vehiculos: [{ ...vehiculoParaGuardar, id: docRef.id, fechaIngreso: new Date().toISOString() }, ...state.vehiculos],
        loading: false
      }));

    } catch (error) {
      console.error("Error al guardar el vehículo: ", error);
      set({ error: error.message, loading: false });
    }
  },

  addMultipleVehiculos: async (vehiculosArray) => {
    set({ loading: true, error: null });
    try {
      const batch = writeBatch(db);
      const nuevosVehiculos = [];
      const timestamp = serverTimestamp();

      for (const vehiculo of vehiculosArray) {
        const newRef = doc(collection(db, "vehiculos"));
        const vehiculoParaGuardar = {
          ...vehiculo,
          fotos: [], // Sin fotos iniciales desde Excel
          fechaIngreso: timestamp
        };
        batch.set(newRef, vehiculoParaGuardar);
        
        nuevosVehiculos.push({ ...vehiculoParaGuardar, id: newRef.id, fechaIngreso: new Date().toISOString() });
      }

      await withTimeout(batch.commit());

      set(state => ({
        vehiculos: [...nuevosVehiculos, ...state.vehiculos],
        loading: false
      }));

    } catch (error) {
      console.error("Error al guardar múltiples vehículos: ", error);
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  deleteMultipleVehiculos: async (idsArray) => {
    set({ loading: true, error: null });
    try {
      const batch = writeBatch(db);
      for (const id of idsArray) {
        const vehiculoRef = doc(db, "vehiculos", id);
        batch.delete(vehiculoRef);
      }
      await withTimeout(batch.commit());
      
      set(state => ({
        vehiculos: state.vehiculos.filter(v => !idsArray.includes(v.id)),
        loading: false
      }));
    } catch (error) {
      console.error("Error al eliminar múltiples vehículos: ", error);
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  updateVehiculo: async (id, datosActualizados, imagenes, documentoPdf) => {
    set({ loading: true, error: null });
    try {
      const urlsFotos = [];

      if (imagenes && imagenes.length > 0) {
        for (const img of imagenes) {
          if (!img) continue; // Previene el error Cannot read properties of undefined

          if (img.file) {
            const fileRef = ref(storage, `vehiculos/${uuidv4()}_${img.file.name}`);
            await uploadBytes(fileRef, img.file);
            const downloadUrl = await getDownloadURL(fileRef);
            urlsFotos.push(downloadUrl);
          } else if (img.url) {
            urlsFotos.push(img.url); // Mantiene la URL existente
          }
        }
      }

      const currentVehiculo = get().vehiculos.find(v => v.id === id);
      let urlDocumento = currentVehiculo?.documento || null;

      if (documentoPdf && documentoPdf.file) {
        const docRef = ref(storage, `docs/${uuidv4()}_${documentoPdf.file.name}`);
        await uploadBytes(docRef, documentoPdf.file);
        urlDocumento = await getDownloadURL(docRef);
      } else if (documentoPdf === null) {
        urlDocumento = null;
      }

      // 2. Preparar datos para Firestore
      const vehiculoParaActualizar = {
        ...datosActualizados,
        fotos: urlsFotos,
        documento: urlDocumento,
        etiquetas: sanitizeEtiquetas(datosActualizados.etiquetas),
        equipamiento: sanitizeEquipamiento(datosActualizados.equipamiento),
        destacado: Boolean(datosActualizados.destacado),
      };
      
      delete vehiculoParaActualizar.fotos_temporales;

      // 3. Actualizar en Firestore
      const vehiculoRef = doc(db, "vehiculos", id);
      await withTimeout(updateDoc(vehiculoRef, vehiculoParaActualizar));
      
      // 4. Actualizar el estado local (optimista)
      set(state => ({
        vehiculos: state.vehiculos.map(v => v.id === id ? { ...v, ...vehiculoParaActualizar } : v),
        loading: false
      }));

    } catch (error) {
      console.error("Error al actualizar el vehículo: ", {
        id,
        code: error?.code,
        message: error?.message,
        keys: Object.keys(datosActualizados || {}),
        etiquetasCount: Array.isArray(datosActualizados?.etiquetas) ? datosActualizados.etiquetas.length : 0,
        fotosCount: Array.isArray(imagenes) ? imagenes.length : 0,
      });
      set({ error: error.code === 'permission-denied' ? `Sin permisos para guardar (ID: ${id}). Revisa tu sesión o recarga con Ctrl+Shift+R.` : error.message, loading: false });
    }
  },

  togglePagoPublicacion: async (id, isPaid) => {
    set({ error: null }); // Opcional, sin loading global para no bloquear la UI bruscamente
    try {
      const vehiculoRef = doc(db, "vehiculos", id);
      await withTimeout(updateDoc(vehiculoRef, { pagoPublicacion: isPaid }));
      
      set(state => ({
        vehiculos: state.vehiculos.map(v => v.id === id ? { ...v, pagoPublicacion: isPaid } : v)
      }));
    } catch (error) {
      console.error("Error al actualizar estado de pago: ", error);
      set({ error: error.message });
      throw error;
    }
  },

  toggleDestacado: async (id, isDestacado) => {
    set({ error: null });
    try {
      const vehiculoRef = doc(db, "vehiculos", id);
      await withTimeout(updateDoc(vehiculoRef, { destacado: Boolean(isDestacado) }));

      set(state => ({
        vehiculos: state.vehiculos.map(v =>
          v.id === id ? { ...v, destacado: Boolean(isDestacado) } : v
        )
      }));
    } catch (error) {
      console.error("Error al actualizar destacado: ", error);
      set({ error: error.message });
      throw error;
    }
  },

  registrarVisita: async (id) => {
    if (!id) return;
    try {
      const storageKey = `dossil_visita_${id}`;
      if (typeof window !== 'undefined' && window.sessionStorage.getItem(storageKey)) {
        return;
      }
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(storageKey, '1');
      }

      const vehiculoRef = doc(db, "vehiculos", id);
      await updateDoc(vehiculoRef, { visitas: increment(1) });

      set(state => ({
        vehiculos: state.vehiculos.map(v =>
          v.id === id ? { ...v, visitas: (Number(v.visitas) || 0) + 1 } : v
        )
      }));
    } catch (error) {
      console.warn("No se pudo registrar la visita:", error);
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem(`dossil_visita_${id}`);
      }
    }
  }
}));
