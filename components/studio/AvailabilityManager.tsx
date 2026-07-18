"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, X, Check, Calendar } from "lucide-react";
import type { Slot, Appointment } from "@/lib/data/booking";
import { StatusChip } from "@/components/admin/ui";
import { cn } from "@/lib/utils/cn";

function fmt(ms: number): string {
  return new Date(ms).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function AvailabilityManager({
  slots,
  appointments,
}: {
  slots: Slot[];
  appointments: Appointment[];
}) {
  const router = useRouter();
  const [when, setWhen] = useState("");
  const [duration, setDuration] = useState("30");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function call(payload: Record<string, unknown>, key: string) {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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

  return (
    <div className="mt-6 flex flex-col gap-6">
      {/* Add slot */}
      <div className="rounded-2xl border border-line bg-surface p-5">
        <p className="mb-3 font-display text-[0.95rem] font-bold text-ink">Add an open slot</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[0.8rem] font-medium text-ink-muted">Date &amp; time</span>
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={field} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[0.8rem] font-medium text-ink-muted">Minutes</span>
            <select value={duration} onChange={(e) => setDuration(e.target.value)} className={field}>
              {[15, 30, 45, 60, 90].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={!when || busy === "add"}
            onClick={() => call({ action: "add_slot", start: new Date(when).getTime(), durationMin: Number(duration) }, "add")}
            className="inline-flex items-center gap-1.5 rounded-full bg-grove-500 px-4 py-2 text-[0.84rem] font-bold text-white hover:bg-grove-400 disabled:opacity-50"
          >
            {busy === "add" ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Plus size={14} aria-hidden />}
            Add
          </button>
        </div>
        {error && <p className="mt-2 text-[0.82rem] text-danger">{error}</p>}

        {slots.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {slots.map((s) => (
              <li key={s.id} className="inline-flex items-center gap-2 rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[0.8rem] text-ink">
                {fmt(s.start)} · {s.durationMin}m
                <button
                  type="button"
                  onClick={() => call({ action: "remove_slot", slotId: s.id }, s.id)}
                  aria-label="Remove slot"
                  className="text-ink-faint hover:text-danger"
                >
                  <X size={13} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Requests */}
      <div>
        <h2 className="mb-3 font-display text-lg font-bold text-ink">Bookings</h2>
        {appointments.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-6 py-10 text-center text-[0.85rem] text-ink-faint">
            <Calendar size={20} className="mx-auto mb-2 text-ink-faint" aria-hidden />
            No bookings yet. Add slots above so clients can reserve time.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {appointments.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-4">
                <div className="min-w-0">
                  <p className="text-[0.9rem] font-semibold text-ink">{fmt(a.start)} · {a.durationMin}m</p>
                  <p className="text-[0.78rem] text-ink-muted">
                    {a.clientName}
                    {a.note && ` — ${a.note}`}
                  </p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <StatusChip status={a.status} />
                  {a.status === "requested" && (
                    <>
                      <button
                        type="button"
                        onClick={() => call({ action: "confirm", apptId: a.id }, a.id)}
                        disabled={busy === a.id}
                        className="inline-flex items-center gap-1 rounded-lg bg-grove-500 px-2.5 py-1.5 text-[0.76rem] font-semibold text-white hover:bg-grove-400 disabled:opacity-50"
                      >
                        <Check size={13} aria-hidden /> Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => call({ action: "decline", apptId: a.id }, a.id)}
                        disabled={busy === a.id}
                        className="rounded-lg border border-line-strong px-2.5 py-1.5 text-[0.76rem] font-semibold text-ink-muted hover:text-danger disabled:opacity-50"
                      >
                        Decline
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

const field =
  "rounded-xl border border-line bg-bg px-3 py-2 text-[0.88rem] text-ink focus:border-grove-500 focus:outline-none";
