import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { createNotification } from "@/lib/data/notifications";
import type { Slot } from "@/lib/data/booking";

export const runtime = "nodejs";

/**
 * Booking actions:
 *  - add_slot / remove_slot (creator manages own availability)
 *  - book (client reserves an open slot → appointment, slot removed)
 *  - confirm / decline (creator responds to a request)
 */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in." }, { status: 401 });

  let body: {
    action?: string;
    start?: number;
    durationMin?: number;
    slotId?: string;
    creatorId?: string;
    note?: string;
    apptId?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const db = adminDb();
  const meRef = db.collection("users").doc(token.uid);

  try {
    if (body.action === "add_slot") {
      const start = Number(body.start);
      const durationMin = Math.min(480, Math.max(15, Number(body.durationMin) || 30));
      if (!start || start < Date.now()) {
        return NextResponse.json({ error: "Pick a future date and time." }, { status: 400 });
      }
      const slot: Slot = { id: `s_${start}_${durationMin}`, start, durationMin };
      await meRef.set({ calendarSlots: FieldValue.arrayUnion(slot) }, { merge: true });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "remove_slot") {
      const slots = ((await meRef.get()).data()?.calendarSlots as Slot[]) ?? [];
      await meRef.update({ calendarSlots: slots.filter((s) => s.id !== body.slotId) });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "book") {
      const { creatorId, slotId } = body;
      if (!creatorId || !slotId || creatorId === token.uid) {
        return NextResponse.json({ error: "Invalid booking." }, { status: 400 });
      }
      const creatorRef = db.collection("users").doc(creatorId);
      const result = await db.runTransaction(async (tx) => {
        const snap = await tx.get(creatorRef);
        const slots = (snap.data()?.calendarSlots as Slot[]) ?? [];
        const slot = slots.find((s) => s.id === slotId);
        if (!slot) throw new Error("TAKEN");
        tx.update(creatorRef, { calendarSlots: slots.filter((s) => s.id !== slotId) });
        const apptRef = db.collection("appointments").doc();
        const me = (await tx.get(meRef)).data();
        tx.set(apptRef, {
          creatorId,
          clientId: token.uid,
          clientName: me?.name || me?.username || "A client",
          start: slot.start,
          durationMin: slot.durationMin,
          note: body.note ? String(body.note).slice(0, 500) : "",
          status: "requested",
          createdAt: FieldValue.serverTimestamp(),
        });
        return { start: slot.start };
      });
      await createNotification(creatorId, {
        type: "system",
        text: `New booking request for ${new Date(result.start).toLocaleString()}.`,
        href: "/studio/calendar",
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "confirm" || body.action === "decline") {
      const ref = db.collection("appointments").doc(body.apptId || "");
      const snap = await ref.get();
      if (!snap.exists || snap.data()?.creatorId !== token.uid) {
        return NextResponse.json({ error: "Not found." }, { status: 404 });
      }
      const status = body.action === "confirm" ? "confirmed" : "declined";
      await ref.update({ status });
      await createNotification(snap.data()?.clientId as string, {
        type: "system",
        text: `Your booking was ${status}.`,
        href: "/account/hires",
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    if (err instanceof Error && err.message === "TAKEN") {
      return NextResponse.json({ error: "That slot was just booked. Pick another." }, { status: 409 });
    }
    console.error("[booking] error:", err);
    return NextResponse.json({ error: "Could not complete the booking." }, { status: 500 });
  }
}
