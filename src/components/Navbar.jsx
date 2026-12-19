import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  Moon,
  Sun,
  RefreshCw,
  LogIn,
  LogOut,
  ShieldCheck,
  ChevronDown,
  Crown,
  Eye,
  EyeOff,
  ClipboardCheck,
  BadgeDollarSign,
  TrendingUp,
} from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useThemeStore } from '../store/useThemeStore';
import { useVehicleStore } from '../store/useVehicleStore';
import { useAuthStore } from '../store/useAuthStore';
import { ROLE_META } from '../config/permissions';
import pkg from '../../package.json';

export default function Navbar() {
  const navigate = useNavigate();
  const { isDarkMode, toggleTheme } = useThemeStore();
  const { fetchVehiculos, loading } = useVehicleStore();
  const {
    user,
    profile,
    isSuperAdmin,
    isAuthorized,
    isActive,
    isPublicPreview,
    togglePublicPreview,
    setPublicPreview,
    can,
    logout,
  } = useAuthStore();

  const isRealStaff = Boolean(user?.emailVerified && (isSuperAdmin || (isAuthorized && isActive)));

  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingTasaciones, setPendingTasaciones] = useState(0);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isRealStaff || !db) {
      setPendingTasaciones(0);
      return;
    }
    const q = query(collection(db, 'tasaciones'), where('estado', '==', 'pendiente'));
    const unsub = onSnapshot(
      q,
      (snap) => setPendingTasaciones(snap.size),
      () => setPendingTasaciones(0)
    );
    return () => unsub();
  }, [isRealStaff]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const canCreate = can('create');

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  const getInitials = () => {
    const name = user?.displayName || profile?.displayName || user?.email || 'U';
    const parts = name.split(/[\s@.]+/).filter(Boolean);
    return (parts[0]?.[0] || 'U').toUpperCase() + (parts[1]?.[0] || '').toUpperCase();
  };

  const roleBadge = (() => {
    if (!user) return null;
    if (!user.emailVerified) {
      return { label: 'Sin verificar', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' };
    }
    if (isSuperAdmin) {
      return { label: 'Super Admin', cls: ROLE_META.superadmin.badgeClass };
    }
    if (!isAuthorized) {
      return { label: 'Sin permisos', cls: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300' };
    }
    if (!isActive) {
      return { label: 'Suspendido', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' };
    }
    const meta = ROLE_META[profile?.role] || ROLE_META.custom;
    return { label: meta.label, cls: meta.badgeClass };
  })();

  return (
    <nav className="bg-white dark:bg-[#111318] border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-50 transition-colors">
      {/* Franja superior sólida con los colores oficiales de Dossil Automotriz */}
      <div className="flex h-[3px] w-full">
        <div className="w-2/3 bg-[#1b3b8a]" />
        <div className="w-1/3 bg-[#dc2626]" />
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center gap-2">
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3 text-lg sm:text-xl font-extrabold text-zinc-900 dark:text-white hover:text-[#1b3b8a] dark:hover:text-white/80 transition-colors min-w-0 tracking-tight">
            <img src="/LOGO.gif" alt="Dossil Automotriz Logo" className="h-9 sm:h-10 w-auto rounded object-contain shrink-0" />
            <div className="flex items-center gap-2 truncate">
              <span className="truncate">Dossil Automotriz</span>
              <span className="hidden md:inline text-[11px] bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 px-2 py-0.5 rounded font-semibold tabular-nums border border-zinc-200 dark:border-zinc-700">
                v{pkg.version}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 transition-colors cursor-pointer flex-shrink-0"
              aria-label="Toggle Dark Mode"
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <button
              onClick={() => fetchVehiculos()}
              disabled={loading}
              className="flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 px-2.5 sm:px-3 py-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors font-medium border border-gray-200 dark:border-gray-700 disabled:opacity-50 cursor-pointer"
              title="Actualizar stock"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
              <span className="hidden lg:inline">Actualizar</span>
            </button>

            {(!isRealStaff || isPublicPreview) && (
              <Link
                to="/compramos-tu-vehiculo"
                className="hidden sm:inline-flex items-center gap-1.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white px-3.5 sm:px-4 py-2 rounded-lg transition-colors font-bold text-xs sm:text-sm tracking-wide whitespace-nowrap"
              >
                <BadgeDollarSign className="w-4 h-4 shrink-0" />
                COMPRAMOS TU VEHÍCULO
              </Link>
            )}

            {isRealStaff && !isPublicPreview && (
              <Link
                to="/admin/ventas"
                className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 px-2.5 sm:px-3 py-2 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors font-semibold border border-zinc-200 dark:border-zinc-700"
                title="Informe de Ventas Mensuales"
              >
                <TrendingUp className="w-5 h-5 text-[#dc2626]" />
                <span className="hidden lg:inline">Ventas</span>
              </Link>
            )}

            {isRealStaff && !isPublicPreview && (
              <Link
                to="/admin/tasaciones"
                className="relative flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 px-2.5 sm:px-3 py-2 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors font-semibold border border-emerald-200 dark:border-emerald-800"
                title="Solicitudes de compra (Compramos tu Vehículo)"
              >
                <ClipboardCheck className="w-5 h-5" />
                <span className="hidden lg:inline">Tasaciones</span>
                {pendingTasaciones > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white text-[10px] font-black min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow">
                    {pendingTasaciones}
                  </span>
                )}
              </Link>
            )}

            {isRealStaff && (
              <button
                type="button"
                onClick={togglePublicPreview}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg transition-colors font-semibold border cursor-pointer text-sm ${
                  isPublicPreview
                    ? 'bg-amber-500 text-neutral-950 border-amber-500 hover:bg-amber-400 shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
                title={isPublicPreview ? 'Volver a mi vista de gestión' : 'Ver la página como público sin iniciar sesión'}
              >
                {isPublicPreview ? <EyeOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <Eye className="w-4 h-4 sm:w-5 sm:h-5" />}
                <span className="hidden lg:inline">
                  {isPublicPreview ? 'Salir Vista Pública' : 'Vista de Público'}
                </span>
              </button>
            )}

            {isSuperAdmin && !isPublicPreview && (
              <Link
                to="/admin/usuarios"
                className="flex items-center gap-1.5 bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 px-2.5 sm:px-3 py-2 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/50 transition-colors font-semibold border border-purple-200 dark:border-purple-800"
                title="Administrar usuarios y permisos"
              >
                <ShieldCheck className="w-5 h-5" />
                <span className="hidden lg:inline">Usuarios</span>
              </Link>
            )}

            {canCreate && !isPublicPreview && (
              <Link
                to="/agregar"
                className="flex items-center gap-2 bg-[#1b3b8a] hover:bg-[#142c68] text-white px-3 sm:px-4 py-2 rounded-lg transition-colors font-semibold text-sm"
              >
                <PlusCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="hidden sm:inline">Nuevo Vehículo</span>
              </Link>
            )}

            {!user ? (
              <Link
                to="/login"
                className="flex items-center gap-2 bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-3 sm:px-4 py-2 rounded-lg hover:bg-gray-800 dark:hover:bg-gray-100 transition-all shadow-sm font-semibold text-sm"
              >
                <LogIn className="w-4 h-4" />
                <span className="hidden sm:inline">Ingresar</span>
              </Link>
            ) : (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 p-1 pr-2 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                  aria-label="Menú de usuario"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || user.email}
                      className="w-8 h-8 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                      {getInitials()}
                    </div>
                  )}
                  <ChevronDown className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50">
                    <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                      <p className="font-bold text-gray-900 dark:text-white text-sm truncate">
                        {user.displayName || profile?.displayName || 'Usuario'}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5 font-mono">
                        {user.email}
                      </p>
                      {roleBadge && (
                        <span className={`inline-flex items-center gap-1 mt-2 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-transparent ${roleBadge.cls}`}>
                          {isSuperAdmin && <Crown className="w-3 h-3" />}
                          {roleBadge.label}
                        </span>
                      )}
                    </div>

                    <div className="p-2">
                      {isRealStaff && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            togglePublicPreview();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
                        >
                          {isPublicPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          {isPublicPreview ? 'Volver a mi vista' : 'Vista de Público'}
                        </button>
                      )}
                      {isRealStaff && (
                        <Link
                          to="/admin/ventas"
                          onClick={() => {
                            setPublicPreview(false);
                            setMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-[#dc2626] dark:hover:text-red-400 transition-colors"
                        >
                          <TrendingUp className="w-4 h-4" />
                          Informe de Ventas
                        </Link>
                      )}
                      {isRealStaff && (
                        <Link
                          to="/admin/tasaciones"
                          onClick={() => {
                            setPublicPreview(false);
                            setMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <ClipboardCheck className="w-4 h-4" />
                            Solicitudes de Compra
                          </span>
                          {pendingTasaciones > 0 && (
                            <span className="bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                              {pendingTasaciones}
                            </span>
                          )}
                        </Link>
                      )}
                      {isSuperAdmin && (
                        <Link
                          to="/admin/usuarios"
                          onClick={() => {
                            setPublicPreview(false);
                            setMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          Gestionar Usuarios y Permisos
                        </Link>
                      )}
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        Cerrar sesión
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Banner activo cuando está en Vista de Público */}
      {isRealStaff && isPublicPreview && (
        <div className="bg-amber-500 text-neutral-950 border-t border-amber-400">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold">
            <span className="inline-flex items-center gap-2">
              <Eye className="w-4 h-4 shrink-0" />
              Modo Vista de Público activo — así ven la página los visitantes sin iniciar sesión.
            </span>
            <button
              type="button"
              onClick={() => setPublicPreview(false)}
              className="bg-neutral-950 hover:bg-neutral-800 text-white px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              Volver a mi vista
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
