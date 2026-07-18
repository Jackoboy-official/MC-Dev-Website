"use client";

import { useCallback } from "react";
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import { getStripeJs } from "@/lib/stripe/client";

/** Embedded escrow-funding checkout for a service or an awarded job post.
 *  Funds are held until the buyer approves the delivered work. */
export function HireCheckout({ serviceId, jobId }: { serviceId?: string; jobId?: string }) {
  const fetchClientSecret = useCallback(async () => {
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "escrow", ...(jobId ? { jobId } : { serviceId }) }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data.clientSecret as string;
  }, [serviceId, jobId]);

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <EmbeddedCheckoutProvider stripe={getStripeJs()} options={{ fetchClientSecret }}>
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  );
}
