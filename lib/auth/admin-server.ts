import "server-only";
import { verifyFirebaseIdToken, type VerifiedToken } from "@/lib/firebase/auth-edge";
import { adminDb } from "@/lib/firebase/admin";
import { isAdminUser } from "@/lib/data/types";

/**
 * Node-runtime admin gate. Returns the verified token when the caller is an
 * admin, else null. Accepts EITHER the Firebase `admin` custom claim OR a
 * `users/{uid}` doc with `role: 'admin'` / `isAdmin: true` — so an owner who
 * hasn't had the custom claim set can still moderate. Mirror of the check the
 * edge proxy makes on `/admin`.
 */
export async function getAdminToken(
  sessionCookie: string | undefined,
): Promise<VerifiedToken | null> {
  const token = await verifyFirebaseIdToken(sessionCookie);
  if (!token) return null;
  if (token.admin === true) return token;
  try {
    const snap = await adminDb().collection("users").doc(token.uid).get();
    const data = (snap.data() ?? {}) as { role?: string; isAdmin?: boolean };
    if (isAdminUser(data)) return token;
  } catch {
    // fall through — treat as non-admin on any lookup failure
  }
  return null;
}
