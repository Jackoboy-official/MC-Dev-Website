import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { followDocId } from "@/lib/data/follows";
import { createNotification } from "@/lib/data/notifications";

export const runtime = "nodejs";

/**
 * Follow / unfollow a creator (toggle). Deterministic doc id keeps it
 * idempotent. Notifies the creator on a new follow.
 */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in to follow." }, { status: 401 });

  let body: { creatorId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const creatorId = body.creatorId;
  if (!creatorId) return NextResponse.json({ error: "Missing creator." }, { status: 400 });
  if (creatorId === token.uid) {
    return NextResponse.json({ error: "You can't follow yourself." }, { status: 400 });
  }

  const db = adminDb();
  const ref = db.collection("follows").doc(followDocId(token.uid, creatorId));
  try {
    const snap = await ref.get();
    if (snap.exists) {
      await ref.delete();
      return NextResponse.json({ ok: true, following: false });
    }
    await ref.set({ followerId: token.uid, creatorId, createdAt: FieldValue.serverTimestamp() });

    const me = await db.collection("users").doc(token.uid).get();
    const myName = (me.data()?.name as string) || (me.data()?.username as string) || "Someone";
    const myHandle = me.data()?.username as string | undefined;
    await createNotification(creatorId, {
      type: "follow",
      text: `${myName} started following you.`,
      href: myHandle ? `/@${myHandle}` : undefined,
    });

    return NextResponse.json({ ok: true, following: true });
  } catch (err) {
    console.error("[follow] error:", err);
    return NextResponse.json({ error: "Could not update follow." }, { status: 500 });
  }
}
