// Gives (or removes) admin access for an account that has already signed up.
//   npm run admin -- owner@example.com
//   npm run admin -- owner@example.com --remove
// Reads FIREBASE_ADMIN_* from .env.local or the environment.
import { existsSync } from "node:fs";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const [email, flag] = process.argv.slice(2);
if (!email) {
  console.error("Usage: npm run admin -- <email> [--remove]");
  process.exit(1);
}

const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const { FIREBASE_ADMIN_CLIENT_EMAIL: clientEmail, FIREBASE_ADMIN_PRIVATE_KEY: key } = process.env;
const emulator = process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST;
if (!projectId || (!emulator && !(clientEmail && key))) {
  console.error("Set the FIREBASE_ADMIN_* values in .env.local first. See .env.example.");
  process.exit(1);
}
initializeApp(
  emulator ? { projectId } : { credential: cert({ projectId, clientEmail, privateKey: key.replace(/\\n/g, "\n") }) }
);

try {
  const user = await getAuth().getUserByEmail(email);
  const role = flag === "--remove" ? "customer" : "admin";
  await getFirestore().collection("users").doc(user.uid).set({ email, role }, { merge: true });
  console.log(`${email} is now ${role === "admin" ? "an admin" : "a customer"}.`);
} catch (err) {
  console.error(err.code === "auth/user-not-found" ? `No account for ${email}. Sign up on the site first.` : err.message);
  process.exit(1);
}
