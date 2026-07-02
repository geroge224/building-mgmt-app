/* =============================================================
   Firebase bootstrap — reads config from Vite env vars.
   ONE app, ONE auth instance. No initializeAuth, no setPersistence
   with arrays — both were the cause of auth/argument-error.

   Authorized domains (Firebase Console → Authentication → Settings):
     - localhost
     - ar-family-group.firebaseapp.com
     - jtmzzgp9-5173.euw.devtunnels.ms   (current DevTunnel)
   ============================================================= */

import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { initializeFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId:     import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const required = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_STORAGE_BUCKET",
  "VITE_FIREBASE_MESSAGING_SENDER_ID",
  "VITE_FIREBASE_APP_ID",
];
const missing = required.filter((key) => !import.meta.env[key]);
if (missing.length) {
  console.error(
    "%c[Firebase] Missing required env vars:",
    "color:#fff;background:#b91c1c;padding:2px 6px;border-radius:4px;font-weight:700",
    missing
  );
} else {
  console.log(
    "%c[Firebase] init OK",
    "color:#fff;background:#0b1f5b;padding:2px 6px;border-radius:4px;font-weight:700",
    { projectId: firebaseConfig.projectId, authDomain: firebaseConfig.authDomain }
  );
}

/* One app, reused under Vite HMR */
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

/* Default Auth persistence (browserLocalPersistence on web) is correct
   for every browser. Do NOT call setPersistence with an array. */
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

/* Firestore with long-polling fallback for iOS/DevTunnel WebChannel issues */
export const db = initializeFirestore(app, {
  experimentalAutoDetectLongPolling: true,
  ignoreUndefinedProperties: true,
});

export const storage = getStorage(app);

console.log("[FB] auth instance", auth?.app?.options?.projectId);

if (typeof window !== "undefined") {
  window.__fb = { app, auth, db, storage, config: firebaseConfig };
}
