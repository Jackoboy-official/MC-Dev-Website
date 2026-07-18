import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { conversationId } from "@/lib/data/messages";
import { createNotification } from "@/lib/data/notifications";

export const runtime = "nodejs";

/**
 * Send a message. Ensures the conversation doc exists (deterministic id per
 * pair, with denormalized participant names/handles for cheap inbox rendering),
 * appends the message, updates the summary, and notifies the recipient.
 */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in to message." }, { status: 401 });

  let body: { toUid?: string; text?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const toUid = body.toUid;
  const text = (body.text ?? "").trim();
  if (!toUid || toUid === token.uid || !text) {
    return NextResponse.json({ error: "Invalid message." }, { status: 400 });
  }

  const db = adminDb();
  const convId = conversationId(token.uid, toUid);
  const convRef = db.collection("conversations").doc(convId);

  try {
    const [me, them] = await Promise.all([
      db.collection("users").doc(token.uid).get(),
      db.collection("users").doc(toUid).get(),
    ]);
    if (!them.exists) return NextResponse.json({ error: "Recipient not found." }, { status: 404 });

    const myName = (me.data()?.name as string) || (me.data()?.username as string) || "User";
    const theirName = (them.data()?.name as string) || (them.data()?.username as string) || "User";
    const clipped = text.slice(0, 4000);

    const batch = db.batch();
    batch.set(
      convRef,
      {
        participants: [token.uid, toUid],
        participantNames: { [token.uid]: myName, [toUid]: theirName },
        participantHandles: {
          [token.uid]: me.data()?.username ?? null,
          [toUid]: them.data()?.username ?? null,
        },
        lastMessage: clipped.slice(0, 140),
        lastSenderId: token.uid,
        lastAt: FieldValue.serverTimestamp(),
        [`lastReadBy.${token.uid}`]: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    batch.set(convRef.collection("messages").doc(), {
      senderId: token.uid,
      text: clipped,
      createdAt: FieldValue.serverTimestamp(),
    });
    await batch.commit();

    await createNotification(toUid, {
      type: "message",
      text: `New message from ${myName}.`,
      href: `/account/messages?c=${convId}`,
    });

    return NextResponse.json({ ok: true, conversationId: convId });
  } catch (err) {
    console.error("[messages] error:", err);
    return NextResponse.json({ error: "Could not send the message." }, { status: 500 });
  }
}
