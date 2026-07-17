import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { TYPE_TO_COLLECTION } from "@/lib/stripe/server";

export const runtime = "nodejs";

/**
 * Grants a FREE listing directly to the buyer's library — free items can't run
 * through a $0 Stripe charge. Price is re-checked server-side (must be 0 and
 * active); the write mirrors the webhook's library/orders shape.
 */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  let body: { id?: string; type?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const collection = TYPE_TO_COLLECTION[body.type ?? ""];
  if (!collection || !body.id) {
    return NextResponse.json({ error: "Invalid item." }, { status: 400 });
  }

  const db = adminDb();
  const snap = await db.collection(collection).doc(body.id).get();
  if (!snap.exists || snap.data()!.status !== "active") {
    return NextResponse.json({ error: "Item not available." }, { status: 404 });
  }
  const d = snap.data()!;
  if ((d.price || 0) > 0) {
    return NextResponse.json({ error: "This item isn't free." }, { status: 409 });
  }

  const type = collection === "products" ? "plugin" : collection.slice(0, -1);
  const libItem = {
    id: body.id,
    name: d.title || d.name || "Untitled",
    type,
    creator: d.creatorName || "",
    price: 0,
    purchasedDate: new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
    href: `/l/${type}/${body.id}`,
    listingId: body.id,
  };

  const ref = db.collection("users").doc(token.uid).collection("library").doc("data");
  const existing = (await ref.get()).data()?.items ?? [];
  if (!existing.some((i: { id: string }) => i.id === body.id)) {
    await ref.set(
      { items: [...existing, libItem], updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
    await db.collection("orders").add({
      id: "MC-" + Date.now().toString(36).toUpperCase(),
      buyerId: token.uid,
      sellerId: d.creatorId ?? "",
      items: [libItem],
      total: 0,
      status: "confirmed",
      createdAt: FieldValue.serverTimestamp(),
    });
    await db.collection(collection).doc(body.id).update({ downloads: FieldValue.increment(1) });
  }

  return NextResponse.json({ ok: true });
}
