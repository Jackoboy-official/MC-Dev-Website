import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { getStripe } from "@/lib/stripe/server";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { getAdminToken } from "@/lib/auth/admin-server";
import { createNotification } from "@/lib/data/notifications";
import { logAdminAction } from "@/lib/data/admin-stats";

export const runtime = "nodejs";

/**
 * Escrow job actions:
 *  - deliver  (creator): mark work delivered, awaiting buyer approval
 *  - approve  (buyer):   RELEASE held funds → Connect transfer to the creator
 *  - dispute  (buyer):   flag for admin resolution
 *  - resolve  (admin):   release or refund a disputed job
 *
 * Money moves are guarded: status transitions are validated so funds can't be
 * released twice or released after a refund.
 */
export async function POST(req: NextRequest) {
  const cookie = req.cookies.get("__session")?.value;
  let body: { id?: string; action?: string; note?: string; url?: string; reason?: string; outcome?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const { id, action } = body;
  if (!id || !action) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const db = adminDb();
  const ref = db.collection("escrow_orders").doc(id);
  const snap = await ref.get();
  if (!snap.exists) return NextResponse.json({ error: "Job not found." }, { status: 404 });
  const job = snap.data()!;

  // Admin-only resolution path.
  if (action === "resolve") {
    const admin = await getAdminToken(cookie);
    if (!admin) return NextResponse.json({ error: "Admins only." }, { status: 403 });
    if (job.status !== "disputed") {
      return NextResponse.json({ error: "Only a disputed job can be resolved." }, { status: 409 });
    }
    try {
      if (body.outcome === "release") {
        await releaseFunds(db, ref, job);
        await logAdminAction(admin.uid, admin.email ?? admin.uid, "moderation", "escrow_release", `Released escrow ${id} to creator`);
      } else {
        await refundFunds(db, ref, job);
        await logAdminAction(admin.uid, admin.email ?? admin.uid, "moderation", "escrow_refund", `Refunded escrow ${id} to buyer`);
      }
      return NextResponse.json({ ok: true });
    } catch (err) {
      console.error("[escrow] resolve error:", err);
      return NextResponse.json({ error: "Could not resolve the job." }, { status: 500 });
    }
  }

  // Buyer / creator actions.
  const token = await verifyFirebaseIdToken(cookie);
  if (!token) return NextResponse.json({ error: "Sign in." }, { status: 401 });
  const isBuyer = token.uid === job.buyerId;
  const isCreator = token.uid === job.creatorId;
  if (!isBuyer && !isCreator) return NextResponse.json({ error: "Not your job." }, { status: 403 });

  try {
    if (action === "deliver") {
      if (!isCreator) return NextResponse.json({ error: "Only the creator can deliver." }, { status: 403 });
      if (job.status !== "funded") {
        return NextResponse.json({ error: "This job isn't awaiting delivery." }, { status: 409 });
      }
      await ref.update({
        status: "delivered",
        deliveryNote: body.note ? String(body.note).slice(0, 2000) : "",
        deliveryUrl: body.url ? String(body.url).slice(0, 500) : "",
        deliveredAt: FieldValue.serverTimestamp(),
      });
      await createNotification(job.buyerId, {
        type: "sale",
        text: `${job.creatorName || "The creator"} delivered "${job.serviceName}". Review and release payment.`,
        href: "/account/hires",
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "approve") {
      if (!isBuyer) return NextResponse.json({ error: "Only the buyer can approve." }, { status: 403 });
      if (job.status !== "delivered") {
        return NextResponse.json({ error: "Approve after the work is delivered." }, { status: 409 });
      }
      await releaseFunds(db, ref, job);
      return NextResponse.json({ ok: true });
    }

    if (action === "dispute") {
      if (!isBuyer) return NextResponse.json({ error: "Only the buyer can dispute." }, { status: 403 });
      if (job.status !== "funded" && job.status !== "delivered") {
        return NextResponse.json({ error: "This job can't be disputed." }, { status: 409 });
      }
      await ref.update({
        status: "disputed",
        disputeReason: body.reason ? String(body.reason).slice(0, 1000) : "",
      });
      await createNotification(job.creatorId, {
        type: "system",
        text: `A dispute was opened on "${job.serviceName}". Our team will review it.`,
        href: "/studio/jobs",
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("[escrow] error:", err);
    return NextResponse.json({ error: "Could not update the job." }, { status: 500 });
  }
}

// ── Money helpers ──

async function releaseFunds(
  db: FirebaseFirestore.Firestore,
  ref: FirebaseFirestore.DocumentReference,
  job: FirebaseFirestore.DocumentData,
) {
  if (job.status === "released") throw new Error("Already released.");
  const creator = await db.collection("users").doc(job.creatorId).get();
  const dest = creator.data()?.stripeAccountId as string | undefined;
  if (!dest) throw new Error("Creator has no payout account.");
  const stripe = getStripe();
  // 0% platform fee — transfer the full amount to the creator's Connect account.
  await stripe.transfers.create({
    amount: Math.round((job.amount || 0) * 100),
    currency: "usd",
    destination: dest,
    description: `Escrow release: ${job.serviceName}`,
    ...(job.stripePaymentIntentId ? { transfer_group: job.stripePaymentIntentId } : {}),
  });
  await ref.update({ status: "released", releasedAt: FieldValue.serverTimestamp() });
  await createNotification(job.creatorId, {
    type: "sale",
    text: `Payment released for "${job.serviceName}" — $${job.amount}. You keep 100%.`,
    href: "/studio/jobs",
  });
}

async function refundFunds(
  db: FirebaseFirestore.Firestore,
  ref: FirebaseFirestore.DocumentReference,
  job: FirebaseFirestore.DocumentData,
) {
  if (job.status === "refunded") throw new Error("Already refunded.");
  if (job.stripePaymentIntentId) {
    await getStripe().refunds.create({ payment_intent: job.stripePaymentIntentId });
  }
  await ref.update({ status: "refunded" });
  await createNotification(job.buyerId, {
    type: "system",
    text: `Your payment for "${job.serviceName}" was refunded.`,
    href: "/account/hires",
  });
}
