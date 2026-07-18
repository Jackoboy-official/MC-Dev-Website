"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { fmtDate } from "@/components/admin/ui";
import { TierBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils/cn";

export interface VerificationRequestRow {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  handle: string;
  currentTier: string | null;
  note: string;
  createdAt?: number;
}

const TIERS = ["trusted", "proven", "expert"] as const;

export function VerificationQueue({ rows }: { rows: VerificationRequestRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(r: VerificationRequestRow, action: "grant" | "dismiss", tier?: string) {
    setBusy(`${r.id}:${action}:${tier ?? ""}`);
    setError(null);
    try {
      const res = await fetch("/api/admin/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: r.id, action, tier, userId: r.userId }),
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

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="No pending requests"
        body="When creators request a verification review, they'll appear here for you to grant or dismiss."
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
      {rows.map((r) => (
        <article key={r.id} className="rounded-xl border border-line/70 bg-bg/40 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-ink">{r.userName || r.handle || r.userId}</span>
            {r.handle && <span className="font-mono text-[0.72rem] text-ink-muted">@{r.handle}</span>}
            {r.currentTier && <TierBadge tier={r.currentTier as (typeof TIERS)[number]} />}
            <span className="ml-auto whitespace-nowrap text-[0.74rem] text-ink-faint">{fmtDate(r.createdAt)}</span>
          </div>
          {r.userEmail && <p className="mt-0.5 font-mono text-[0.68rem] text-ink-faint">{r.userEmail}</p>}
          {r.note && <p className="mt-2 whitespace-pre-line text-[0.85rem] leading-relaxed text-ink-muted">{r.note}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-ink-faint">Grant</span>
            {TIERS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => act(r, "grant", t)}
                disabled={busy === `${r.id}:grant:${t}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong px-2.5 py-1.5 text-[0.76rem] font-semibold text-ink-muted transition-colors hover:border-grove-500 hover:text-grove-300 disabled:opacity-40"
              >
                {busy === `${r.id}:grant:${t}` && <Loader2 size={12} className="animate-spin" aria-hidden />}
                {t}
              </button>
            ))}
            <span className="mx-1 h-5 w-px bg-line" aria-hidden />
            <button
              type="button"
              onClick={() => act(r, "dismiss")}
              disabled={busy === `${r.id}:dismiss:`}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border border-line-strong px-2.5 py-1.5 text-[0.76rem] font-semibold text-ink-muted transition-colors hover:border-danger/60 hover:text-danger disabled:opacity-40",
              )}
            >
              {busy === `${r.id}:dismiss:` && <Loader2 size={12} className="animate-spin" aria-hidden />}
              Dismiss
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
