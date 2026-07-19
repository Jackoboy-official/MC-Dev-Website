import { NextResponse, type NextRequest } from "next/server";
import { getStripe, CENTS_PER_CREDIT, TYPE_TO_COLLECTION } from "@/lib/stripe/server";
import { validateDiscount, applyDiscountCents } from "@/lib/data/discounts";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";

export const runtime = "nodejs";

/**
 * Creates a Stripe Embedded Checkout session — the on-site checkout. Ported
 * from the legacy Cloud Function so the money rules are unchanged:
 *  - every price is RE-DERIVED from Firestore server-side (client prices are
 *    never trusted),
 *  - a listing cart must be from ONE seller (mixed carts are rejected),
 *  - funds transfer to the seller's connected account with **no application
 *    fee** — 0% platform fee, the brand promise,
 *  - the webhook (not this route) writes orders/library/credits.
 * Returns `{ clientSecret }` for the embedded UI instead of a redirect URL.
 */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) {
    return NextResponse.json({ error: "You must be signed in to check out." }, { status: 401 });
  }

  let body: {
    type?: string;
    items?: { id: string; type: string }[];
    creditAmount?: number;
    serviceId?: string;
    jobId?: string;
    discountCode?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const stripe = getStripe();
  const db = adminDb();
  const origin = req.nextUrl.origin;
  const returnUrl = `${origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}`;

  try {
    // ── Escrow funding for an awarded job-board post ──
    // The price is re-derived from the ACCEPTED application, never the client.
    if (body.type === "escrow" && body.jobId) {
      const jobSnap = await db.collection("job_posts").doc(body.jobId).get();
      if (!jobSnap.exists) return NextResponse.json({ error: "Job not found." }, { status: 404 });
      const job = jobSnap.data()!;
      if (job.clientId !== token.uid) {
        return NextResponse.json({ error: "Only the poster can fund this job." }, { status: 403 });
      }
      if (job.status !== "awarded" || !job.awardedTo) {
        return NextResponse.json({ error: "Accept a quote before funding." }, { status: 409 });
      }
      const appSnap = await db
        .collection("job_posts")
        .doc(body.jobId)
        .collection("applications")
        .doc(job.awardedTo)
        .get();
      const app = appSnap.data();
      if (!app || app.status !== "accepted") {
        return NextResponse.json({ error: "Accept a quote before funding." }, { status: 409 });
      }
      const amountCents = Math.round((app.price || 0) * 100);
      if (amountCents <= 0) {
        return NextResponse.json({ error: "This quote can't be funded." }, { status: 400 });
      }
      const session = await stripe.checkout.sessions.create({
        ui_mode: "embedded_page",
        mode: "payment",
        customer_email: token.email,
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: { name: `Escrow: ${job.title || "Job"}` },
              unit_amount: amountCents,
            },
            quantity: 1,
          },
        ],
        // No transfer_data — the platform HOLDS the funds until approval.
        metadata: {
          type: "escrow",
          uid: token.uid,
          jobId: body.jobId,
          creatorId: job.awardedTo,
        },
        return_url: returnUrl,
      });
      return NextResponse.json({ clientSecret: session.client_secret });
    }

    // ── Escrow funding for a service (held, NOT transferred on payment) ──
    if (body.type === "escrow") {
      const serviceId = body.serviceId;
      if (!serviceId) return NextResponse.json({ error: "Missing service." }, { status: 400 });
      const snap = await db.collection("services").doc(serviceId).get();
      if (!snap.exists) return NextResponse.json({ error: "Service not found." }, { status: 404 });
      const svc = snap.data()!;
      const amountCents = Math.round((svc.price || 0) * 100);
      if (amountCents <= 0) {
        return NextResponse.json({ error: "This service can't be hired with escrow." }, { status: 400 });
      }
      if (svc.creatorId === token.uid) {
        return NextResponse.json({ error: "You can't hire yourself." }, { status: 400 });
      }
      const session = await stripe.checkout.sessions.create({
        ui_mode: "embedded_page",
        mode: "payment",
        customer_email: token.email,
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: { name: `Escrow: ${svc.title || svc.name || "Service"}` },
              unit_amount: amountCents,
            },
            quantity: 1,
          },
        ],
        // No transfer_data — the platform HOLDS the funds until the buyer
        // approves the delivered work (then /api/escrow releases them).
        metadata: {
          type: "escrow",
          uid: token.uid,
          serviceId,
          creatorId: svc.creatorId ?? "",
        },
        return_url: returnUrl,
      });
      return NextResponse.json({ clientSecret: session.client_secret });
    }

    // ── One-time extra storefront page ──
    if (body.type === "storefront_page") {
      const { EXTRA_PAGE_PRICE_CENTS } = await import("@/lib/storefront/blocks");
      const session = await stripe.checkout.sessions.create({
        ui_mode: "embedded_page",
        mode: "payment",
        customer_email: token.email,
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: { name: "Extra storefront page" },
              unit_amount: EXTRA_PAGE_PRICE_CENTS,
            },
            quantity: 1,
          },
        ],
        metadata: { type: "storefront_page", uid: token.uid },
        return_url: returnUrl,
      });
      return NextResponse.json({ clientSecret: session.client_secret });
    }

    if (body.type === "credits") {
      const creditAmount = Number(body.creditAmount);
      if (!creditAmount || creditAmount <= 0) {
        return NextResponse.json({ error: "Invalid credit amount." }, { status: 400 });
      }
      const session = await stripe.checkout.sessions.create({
        ui_mode: "embedded_page",
        mode: "payment",
        customer_email: token.email,
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: { name: `${creditAmount} Promotion Credits` },
              unit_amount: CENTS_PER_CREDIT,
            },
            quantity: creditAmount,
          },
        ],
        metadata: { type: "credits", uid: token.uid, creditAmount: String(creditAmount) },
        return_url: returnUrl,
      });
      return NextResponse.json({ clientSecret: session.client_secret });
    }

    // ── Listing checkout ──
    const cartItems = Array.isArray(body.items) ? body.items : [];
    if (!cartItems.length) {
      return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
    }

    const resolved: { collection: string; id: string; name: string; priceCents: number }[] = [];
    let sellerId: string | null = null;

    for (const cartItem of cartItems) {
      const collection = TYPE_TO_COLLECTION[cartItem.type];
      if (!collection) {
        return NextResponse.json({ error: `Unknown item type: ${cartItem.type}` }, { status: 400 });
      }
      const snap = await db.collection(collection).doc(cartItem.id).get();
      if (!snap.exists) {
        return NextResponse.json({ error: `Item not found: ${cartItem.id}` }, { status: 404 });
      }
      const item = snap.data()!;
      if (sellerId === null) sellerId = item.creatorId;
      else if (sellerId !== item.creatorId) {
        return NextResponse.json(
          { error: "Please check out items from one creator at a time." },
          { status: 409 },
        );
      }
      resolved.push({
        collection,
        id: cartItem.id,
        name: item.title || item.name || "Untitled",
        priceCents: Math.round((item.price || 0) * 100),
      });
    }

    const sellerSnap = await db.collection("users").doc(sellerId!).get();
    const seller = sellerSnap.data() || {};
    if (!seller.stripeAccountId || !seller.payoutsEnabled) {
      return NextResponse.json(
        { error: "This creator hasn't finished setting up payouts yet." },
        { status: 409 },
      );
    }

    // ── Optional discount code (validated server-side against this seller) ──
    let discountId: string | null = null;
    if (body.discountCode) {
      const result = await validateDiscount(body.discountCode, sellerId!);
      if ("error" in result) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      discountId = result.code.id;
      for (const item of resolved) {
        item.priceCents = applyDiscountCents(item.priceCents, result.code);
      }
    }

    const session = await stripe.checkout.sessions.create({
      ui_mode: "embedded_page",
      mode: "payment",
      customer_email: token.email,
      line_items: resolved.map((item) => ({
        price_data: {
          currency: "usd",
          product_data: { name: item.name },
          unit_amount: item.priceCents,
        },
        quantity: 1,
      })),
      // 0% platform fee — no application_fee_amount. Creators keep 100%.
      payment_intent_data: { transfer_data: { destination: seller.stripeAccountId } },
      metadata: {
        type: "listing",
        uid: token.uid,
        sellerId: sellerId!,
        items: JSON.stringify(resolved.map((i) => ({ collection: i.collection, id: i.id }))),
        ...(discountId ? { discountId } : {}),
      },
      return_url: returnUrl,
    });

    return NextResponse.json({ clientSecret: session.client_secret });
  } catch (err) {
    console.error("[checkout] error:", err);
    return NextResponse.json({ error: "Could not start checkout. Please try again." }, { status: 500 });
  }
}
