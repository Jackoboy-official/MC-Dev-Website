import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Dev-only setup check: reports whether each required key is present, correctly
 * shaped, and (for Stripe/Admin) actually works — WITHOUT ever returning the
 * values. Returns 404 in production so it can't leak config there.
 */
export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return new NextResponse("Not found", { status: 404 });
  }

  const has = (v: string | undefined) => typeof v === "string" && v.length > 0;
  const prefix = (v: string | undefined, p: string) => has(v) && v!.startsWith(p);

  const result: Record<string, unknown> = {
    stripeSecretKey: { present: has(process.env.STRIPE_SECRET_KEY), looksValid: prefix(process.env.STRIPE_SECRET_KEY, "sk_") },
    stripePublishableKey: {
      present: has(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY),
      looksValid: prefix(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, "pk_"),
    },
    stripeWebhookSecret: { present: has(process.env.STRIPE_WEBHOOK_SECRET), looksValid: prefix(process.env.STRIPE_WEBHOOK_SECRET, "whsec_") },
    firebaseServiceAccount: { present: has(process.env.FIREBASE_SERVICE_ACCOUNT), parses: false },
    resendApiKey: { present: has(process.env.RESEND_API_KEY) },
  };

  // Does the service account parse (raw JSON or base64)?
  try {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (raw) {
      const json = raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
      const parsed = JSON.parse(json);
      (result.firebaseServiceAccount as Record<string, unknown>).parses = Boolean(parsed.project_id);
    }
  } catch {
    /* leave parses:false */
  }

  // Live checks (best-effort) — confirm the keys actually authenticate.
  const checks: Record<string, string> = {};
  try {
    const { getStripe } = await import("@/lib/stripe/server");
    await getStripe().balance.retrieve();
    checks.stripe = "ok";
  } catch (e) {
    checks.stripe = `failed: ${(e as Error).message.slice(0, 80)}`;
  }
  try {
    const { adminDb } = await import("@/lib/firebase/admin");
    await adminDb().collection("site_config").doc("global").get();
    checks.firebaseAdmin = "ok";
  } catch (e) {
    checks.firebaseAdmin = `failed: ${(e as Error).message.slice(0, 80)}`;
  }

  const ready =
    prefix(process.env.STRIPE_SECRET_KEY, "sk_") &&
    prefix(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, "pk_") &&
    prefix(process.env.STRIPE_WEBHOOK_SECRET, "whsec_") &&
    checks.stripe === "ok" &&
    checks.firebaseAdmin === "ok";

  return NextResponse.json({ ready, keys: result, liveChecks: checks });
}
