"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { Wallet, CheckCircle2, Loader2, ArrowUpRight } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/components/ui/PriceTag";

function Earnings() {
  const { user, profile } = useAuth();
  const params = useSearchParams();
  const [orders, setOrders] = useState<{ total?: number }[]>([]);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const payoutsEnabled = profile?.payoutsEnabled === true;
  const started = Boolean(profile?.stripeAccountId);
  const justReturned = params.get("stripe") === "return";

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db(), "orders"), where("sellerId", "==", user.uid));
    return onSnapshot(
      q,
      (snap) => setOrders(snap.docs.map((d) => d.data() as { total?: number })),
      () => setOrders([]),
    );
  }, [user]);

  const gross = orders.reduce((sum, o) => sum + (o.total ?? 0), 0);

  async function connect() {
    setConnecting(true);
    setError(null);
    try {
      const res = await fetch("/api/connect", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't start payout setup.");
      setConnecting(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Earnings
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">
        You keep <strong className="text-lime">100%</strong> of every sale — MC Dev never takes a cut.
      </p>

      {/* Summary */}
      <div className="mt-8 grid grid-cols-2 gap-4">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-[0.8rem] text-ink-muted">Gross sales</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-ink">{formatPrice(gross)}</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-[0.8rem] text-ink-muted">Orders</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-ink">{orders.length}</p>
        </div>
      </div>

      {/* Payouts */}
      <div className="mt-6 rounded-3xl border border-line bg-surface-raised p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-grove-700/60 bg-grove-800/40 text-grove-300">
            <Wallet size={20} strokeWidth={1.75} aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Payouts</h2>
            <p className="text-[0.85rem] text-ink-muted">
              Connect a Stripe account so buyers can pay you directly.
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-line pt-6">
          {payoutsEnabled ? (
            <p className="inline-flex items-center gap-2 text-[0.92rem] font-semibold text-grove-300">
              <CheckCircle2 size={18} aria-hidden />
              Payouts are active — you&apos;re ready to sell.
            </p>
          ) : (
            <>
              {justReturned && started && (
                <p className="mb-4 text-[0.85rem] text-ink-muted">
                  Thanks — Stripe is verifying your details. This can take a few minutes; refresh to
                  check status.
                </p>
              )}
              <Button onClick={connect} size="md" className="rounded-full" disabled={connecting}>
                {connecting ? (
                  <Loader2 size={16} className="animate-spin" aria-hidden />
                ) : (
                  <>
                    {started ? "Continue payout setup" : "Set up payouts"}
                    <ArrowUpRight size={16} aria-hidden />
                  </>
                )}
              </Button>
              {error && <p className="mt-3 text-[0.85rem] text-danger">{error}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function EarningsPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center"><Loader2 size={22} className="animate-spin text-ink-muted" /></div>}>
      <Earnings />
    </Suspense>
  );
}
