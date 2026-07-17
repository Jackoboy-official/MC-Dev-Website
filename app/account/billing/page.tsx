"use client";

import Link from "next/link";
import { CreditCard } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { subscriptionTier } from "@/lib/data/types";

const PLAN_LABEL: Record<string, { name: string; blurb: string }> = {
  free: { name: "Free", blurb: "A complete business at $0 — 0% sale fees, forever." },
  pro: { name: "Pro", blurb: "Subdomain, full builder, ad-free, advanced analytics." },
  promax: { name: "Pro Max", blurb: "Custom domain, near white-label, team seats, API." },
};

export default function BillingPage() {
  const { profile } = useAuth();
  const tier = profile ? subscriptionTier(profile) : "free";
  const plan = PLAN_LABEL[tier] ?? PLAN_LABEL.free;
  const isFree = tier === "free";

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Billing
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">Your plan and payment details.</p>

      <div className="mt-8 rounded-3xl border border-line bg-surface-raised p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-grove-700/60 bg-grove-800/40 text-grove-300">
              <CreditCard size={20} strokeWidth={1.75} aria-hidden />
            </span>
            <div>
              <p className="font-display text-lg font-bold text-ink">{plan.name} plan</p>
              <p className="mt-0.5 text-[0.88rem] text-ink-muted">{plan.blurb}</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-grove-700/60 bg-grove-800/40 px-3 py-1 font-mono text-[0.62rem] font-bold uppercase tracking-[0.08em] text-grove-200">
            Active
          </span>
        </div>

        <div className="mt-6 border-t border-line pt-6">
          {isFree ? (
            <Link
              href="/pricing"
              className="inline-flex items-center rounded-full bg-grove-500 px-5 py-2.5 text-[0.88rem] font-semibold text-white transition-colors hover:bg-grove-400"
            >
              Upgrade plan
            </Link>
          ) : (
            <p className="text-[0.85rem] text-ink-muted">
              Manage or change your subscription anytime. Self-serve billing management is coming
              with subscriptions.
            </p>
          )}
        </div>
      </div>

      <p className="mt-6 text-[0.82rem] text-ink-faint">
        Remember: MC Dev never takes a cut of your sales. Plans only add scale, brand, and
        automation.
      </p>
    </div>
  );
}
