"use client";

import type { User } from "firebase/auth";

/** POST the current ID token so the httpOnly session cookie is set before we
 * navigate to a gated (SSR/edge-guarded) route. */
export async function pushSession(user: User): Promise<void> {
  const idToken = await user.getIdToken();
  await fetch("/api/session", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
}

/** Clear the session cookie (sign-out). */
export async function clearSession(): Promise<void> {
  await fetch("/api/session", { method: "DELETE" });
}
