import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

// `server-only` above makes any accidental import of this file from a
// client component a build-time error, not just a lint warning — the
// strongest guarantee this project can give that FIREBASE_ADMIN_PRIVATE_KEY
// never reaches the browser bundle.

const projectId =
  process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
// Private keys are often stored with literal "\n" sequences (e.g. when
// pasted into a single-line Vercel env var) — normalize them back to real
// newlines, which the Admin SDK requires.
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

// Emulators need no credentials, and the Admin SDK only ever talks to the
// local machine when these hosts are set.
const usingEmulators = Boolean(
  process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST
);

export const isFirebaseAdminConfigured = Boolean(
  projectId && (usingEmulators || (clientEmail && privateKey))
);

let app: App | null = null;

function getAdminApp(): App {
  if (!isFirebaseAdminConfigured) {
    throw new Error(
      "Firebase Admin isn't configured. Set FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, " +
        "and FIREBASE_ADMIN_PRIVATE_KEY (server-only env vars, see .env.example) before calling any " +
        "privileged Firestore/Auth operation."
    );
  }
  if (!app) {
    app = getApps().length
      ? getApps()[0]
      : initializeApp(
          usingEmulators
            ? { projectId, storageBucket }
            : { credential: cert({ projectId, clientEmail, privateKey }), storageBucket }
        );
  }
  return app;
}

export function getAdminDb(): Firestore {
  return getFirestore(getAdminApp());
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function getAdminBucket() {
  return getStorage(getAdminApp()).bucket();
}
