import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDtXIQ3F6LE0r3chzcLvkzDCGFvCC1NQ8Y",
  authDomain: "publicaciones-dossil.firebaseapp.com",
  projectId: "publicaciones-dossil",
  storageBucket: "publicaciones-dossil.firebasestorage.app",
  messagingSenderId: "989294862954",
  appId: "1:989294862954:web:aeba1dcdd41bb7b88aa013",
  measurementId: "G-BGGRZEB8Q"
};

let app, db, storage, auth, googleProvider;

try {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  storage = getStorage(app);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
} catch (error) {
  console.warn("Firebase no está configurado correctamente aún. Agrega tus credenciales en src/config/firebase.js", error);
}

export { app, db, storage, auth, googleProvider };
