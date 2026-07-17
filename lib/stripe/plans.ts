import type { SubscriptionTier } from "@/lib/data/types";

/**
 * Paid subscription plans. Stripe Price IDs come from the environment (create
 * the recurring Prices in the Stripe dashboard, then set STRIPE_PRICE_PRO /
 * STRIPE_PRICE_PROMAX). Free has no Price — it's the default, no subscription.
 */
export interface Plan {
  tier: SubscriptionTier;
  name: string;
  price: number;
  priceEnv?: string;
}

export const PLANS: Record<Exclude<SubscriptionTier, "free">, Plan> = {
  pro: { tier: "pro", name: "Pro", price: 9, priceEnv: "STRIPE_PRICE_PRO" },
  promax: { tier: "promax", name: "Pro Max", price: 24, priceEnv: "STRIPE_PRICE_PROMAX" },
};

/** Server-side: resolve a tier to its configured Stripe Price ID (or null). */
export function priceIdForTier(tier: string): string | null {
  if (tier === "pro") return process.env.STRIPE_PRICE_PRO ?? null;
  if (tier === "promax") return process.env.STRIPE_PRICE_PROMAX ?? null;
  return null;
}

/** Server-side: map a Stripe Price ID back to our tier (for webhook sync). */
export function tierForPriceId(priceId: string | undefined): SubscriptionTier {
  if (priceId && priceId === process.env.STRIPE_PRICE_PROMAX) return "promax";
  if (priceId && priceId === process.env.STRIPE_PRICE_PRO) return "pro";
  return "free";
}
