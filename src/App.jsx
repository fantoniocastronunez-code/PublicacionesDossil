import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useEffect, lazy, Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import Navbar from './components/Navbar';
import LocationFooter from './components/LocationFooter';
import ProtectedRoute from './components/ProtectedRoute';
import AssistantWidget from './components/AssistantWidget';
import Home from './pages/Home';
import AddVehicle from './pages/AddVehicle';
import VehicleDetail from './pages/VehicleDetail';
import PublishVehicle from './pages/PublishVehicle';
import Login from './pages/Login';
import AdminUsers from './pages/AdminUsers';
import SellVehicle from './pages/SellVehicle';
import PurchaseRequests from './pages/PurchaseRequests';
const GenerateSale = lazy(() => import('./pages/GenerateSale'));
const SalesReport = lazy(() => import('./pages/SalesReport'));
import { useThemeStore } from './store/useThemeStore';
import { useAuthStore } from './store/useAuthStore';
import { useSettingsStore } from './store/useSettingsStore';
import { useVehicleStore } from './store/useVehicleStore';

function App() {
  const { isDarkMode } = useThemeStore();
  const initAuth = useAuthStore((state) => state.initAuth);
  const user = useAuthStore((state) => state.user);
  const isSuperAdmin = useAuthStore((state) => state.isSuperAdmin);
  const isAuthorized = useAuthStore((state) => state.isAuthorized);
  const isActive = useAuthStore((state) => state.isActive);
  const initSettings = useSettingsStore((state) => state.initSettings);
  const loadPrivateVehicleData = useVehicleStore((state) => state.loadPrivateVehicleData);

  const isStaff = Boolean(user?.emailVerified && (isSuperAdmin || (isAuthorized && isActive)));

  useEffect(() => {
    if (isStaff) {
      loadPrivateVehicleData();
    }
  }, [isStaff, loadPrivateVehicleData]);

  useEffect(() => {
    const unsubscribe = initAuth();
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [initAuth]);

  useEffect(() => {
    const unsubscribe = initSettings();
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [initSettings]);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  return (
    <Router>
      <div className="min-h-screen bg-[#f4f4f2] dark:bg-[#0b0c0f] text-[#111318] dark:text-zinc-100 transition-colors duration-200">
        <Navbar />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/compramos-tu-vehiculo" element={<SellVehicle />} />
            <Route path="/vehiculo/:id" element={<VehicleDetail />} />
            <Route
              path="/agregar"
              element={
                <ProtectedRoute permission="create">
                  <AddVehicle />
                </ProtectedRoute>
              }
            />
            <Route
              path="/editar/:id"
              element={
                <ProtectedRoute permission="edit">
                  <AddVehicle />
                </ProtectedRoute>
              }
            />
            <Route
              path="/vehiculo/:id/publicar"
              element={
                <ProtectedRoute permission="publish">
                  <PublishVehicle />
                </ProtectedRoute>
              }
            />
            <Route
              path="/vehiculo/:id/venta"
              element={
                <ProtectedRoute>
                  <Suspense
                    fallback={
                      <div className="flex justify-center py-20">
                        <Loader2 className="w-8 h-8 text-[#1b3b8a] animate-spin" />
                      </div>
                    }
                  >
                    <GenerateSale />
                  </Suspense>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/usuarios"
              element={
                <ProtectedRoute requireSuperAdmin>
                  <AdminUsers />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/tasaciones"
              element={
                <ProtectedRoute>
                  <PurchaseRequests />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/ventas"
              element={
                <ProtectedRoute>
                  <Suspense
                    fallback={
                      <div className="flex justify-center py-20">
                        <Loader2 className="w-8 h-8 text-[#1b3b8a] animate-spin" />
                      </div>
                    }
                  >
                    <SalesReport />
                  </Suspense>
                </ProtectedRoute>
              }
            />
          </Routes>
        </main>
        <LocationFooter />
        <AssistantWidget />
      </div>
    </Router>
  );
}

export default App;