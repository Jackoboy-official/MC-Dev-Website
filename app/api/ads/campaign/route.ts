import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import {
  AD_PLACEMENTS,
  AD_DURATIONS,
  campaignCost,
  type AdPlacement,
} from "@/lib/data/ads";
import { MODERATION_COLLECTIONS, type ModerationCollection } from "@/lib/data/moderation";

export const runtime = "nodejs";

/**
 * Create an ad campaign (POST) or pause/resume one (PATCH).
 *
 * Create atomically deducts the flat campaign cost from the creator's
 * promotion-credit balance inside a Firestore transaction — no overdraft, no
 * double-charge — writes the campaign as `pending_review`, and records the
 * spend in `credit_transactions`. The listing's creative is snapshotted so a
 * later edit can't change a running ad.
 */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in to promote." }, { status: 401 });

  let body: {
    collection?: string;
    listingId?: string;
    placement?: string;
    durationDays?: number;
    headline?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { collection, listingId, placement, durationDays } = body;
  if (
    !collection ||
    !MODERATION_COLLECTIONS.includes(collection as ModerationCollection) ||
    !listingId ||
    !placement ||
    !AD_PLACEMENTS[placement as AdPlacement] ||
    !AD_DURATIONS.includes(durationDays as (typeof AD_DURATIONS)[number])
  ) {
    return NextResponse.json({ error: "Invalid campaign details." }, { status: 400 });
  }

  const cost = campaignCost(placement as AdPlacement, durationDays as number);
  const db = adminDb();

  try {
    // Verify the listing exists, is the caller's, and is live.
    const listingSnap = await db.collection(collection).doc(listingId).get();
    const listing = listingSnap.data();
    if (!listingSnap.exists || listing?.creatorId !== token.uid) {
      return NextResponse.json({ error: "You can only promote your own listings." }, { status: 403 });
    }
    if (listing?.status !== "active") {
      return NextResponse.json(
        { error: "Only approved, live listings can be promoted." },
        { status: 400 },
      );
    }

    const userRef = db.collection("users").doc(token.uid);
    const campaignRef = db.collection("ad_campaigns").doc();
    const type =
      collection === "products"
        ? listing?.type === "mod" || listing?.type === "asset"
          ? listing.type
          : "plugin"
        : collection === "models"
          ? "model"
          : collection === "mixes"
            ? "mix"
            : "service";
    const images = Array.isArray(listing?.images) ? (listing.images as string[]) : [];

    await db.runTransaction(async (tx) => {
      const userSnap = await tx.get(userRef);
      const balance =
        typeof userSnap.data()?.promotionCredits === "number"
          ? (userSnap.data()!.promotionCredits as number)
          : 0;
      if (balance < cost) {
        throw new Error(`INSUFFICIENT:${balance}`);
      }
      tx.update(userRef, { promotionCredits: FieldValue.increment(-cost) });
      tx.set(campaignRef, {
        creatorId: token.uid,
        creatorName: (listing?.creatorName as string) ?? userSnap.data()?.name ?? "",
        listingCollection: collection,
        listingId,
        listingType: type,
        listingName: (listing?.name as string) ?? (listing?.title as string) ?? "Untitled",
        listingImage: images[0] ?? null,
        price: typeof listing?.price === "number" ? listing.price : 0,
        headline: body.headline ? String(body.headline).slice(0, 80) : null,
        placement,
        durationDays,
        budgetCredits: cost,
        status: "pending_review",
        impressions: 0,
        clicks: 0,
        createdAt: FieldValue.serverTimestamp(),
      });
      tx.set(db.collection("credit_transactions").doc(), {
        userId: token.uid,
        type: "ad_spend",
        amount: -cost,
        campaignId: campaignRef.id,
        createdAt: FieldValue.serverTimestamp(),
      });
    });

    return NextResponse.json({ ok: true, id: campaignRef.id });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("INSUFFICIENT:")) {
      const balance = err.message.split(":")[1];
      return NextResponse.json(
        { error: `Not enough credits — this campaign costs ${cost}, you have ${balance}.`, code: "insufficient" },
        { status: 402 },
      );
    }
    console.error("[ads/campaign] error:", err);
    return NextResponse.json({ error: "Could not create the campaign." }, { status: 500 });
  }
}

/** Owner pause / resume of a running campaign. */
export async function PATCH(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in." }, { status: 401 });

  let body: { id?: string; action?: "pause" | "resume" };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.id || (body.action !== "pause" && body.action !== "resume")) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const ref = adminDb().collection("ad_campaigns").doc(body.id);
  try {
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.creatorId !== token.uid) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    const current = snap.data()?.status;
    // Only toggle between active and paused; can't revive rejected/completed.
    if (body.action === "pause" && current !== "active") {
      return NextResponse.json({ error: "Only a running campaign can be paused." }, { status: 400 });
    }
    if (body.action === "resume" && current !== "paused") {
      return NextResponse.json({ error: "Only a paused campaign can be resumed." }, { status: 400 });
    }
    await ref.update({ status: body.action === "pause" ? "paused" : "active" });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[ads/campaign] patch error:", err);
    return NextResponse.json({ error: "Could not update the campaign." }, { status: 500 });
  }
}
