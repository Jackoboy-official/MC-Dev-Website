"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import { CreditCard, Check, Loader2, ArrowUpRight } from "lucide-react";
import { getStripeJs } from "@/lib/stripe/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { subscriptionTier } from "@/lib/data/types";
import { PLANS } from "@/lib/stripe/plans";
import { Button } from "@/components/ui/Button";

const CURRENT_BLURB: Record<string, string> = {
  free: "A complete business at $0 — 0% sale fees, forever.",
  pro: "Subdomain, full builder, ad-free, advanced analytics.",
  promax: "Custom domain, near white-label, team seats, API.",
};

export default function BillingPage() {
  const { profile } = useAuth();
  const tier = profile ? subscriptionTier(profile) : "free";
  const [upgradeTier, setUpgradeTier] = useState<"pro" | "promax" | null>(null);
  const [busy, setBusy] = useState(false);

  const fetchClientSecret = useCallback(async () => {
    const res = await fetch("/api/billing/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tier: upgradeTier }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data.clientSecret as string;
  }, [upgradeTier]);

  async function openPortal() {
    setBusy(true);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const data = await res.json();
      if (res.ok) window.location.href = data.url;
      else setBusy(false);
    } catch {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Billing
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">Your plan and payment details.</p>

      {/* Current plan */}
      <div className="mt-8 rounded-3xl border border-line bg-surface-raised p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-grove-700/60 bg-grove-800/40 text-grove-300">
              <CreditCard size={20} strokeWidth={1.75} aria-hidden />
            </span>
            <div>
              <p className="font-display text-lg font-bold capitalize text-ink">{tier} plan</p>
              <p className="mt-0.5 text-[0.88rem] text-ink-muted">{CURRENT_BLURB[tier]}</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-grove-700/60 bg-grove-800/40 px-3 py-1 font-mono text-[0.62rem] font-bold uppercase tracking-[0.08em] text-grove-200">
            Active
          </span>
        </div>
        {tier !== "free" && (
          <div className="mt-6 border-t border-line pt-6">
            <Button onClick={openPortal} variant="outline" size="md" className="rounded-full" disabled={busy}>
              {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <>Manage subscription <ArrowUpRight size={15} aria-hidden /></>}
            </Button>
          </div>
        )}
      </div>

      {/* Upgrade */}
      {tier === "free" && !upgradeTier && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(["pro", "promax"] as const).map((t) => (
            <div key={t} className="flex flex-col rounded-2xl border border-line bg-surface p-5">
              <p className="font-display text-lg font-bold text-ink">{PLANS[t].name}</p>
              <p className="mt-1 text-[0.85rem] text-ink-muted">{CURRENT_BLURB[t]}</p>
              <p className="mt-3 font-display text-2xl font-extrabold text-ink">
                ${PLANS[t].price}
                <span className="text-[0.8rem] font-medium text-ink-faint"> /mo</span>
              </p>
              <Button onClick={() => setUpgradeTier(t)} size="md" className="mt-4 rounded-full">
                Upgrade to {PLANS[t].name}
              </Button>
            </div>
          ))}
        </div>
      )}

      {upgradeTier && (
        <div className="mt-6">
          <button type="button" onClick={() => setUpgradeTier(null)} className="mb-4 text-[0.85rem] text-ink-muted hover:text-ink">
            ← Choose a different plan
          </button>
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            <EmbeddedCheckoutProvider stripe={getStripeJs()} options={{ fetchClientSecret }}>
              <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
          </div>
        </div>
      )}

      <p className="mt-6 flex items-center gap-1.5 text-[0.82rem] text-ink-faint">
        <Check size={13} aria-hidden />
        MC Dev never takes a cut of your sales. Plans add scale, brand, and automation.
      </p>
      <p className="mt-2 text-[0.82rem] text-ink-faint">
        Compare everything on the <Link href="/pricing" className="text-grove-300 hover:text-lime">pricing page</Link>.
      </p>
    </div>
  );
}
