"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Check, ShieldCheck, XCircle } from "lucide-react";
import type { JobApplication, JobPost } from "@/lib/data/jobs-shared";
import { Button } from "@/components/ui/Button";
import { authFieldClass } from "@/components/auth/AuthShell";
import { cn } from "@/lib/utils/cn";

async function post(body: Record<string, unknown>): Promise<string | null> {
  const res = await fetch("/api/jobs", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.ok) return null;
  const data = await res.json().catch(() => ({}));
  return data.error ?? "Something went wrong. Try again.";
}

/** Creator-side: quote on an open job. */
export function JobApplyForm({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="rounded-2xl border border-grove-700/60 bg-grove-800/20 p-5">
        <p className="flex items-center gap-2 text-[0.95rem] font-semibold text-ink">
          <Check size={17} className="text-lime" aria-hidden />
          Quote sent
        </p>
        <p className="mt-1.5 text-[0.85rem] leading-relaxed text-ink-muted">
          The client can see your quote now. If they accept it, you'll get a notification and the
          job appears in{" "}
          <Link href="/studio/jobs" className="font-medium text-grove-300 hover:text-lime">
            your jobs
          </Link>{" "}
          once it's funded.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const f = new FormData(e.currentTarget);
        const err = await post({
          action: "apply",
          id: jobId,
          price: Number(f.get("price")),
          days: Number(f.get("days")) || undefined,
          message: f.get("message"),
        });
        if (err) {
          setError(err);
          setBusy(false);
        } else {
          setSent(true);
          router.refresh();
        }
      }}
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5"
    >
      <h2 className="font-display text-[1.05rem] font-bold text-ink">Quote on this job</h2>
      <div className="grid grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-[0.82rem] font-medium text-ink-muted">Your price (USD)</span>
          <input name="price" type="number" min="1" step="1" required className={authFieldClass} placeholder="150" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[0.82rem] font-medium text-ink-muted">Delivery (days)</span>
          <input name="days" type="number" min="1" step="1" className={authFieldClass} placeholder="7" />
        </label>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.82rem] font-medium text-ink-muted">Your pitch</span>
        <textarea
          name="message"
          rows={4}
          required
          minLength={20}
          maxLength={2000}
          className={`${authFieldClass} resize-y`}
          placeholder="How you'd approach it, relevant work you've shipped, what's included."
        />
      </label>
      {error && <p className="text-[0.85rem] text-danger">{error}</p>}
      <Button type="submit" size="md" className="self-start rounded-full" disabled={busy}>
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : "Send quote"}
      </Button>
      <p className="text-[0.76rem] text-ink-faint">
        If accepted, the client funds escrow and you keep 100% on release.
      </p>
    </form>
  );
}

/** Client-side: the quotes on your job, with accept / fund / close controls. */
export function JobOwnerPanel({
  job,
  applications,
}: {
  job: Pick<JobPost, "id" | "status" | "awardedTo">;
  applications: JobApplication[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(key: string, body: Record<string, unknown>) {
    setBusy(key);
    setError(null);
    const err = await post(body);
    if (err) setError(err);
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {job.status === "awarded" && (
        <div className="rounded-2xl border border-grove-700/60 bg-grove-800/20 p-5">
          <p className="flex items-center gap-2 text-[0.95rem] font-semibold text-ink">
            <ShieldCheck size={17} className="text-lime" aria-hidden />
            Quote accepted — fund it to start
          </p>
          <p className="mt-1.5 text-[0.85rem] leading-relaxed text-ink-muted">
            Your payment is held in escrow and only released when you approve the delivered work.
          </p>
          <Button href={`/hire/job/${job.id}`} size="md" className="mt-4 rounded-full">
            Fund escrow
          </Button>
        </div>
      )}

      <div className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-display text-[1.05rem] font-bold text-ink">
          Quotes ({applications.length})
        </h2>
        {applications.length === 0 ? (
          <p className="mt-2 text-[0.88rem] text-ink-muted">
            No quotes yet. Creators usually respond within a day or two — detailed posts get the
            fastest replies.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {applications.map((a) => {
              const accepted = a.status === "accepted";
              return (
                <li
                  key={a.id}
                  className={cn(
                    "rounded-xl border p-4",
                    accepted ? "border-grove-500 bg-grove-800/15" : "border-line bg-surface-raised",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      {a.creatorHandle ? (
                        <Link
                          href={`/@${a.creatorHandle}`}
                          className="font-semibold text-ink hover:text-lime"
                        >
                          {a.creatorName}
                        </Link>
                      ) : (
                        <span className="font-semibold text-ink">{a.creatorName}</span>
                      )}
                      <span className="ml-2 text-[0.8rem] text-ink-muted">
                        ${a.price}
                        {a.days ? ` · ${a.days} days` : ""}
                      </span>
                    </div>
                    {accepted ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-grove-700/60 bg-grove-800/40 px-2.5 py-1 font-mono text-[0.62rem] font-bold uppercase tracking-[0.08em] text-grove-200">
                        <Check size={11} aria-hidden />
                        Accepted
                      </span>
                    ) : job.status === "open" ? (
                      <Button
                        size="sm"
                        className="rounded-full"
                        disabled={busy !== null}
                        onClick={() => run(a.id, { action: "accept", id: job.id, applicationId: a.id })}
                      >
                        {busy === a.id ? (
                          <Loader2 size={14} className="animate-spin" aria-hidden />
                        ) : (
                          "Accept quote"
                        )}
                      </Button>
                    ) : null}
                  </div>
                  <p className="mt-2 whitespace-pre-line text-[0.86rem] leading-relaxed text-ink-muted">
                    {a.message}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        {error && <p className="mt-3 text-[0.85rem] text-danger">{error}</p>}
      </div>

      {(job.status === "open" || job.status === "awarded") && (
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => run("close", { action: "close", id: job.id })}
          className="inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-[0.82rem] font-medium text-ink-muted transition-colors hover:text-danger"
        >
          <XCircle size={14} aria-hidden />
          Close this job
        </button>
      )}
    </div>
  );
}
