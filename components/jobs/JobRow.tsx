import Link from "next/link";
import { MessagesSquare, CalendarClock } from "lucide-react";
import type { JobPost } from "@/lib/data/jobs";
import { cn } from "@/lib/utils/cn";

const STATUS_LABEL: Record<string, { text: string; cls: string }> = {
  open: { text: "Open", cls: "border-grove-700/60 bg-grove-800/30 text-grove-200" },
  awarded: { text: "Awarded", cls: "border-line-strong bg-surface-raised text-ink-muted" },
  funded: { text: "In progress", cls: "border-line-strong bg-surface-raised text-ink-muted" },
  closed: { text: "Closed", cls: "border-line bg-surface text-ink-faint" },
};

function budget(job: JobPost): string {
  if (job.budgetMin > 0 && job.budgetMax > job.budgetMin) {
    return `$${job.budgetMin}–$${job.budgetMax}`;
  }
  return `up to $${job.budgetMax}`;
}

function posted(ms?: number): string | null {
  if (!ms) return null;
  const days = Math.floor((Date.now() - ms) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days}d ago`;
  return new Date(ms).toLocaleDateString("en", { month: "short", year: "numeric" });
}

/** One job post on the board: what, budget, who, and how busy it is. */
export function JobRow({ job, mine = false }: { job: JobPost; mine?: boolean }) {
  const status = STATUS_LABEL[job.status] ?? STATUS_LABEL.open;
  const when = posted(job.createdAt);

  return (
    <Link
      href={`/jobs/${job.id}`}
      className="group flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 transition-all duration-200 ease-brand hover:-translate-y-0.5 hover:border-line-strong hover:bg-surface-raised sm:flex-row sm:items-center sm:gap-6"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-[1.05rem] font-semibold text-ink transition-colors group-hover:text-lime">
            {job.title}
          </h3>
          {(mine || job.status !== "open") && (
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 font-mono text-[0.62rem] font-bold uppercase tracking-[0.08em]",
                status.cls,
              )}
            >
              {status.text}
            </span>
          )}
        </div>
        <p className="mt-1.5 line-clamp-2 text-[0.88rem] leading-relaxed text-ink-muted">
          {job.description}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.78rem] text-ink-muted">
          <span className="rounded-full border border-line bg-surface-raised px-2 py-0.5 font-mono text-[0.66rem]">
            {job.category}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MessagesSquare size={13} aria-hidden />
            {job.applicationCount} {job.applicationCount === 1 ? "quote" : "quotes"}
          </span>
          {when && (
            <span className="inline-flex items-center gap-1.5 text-ink-faint">
              <CalendarClock size={13} aria-hidden />
              {when}
              {job.clientName && <> · by {job.clientName}</>}
            </span>
          )}
        </div>
      </div>

      <div className="shrink-0 text-left sm:text-right">
        <p className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-ink-faint">Budget</p>
        <p className="mt-0.5 font-display text-[1.1rem] font-bold text-ink">{budget(job)}</p>
      </div>
    </Link>
  );
}
