import { useState } from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { Loader2, ShieldAlert, MailCheck, RefreshCw, LogOut, ArrowLeft } from 'lucide-react';
import Swal from 'sweetalert2';
import { useAuthStore } from '../store/useAuthStore';
import { SUPER_ADMIN_EMAIL } from '../config/permissions';

export default function ProtectedRoute({
  children,
  permission = null,
  requireSuperAdmin = false,
}) {
  const location = useLocation();
  const {
    user,
    authInitialized,
    isSuperAdmin,
    isAuthorized,
    isActive,
    can,
    loading,
    resendVerificationEmail,
    refreshVerificationStatus,
    logout,
  } = useAuthStore();
  const [checking, setChecking] = useState(false);

  if (!authInitialized) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[60vh] gap-3">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Verificando sesión...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!user.emailVerified) {
    const handleResend = async () => {
      try {
        await resendVerificationEmail();
        Swal.fire({
          title: 'Correo enviado',
          text: `Revisa tu bandeja de entrada (y spam) en ${user.email}.`,
          icon: 'success',
          confirmButtonColor: '#4f46e5',
          customClass: { popup: 'rounded-2xl' },
        });
      } catch (err) {
        Swal.fire('Error', err.message, 'error');
      }
    };

    const handleCheck = async () => {
      setChecking(true);
      try {
        const verified = await refreshVerificationStatus();
        if (!verified) {
          Swal.fire({
            title: 'Aún sin verificar',
            text: 'Todavía no detectamos la verificación de tu correo. Haz clic en el enlace que recibiste e intenta nuevamente.',
            icon: 'info',
            confirmButtonColor: '#4f46e5',
            customClass: { popup: 'rounded-2xl' },
          });
        }
      } catch (err) {
        Swal.fire('Error', err.message, 'error');
      } finally {
        setChecking(false);
      }
    };

    return (
      <div className="max-w-lg mx-auto py-16 px-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <MailCheck className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Verifica tu correo electrónico
          </h2>
          <p className="text-gray-600 dark:text-gray-300 text-sm mb-6 leading-relaxed">
            Para proteger el inventario de Dossil Automotriz, debes verificar <span className="font-semibold text-gray-900 dark:text-white">{user.email}</span> antes de usar permisos de gestión.
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={handleCheck}
              disabled={checking || loading}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 px-4 rounded-xl font-bold transition-colors disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
              Ya verifiqué mi correo
            </button>
            <button
              onClick={handleResend}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-100 py-2.5 px-4 rounded-xl font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              Reenviar correo de verificación
            </button>
            <div className="flex items-center justify-between pt-4 mt-2 border-t border-gray-200 dark:border-gray-700">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              >
                <ArrowLeft className="w-4 h-4" /> Ver catálogo público
              </Link>
              <button
                onClick={logout}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const allowed = requireSuperAdmin
    ? isSuperAdmin
    : permission
      ? can(permission)
      : isSuperAdmin || (isAuthorized && isActive);

  if (!allowed) {
    return (
      <div className="max-w-lg mx-auto py-16 px-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Acceso restringido
          </h2>
          <p className="text-gray-600 dark:text-gray-300 text-sm mb-3 leading-relaxed">
            {requireSuperAdmin
              ? 'Esta sección es exclusiva del Super Admin.'
              : !isAuthorized
                ? 'Tu cuenta aún no tiene permisos asignados en la aplicación.'
                : !isActive
                  ? 'Tu acceso se encuentra temporalmente suspendido.'
                  : 'No tienes el permiso necesario para acceder a esta función.'}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
            Sesión actual: <span className="font-mono font-semibold">{user.email}</span>
            <br />
            Solicita autorización al administrador: <span className="font-mono">{SUPER_ADMIN_EMAIL}</span>
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-bold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Volver al catálogo
            </Link>
            <button
              onClick={logout}
              className="inline-flex items-center gap-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 px-4 py-2.5 rounded-xl font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Salir
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
