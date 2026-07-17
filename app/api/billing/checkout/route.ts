import { NextResponse, type NextRequest } from "next/server";
import { getStripe } from "@/lib/stripe/server";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { priceIdForTier } from "@/lib/stripe/plans";

export const runtime = "nodejs";

/**
 * Starts an on-site (embedded) subscription checkout for Pro / Pro Max. Reuses
 * a Stripe customer per user so upgrades/downgrades stay on one account. The
 * webhook flips `users/{uid}.subscription.tier` — never this route.
 */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in to upgrade." }, { status: 401 });

  let body: { tier?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const price = priceIdForTier(body.tier ?? "");
  if (!price) {
    return NextResponse.json({ error: "That plan isn't available yet." }, { status: 400 });
  }

  const stripe = getStripe();
  const db = adminDb();
  const userRef = db.collection("users").doc(token.uid);

  try {
    // Reuse (or create) a Stripe customer tied to this user.
    let customerId = (await userRef.get()).data()?.stripeCustomerId as string | undefined;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: token.email,
        metadata: { uid: token.uid },
      });
      customerId = customer.id;
      await userRef.set({ stripeCustomerId: customerId }, { merge: true });
    }

    const session = await stripe.checkout.sessions.create({
      ui_mode: "embedded_page",
      mode: "subscription",
      customer: customerId,
      line_items: [{ price, quantity: 1 }],
      metadata: { type: "subscription", uid: token.uid, tier: body.tier! },
      subscription_data: { metadata: { uid: token.uid, tier: body.tier! } },
      return_url: `${req.nextUrl.origin}/account/billing?upgraded=1`,
    });

    return NextResponse.json({ clientSecret: session.client_secret });
  } catch (err) {
    console.error("[billing checkout] error:", err);
    return NextResponse.json({ error: "Could not start upgrade. Please try again." }, { status: 500 });
  }
}
