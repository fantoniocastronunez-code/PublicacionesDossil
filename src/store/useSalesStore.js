import { create } from 'zustand';
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { getTodayISO } from '../utils/numberToWords';
import { detectContractType } from '../utils/contractType';
import { normalizeEmail } from '../config/permissions';
import { useVehicleStore } from './useVehicleStore';

let unsubscribeVentas = null;

function sanitizeMesVenta(isoDate) {
  const clean = /^\d{4}-\d{2}-\d{2}$/.test(String(isoDate || '').trim())
    ? String(isoDate).trim()
    : getTodayISO();
  return { fechaVenta: clean, mesVenta: clean.slice(0, 7) };
}

function parsePrecioInt(val) {
  const n = Math.round(Math.abs(Number(String(val ?? '').replace(/[^\d]/g, '')) || 0));
  return Number.isFinite(n) ? n : 0;
}

export const useSalesStore = create((set) => ({
  ventas: [],
  loading: false,
  saving: false,
  error: null,

  subscribeVentas: () => {
    if (!db) {
      set({ loading: false });
      return () => {};
    }
    if (unsubscribeVentas) return () => {};

    set({ loading: true, error: null });
    const q = query(collection(db, 'ventas'), orderBy('fechaVenta', 'desc'));
    unsubscribeVentas = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        set({ ventas: list, loading: false, error: null });
      },
      (err) => {
        console.warn('No se pudieron cargar las ventas:', err);
        set({ loading: false, error: err.message });
      }
    );

    return () => {
      if (unsubscribeVentas) {
        unsubscribeVentas();
        unsubscribeVentas = null;
      }
    };
  },

  /**
   * Registra una venta en `ventas` y marca el vehículo como `vendido: true` en un solo batch atómico.
   */
  registrarVentaYMarcarVendido: async ({
    vehiculo,
    precio,
    fechaVenta,
    tipoContrato,
    formaPago = '',
    compradorNombre = '',
    compradorRut = '',
    notas = '',
    vendedorEmail = '',
  }) => {
    if (!vehiculo?.id) {
      throw new Error('No se identificó el vehículo para registrar la venta.');
    }

    const { fechaVenta: fechaISO, mesVenta } = sanitizeMesVenta(fechaVenta);
    const precioNum = parsePrecioInt(precio);
    const ft = vehiculo.fichaTecnica || {};
    const contrato = tipoContrato === 'pesado' || tipoContrato === 'liviano'
      ? tipoContrato
      : detectContractType(vehiculo);

    const ventaPayload = {
      vehiculoId: String(vehiculo.id).slice(0, 120),
      patente: String(vehiculo.patente || '').toUpperCase().slice(0, 30),
      marca: String(ft.marca || '').slice(0, 100),
      modelo: String([ft.modelo, ft.version].filter(Boolean).join(' ') || '').slice(0, 120),
      anio: String(ft.anio || '').slice(0, 20),
      tipoVehiculo: String(ft.tipoVehiculo || '').slice(0, 80),
      tipoContrato: contrato,
      precio: precioNum,
      fechaVenta: fechaISO,
      mesVenta,
      formaPago: String(formaPago || '').trim().slice(0, 400),
      compradorNombre: String(compradorNombre || '').trim().slice(0, 160),
      compradorRut: String(compradorRut || '').trim().slice(0, 30),
      notas: String(notas || '').trim().slice(0, 1000),
      vendedorEmail: normalizeEmail(vendedorEmail).slice(0, 254),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    set({ saving: true, error: null });
    try {
      const batch = writeBatch(db);
      const ventaRef = doc(collection(db, 'ventas'));
      const vehiculoRef = doc(db, 'vehiculos', vehiculo.id);

      batch.set(ventaRef, ventaPayload);
      batch.update(vehiculoRef, {
        vendido: true,
        fechaVenta: fechaISO,
        ventaId: ventaRef.id,
      });

      await batch.commit();

      // Sincroniza inmediatamente el store local de vehículos
      useVehicleStore.setState((state) => ({
        vehiculos: state.vehiculos.map((v) =>
          v.id === vehiculo.id
            ? { ...v, vendido: true, fechaVenta: fechaISO, ventaId: ventaRef.id }
            : v
        ),
      }));

      set({ saving: false });
      return ventaRef.id;
    } catch (err) {
      console.error('Error al registrar la venta:', err);
      set({ saving: false, error: err.message });
      throw err;
    }
  },

  /**
   * Registra una venta manual sin modificar un vehículo existente (opcional).
   */
  agregarVentaManual: async (data, vendedorEmail = '') => {
    const { fechaVenta: fechaISO, mesVenta } = sanitizeMesVenta(data.fechaVenta);
    const payload = {
      vehiculoId: String(data.vehiculoId || 'manual').slice(0, 120),
      patente: String(data.patente || '').toUpperCase().slice(0, 30),
      marca: String(data.marca || '').trim().slice(0, 100),
      modelo: String(data.modelo || '').trim().slice(0, 120),
      anio: String(data.anio || '').trim().slice(0, 20),
      tipoVehiculo: String(data.tipoVehiculo || '').trim().slice(0, 80),
      tipoContrato: data.tipoContrato === 'pesado' ? 'pesado' : 'liviano',
      precio: parsePrecioInt(data.precio),
      fechaVenta: fechaISO,
      mesVenta,
      formaPago: String(data.formaPago || '').trim().slice(0, 400),
      compradorNombre: String(data.compradorNombre || '').trim().slice(0, 160),
      compradorRut: String(data.compradorRut || '').trim().slice(0, 30),
      notas: String(data.notas || '').trim().slice(0, 1000),
      vendedorEmail: normalizeEmail(vendedorEmail).slice(0, 254),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    set({ saving: true, error: null });
    try {
      const ref = await addDoc(collection(db, 'ventas'), payload);
      set({ saving: false });
      return ref.id;
    } catch (err) {
      set({ saving: false, error: err.message });
      throw err;
    }
  },

  /**
   * Revierte el estado `vendido` de un vehículo (opcionalmente conservando o eliminando el registro de venta).
   */
  marcarDisponible: async (vehiculoId, ventaIdToDelete = null) => {
    if (!vehiculoId) return;
    set({ saving: true, error: null });
    try {
      const vehiculoRef = doc(db, 'vehiculos', vehiculoId);
      if (ventaIdToDelete) {
        const batch = writeBatch(db);
        batch.update(vehiculoRef, {
          vendido: false,
          fechaVenta: null,
          ventaId: null,
        });
        batch.delete(doc(db, 'ventas', ventaIdToDelete));
        await batch.commit();
      } else {
        await updateDoc(vehiculoRef, {
          vendido: false,
          fechaVenta: null,
          ventaId: null,
        });
      }

      useVehicleStore.setState((state) => ({
        vehiculos: state.vehiculos.map((v) =>
          v.id === vehiculoId ? { ...v, vendido: false, fechaVenta: null, ventaId: null } : v
        ),
      }));

      set({ saving: false });
    } catch (err) {
      console.error('Error al restaurar vehículo:', err);
      set({ saving: false, error: err.message });
      throw err;
    }
  },

  eliminarVenta: async (venta, restaurarVehiculo = false) => {
    if (!venta?.id) return;
    set({ saving: true, error: null });
    try {
      if (restaurarVehiculo && venta.vehiculoId && venta.vehiculoId !== 'manual') {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'ventas', venta.id));
        batch.update(doc(db, 'vehiculos', venta.vehiculoId), {
          vendido: false,
          fechaVenta: null,
          ventaId: null,
        });
        await batch.commit();

        useVehicleStore.setState((state) => ({
          vehiculos: state.vehiculos.map((v) =>
            v.id === venta.vehiculoId
              ? { ...v, vendido: false, fechaVenta: null, ventaId: null }
              : v
          ),
        }));
      } else {
        await deleteDoc(doc(db, 'ventas', venta.id));
      }
      set({ saving: false });
    } catch (err) {
      console.error('Error al eliminar venta:', err);
      set({ saving: false, error: err.message });
      throw err;
    }
  },
}));
