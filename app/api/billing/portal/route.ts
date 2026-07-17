import { NextResponse, type NextRequest } from "next/server";
import { getStripe } from "@/lib/stripe/server";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";

export const runtime = "nodejs";

/** Opens the Stripe Billing Portal so a subscriber can self-serve (change plan,
 * update card, cancel). Returns the portal URL for the client to redirect to. */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const db = adminDb();
  const customerId = (await db.collection("users").doc(token.uid).get()).data()?.stripeCustomerId as
    | string
    | undefined;
  if (!customerId) {
    return NextResponse.json({ error: "No subscription to manage yet." }, { status: 409 });
  }

  try {
    const session = await getStripe().billingPortal.sessions.create({
      customer: customerId,
      return_url: `${req.nextUrl.origin}/account/billing`,
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[billing portal] error:", err);
    return NextResponse.json({ error: "Could not open billing management." }, { status: 500 });
  }
}
