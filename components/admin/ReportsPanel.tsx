"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Inbox } from "lucide-react";
import { StatusChip, fmtDate } from "@/components/admin/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils/cn";

export interface ReportRow {
  id: string;
  status: string;
  createdAt?: number;
  title: string;
  body: string;
  from: string;
  target: string;
  adminNotes: string;
}

const ACTIONS: Record<string, { key: string; label: string; tone?: "danger" }[]> = {
  reports: [
    { key: "investigate", label: "Investigate" },
    { key: "resolve", label: "Resolve" },
    { key: "dismiss", label: "Dismiss", tone: "danger" },
  ],
  dmca: [
    { key: "validate", label: "Validate" },
    { key: "counter", label: "Counter-notice" },
    { key: "resolve", label: "Resolve" },
  ],
  messages: [],
};

export function ReportsPanel({ rows, kind }: { rows: ReportRow[]; kind: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const actions = ACTIONS[kind] ?? [];
  const apiKind = kind === "dmca" ? "dmca" : "report";

  async function act(id: string, action: string) {
    setBusy(`${id}:${action}`);
    setError(null);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: apiKind, id, action, notes: notes[id] }),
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
        icon={Inbox}
        title="Nothing here"
        body={
          kind === "messages"
            ? "Contact-form messages and appeals will land here."
            : kind === "dmca"
              ? "DMCA takedown requests will land here when filed."
              : "User reports will land here when filed."
        }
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
            <span className="font-medium text-ink">{r.title}</span>
            <StatusChip status={r.status} />
            <span className="ml-auto whitespace-nowrap text-[0.74rem] text-ink-faint">
              {fmtDate(r.createdAt)}
            </span>
          </div>
          {r.body && <p className="mt-2 whitespace-pre-line text-[0.85rem] leading-relaxed text-ink-muted">{r.body}</p>}
          <p className="mt-2 font-mono text-[0.68rem] text-ink-faint">
            from {r.from}
            {r.target && <> · target {r.target}</>}
            {" · "}
            {r.id}
          </p>
          {actions.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                value={notes[r.id] ?? r.adminNotes}
                onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
                placeholder="Admin notes"
                className="w-64 rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[0.78rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none"
              />
              {actions.map((a) => (
                <button
                  key={a.key}
                  type="button"
                  onClick={() => act(r.id, a.key)}
                  disabled={busy === `${r.id}:${a.key}`}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[0.76rem] font-semibold transition-colors disabled:opacity-40",
                    a.tone === "danger"
                      ? "border-line-strong text-ink-muted hover:border-danger/60 hover:text-danger"
                      : "border-line-strong text-ink-muted hover:border-grove-500 hover:text-grove-300",
                  )}
                >
                  {busy === `${r.id}:${a.key}` && <Loader2 size={12} className="animate-spin" aria-hidden />}
                  {a.label}
                </button>
              ))}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
