import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { TYPE_TO_COLLECTION } from "@/lib/stripe/server";
import { createNotification } from "@/lib/data/notifications";

export const runtime = "nodejs";

/**
 * Post (or update) a review. Only buyers who own the item can review it — the
 * "every rating here is real" promise. One review per buyer per listing
 * (deterministic doc id), and the listing's `rating` / `reviewCount` aggregate
 * is recomputed from all its reviews so the card stats stay honest.
 */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in to review." }, { status: 401 });

  let body: { type?: string; listingId?: string; rating?: number; comment?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { type, listingId } = body;
  const collection = TYPE_TO_COLLECTION[type ?? ""];
  const rating = Math.round(Number(body.rating));
  if (!collection || !listingId || !(rating >= 1 && rating <= 5)) {
    return NextResponse.json({ error: "Pick a rating from 1 to 5." }, { status: 400 });
  }

  const db = adminDb();

  try {
    // Ownership check against the canonical library.
    const libSnap = await db.collection("users").doc(token.uid).collection("library").doc("data").get();
    const owned = ((libSnap.data()?.items as { id?: string; listingId?: string }[]) ?? []).some(
      (i) => i.id === listingId || i.listingId === listingId,
    );
    if (!owned) {
      return NextResponse.json(
        { error: "Only buyers who own this item can review it." },
        { status: 403 },
      );
    }

    const userSnap = await db.collection("users").doc(token.uid).get();
    const reviewerName =
      (userSnap.data()?.name as string) ||
      (userSnap.data()?.username as string) ||
      "A buyer";

    // Deterministic id → one review per buyer per listing (upsert).
    const reviewId = `${listingId}_${token.uid}`;
    await db.collection("reviews").doc(reviewId).set(
      {
        productId: listingId,
        collection,
        listingType: type,
        reviewerId: token.uid,
        reviewerName,
        rating,
        comment: body.comment ? String(body.comment).slice(0, 2000) : "",
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    // Recompute the listing aggregate from all its reviews.
    const all = await db.collection("reviews").where("productId", "==", listingId).get();
    const ratings = all.docs.map((d) => (typeof d.data().rating === "number" ? d.data().rating : 0));
    const reviewCount = ratings.length;
    const avg = reviewCount ? ratings.reduce((a, b) => a + b, 0) / reviewCount : 0;
    const listingSnap = await db.collection(collection).doc(listingId).get();
    const listing = listingSnap.data();
    await db
      .collection(collection)
      .doc(listingId)
      .update({ rating: Math.round(avg * 10) / 10, reviewCount })
      .catch(() => {});

    // Notify the creator (not the reviewer reviewing their own, in theory).
    const creatorId = listing?.creatorId as string | undefined;
    if (creatorId && creatorId !== token.uid) {
      await createNotification(creatorId, {
        type: "review",
        text: `${reviewerName} left a ${rating}★ review on "${listing?.name ?? "your listing"}".`,
        href: `/l/${type}/${listingId}`,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[reviews] error:", err);
    return NextResponse.json({ error: "Could not save your review." }, { status: 500 });
  }
}
