"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import { Loader2, Lock, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { getStripeJs } from "@/lib/stripe/client";
import { useCart } from "@/lib/cart/CartProvider";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Container } from "@/components/ui/Container";
import { PriceTag, formatPrice } from "@/components/ui/PriceTag";

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { items, subtotal } = useCart();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [appliedCode, setAppliedCode] = useState("");

  // Guard: need auth + a non-empty cart.
  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/signin?next=/checkout");
      return;
    }
    if (items.length === 0) router.replace("/cart");
  }, [loading, user, items.length, router]);

  const fetchClientSecret = useCallback(async () => {
    setError(null);
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        type: "listing",
        items: items.map((i) => ({ id: i.id, type: i.type })),
        ...(appliedCode ? { discountCode: appliedCode } : {}),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not start checkout.");
      throw new Error(data.error);
    }
    setClientSecret(data.clientSecret);
    return data.clientSecret as string;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, appliedCode]);

  if (loading || !user || items.length === 0) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 size={22} className="animate-spin text-ink-muted" aria-hidden />
      </div>
    );
  }

  return (
    <Container className="py-10 md:py-14">
      <Link href="/cart" className="mb-6 inline-flex items-center gap-1.5 text-[0.85rem] text-ink-muted transition-colors hover:text-ink">
        <ArrowLeft size={15} aria-hidden />
        Back to cart
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Payment */}
        <div className="min-w-0 order-2 lg:order-1">
          <h1 className="mb-5 font-display text-2xl font-extrabold tracking-[-0.02em] text-ink">
            Checkout
          </h1>
          {error ? (
            <div className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-[0.92rem] text-ink">
              {error}
              <div className="mt-4">
                <Link href="/cart" className="text-grove-300 hover:text-lime">Return to cart</Link>
              </div>
            </div>
          ) : (
            <div key={appliedCode} className="overflow-hidden rounded-2xl border border-line bg-white">
              <EmbeddedCheckoutProvider stripe={getStripeJs()} options={{ fetchClientSecret }}>
                <EmbeddedCheckout />
              </EmbeddedCheckoutProvider>
            </div>
          )}
          {!error && (
            <div className="mt-3 flex items-center gap-2">
              <input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                placeholder="Discount code"
                className="w-40 rounded-lg border border-line bg-surface px-3 py-2 text-[0.82rem] font-mono text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setAppliedCode(codeInput)}
                disabled={!codeInput || codeInput === appliedCode}
                className="rounded-lg border border-line-strong px-3 py-2 text-[0.8rem] font-semibold text-ink-muted transition-colors hover:text-ink disabled:opacity-40"
              >
                {appliedCode && appliedCode === codeInput ? "Applied" : "Apply"}
              </button>
            </div>
          )}
        </div>

        {/* Summary */}
        <aside className="order-1 lg:order-2 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-line bg-surface-raised p-5">
            <h2 className="font-display text-[1rem] font-bold text-ink">Order summary</h2>
            <ul className="mt-4 flex flex-col gap-3 border-b border-line pb-4">
              {items.map((i) => (
                <li key={i.id} className="flex items-start justify-between gap-3 text-[0.88rem]">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{i.name}</span>
                    {i.creatorName && <span className="block text-[0.78rem] text-ink-muted">by {i.creatorName}</span>}
                  </span>
                  <PriceTag price={i.price} size="sm" />
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-[0.9rem] text-ink-muted">Total</span>
              <span className="font-display text-lg font-bold text-ink">{formatPrice(subtotal)}</span>
            </div>
            <p className="mt-4 inline-flex items-center gap-1.5 text-[0.76rem] text-ink-faint">
              <Lock size={12} aria-hidden />
              Secured by Stripe · the creator keeps 100%.
            </p>
          </div>
        </aside>
      </div>
    </Container>
  );
}
