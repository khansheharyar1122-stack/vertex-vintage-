import "server-only";
import { getAdminAuth, getAdminDb } from "./admin";

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

/**
 * Verifies a Firebase ID token server-side and returns the decoded, trusted
 * uid/claims. The token itself must come from the client (e.g. an
 * Authorization header or a call to `user.getIdToken()`), but everything
 * about *who that is* is re-derived here via Admin SDK signature
 * verification — a client can't forge this by editing local state.
 */
export async function requireAuth(idToken: string | undefined | null) {
  if (!idToken) throw new AuthError("Not signed in.");
  try {
    return await getAdminAuth().verifyIdToken(idToken, true);
  } catch {
    throw new AuthError("Your session is invalid or has expired. Please sign in again.");
  }
}

/**
 * Same as requireAuth, but also checks the caller's role on their own
 * users/{uid} Firestore document via the Admin SDK (bypassing security
 * rules, since this *is* the trusted authority the rules defer to). A
 * client can never satisfy this by claiming a role in the request body —
 * only by actually having role: "admin" written on their user doc, which
 * (per firestore.rules) only an existing admin or the Firestore console can set.
 */
export async function requireAdmin(idToken: string | undefined | null) {
  const decoded = await requireAuth(idToken);
  const userDoc = await getAdminDb().collection("users").doc(decoded.uid).get();
  const role = userDoc.data()?.role;
  if (role !== "admin") {
    throw new AuthError("This action requires admin privileges.");
  }
  return decoded;
}
