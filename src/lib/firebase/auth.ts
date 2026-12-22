"use client";

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "./client";

export { isFirebaseConfigured };

function friendlyAuthError(code: string): string {
  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/invalid-email":
      return "That email address looks invalid.";
    case "auth/weak-password":
      return "Password should be at least 6 characters.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Incorrect email or password.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export async function signUp(params: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  try {
    const auth = getFirebaseAuth();
    const credential = await createUserWithEmailAndPassword(auth, params.email, params.password);
    await updateProfile(credential.user, { displayName: params.fullName });

    // Customer profile document — role defaults to "customer".
    // Admin accounts are provisioned separately (Firestore console / Admin SDK
    // script), never through this public sign-up form.
    await setDoc(doc(getFirebaseDb(), "users", credential.user.uid), {
      fullName: params.fullName,
      email: params.email,
      phone: params.phone,
      role: "customer",
      createdAt: serverTimestamp(),
    });

    return { ok: true, user: credential.user };
  } catch (err) {
    const code = (err as { code?: string }).code ?? "";
    if (!isFirebaseConfigured) {
      return {
        ok: false,
        error:
          "Firebase isn't configured in this environment yet. Add your project credentials to .env.local to enable real sign-up.",
      };
    }
    return { ok: false, error: friendlyAuthError(code) };
  }
}

export async function signIn(
  email: string,
  password: string
): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  try {
    const auth = getFirebaseAuth();
    const credential = await signInWithEmailAndPassword(auth, email, password);
    return { ok: true, user: credential.user };
  } catch (err) {
    const code = (err as { code?: string }).code ?? "";
    if (!isFirebaseConfigured) {
      return {
        ok: false,
        error:
          "Firebase isn't configured in this environment yet. Add your project credentials to .env.local to enable real sign-in.",
      };
    }
    return { ok: false, error: friendlyAuthError(code) };
  }
}

export async function signOutUser(): Promise<void> {
  if (!isFirebaseConfigured) return;
  await signOut(getFirebaseAuth());
}

export async function resetPassword(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await sendPasswordResetEmail(getFirebaseAuth(), email);
    return { ok: true };
  } catch (err) {
    const code = (err as { code?: string }).code ?? "";
    return { ok: false, error: friendlyAuthError(code) };
  }
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  if (!isFirebaseConfigured) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(getFirebaseAuth(), callback);
}
