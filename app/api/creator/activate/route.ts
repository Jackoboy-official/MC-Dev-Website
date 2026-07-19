import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { isTestAccount } from "@/lib/auth/test-accounts";
import { createNotification } from "@/lib/data/notifications";

export const runtime = "nodejs";

/**
 * Self-service creator activation — the gate in front of the studio.
 * `isCreator` is NOT client-writable (Firestore rules), so this Admin-SDK
 * route is the only path: it checks the account is in good standing, has a
 * claimed handle, and a verified email, then flips the flag.
 */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  try {
    const ref = adminDb().collection("users").doc(token.uid);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Finish creating your account first." }, { status: 409 });
    }
    const user = snap.data()!;

    if (user.banned === true || user.suspended === true) {
      return NextResponse.json({ error: "Your account can't open a studio right now." }, { status: 403 });
    }
    if (!user.username) {
      return NextResponse.json({ error: "Claim your @handle first — it becomes your storefront address." }, { status: 409 });
    }
    if (!token.emailVerified && !isTestAccount(token.email)) {
      return NextResponse.json({ error: "Verify your email first, then come back." }, { status: 409 });
    }
    if (user.isCreator === true) {
      return NextResponse.json({ ok: true, already: true });
    }

    await ref.update({
      isCreator: true,
      creatorSince: FieldValue.serverTimestamp(),
    });
    await createNotification(token.uid, {
      type: "system",
      text: "Welcome to the studio! Publish your first listing — you keep 100% of every sale.",
      href: "/studio",
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[creator/activate] error:", err);
    return NextResponse.json({ error: "Couldn't open your studio. Please try again." }, { status: 500 });
  }
}
