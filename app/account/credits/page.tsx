"use client";

import { useCallback, useState } from "react";
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import { Megaphone, Check } from "lucide-react";
import { getStripeJs } from "@/lib/stripe/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

const PACKS = [10, 25, 50, 100];

export default function CreditsPage() {
  const { profile } = useAuth();
  const balance = typeof profile?.promotionCredits === "number" ? profile.promotionCredits : 0;
  const [amount, setAmount] = useState(25);
  const [paying, setPaying] = useState(false);

  const fetchClientSecret = useCallback(async () => {
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "credits", creditAmount: amount }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data.clientSecret as string;
  }, [amount]);

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Promotion credits
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">
        Credits power promotions and the Ad Engine. $1 = 1 credit.
      </p>

      <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-surface p-5">
        <Megaphone size={20} className="text-grove-300" aria-hidden />
        <span className="text-[0.9rem] text-ink-muted">Current balance</span>
        <span className="ml-auto font-display text-xl font-extrabold text-ink">{balance}</span>
      </div>

      {!paying ? (
        <div className="mt-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PACKS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAmount(p)}
                className={cn(
                  "flex flex-col items-center rounded-2xl border p-4 transition-colors duration-200 ease-brand",
                  amount === p ? "border-grove-500 bg-grove-800/25" : "border-line bg-surface hover:border-line-strong",
                )}
              >
                <span className="font-display text-xl font-extrabold text-ink">{p}</span>
                <span className="text-[0.78rem] text-ink-muted">${p}</span>
                {amount === p && <Check size={14} className="mt-1 text-lime" aria-hidden />}
              </button>
            ))}
          </div>
          <Button onClick={() => setPaying(true)} size="lg" className="mt-6 rounded-full">
            Buy {amount} credits · ${amount}
          </Button>
        </div>
      ) : (
        <div className="mt-6">
          <button
            type="button"
            onClick={() => setPaying(false)}
            className="mb-4 text-[0.85rem] text-ink-muted hover:text-ink"
          >
            ← Change amount
          </button>
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            <EmbeddedCheckoutProvider stripe={getStripeJs()} options={{ fetchClientSecret }}>
              <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
          </div>
        </div>
      )}
    </div>
  );
}
