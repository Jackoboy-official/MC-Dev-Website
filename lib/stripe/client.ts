"use client";

import { loadStripe, type Stripe } from "@stripe/stripe-js";

/** Singleton Stripe.js loader for the browser (Embedded Checkout). */
let promise: Promise<Stripe | null> | undefined;

export function getStripeJs(): Promise<Stripe | null> {
  if (!promise) {
    promise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "");
  }
  return promise;
}
