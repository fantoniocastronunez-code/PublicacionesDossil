import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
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
  TrendingUp,
  Search,
  X,
} from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useThemeStore } from '../store/useThemeStore';
import { useVehicleStore } from '../store/useVehicleStore';
import { useAuthStore } from '../store/useAuthStore';
import { useCatalogSearchStore } from '../store/useCatalogSearchStore';
import { ROLE_META } from '../config/permissions';
import pkg from '../../package.json';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDarkMode, toggleTheme } = useThemeStore();
  const { fetchVehiculos, loading } = useVehicleStore();
  const { searchTerm, setSearchTerm } = useCatalogSearchStore();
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

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (location.pathname !== '/') {
      navigate('/');
    }
    const el = document.getElementById('catalogo-principal');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      {/* Franja superior Dossil */}
      <div className="flex h-[3px] w-full">
        <div className="w-2/3 bg-[#1b3b8a]" />
        <div className="w-1/3 bg-[#dc2626]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center gap-3">
          {/* Logo oficial Dossil Automotriz + etiqueta Marketplace */}
          <Link
            to="/"
            className="flex items-center gap-3 shrink-0 group"
            title={`Dossil Automotriz v${pkg.version}`}
          >
            <img
              src="/Logo-Automotriz-Dossil.png"
              alt="Dossil Automotriz"
              className="h-10 sm:h-11 w-auto object-contain shrink-0"
            />
            <div className="hidden lg:flex flex-col pl-3 border-l border-zinc-200 dark:border-zinc-700 leading-tight">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                Marketplace
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                Automotriz · <span className="tabular-nums">v{pkg.version}</span>
              </span>
            </div>
          </Link>

          {/* Buscador integrado en la cabecera (estilo Marketplace Pro, desktop) */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-md lg:max-w-lg mx-2 items-stretch rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 overflow-hidden focus-within:border-[#1b3b8a] focus-within:ring-2 focus-within:ring-[#1b3b8a]/15 transition-all"
          >
            <div className="relative flex-1 flex items-center">
              <Search className="w-4 h-4 text-zinc-400 ml-3 shrink-0 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  if (location.pathname !== '/') navigate('/');
                }}
                placeholder={
                  isRealStaff && !isPublicPreview
                    ? 'Buscar patente, marca, modelo...'
                    : 'Buscar marca, modelo o tipo de vehículo...'
                }
                className="w-full bg-transparent px-2.5 py-2 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 outline-none"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="p-1.5 mr-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="bg-[#1b3b8a] hover:bg-[#142c68] text-white px-3.5 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Buscar vehículos"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          {/* Acciones derecha */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              aria-label="Cambiar tema claro/oscuro"
            >
              {isDarkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>

            <button
              onClick={() => fetchVehiculos()}
              disabled={loading}
              className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50 cursor-pointer"
              title="Actualizar stock"
              aria-label="Actualizar stock"
            >
              <RefreshCw className={`w-4.5 h-4.5 ${loading ? 'animate-spin text-[#1b3b8a]' : ''}`} />
            </button>

            {(!isRealStaff || isPublicPreview) && (
              <Link
                to="/compramos-tu-vehiculo"
                className="hidden sm:inline-flex items-center gap-1.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white px-3.5 py-2 rounded-lg transition-colors font-bold text-xs sm:text-sm whitespace-nowrap"
              >
                Compramos tu Vehículo
              </Link>
            )}

            {isRealStaff && !isPublicPreview && (
              <Link
                to="/admin/ventas"
                className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 px-2.5 py-2 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors font-semibold border border-zinc-200 dark:border-zinc-700 text-xs sm:text-sm"
                title="Informe de Ventas Mensuales"
              >
                <TrendingUp className="w-4 h-4 text-[#dc2626]" />
                <span className="hidden xl:inline">Ventas</span>
              </Link>
            )}

            {isRealStaff && !isPublicPreview && (
              <Link
                to="/admin/tasaciones"
                className="relative flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 px-2.5 py-2 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors font-semibold border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm"
                title="Solicitudes de compra (Compramos tu Vehículo)"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span className="hidden xl:inline">Tasaciones</span>
                {pendingTasaciones > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-[#dc2626] text-white text-[10px] font-black min-w-[17px] h-[17px] px-1 rounded-full flex items-center justify-center shadow">
                    {pendingTasaciones}
                  </span>
                )}
              </Link>
            )}

            {isRealStaff && (
              <button
                type="button"
                onClick={togglePublicPreview}
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg transition-colors font-semibold border cursor-pointer text-xs sm:text-sm ${
                  isPublicPreview
                    ? 'bg-amber-500 text-neutral-950 border-amber-500 hover:bg-amber-400'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}
                title={isPublicPreview ? 'Volver a mi vista de gestión' : 'Ver como visitante público'}
              >
                {isPublicPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                <span className="hidden xl:inline">{isPublicPreview ? 'Salir Vista' : 'Público'}</span>
              </button>
            )}

            {isSuperAdmin && !isPublicPreview && (
              <Link
                to="/admin/usuarios"
                className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-2.5 py-2 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors font-semibold border border-zinc-200 dark:border-zinc-700 text-xs sm:text-sm"
                title="Administrar usuarios y permisos"
              >
                <ShieldCheck className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400" />
                <span className="hidden xl:inline">Usuarios</span>
              </Link>
            )}

            {canCreate && !isPublicPreview && (
              <Link
                to="/agregar"
                className="flex items-center gap-1.5 bg-[#1b3b8a] hover:bg-[#142c68] text-white px-3 py-2 rounded-lg transition-colors font-bold text-xs sm:text-sm whitespace-nowrap"
              >
                <PlusCircle className="w-4 h-4" />
                <span className="hidden sm:inline">Nuevo</span>
              </Link>
            )}

            {!user ? (
              <Link
                to="/login"
                className="flex items-center gap-1.5 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2 rounded-lg transition-colors font-semibold text-xs sm:text-sm whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                <span className="hidden sm:inline">Ingresar</span>
              </Link>
            ) : (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="flex items-center gap-1.5 p-1 pr-2 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                  aria-label="Menú de usuario"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || user.email}
                      className="w-7 h-7 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-[#1b3b8a] text-white flex items-center justify-center text-[11px] font-bold">
                      {getInitials()}
                    </div>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-[#14171d] rounded-xl shadow-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden z-50">
                    <div className="p-4 border-b border-zinc-100 dark:border-zinc-800">
                      <p className="font-bold text-zinc-900 dark:text-white text-sm truncate">
                        {user.displayName || profile?.displayName || 'Usuario'}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5 font-mono">
                        {user.email}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        {roleBadge && (
                          <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-transparent ${roleBadge.cls}`}>
                            {isSuperAdmin && <Crown className="w-3 h-3" />}
                            {roleBadge.label}
                          </span>
                        )}
                        <span className="text-[11px] font-semibold text-zinc-400 tabular-nums">
                          v{pkg.version}
                        </span>
                      </div>
                    </div>

                    <div className="p-2">
                      {isRealStaff && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            togglePublicPreview();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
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
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-[#dc2626] dark:hover:text-red-400 transition-colors"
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
                          className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <ClipboardCheck className="w-4 h-4" />
                            Solicitudes de Compra
                          </span>
                          {pendingTasaciones > 0 && (
                            <span className="bg-[#dc2626] text-white text-[10px] font-black px-2 py-0.5 rounded-full">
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
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <ShieldCheck className="w-4 h-4 text-[#1b3b8a] dark:text-blue-400" />
                          Usuarios y Datos de Empresa
                        </Link>
                      )}
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-[#dc2626] hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer"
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
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold">
            <span className="inline-flex items-center gap-2">
              <Eye className="w-4 h-4 shrink-0" />
              Modo Vista de Público activo — así ven la web los visitantes sin iniciar sesión.
            </span>
            <button
              type="button"
              onClick={() => setPublicPreview(false)}
              className="bg-neutral-950 hover:bg-neutral-800 text-white px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer"
            >
              Volver a mi vista
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
