"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pause, Play } from "lucide-react";
import { StatusChip } from "@/components/admin/ui";
import type { AdCampaign } from "@/lib/data/ads-shared";
import { AD_PLACEMENTS } from "@/lib/data/ads-shared";
import { cn } from "@/lib/utils/cn";

function fmtDate(ms?: number): string {
  if (!ms) return "—";
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function CampaignList({ initial }: { initial: AdCampaign[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function toggle(c: AdCampaign) {
    const action = c.status === "active" ? "pause" : "resume";
    setBusy(c.id);
    setError(null);
    try {
      const res = await fetch("/api/ads/campaign", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: c.id, action }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  if (initial.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-line px-6 py-8 text-center text-[0.85rem] text-ink-faint">
        No campaigns yet. Launch one above to start promoting.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-2.5 text-[0.85rem] text-danger">
          {error}
        </p>
      )}
      {initial.map((c) => {
        const ctr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(1) : "0.0";
        return (
          <div key={c.id} className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-semibold text-ink">{c.headline || c.listingName}</span>
              <StatusChip status={c.status} />
              <span className="ml-auto font-mono text-[0.72rem] text-ink-muted">
                {AD_PLACEMENTS[c.placement]?.label ?? c.placement} · {c.budgetCredits} cr
              </span>
            </div>

            {c.status === "rejected" && c.rejectionReason && (
              <p className="mt-1.5 text-[0.8rem] text-danger">Rejected: {c.rejectionReason}</p>
            )}

            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Metric label="Impressions" value={c.impressions.toLocaleString()} />
              <Metric label="Clicks" value={c.clicks.toLocaleString()} />
              <Metric label="CTR" value={`${ctr}%`} />
              <Metric
                label="Runs"
                value={c.startAt ? `${fmtDate(c.startAt)}–${fmtDate(c.endAt)}` : `${c.durationDays}d`}
              />
            </div>

            {(c.status === "active" || c.status === "paused") && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => toggle(c)}
                  disabled={busy === c.id}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border border-line-strong px-3 py-1.5 text-[0.78rem] font-semibold text-ink-muted transition-colors hover:text-ink disabled:opacity-40",
                  )}
                >
                  {busy === c.id ? (
                    <Loader2 size={13} className="animate-spin" aria-hidden />
                  ) : c.status === "active" ? (
                    <Pause size={13} aria-hidden />
                  ) : (
                    <Play size={13} aria-hidden />
                  )}
                  {c.status === "active" ? "Pause" : "Resume"}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-mono text-[0.6rem] uppercase tracking-[0.1em] text-ink-faint">{label}</p>
      <p className="mt-0.5 text-[0.95rem] font-semibold text-ink tabular-nums">{value}</p>
    </div>
  );
}
