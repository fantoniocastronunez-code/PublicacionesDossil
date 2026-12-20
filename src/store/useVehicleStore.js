import { create } from 'zustand';
import { db, storage } from '../config/firebase';
import {
  collection,
  getDocs,
  getDoc,
  addDoc,
  doc,
  setDoc,
  updateDoc,
  deleteField,
  serverTimestamp,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { v4 as uuidv4 } from 'uuid';
import { getFechaMillis } from '../utils/dateUtils';
import { sanitizeEquipamiento } from '../config/equipmentOptions';
import { compressImageFile } from '../utils/imageCompress';
import { useAuthStore } from './useAuthStore';

const sanitizeEtiquetas = (tags) => {
  if (!Array.isArray(tags)) return [];
  return tags
    .filter((t) => typeof t === 'string')
    .map((t) => t.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);
};

/**
 * Extrae el path interno de Firebase Storage desde una download URL y la elimina de forma segura.
 * Ignora URLs externas o archivos que ya fueron borrados.
 */
function extractStoragePath(url) {
  if (!url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes('firebasestorage.googleapis.com')) return null;
    const match = parsed.pathname.match(/\/o\/([^?]+)/);
    if (!match?.[1]) return null;
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

async function deleteStorageUrls(urls = []) {
  const uniquePaths = Array.from(
    new Set(urls.map((u) => extractStoragePath(u)).filter(Boolean))
  );
  if (uniquePaths.length === 0) return { deleted: 0, failed: 0 };

  let deleted = 0;
  let failed = 0;
  await Promise.all(
    uniquePaths.map(async (path) => {
      try {
        await deleteObject(ref(storage, path));
        deleted += 1;
      } catch (err) {
        if (err?.code === 'storage/object-not-found') {
          deleted += 1;
        } else {
          console.warn('No se pudo eliminar archivo de Storage:', path, err?.code || err?.message);
          failed += 1;
        }
      }
    })
  );
  return { deleted, failed };
}

const withTimeout = (promise, ms = 15000) => {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(
        () =>
          reject(
            new Error(
              'La operación tardó demasiado. Revisa tu conexión a internet o las Reglas de Seguridad en Firebase.'
            )
          ),
        ms
      )
    ),
  ]);
};

function isCurrentUserStaff() {
  const { user, isSuperAdmin, isAuthorized, isActive } = useAuthStore.getState();
  return Boolean(user?.emailVerified && (isSuperAdmin || (isAuthorized && isActive)));
}

/**
 * Separa los campos privados (VIN, N° Motor, URL documento PDF, estado de pago)
 * del documento público `vehiculos/{id}` hacia la subcolección `privado/datos`.
 */
function splitVehiclePublicAndPrivate(data = {}, overrideDocUrl = undefined) {
  const ft = { ...(data.fichaTecnica || {}) };
  const vin = ft.vin ?? '';
  const numeroMotor = ft.numeroMotor ?? '';
  delete ft.vin;
  delete ft.numeroMotor;

  const publicData = {
    ...data,
    fichaTecnica: ft,
  };
  delete publicData.documento;
  delete publicData.pagoPublicacion;
  delete publicData.fotos_temporales;

  const privateData = {
    vin: vin ? String(vin).slice(0, 120) : null,
    numeroMotor: numeroMotor ? String(numeroMotor).slice(0, 120) : null,
    documento:
      overrideDocUrl !== undefined
        ? overrideDocUrl
        : data.documento !== undefined
          ? data.documento
          : null,
    pagoPublicacion: Boolean(data.pagoPublicacion),
    updatedAt: serverTimestamp(),
  };

  return { publicData, privateData, rawVin: vin, rawMotor: numeroMotor };
}

function mergePrivateIntoVehicle(vehiculo, privData) {
  if (!privData) return vehiculo;
  return {
    ...vehiculo,
    fichaTecnica: {
      ...(vehiculo.fichaTecnica || {}),
      vin: privData.vin ?? vehiculo.fichaTecnica?.vin ?? '',
      numeroMotor: privData.numeroMotor ?? vehiculo.fichaTecnica?.numeroMotor ?? '',
    },
    documento: privData.documento ?? vehiculo.documento ?? null,
    pagoPublicacion:
      privData.pagoPublicacion !== undefined
        ? Boolean(privData.pagoPublicacion)
        : Boolean(vehiculo.pagoPublicacion),
    _privateLoaded: true,
  };
}

