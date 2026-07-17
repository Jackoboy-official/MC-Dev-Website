import { NextResponse, type NextRequest } from "next/server";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";

/**
 * Session cookie endpoint. The client signs in with the Firebase Web SDK, then
 * POSTs its ID token here; we verify it (jose, edge-safe) and store it as an
 * httpOnly `__session` cookie that the edge proxy reads on every request. No
 * Admin SDK, so this runs anywhere including Cloudflare Workers.
 *
 * ID tokens live ~1h; the client re-POSTs on refresh (onIdTokenChanged) to keep
 * the cookie fresh. Sign-out DELETEs it.
 */

const COOKIE = "__session";
const MAX_AGE = 60 * 60; // 1h — matches Firebase ID-token lifetime

export async function POST(req: NextRequest) {
  let idToken: string | undefined;
  try {
    ({ idToken } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const verified = await verifyFirebaseIdToken(idToken);
  if (!verified) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true, uid: verified.uid });
  res.cookies.set(COOKIE, idToken!, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
