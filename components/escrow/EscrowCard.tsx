"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { StatusChip, fmtMoney, fmtDate } from "@/components/admin/ui";
import type { EscrowOrder } from "@/lib/data/escrow";
import { cn } from "@/lib/utils/cn";

type Role = "buyer" | "creator" | "admin";

export function EscrowCard({ job, role }: { job: EscrowOrder; role: Role }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [url, setUrl] = useState("");
  const [reason, setReason] = useState("");
  const [showDeliver, setShowDeliver] = useState(false);

  async function act(action: string, extra: Record<string, unknown> = {}) {
    setBusy(action);
    setError(null);
    try {
      const res = await fetch("/api/escrow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: job.id, action, ...extra }),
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

  const other =
    role === "creator" ? job.buyerName || "A buyer" : job.creatorName || "the creator";

  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display font-semibold text-ink">{job.serviceName}</span>
        <StatusChip status={job.status} />
        <span className="ml-auto font-display text-lg font-extrabold text-ink tabular-nums">
          {fmtMoney(job.amount)}
        </span>
      </div>
      <p className="mt-1 text-[0.8rem] text-ink-muted">
        {role === "creator" ? "Hired by" : "with"} {other} · funded {fmtDate(job.createdAt)}
      </p>

      {job.deliveryNote && (
        <div className="mt-3 rounded-xl border border-line bg-bg/50 p-3">
          <p className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-ink-faint">Delivery</p>
          <p className="mt-1 whitespace-pre-line text-[0.85rem] text-ink">{job.deliveryNote}</p>
          {job.deliveryUrl && (
            <a href={job.deliveryUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[0.82rem] font-semibold text-grove-300 hover:text-lime break-all">
              {job.deliveryUrl}
            </a>
          )}
        </div>
      )}
      {job.disputeReason && role !== "buyer" && (
        <p className="mt-2 text-[0.82rem] text-danger">Dispute: {job.disputeReason}</p>
      )}

      {error && <p className="mt-2 text-[0.82rem] text-danger">{error}</p>}

      {/* Role-specific actions */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {role === "creator" && job.status === "funded" && (
          <>
            {!showDeliver ? (
              <Btn onClick={() => setShowDeliver(true)}>Mark delivered</Btn>
            ) : (
              <div className="w-full space-y-2">
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="What did you deliver?" className={field} />
                <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Delivery link (optional)" className={field} />
                <Btn primary busy={busy === "deliver"} onClick={() => act("deliver", { note, url })}>Submit delivery</Btn>
              </div>
            )}
          </>
        )}

        {role === "buyer" && job.status === "delivered" && (
          <>
            <Btn primary busy={busy === "approve"} onClick={() => act("approve")}>
              Approve &amp; release {fmtMoney(job.amount)}
            </Btn>
            <Btn busy={busy === "dispute"} onClick={() => act("dispute", { reason: reason || "Work not as described" })}>
              Dispute
            </Btn>
          </>
        )}
        {role === "buyer" && job.status === "funded" && (
          <>
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (if disputing)" className={cn(field, "max-w-xs")} />
            <Btn busy={busy === "dispute"} onClick={() => act("dispute", { reason })}>Open dispute</Btn>
          </>
        )}

        {role === "admin" && job.status === "disputed" && (
          <>
            <Btn primary busy={busy === "resolve"} onClick={() => act("resolve", { outcome: "release" })}>Release to creator</Btn>
            <Btn busy={busy === "resolve"} onClick={() => act("resolve", { outcome: "refund" })}>Refund buyer</Btn>
          </>
        )}

        {job.status === "released" && <span className="text-[0.82rem] text-grove-300">Completed — funds released.</span>}
        {job.status === "refunded" && <span className="text-[0.82rem] text-ink-muted">Refunded to buyer.</span>}
      </div>
    </div>
  );
}

const field =
  "w-full rounded-xl border border-line bg-bg px-3 py-2 text-[0.85rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none";

function Btn({
  children,
  onClick,
  primary,
  busy,
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[0.82rem] font-semibold transition-colors disabled:opacity-50",
        primary
          ? "bg-grove-500 text-white hover:bg-grove-400"
          : "border border-line-strong text-ink-muted hover:text-ink",
      )}
    >
      {busy && <Loader2 size={13} className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
