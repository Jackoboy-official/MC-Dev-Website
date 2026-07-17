import { NextResponse, type NextRequest } from "next/server";
import { getStripe } from "@/lib/stripe/server";
import { adminDb } from "@/lib/firebase/admin";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";

export const runtime = "nodejs";

/**
 * Stripe Connect (Express) onboarding for creators — the payout target for the
 * 0%-fee transfers. Creates or reuses the creator's connected account, stores
 * `stripeAccountId` via the Admin SDK (clients can't write it), and returns a
 * hosted onboarding link. Ported from the legacy Cloud Function.
 */
export async function POST(req: NextRequest) {
  const token = await verifyFirebaseIdToken(req.cookies.get("__session")?.value);
  if (!token) {
    return NextResponse.json({ error: "Sign in to set up payouts." }, { status: 401 });
  }

  const stripe = getStripe();
  const db = adminDb();
  const userRef = db.collection("users").doc(token.uid);

  try {
    const snap = await userRef.get();
    let accountId = snap.data()?.stripeAccountId as string | undefined;

    if (!accountId) {
      const account = await stripe.accounts.create({
        type: "express",
        email: token.email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
      });
      accountId = account.id;
      await userRef.set({ stripeAccountId: accountId }, { merge: true });
    }

    const origin = req.nextUrl.origin;
    const link = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: `${origin}/account/earnings?stripe=refresh`,
      return_url: `${origin}/account/earnings?stripe=return`,
      type: "account_onboarding",
    });

    return NextResponse.json({ url: link.url });
  } catch (err) {
    console.error("[connect] error:", err);
    return NextResponse.json({ error: "Could not start payout setup." }, { status: 500 });
  }
}
