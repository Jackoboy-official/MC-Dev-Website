"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Megaphone, Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AD_PLACEMENTS, AD_DURATIONS, campaignCost, type AdPlacement } from "@/lib/data/ads-shared";
import { cn } from "@/lib/utils/cn";

export interface PromotableListing {
  collection: string;
  id: string;
  name: string;
  type: string;
  image: string | null;
  price: number;
}

export function CampaignBuilder({
  listings,
  balance,
}: {
  listings: PromotableListing[];
  balance: number;
}) {
  const router = useRouter();
  const [listingKey, setListingKey] = useState(listings[0] ? `${listings[0].collection}/${listings[0].id}` : "");
  const [placement, setPlacement] = useState<AdPlacement>("browse");
  const [days, setDays] = useState<number>(7);
  const [headline, setHeadline] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const cost = useMemo(() => campaignCost(placement, days), [placement, days]);
  const affordable = balance >= cost;
  const selected = listings.find((l) => `${l.collection}/${l.id}` === listingKey);

  async function submit() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ads/campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collection: selected.collection,
          listingId: selected.id,
          placement,
          durationDays: days,
          headline: headline.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setDone(true);
      setHeadline("");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (listings.length === 0) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-line px-6 py-10 text-center">
        <Megaphone size={22} className="mx-auto mb-3 text-ink-faint" aria-hidden />
        <p className="text-[0.92rem] text-ink-muted">
          You need at least one live listing to promote.{" "}
          <Link href="/studio/listings/new" className="font-semibold text-grove-300 hover:text-lime">
            Publish something first →
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-[0.95rem] font-bold text-ink">New campaign</h2>
        <span className="font-mono text-[0.72rem] text-ink-muted">
          Balance: <strong className="text-ink">{balance}</strong> credits
        </span>
      </div>

      {/* Listing */}
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.82rem] font-medium text-ink-muted">Listing to promote</span>
        <select
          value={listingKey}
          onChange={(e) => setListingKey(e.target.value)}
          className="rounded-xl border border-line bg-bg px-3 py-2 text-[0.88rem] text-ink focus:border-grove-500 focus:outline-none"
        >
          {listings.map((l) => (
            <option key={`${l.collection}/${l.id}`} value={`${l.collection}/${l.id}`}>
              {l.name}
            </option>
          ))}
        </select>
      </label>

      {/* Placement */}
      <fieldset className="mt-4">
        <legend className="mb-2 text-[0.82rem] font-medium text-ink-muted">Placement</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {(Object.values(AD_PLACEMENTS)).map((p) => (
            <button
              type="button"
              key={p.key}
              onClick={() => setPlacement(p.key)}
              className={cn(
                "rounded-xl border p-3 text-left transition-colors",
                placement === p.key
                  ? "border-grove-500 bg-grove-800/30"
                  : "border-line hover:border-line-strong",
              )}
            >
              <span className="block text-[0.85rem] font-semibold text-ink">{p.label}</span>
              <span className="mt-0.5 block text-[0.72rem] text-ink-muted">{p.description}</span>
              <span className="mt-1.5 block font-mono text-[0.7rem] text-grove-300">
                {p.ratePerDay} cr/day
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      {/* Duration */}
      <fieldset className="mt-4">
        <legend className="mb-2 text-[0.82rem] font-medium text-ink-muted">Duration</legend>
        <div className="flex flex-wrap gap-2">
          {AD_DURATIONS.map((d) => (
            <button
              type="button"
              key={d}
              onClick={() => setDays(d)}
              className={cn(
                "rounded-lg border px-3.5 py-1.5 text-[0.82rem] font-semibold transition-colors",
                days === d ? "border-grove-500 bg-grove-800/30 text-grove-100" : "border-line text-ink-muted hover:text-ink",
              )}
            >
              {d} days
            </button>
          ))}
        </div>
      </fieldset>

      {/* Headline */}
      <label className="mt-4 flex flex-col gap-1.5">
        <span className="text-[0.82rem] font-medium text-ink-muted">Custom headline (optional)</span>
        <input
          value={headline}
          onChange={(e) => setHeadline(e.target.value.slice(0, 80))}
          placeholder={selected?.name ?? "Shown on the promoted card"}
          className="rounded-xl border border-line bg-bg px-3 py-2 text-[0.88rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none"
        />
        <span className="text-[0.72rem] text-ink-faint">{headline.length}/80 · reviewed before it runs</span>
      </label>

      {/* Cost + submit */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div>
          <p className="font-display text-xl font-extrabold text-ink tabular-nums">
            {cost} <span className="text-[0.8rem] font-semibold text-ink-muted">credits</span>
          </p>
          <p className="text-[0.74rem] text-ink-faint">
            {AD_PLACEMENTS[placement].ratePerDay} cr/day × {days} days · deducted now
          </p>
        </div>
        {affordable ? (
          <Button type="button" onClick={submit} disabled={busy} className="rounded-full">
            {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : "Launch campaign"}
          </Button>
        ) : (
          <Link
            href="/account/credits"
            className="inline-flex items-center rounded-full bg-grove-500 px-5 py-2.5 text-[0.85rem] font-bold text-white hover:bg-grove-400"
          >
            Get more credits
          </Link>
        )}
      </div>

      {!affordable && (
        <p className="mt-2 text-right text-[0.78rem] text-warning">
          You need {cost - balance} more credits for this campaign.
        </p>
      )}
      {error && <p className="mt-2 text-[0.83rem] text-danger">{error}</p>}
      {done && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-[0.83rem] text-grove-300">
          <Check size={15} aria-hidden />
          Campaign submitted for review — it starts running once approved.
        </p>
      )}
    </div>
  );
}