export const useVehicleStore = create((set, get) => ({
  vehiculos: [],
  loading: false,
  error: null,

  fetchVehiculos: async () => {
    set({ loading: true, error: null });
    try {
      const querySnapshot = await withTimeout(getDocs(collection(db, 'vehiculos')));
      const vehiculosData = querySnapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      vehiculosData.sort((a, b) => getFechaMillis(b.fechaIngreso) - getFechaMillis(a.fechaIngreso));
      set({ vehiculos: vehiculosData, loading: false });

      // Si es equipo autorizado verificado, cargamos los campos privados en segundo plano
      if (isCurrentUserStaff() && vehiculosData.length > 0) {
        await get().loadPrivateVehicleData();
      }
    } catch (error) {
      console.error('Error al obtener vehículos: ', error);
      set({ error: error.message, loading: false });
    }
  },

  loadPrivateVehicleData: async () => {
    if (!isCurrentUserStaff()) return;
    const current = get().vehiculos;
    if (!current.length) return;

    try {
      const updates = await Promise.all(
        current.map(async (v) => {
          try {
            const snap = await getDoc(doc(db, 'vehiculos', v.id, 'privado', 'datos'));
            if (!snap.exists()) return null;
            return { id: v.id, data: snap.data() };
          } catch {
            return null;
          }
        })
      );

      const byId = new Map();
      for (const u of updates) {
        if (u) byId.set(u.id, u.data);
      }

      if (byId.size > 0) {
        set((state) => ({
          vehiculos: state.vehiculos.map((v) =>
            byId.has(v.id) ? mergePrivateIntoVehicle(v, byId.get(v.id)) : v
          ),
        }));
      }
    } catch (err) {
      console.warn('No se pudieron cargar datos privados de vehículos:', err);
    }
  },

  addVehiculo: async (nuevoVehiculo, imagenes, documentoPdf) => {
    set({ loading: true, error: null });
    try {
      const urlsFotos = [];
      let urlDocumento = null;

      if (imagenes && imagenes.length > 0) {
        for (const img of imagenes) {
          if (!img) continue;
          if (img.file) {
            const compressed = await compressImageFile(img.file);
            const safeName = (compressed.name || 'foto.jpg').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
            const fileRef = ref(storage, `vehiculos/${uuidv4()}_${safeName}`);
            await uploadBytes(fileRef, compressed, { contentType: compressed.type || 'image/jpeg' });
            const downloadUrl = await getDownloadURL(fileRef);
            urlsFotos.push(downloadUrl);
          } else if (img.url) {
            urlsFotos.push(img.url);
          }
        }
      }

      if (documentoPdf && documentoPdf.file) {
        const safeDocName = (documentoPdf.file.name || 'documento.pdf').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
        const docRef = ref(storage, `docs/${uuidv4()}_${safeDocName}`);
        await uploadBytes(docRef, documentoPdf.file, { contentType: documentoPdf.file.type || 'application/pdf' });
        urlDocumento = await getDownloadURL(docRef);
      }

      const { publicData, privateData, rawVin, rawMotor } = splitVehiclePublicAndPrivate(
        nuevoVehiculo,
        urlDocumento
      );

      const vehiculoPublico = {
        ...publicData,
        fotos: urlsFotos,
        etiquetas: sanitizeEtiquetas(nuevoVehiculo.etiquetas),
        equipamiento: sanitizeEquipamiento(nuevoVehiculo.equipamiento),
        destacado: Boolean(nuevoVehiculo.destacado),
        fechaIngreso: serverTimestamp(),
      };

      const docRef = await withTimeout(addDoc(collection(db, 'vehiculos'), vehiculoPublico));

      // Guardar campos sensibles en subcolección privada
      await withTimeout(setDoc(doc(db, 'vehiculos', docRef.id, 'privado', 'datos'), privateData));

      const mergedForLocal = {
        ...vehiculoPublico,
        id: docRef.id,
        fechaIngreso: new Date().toISOString(),
        fichaTecnica: {
          ...(vehiculoPublico.fichaTecnica || {}),
          vin: rawVin || '',
          numeroMotor: rawMotor || '',
        },
        documento: urlDocumento,
        pagoPublicacion: Boolean(privateData.pagoPublicacion),
        _privateLoaded: true,
      };

      set((state) => ({
        vehiculos: [mergedForLocal, ...state.vehiculos],
        loading: false,
      }));
    } catch (error) {
      console.error('Error al guardar el vehículo: ', error);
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
        const newRef = doc(collection(db, 'vehiculos'));
        const privRef = doc(db, 'vehiculos', newRef.id, 'privado', 'datos');
        const { publicData, privateData, rawVin, rawMotor } = splitVehiclePublicAndPrivate(vehiculo, null);

        const vehiculoPublico = {
          ...publicData,
          fotos: [],
          fechaIngreso: timestamp,
        };
        batch.set(newRef, vehiculoPublico);
        batch.set(privRef, privateData);

        nuevosVehiculos.push({
          ...vehiculoPublico,
          id: newRef.id,
          fechaIngreso: new Date().toISOString(),
          fichaTecnica: {
            ...(vehiculoPublico.fichaTecnica || {}),
            vin: rawVin || '',
            numeroMotor: rawMotor || '',
          },
          documento: null,
          pagoPublicacion: Boolean(privateData.pagoPublicacion),
          _privateLoaded: true,
        });
      }

      await withTimeout(batch.commit());

      set((state) => ({
        vehiculos: [...nuevosVehiculos, ...state.vehiculos],
        loading: false,
      }));
    } catch (error) {
      console.error('Error al guardar múltiples vehículos: ', error);
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  deleteMultipleVehiculos: async (idsArray) => {
    set({ loading: true, error: null });
    try {
      const currentList = get().vehiculos;
      const urlsToDelete = [];
      for (const id of idsArray) {
        const v = currentList.find((item) => item.id === id);
        if (v) {
          if (Array.isArray(v.fotos)) urlsToDelete.push(...v.fotos);
          if (v.documento) urlsToDelete.push(v.documento);
        }
      }

      const batch = writeBatch(db);
      for (const id of idsArray) {
        batch.delete(doc(db, 'vehiculos', id, 'privado', 'datos'));
        batch.delete(doc(db, 'vehiculos', id));
      }
      await withTimeout(batch.commit());

      // Elimina fotos y PDFs asociados en Storage para no dejar archivos huérfanos
      if (urlsToDelete.length > 0) {
        await deleteStorageUrls(urlsToDelete);
      }

      set((state) => ({
        vehiculos: state.vehiculos.filter((v) => !idsArray.includes(v.id)),
        loading: false,
      }));
    } catch (error) {
      console.error('Error al eliminar múltiples vehículos: ', error);
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  liberarFotosVehiculo: async (id) => {
    if (!id) return { deleted: 0, failed: 0 };
    const current = get().vehiculos.find((v) => v.id === id);
    const oldFotos = Array.isArray(current?.fotos) ? current.fotos.filter(Boolean) : [];

    // 1. Vacía el listado de fotos en Firestore conservando todos los demás datos del vehículo
    await withTimeout(updateDoc(doc(db, 'vehiculos', id), { fotos: [] }));

    // 2. Elimina los archivos de imagen desde Firebase Storage
    const res = oldFotos.length > 0 ? await deleteStorageUrls(oldFotos) : { deleted: 0, failed: 0 };

    // 3. Actualiza estado local
    set((state) => ({
      vehiculos: state.vehiculos.map((v) => (v.id === id ? { ...v, fotos: [] } : v)),
    }));
    return res;
  },

  updateVehiculo: async (id, datosActualizados, imagenes, documentoPdf) => {
    set({ loading: true, error: null });
    try {
      const urlsFotos = [];

      if (imagenes && imagenes.length > 0) {
        for (const img of imagenes) {
          if (!img) continue;
          if (img.file) {
            const compressed = await compressImageFile(img.file);
            const safeName = (compressed.name || 'foto.jpg').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
            const fileRef = ref(storage, `vehiculos/${uuidv4()}_${safeName}`);
            await uploadBytes(fileRef, compressed, { contentType: compressed.type || 'image/jpeg' });
            const downloadUrl = await getDownloadURL(fileRef);
            urlsFotos.push(downloadUrl);
          } else if (img.url) {
            urlsFotos.push(img.url);
          }
        }
      }

      const currentVehiculo = get().vehiculos.find((v) => v.id === id);
      let urlDocumento = currentVehiculo?.documento || null;

      if (documentoPdf && documentoPdf.file) {
        const safeDocName = (documentoPdf.file.name || 'documento.pdf').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
        const docRef = ref(storage, `docs/${uuidv4()}_${safeDocName}`);
        await uploadBytes(docRef, documentoPdf.file, { contentType: documentoPdf.file.type || 'application/pdf' });
        urlDocumento = await getDownloadURL(docRef);
      } else if (documentoPdf === null) {
        urlDocumento = null;
      }

      const { publicData, privateData, rawVin, rawMotor } = splitVehiclePublicAndPrivate(
        {
          ...datosActualizados,
          pagoPublicacion: currentVehiculo?.pagoPublicacion ?? datosActualizados?.pagoPublicacion ?? false,
        },
        urlDocumento
      );

      // Actualiza documento público eliminando campos sensibles legacy si existían
      const vehiculoPublico = {
        ...publicData,
        fotos: urlsFotos,
        etiquetas: sanitizeEtiquetas(datosActualizados.etiquetas),
        equipamiento: sanitizeEquipamiento(datosActualizados.equipamiento),
        destacado: Boolean(datosActualizados.destacado),
        documento: deleteField(),
        pagoPublicacion: deleteField(),
      };

      const batch = writeBatch(db);
      batch.update(doc(db, 'vehiculos', id), vehiculoPublico);
      batch.set(doc(db, 'vehiculos', id, 'privado', 'datos'), privateData, { merge: true });
      await withTimeout(batch.commit());

      // Si el usuario quitó fotos o el documento PDF, también limpiamos esos archivos de Storage
      const oldFotos = Array.isArray(currentVehiculo?.fotos) ? currentVehiculo.fotos : [];
      const removedFotos = oldFotos.filter((url) => url && !urlsFotos.includes(url));
      const removedUrls = [...removedFotos];
      if (currentVehiculo?.documento && currentVehiculo.documento !== urlDocumento) {
        removedUrls.push(currentVehiculo.documento);
      }
      if (removedUrls.length > 0) {
        deleteStorageUrls(removedUrls).catch(() => {});
      }

      const mergedForLocal = {
        ...currentVehiculo,
        ...publicData,
        fotos: urlsFotos,
        etiquetas: sanitizeEtiquetas(datosActualizados.etiquetas),
        equipamiento: sanitizeEquipamiento(datosActualizados.equipamiento),
        destacado: Boolean(datosActualizados.destacado),
        fichaTecnica: {
          ...(publicData.fichaTecnica || {}),
          vin: rawVin || '',
          numeroMotor: rawMotor || '',
        },
        documento: urlDocumento,
        pagoPublicacion: Boolean(privateData.pagoPublicacion),
        _privateLoaded: true,
      };

      set((state) => ({
        vehiculos: state.vehiculos.map((v) => (v.id === id ? mergedForLocal : v)),
        loading: false,
      }));
    } catch (error) {
      console.error('Error al actualizar el vehículo: ', {
        id,
        code: error?.code,
        message: error?.message,
      });
      set({
        error:
          error.code === 'permission-denied'
            ? `Sin permisos para guardar (ID: ${id}). Revisa tu sesión o recarga con Ctrl+Shift+R.`
            : error.message,
        loading: false,
      });
    }
  },

  togglePagoPublicacion: async (id, isPaid) => {
    set({ error: null });
    try {
      const batch = writeBatch(db);
      batch.set(
        doc(db, 'vehiculos', id, 'privado', 'datos'),
        { pagoPublicacion: Boolean(isPaid), updatedAt: serverTimestamp() },
        { merge: true }
      );
      // Limpia campo legacy público si existía
      batch.update(doc(db, 'vehiculos', id), { pagoPublicacion: deleteField() });
      await withTimeout(batch.commit());

      set((state) => ({
        vehiculos: state.vehiculos.map((v) =>
          v.id === id ? { ...v, pagoPublicacion: Boolean(isPaid) } : v
        ),
      }));
    } catch (error) {
      console.error('Error al actualizar estado de pago: ', error);
      set({ error: error.message });
      throw error;
    }
  },

  toggleDestacado: async (id, isDestacado) => {
    set({ error: null });
    try {
      const vehiculoRef = doc(db, 'vehiculos', id);
      await withTimeout(updateDoc(vehiculoRef, { destacado: Boolean(isDestacado) }));

      set((state) => ({
        vehiculos: state.vehiculos.map((v) =>
          v.id === id ? { ...v, destacado: Boolean(isDestacado) } : v
        ),
      }));
    } catch (error) {
      console.error('Error al actualizar destacado: ', error);
      set({ error: error.message });
      throw error;
    }
  },

  /**
   * Migración de 1 clic para Super Admin:
   * Mueve `vin`, `numeroMotor`, `documento` y `pagoPublicacion` desde el documento
   * público `vehiculos/{id}` hacia `vehiculos/{id}/privado/datos` y los borra del público.
   */
  migrateLegacyPrivateFields: async () => {
    const snap = await withTimeout(getDocs(collection(db, 'vehiculos')));
    let migrated = 0;
    let alreadyClean = 0;

    for (const d of snap.docs) {
      const data = d.data() || {};
      const ft = data.fichaTecnica || {};
      const hasPublicVin = Object.prototype.hasOwnProperty.call(ft, 'vin');
      const hasPublicMotor = Object.prototype.hasOwnProperty.call(ft, 'numeroMotor');
      const hasPublicDoc = Object.prototype.hasOwnProperty.call(data, 'documento');
      const hasPublicPago = Object.prototype.hasOwnProperty.call(data, 'pagoPublicacion');

      if (!hasPublicVin && !hasPublicMotor && !hasPublicDoc && !hasPublicPago) {
        alreadyClean += 1;
        continue;
      }

      const privRef = doc(db, 'vehiculos', d.id, 'privado', 'datos');
      const privPayload = { updatedAt: serverTimestamp() };
      if (hasPublicVin) privPayload.vin = ft.vin ? String(ft.vin).slice(0, 120) : null;
      if (hasPublicMotor) privPayload.numeroMotor = ft.numeroMotor ? String(ft.numeroMotor).slice(0, 120) : null;
      if (hasPublicDoc) privPayload.documento = data.documento ?? null;
      if (hasPublicPago) privPayload.pagoPublicacion = Boolean(data.pagoPublicacion);

      const cleanFt = { ...ft };
      delete cleanFt.vin;
      delete cleanFt.numeroMotor;

      const publicCleanup = {
        fichaTecnica: cleanFt,
      };
      if (hasPublicDoc) publicCleanup.documento = deleteField();
      if (hasPublicPago) publicCleanup.pagoPublicacion = deleteField();

      const batch = writeBatch(db);
      batch.set(privRef, privPayload, { merge: true });
      batch.update(doc(db, 'vehiculos', d.id), publicCleanup);
      await batch.commit();
      migrated += 1;
    }

    await get().fetchVehiculos();
    return { total: snap.size, migrated, alreadyClean };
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

      const vehiculoRef = doc(db, 'vehiculos', id);
      await updateDoc(vehiculoRef, { visitas: increment(1) });

      set((state) => ({
        vehiculos: state.vehiculos.map((v) =>
          v.id === id ? { ...v, visitas: (Number(v.visitas) || 0) + 1 } : v
        ),
      }));
    } catch (error) {
      console.warn('No se pudo registrar la visita:', error);
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem(`dossil_visita_${id}`);
      }
    }
  },
}));
