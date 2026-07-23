// Firebase app initialization.
//
// This reads its config from environment variables so no real credentials
// ever live in source. Copy `.env.local.example` to `.env.local` and fill
// in the values from your Firebase project settings (Project settings ->
// General -> Your apps -> SDK setup and configuration).
//
// Note: Firebase Storage is intentionally NOT initialized here — file
// uploads (student photos) go through Cloudinary instead. See
// src/lib/cloudinary.ts. Auth and Firestore are unchanged.
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

function getFirebaseApp(): FirebaseApp {
  if (getApps().length) return getApp();
  if (!firebaseConfig.apiKey) {
    // Fail loudly and specifically instead of a cryptic downstream error —
    // this is the #1 setup mistake (forgetting to fill in .env.local).
    throw new Error(
      "Firebase is not configured. Copy .env.local.example to .env.local and fill in your Firebase project keys."
    );
  }
  return initializeApp(firebaseConfig);
}

export const app = typeof window !== "undefined" ? getFirebaseApp() : ({} as FirebaseApp);
export const auth = typeof window !== "undefined" ? getAuth(app) : (null as any);
export const db = typeof window !== "undefined" ? getFirestore(app) : (null as any);

export const googleProvider = new GoogleAuthProvider();
// Restrict to Gmail / Google Workspace accounts only, per spec (no username/password login).
googleProvider.setCustomParameters({ prompt: "select_account" });
