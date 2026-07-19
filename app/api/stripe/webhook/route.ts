import { NextResponse, type NextRequest } from "next/server";
import type { Firestore } from "firebase-admin/firestore";
import { FieldValue } from "firebase-admin/firestore";
import Stripe from "stripe";
import { getStripe } from "@/lib/stripe/server";
import { adminDb } from "@/lib/firebase/admin";
import { sendEmail, orderReceiptHtml } from "@/lib/email/send";
import { tierForPriceId } from "@/lib/stripe/plans";
import { createNotification } from "@/lib/data/notifications";

export const runtime = "nodejs";

/**
 * Stripe webhook — the single source of truth for order/library/credit/payout
 * writes (Admin SDK, bypasses rules). Ported from the legacy Cloud Function,
 * plus event-id idempotency so Stripe retries never double-apply.
 */
export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });

  const sig = req.headers.get("stripe-signature") ?? "";
  const raw = await req.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(raw, sig, secret);
  } catch (err) {
    return new NextResponse(`Webhook Error: ${(err as Error).message}`, { status: 400 });
  }

  const db = adminDb();

  // Idempotency: claim the event id; if it's already claimed, we've handled it.
  try {
    await db.collection("stripe_events").doc(event.id).create({
      type: event.type,
      receivedAt: FieldValue.serverTimestamp(),
    });
  } catch {
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    if (event.type === "checkout.session.completed") {
      await handleCheckoutCompleted(db, event.data.object as Stripe.Checkout.Session);
    } else if (event.type === "account.updated") {
      await handleAccountUpdated(db, event.data.object as Stripe.Account);
    } else if (
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      await handleSubscription(db, event.data.object as Stripe.Subscription, event.type);
    }
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("[stripe webhook] handler error:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

async function appendToUserArray(
  db: Firestore,
  uid: string,
  sub: string,
  newItems: Record<string, unknown>[],
  dedupeKey?: string,
) {
  const ref = db.collection("users").doc(uid).collection(sub).doc("data");
  const snap = await ref.get();
  const existing: Record<string, unknown>[] = (snap.exists && snap.data()?.items) || [];
  let merged: Record<string, unknown>[];
  if (dedupeKey) {
    const keys = new Set(existing.map((i) => i[dedupeKey]));
    merged = existing.concat(newItems.filter((i) => !keys.has(i[dedupeKey])));
  } else {
    merged = existing.concat(newItems);
  }
  await ref.set({ items: merged, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}

async function handleCheckoutCompleted(db: Firestore, session: Stripe.Checkout.Session) {
  const metadata = session.metadata || {};
  const uid = metadata.uid;
  if (!uid) return;

  if (metadata.type === "subscription") {
    await db.collection("users").doc(uid).set(
      {
        stripeCustomerId: session.customer,
        subscription: {
          tier: metadata.tier || "pro",
          status: "active",
          stripeSubscriptionId: session.subscription,
        },
      },
      { merge: true },
    );
    return;
  }

  if (metadata.type === "storefront_page") {
    // One-time extra storefront page — a webhook-only grant, so creators can
    // never write this field themselves.
    await db.collection("users").doc(uid).set(
      { storefrontExtraPages: FieldValue.increment(1) },
      { merge: true },
    );
    await createNotification(uid, {
      type: "system",
      text: "Extra storefront page unlocked — it's live in your builder now.",
      href: "/studio/storefront",
    });
    return;
  }

  if (metadata.type === "credits") {
    const creditAmount = parseInt(metadata.creditAmount ?? "0", 10) || 0;
    await db.collection("users").doc(uid).set(
      { promotionCredits: FieldValue.increment(creditAmount) },
      { merge: true },
    );
    await db.collection("credit_transactions").add({
      userId: uid,
      type: "purchase",
      amount: creditAmount,
      stripeSessionId: session.id,
      createdAt: FieldValue.serverTimestamp(),
    });
    return;
  }

  if (metadata.type === "escrow") {
    // Buyer funded a service or an awarded job post — money is now HELD.
    const creatorId = metadata.creatorId;
    const jobId = metadata.jobId || "";
    const serviceId = metadata.serviceId || "";
    const [source, buyer, creator] = await Promise.all([
      jobId
        ? db.collection("job_posts").doc(jobId).get()
        : db.collection("services").doc(serviceId).get(),
      db.collection("users").doc(uid).get(),
      db.collection("users").doc(creatorId).get(),
    ]);
    const escrowRef = await db.collection("escrow_orders").add({
      buyerId: uid,
      buyerName: buyer.data()?.name || buyer.data()?.username || "",
      creatorId,
      creatorName: creator.data()?.name || creator.data()?.username || "",
      serviceId,
      ...(jobId ? { jobId } : {}),
      serviceName: source.data()?.title || source.data()?.name || (jobId ? "Job" : "Service"),
      amount: (session.amount_total || 0) / 100,
      status: "funded",
      stripePaymentIntentId:
        typeof session.payment_intent === "string" ? session.payment_intent : "",
      createdAt: FieldValue.serverTimestamp(),
    });
    if (jobId) {
      await db.collection("job_posts").doc(jobId).update({
        status: "funded",
        escrowOrderId: escrowRef.id,
      });
      await createNotification(creatorId, {
        type: "sale",
        text: `Escrow funded for "${source.data()?.title || "your job"}" — time to build. You keep 100%.`,
        href: "/studio/jobs",
      });
    }
    return;
  }

  if (metadata.type === "listing") {
    const items: { collection: string; id: string }[] = JSON.parse(metadata.items || "[]");
    const sellerId = metadata.sellerId;
    // Count a discount-code use on a completed purchase.
    if (metadata.discountId) {
      db.collection("discount_codes")
        .doc(metadata.discountId)
        .update({ uses: FieldValue.increment(1) })
        .catch(() => {});
    }
    const orderId = "MC-" + Date.now().toString(36).toUpperCase();
    const total = (session.amount_total || 0) / 100;
    const dateStr = new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });

    const libItems: Record<string, unknown>[] = [];
    for (const item of items) {
      const snap = await db.collection(item.collection).doc(item.id).get();
      const d = snap.exists ? snap.data()! : {};
      const type = item.collection === "products" ? "plugin" : item.collection.slice(0, -1);
      libItems.push({
        id: item.id,
        name: d.title || d.name || "Untitled",
        type,
        creator: d.creatorName || "",
        price: d.price || 0,
        purchasedDate: dateStr,
        href: `/l/${type}/${item.id}`,
        listingId: item.id,
      });
    }

    const orderRecord = { id: orderId, items: libItems, total, date: dateStr, status: "confirmed" };
    await appendToUserArray(db, uid, "orders", [orderRecord]);
    await appendToUserArray(db, uid, "library", libItems, "id");
    await db.collection("users").doc(uid).collection("cart").doc("data")
      .set({ items: [], updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    await appendToUserArray(db, uid, "notifications", [{
      text: "Order confirmed! Your purchase is ready.",
      type: "order",
      unread: true,
      time: new Date().toLocaleString(),
      refId: `order-${orderId}`,
    }]);

    await db.collection("orders").add({
      id: orderId,
      buyerId: uid,
      sellerId,
      items: libItems,
      total,
      date: dateStr,
      status: "confirmed",
      stripeSessionId: session.id,
      createdAt: FieldValue.serverTimestamp(),
    });

    const batch = db.batch();
    for (const item of items) {
      const ref = db.collection(item.collection).doc(item.id);
      const field = item.collection === "services" ? "completedOrders" : "downloads";
      batch.update(ref, { [field]: FieldValue.increment(1) });
    }
    await batch.commit();

    // Best-effort receipt (no-ops without RESEND_API_KEY).
    const email = session.customer_details?.email || session.customer_email || "";
    await sendEmail({
      to: email,
      subject: "Your MC Dev order is confirmed",
      html: orderReceiptHtml(
        libItems.map((i) => ({ name: String(i.name), price: Number(i.price) || 0 })),
        total,
      ),
    });
  }
}

async function handleSubscription(
  db: Firestore,
  subscription: Stripe.Subscription,
  eventType: string,
) {
  const customerId =
    typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  const snap = await db.collection("users").where("stripeCustomerId", "==", customerId).limit(1).get();
  if (snap.empty) return;

  const canceled = eventType === "customer.subscription.deleted" || subscription.status === "canceled";
  const priceId = subscription.items.data[0]?.price?.id;
  const periodEnd = (subscription as unknown as { current_period_end?: number }).current_period_end;

  await snap.docs[0].ref.set(
    {
      subscription: {
        tier: canceled ? "free" : tierForPriceId(priceId),
        status: canceled ? "canceled" : subscription.status,
        stripeSubscriptionId: subscription.id,
        currentPeriodEnd: periodEnd ? periodEnd * 1000 : null,
      },
    },
    { merge: true },
  );
}

async function handleAccountUpdated(db: Firestore, account: Stripe.Account) {
  const snap = await db.collection("users").where("stripeAccountId", "==", account.id).limit(1).get();
  if (snap.empty) return;
  await snap.docs[0].ref.set(
    { payoutsEnabled: !!(account.payouts_enabled && account.charges_enabled) },
    { merge: true },
  );
}
