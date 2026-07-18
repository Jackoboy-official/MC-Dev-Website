import "server-only";
import Stripe from "stripe";

/**
 * Server-side Stripe client. Node-runtime only (route handlers with
 * `export const runtime = "nodejs"`). Reads the secret key from the
 * environment — never hardcoded, never sent to the client.
 *
 * A fetch-based HTTP client is used so this also works on Cloudflare Workers
 * if these routes ever run at the edge; in local dev it's plain Node.
 */
let _stripe: Stripe | undefined;

export function getStripe(): Stripe {
  if (_stripe) return _stripe;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  // apiVersion omitted → the SDK's pinned default (avoids literal-type drift).
  _stripe = new Stripe(key, { httpClient: Stripe.createFetchHttpClient() });
  return _stripe;
}

/** Cents per promotion credit — server-authoritative (matches legacy). */
export const CENTS_PER_CREDIT = 100;

/** Cart item type → the Firestore collection that owns its authoritative price. */
export const TYPE_TO_COLLECTION: Record<string, string> = {
  plugin: "products",
  mod: "products",
  asset: "products",
  service: "services",
  mix: "mixes",
  model: "models",
};
