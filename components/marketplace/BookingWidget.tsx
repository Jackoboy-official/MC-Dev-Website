"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CalendarClock, Check } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import type { Slot } from "@/lib/data/booking";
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

/** Client-facing booking: pick one of a creator's open slots and request it. */
export function BookingWidget({ creatorId, slots }: { creatorId: string; slots: Slot[] }) {
  const router = useRouter();
  const { user } = useAuth();
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (slots.length === 0) return null;

  async function book() {
    if (!user) {
      router.push("/signin");
      return;
    }
    if (!picked) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "book", creatorId, slotId: picked, note: note.trim() || undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setDone(true);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="mt-4 rounded-2xl border border-grove-700/50 bg-grove-800/20 p-4 text-[0.85rem] text-grove-200">
        <Check size={15} className="mb-1 inline" aria-hidden /> Booking requested — you'll hear back once it's confirmed.
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-2xl border border-line bg-surface p-4">
      <p className="mb-2 inline-flex items-center gap-1.5 text-[0.88rem] font-semibold text-ink">
        <CalendarClock size={15} className="text-grove-300" aria-hidden />
        Book a time
      </p>
      <div className="flex flex-wrap gap-2">
        {slots.slice(0, 8).map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setPicked(s.id)}
            className={cn(
              "rounded-lg border px-2.5 py-1.5 text-[0.78rem] font-medium transition-colors",
              picked === s.id
                ? "border-grove-500 bg-grove-800/30 text-grove-100"
                : "border-line text-ink-muted hover:text-ink",
            )}
          >
            {fmt(s.start)} · {s.durationMin}m
          </button>
        ))}
      </div>
      {picked && (
        <>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What's it about? (optional)"
            className="mt-3 w-full rounded-lg border border-line bg-bg px-3 py-2 text-[0.82rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={book}
            disabled={busy}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-grove-500 px-4 py-2.5 text-[0.85rem] font-bold text-white hover:bg-grove-400 disabled:opacity-50"
          >
            {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
            Request this time
          </button>
        </>
      )}
      {error && <p className="mt-2 text-[0.8rem] text-danger">{error}</p>}
    </div>
  );
}
