// Deliberately NOT "use client" — this module is isomorphic. Server
// Components (product listing, sitemap, generateMetadata) call the read
// functions in src/lib/products.ts server-side using this same client SDK
// instance; client components (auth forms, cart) use it in the browser.
// The Firebase JS SDK v9+ modular API supports both environments.
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore/lite";
import { connectStorageEmulator, getStorage, type FirebaseStorage } from "firebase/storage";
import { EMULATOR_HOST, emulatorsEnabled } from "./config";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(config.apiKey && config.projectId);

/**
 * What to do when the shop's data can't be read. On a live site we throw, so
 * visitors get an error page (or the last good copy) and search engines come
 * back later, instead of a page claiming the piece doesn't exist. A build
 * carries on with the empty value, because pages refresh themselves later.
 */
export function readFailed<T>(what: string, err: unknown, empty: T): T {
  console.error(`[${what}] Firestore read failed:`, err);
  if (process.env.NEXT_PHASE === "phase-production-build") return empty;
  throw new Error(`Couldn't read ${what}.`);
}

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;

function getApp(): FirebaseApp {
  if (!isFirebaseConfigured) {
    throw new Error(
      "Firebase isn't configured yet. Add your project's credentials to .env.local (see .env.example) to enable authentication, orders, and the admin dashboard."
    );
  }
  if (!app) {
    app = getApps().length ? getApps()[0] : initializeApp(config);
  }
  return app;
}

export function getFirebaseAuth(): Auth {
  if (!authInstance) {
    authInstance = getAuth(getApp());
    if (emulatorsEnabled)
      connectAuthEmulator(authInstance, `http://${EMULATOR_HOST}:9099`, { disableWarnings: true });
  }
  return authInstance;
}

export function getFirebaseDb(): Firestore {
  if (!dbInstance) {
    dbInstance = getFirestore(getApp());
    if (emulatorsEnabled) connectFirestoreEmulator(dbInstance, EMULATOR_HOST, 8080);
  }
  return dbInstance;
}

export function getFirebaseStorage(): FirebaseStorage {
  if (!storageInstance) {
    storageInstance = getStorage(getApp());
    if (emulatorsEnabled) connectStorageEmulator(storageInstance, EMULATOR_HOST, 9199);
  }
  return storageInstance;
}
