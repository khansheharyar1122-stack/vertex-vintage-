"use client";

import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore/lite";
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "./client";

export { isFirebaseConfigured };

function friendlyAuthError(code: string): string {
  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/invalid-email":
      return "That email address looks invalid.";
    case "auth/weak-password":
      return "Choose a longer password.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Incorrect email or password.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "We couldn’t connect. Check your internet and try again.";
    case "auth/user-disabled":
      return "This account is closed. Get in touch if that’s a mistake.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google window. Allow pop-ups for this site, then try again.";
    case "auth/operation-not-allowed":
    case "auth/unauthorized-domain":
      return "Google sign-in isn’t available right now. Use your email instead.";
    default:
      return "Something went wrong. Please try again.";
  }
}

/**
 * Makes the customer's profile if it isn't there. Failing here mustn't fail
 * the sign-up, since the account already exists; the next sign-in tries again.
 * The role is always "customer": the rules refuse anything else, and admins
 * are made with scripts/set-admin.mjs.
 */
async function ensureProfile(user: User, phone = "") {
  try {
    const ref = doc(getFirebaseDb(), "users", user.uid);
    if ((await getDoc(ref)).exists()) return;
    await setDoc(ref, {
      fullName: user.displayName ?? "",
      email: user.email ?? "",
      phone,
      role: "customer",
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.error("[auth] could not save the profile:", err);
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

    await ensureProfile(credential.user, params.phone);
    return { ok: true, user: credential.user };
  } catch (err) {
    const code = (err as { code?: string }).code ?? "";
    if (!isFirebaseConfigured) {
      return {
        ok: false,
        error:
          "Accounts aren't available right now. Please try again later.",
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
    await ensureProfile(credential.user);
    return { ok: true, user: credential.user };
  } catch (err) {
    const code = (err as { code?: string }).code ?? "";
    if (!isFirebaseConfigured) {
      return {
        ok: false,
        error:
          "Accounts aren't available right now. Please try again later.",
      };
    }
    return { ok: false, error: friendlyAuthError(code) };
  }
}

/** Gets the sign-in code ready, so the click can open Google's window at once.
 * Safari blocks windows that open after a wait. */
export function prepareSignIn(): void {
  if (isFirebaseConfigured) getFirebaseAuth();
}

/** Signs in or creates the account, whichever applies. `error` is null when
 * the customer closed Google's window themselves. */
export async function signInWithGoogle(): Promise<{ ok: true } | { ok: false; error: string | null }> {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const { user } = await signInWithPopup(getFirebaseAuth(), provider);
    await ensureProfile(user);
    return { ok: true };
  } catch (err) {
    const code = (err as { code?: string }).code ?? "";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request" || code === "auth/user-cancelled")
      return { ok: false, error: null };
    console.error("[auth] Google sign-in failed:", code || err);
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
    // Don't reveal whether an address has an account.
    if (code === "auth/user-not-found") return { ok: true };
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
