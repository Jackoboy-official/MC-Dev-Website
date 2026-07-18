"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, Loader2, Megaphone } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { AdCampaign } from "@/lib/data/ads-shared";
import { AD_PLACEMENTS } from "@/lib/data/ads-shared";

export function AdModerationQueue({ initial }: { initial: AdCampaign[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(c: AdCampaign, action: "approve" | "reject") {
    setBusy(`${c.id}:${action}`);
    setError(null);
    try {
      const res = await fetch("/api/admin/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: c.id, action }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setItems((prev) => prev.filter((x) => x.id !== c.id));
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Megaphone}
        title="No campaigns waiting"
        body="Ad campaigns submitted by creators will appear here for review before they run."
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-2.5 text-[0.85rem] text-danger">
          {error}
        </p>
      )}
      {items.map((c) => {
        const k = (a: string) => busy === `${c.id}:${a}`;
        return (
          <div key={c.id} className="flex flex-col gap-4 rounded-2xl border border-line bg-bg/40 p-4 sm:flex-row sm:items-center">
            <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-surface">
              {c.listingImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.listingImage} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center text-grove-500/60">
                  <Megaphone size={20} aria-hidden />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-display font-semibold text-ink">{c.headline || c.listingName}</p>
              {c.headline && <p className="text-[0.82rem] text-ink-muted">promotes: {c.listingName}</p>}
              <p className="mt-1 font-mono text-[0.72rem] text-ink-faint">
                {AD_PLACEMENTS[c.placement]?.label ?? c.placement} · {c.durationDays}d ·{" "}
                {c.budgetCredits} credits · by {c.creatorName || c.creatorId}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => act(c, "reject")}
                disabled={!!busy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong px-3 py-2 text-[0.82rem] font-semibold text-ink-muted transition-colors hover:border-danger/60 hover:text-danger disabled:opacity-50"
              >
                <X size={15} aria-hidden />
                Reject &amp; refund
              </button>
              <button
                type="button"
                onClick={() => act(c, "approve")}
                disabled={!!busy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-grove-500 px-3 py-2 text-[0.82rem] font-semibold text-white transition-colors hover:bg-grove-400 disabled:opacity-50"
              >
                {k("approve") ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Check size={15} aria-hidden />}
                Approve
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
