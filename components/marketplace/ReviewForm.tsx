"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star, Loader2, Check } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { cn } from "@/lib/utils/cn";

/**
 * Post-purchase review form. Shown to signed-in users; the API enforces that
 * only owners can actually submit (so we surface a clear message if they
 * haven't bought it rather than hiding the form entirely).
 */
export function ReviewForm({ type, listingId }: { type: string; listingId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!user) {
    return (
      <p className="rounded-2xl border border-line bg-surface p-4 text-[0.88rem] text-ink-muted">
        <a href="/signin" className="font-semibold text-grove-300 hover:text-lime">Sign in</a> to
        leave a review — only buyers who own this item can.
      </p>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1) {
      setError("Pick a star rating first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, listingId, rating, comment: comment.trim() || undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setDone(true);
      router.refresh();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <p className="inline-flex items-center gap-1.5 rounded-2xl border border-grove-700/50 bg-grove-800/20 px-4 py-3 text-[0.88rem] text-grove-200">
        <Check size={15} aria-hidden />
        Thanks — your review is posted.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-surface p-5">
      <p className="mb-3 text-[0.88rem] font-semibold text-ink">Leave a review</p>
      <div className="mb-3 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            className="p-0.5"
          >
            <Star
              size={22}
              className={cn(
                "transition-colors",
                n <= (hover || rating) ? "text-lime" : "text-line-strong",
              )}
              fill="currentColor"
              aria-hidden
            />
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value.slice(0, 2000))}
        rows={3}
        placeholder="Share how it worked for your server (optional)."
        className="w-full resize-y rounded-xl border border-line bg-bg px-3 py-2 text-[0.88rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none"
      />
      {error && <p className="mt-2 text-[0.83rem] text-danger">{error}</p>}
      <div className="mt-3 flex justify-end">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-grove-500 px-5 py-2 text-[0.85rem] font-bold text-white transition-colors hover:bg-grove-400 disabled:opacity-50"
        >
          {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
          Post review
        </button>
      </div>
    </form>
  );
}
