import { create } from 'zustand';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, googleProvider } from '../config/firebase';
import {
  ALL_PERMISSIONS_TRUE,
  EMPTY_PERMISSIONS,
  isSuperAdminEmail,
  normalizeEmail,
  sanitizePermissions,
} from '../config/permissions';

let unsubscribeAuth = null;
let unsubscribeUserDoc = null;

function mapAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Correo o contraseña incorrectos.';
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta registrada con este correo.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/popup-closed-by-user':
      return 'Se cerró la ventana de inicio de sesión antes de completar.';
    case 'auth/cancelled-popup-request':
      return 'Operación de inicio de sesión cancelada.';
    case 'auth/unauthorized-domain':
      return 'Este dominio no está autorizado en Firebase Authentication (Authentication > Settings > Authorized domains).';
    case 'auth/operation-not-allowed':
      return 'Este método de inicio de sesión aún no está habilitado en la consola de Firebase.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos fallidos. Espera un momento e inténtalo de nuevo.';
    case 'auth/network-request-failed':
      return 'Error de conexión. Verifica tu acceso a internet.';
    default:
      return error?.message || 'Ocurrió un error al autenticar.';
  }
}

export const useAuthStore = create((set, get) => ({
  user: null,
  profile: null, // Documento en authorized_users/{email}
  authInitialized: false,
  loading: false,
  error: null,
  isSuperAdmin: false,
  isActive: false,
  isAuthorized: false,
  isPublicPreview: false,
  permissions: { ...EMPTY_PERMISSIONS },

  clearError: () => set({ error: null }),
  togglePublicPreview: () => set((state) => ({ isPublicPreview: !state.isPublicPreview })),
  setPublicPreview: (val) => set({ isPublicPreview: Boolean(val) }),

  _subscribeUserProfile: (firebaseUser) => {
    if (unsubscribeUserDoc) {
      unsubscribeUserDoc();
      unsubscribeUserDoc = null;
    }

    if (!firebaseUser || !firebaseUser.email) {
      set({
        profile: null,
        isSuperAdmin: false,
        isActive: false,
        isAuthorized: false,
        permissions: { ...EMPTY_PERMISSIONS },
        authInitialized: true,
      });
      return;
    }

    const email = normalizeEmail(firebaseUser.email);
    const verified = Boolean(firebaseUser.emailVerified);
    const superAdmin = verified && isSuperAdminEmail(email);

    if (superAdmin) {
      set({
        profile: {
          email,
          displayName: firebaseUser.displayName || 'Super Admin',
          role: 'superadmin',
          active: true,
          permissions: { ...ALL_PERMISSIONS_TRUE },
        },
        isSuperAdmin: true,
        isActive: true,
        isAuthorized: true,
        permissions: { ...ALL_PERMISSIONS_TRUE },
        authInitialized: true,
      });
      return;
    }

    // Si el correo aún no está verificado (ej: registro con correo/contraseña),
    // no habilitamos permisos hasta verificar el correo (coincide con firestore.rules).
    if (!verified) {
      set({
        profile: null,
        isSuperAdmin: false,
        isActive: false,
        isAuthorized: false,
        permissions: { ...EMPTY_PERMISSIONS },
        authInitialized: true,
      });
      return;
    }

    const userRef = doc(db, 'authorized_users', email);
    unsubscribeUserDoc = onSnapshot(
      userRef,
      (snap) => {
        if (!snap.exists()) {
          set({
            profile: null,
            isSuperAdmin: false,
            isActive: false,
            isAuthorized: false,
            permissions: { ...EMPTY_PERMISSIONS },
            authInitialized: true,
          });
          return;
        }

        const data = snap.data();
        const active = data?.active === true;
        const perms = active ? sanitizePermissions(data?.permissions) : { ...EMPTY_PERMISSIONS };

        set({
          profile: { id: snap.id, ...data },
          isSuperAdmin: false,
          isActive: active,
          isAuthorized: active,
          permissions: perms,
          authInitialized: true,
        });
      },
      (err) => {
        console.warn('No se pudieron cargar los permisos del usuario:', err);
        set({
          profile: null,
          isSuperAdmin: false,
          isActive: false,
          isAuthorized: false,
          permissions: { ...EMPTY_PERMISSIONS },
          authInitialized: true,
        });
      }
    );
  },

  initAuth: () => {
    if (!auth) {
      set({ authInitialized: true });
      return () => {};
    }

    if (unsubscribeAuth) {
      return () => {};
    }

    unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      set({ user: firebaseUser });
      get()._subscribeUserProfile(firebaseUser);
    });

    return () => {
      if (unsubscribeAuth) {
        unsubscribeAuth();
        unsubscribeAuth = null;
      }
      if (unsubscribeUserDoc) {
        unsubscribeUserDoc();
        unsubscribeUserDoc = null;
      }
    };
  },

  can: (permissionKey) => {
    const state = get();
    if (!state.user || !state.user.emailVerified) return false;
    if (state.isSuperAdmin) return true;
    if (!state.isAuthorized || !state.isActive) return false;
    return Boolean(state.permissions?.[permissionKey]);
  },

  loginWithGoogle: async () => {
    set({ loading: true, error: null });
    try {
      const result = await signInWithPopup(auth, googleProvider);
      set({ loading: false });
      return result.user;
    } catch (err) {
      const message = mapAuthError(err);
      set({ loading: false, error: message });
      throw new Error(message);
    }
  },

  loginWithEmail: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const result = await signInWithEmailAndPassword(auth, normalizeEmail(email), password);
      set({ loading: false });
      return result.user;
    } catch (err) {
      const message = mapAuthError(err);
      set({ loading: false, error: message });
      throw new Error(message);
    }
  },

  registerWithEmail: async (email, password, displayName) => {
    set({ loading: true, error: null });
    try {
      const result = await createUserWithEmailAndPassword(auth, normalizeEmail(email), password);
      if (displayName?.trim()) {
        await updateProfile(result.user, { displayName: displayName.trim() });
      }
      try {
        await sendEmailVerification(result.user);
      } catch (verifyErr) {
        console.warn('No se pudo enviar el correo de verificación:', verifyErr);
      }
      set({ user: result.user, loading: false });
      return result.user;
    } catch (err) {
      const message = mapAuthError(err);
      set({ loading: false, error: message });
      throw new Error(message);
    }
  },

  resendVerificationEmail: async () => {
    if (!auth?.currentUser) return;
    set({ loading: true, error: null });
    try {
      await sendEmailVerification(auth.currentUser);
      set({ loading: false });
    } catch (err) {
      const message = mapAuthError(err);
      set({ loading: false, error: message });
      throw new Error(message);
    }
  },

  refreshVerificationStatus: async () => {
    if (!auth?.currentUser) return false;
    set({ loading: true, error: null });
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const updatedUser = auth.currentUser;
      set({ user: updatedUser, loading: false });
      get()._subscribeUserProfile(updatedUser);
      return Boolean(updatedUser.emailVerified);
    } catch (err) {
      const message = mapAuthError(err);
      set({ loading: false, error: message });
      throw new Error(message);
    }
  },

  resetPassword: async (email) => {
    set({ loading: true, error: null });
    try {
      await sendPasswordResetEmail(auth, normalizeEmail(email));
      set({ loading: false });
    } catch (err) {
      const message = mapAuthError(err);
      set({ loading: false, error: message });
      throw new Error(message);
    }
  },

  logout: async () => {
    if (unsubscribeUserDoc) {
      unsubscribeUserDoc();
      unsubscribeUserDoc = null;
    }
    set({ loading: true, error: null });
    try {
      await signOut(auth);
      set({
        user: null,
        profile: null,
        isSuperAdmin: false,
        isActive: false,
        isAuthorized: false,
        isPublicPreview: false,
        permissions: { ...EMPTY_PERMISSIONS },
        loading: false,
      });
    } catch (err) {
      const message = mapAuthError(err);
      set({ loading: false, error: message });
      throw new Error(message);
    }
  },
}));
