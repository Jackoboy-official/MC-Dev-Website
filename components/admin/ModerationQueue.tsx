"use client";

import { useState } from "react";
import { Check, X, Loader2, ClipboardCheck, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { PriceTag } from "@/components/ui/PriceTag";
import { EmptyState } from "@/components/ui/EmptyState";
import type { PendingListing } from "@/lib/data/moderation";

const TYPE_LABEL: Record<string, string> = {
  plugin: "Plugin",
  mod: "Mod",
  model: "3D Model",
  asset: "Asset",
  mix: "Modpack",
  service: "Service",
};

export function ModerationQueue({ initial }: { initial: PendingListing[] }) {
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const key = (l: PendingListing) => `${l.collection}/${l.id}`;

  async function moderate(l: PendingListing, action: "approve" | "reject") {
    const k = key(l);
    setBusy(k);
    setError(null);
    try {
      const res = await fetch("/api/admin/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection: l.collection, id: l.id, action }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      // Remove from the queue on success.
      setItems((prev) => prev.filter((x) => key(x) !== k));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ClipboardCheck}
        title="Queue is clear"
        body="No listings are waiting for review right now. New submissions will show up here."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-2.5 text-[0.85rem] text-danger">
          {error}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {items.map((l) => {
          const k = key(l);
          const working = busy === k;
          return (
            <li
              key={k}
              className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center"
            >
              {/* Thumbnail */}
              <div className="h-20 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-bg sm:h-16 sm:w-24">
                {l.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={l.images[0]}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center font-mono text-[0.6rem] uppercase tracking-[0.1em] text-ink-faint">
                    No image
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-semibold text-ink">{l.name}</span>
                  <Badge>{TYPE_LABEL[l.type] ?? l.type}</Badge>
                  <PriceTag price={l.price} size="sm" />
                </div>
                <p className="mt-1 line-clamp-2 text-[0.85rem] text-ink-muted">
                  {l.shortDesc || l.description || "No description provided."}
                </p>
                <p className="mt-1 text-[0.76rem] text-ink-faint">
                  {l.creatorName ? `by ${l.creatorName}` : l.creatorId ? `by ${l.creatorId}` : "Unknown creator"}
                  {" · "}
                  <span className="font-mono">{l.collection}/{l.id}</span>
                </p>
              </div>

              {/* Actions */}
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={`/l/${l.type}/${l.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="grid h-9 w-9 place-items-center rounded-lg border border-line text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
                  title="Preview (opens the public page — only renders once approved)"
                  aria-label="Preview listing"
                >
                  <ExternalLink size={15} aria-hidden />
                </a>
                <button
                  type="button"
                  onClick={() => moderate(l, "reject")}
                  disabled={working}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong px-3 py-2 text-[0.82rem] font-semibold text-ink-muted transition-colors hover:border-danger/60 hover:text-danger disabled:opacity-50"
                >
                  <X size={15} aria-hidden />
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => moderate(l, "approve")}
                  disabled={working}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-grove-500 px-3 py-2 text-[0.82rem] font-semibold text-white transition-colors hover:bg-grove-400 disabled:opacity-50"
                >
                  {working ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Check size={15} aria-hidden />}
                  Approve
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
