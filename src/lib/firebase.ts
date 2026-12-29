
import { initializeApp, getApps, getApp } from "firebase/app";
import { inMemoryPersistence, initializeAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const isBrowser = typeof window !== "undefined";

export const firebaseApp = isBrowser
  ? getApps().length
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

// Email/password with per-tab sessions only, so the popup/redirect and
// IndexedDB code that getAuth() bundles is not needed.
export const auth = firebaseApp
  ? initializeAuth(firebaseApp, { persistence: inMemoryPersistence })
  : null;
