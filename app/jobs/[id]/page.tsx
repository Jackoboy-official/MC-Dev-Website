import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { ChevronRight, CalendarClock, ShieldCheck } from "lucide-react";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { getJob, getJobApplications } from "@/lib/data/jobs";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { JobApplyForm, JobOwnerPanel } from "@/components/jobs/JobDetailPanels";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const job = await getJob(id);
  if (!job) return {};
  return { title: `${job.title} · Jobs`, description: job.description.slice(0, 150) };
}

function budget(min: number, max: number): string {
  return min > 0 && max > min ? `$${min}–$${max}` : `up to $${max}`;
}

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await getJob(id);
  if (!job) notFound();

  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);
  const isOwner = token?.uid === job.clientId;

  // Only the poster sees every quote; a creator sees their own state via the form.
  const applications = isOwner ? await getJobApplications(id) : [];
  const myApplication =
    !isOwner && token ? (await getJobApplications(id)).find((a) => a.creatorId === token.uid) : undefined;

  const posted = job.createdAt
    ? new Date(job.createdAt).toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" })
    : null;

  return (
    <Container className="py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-[0.82rem] text-ink-muted">
        <Link href="/jobs" className="transition-colors hover:text-ink">
          Jobs board
        </Link>
        <ChevronRight size={14} aria-hidden />
        <span className="truncate text-ink">{job.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0">
          <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.4rem)] font-extrabold leading-tight tracking-[-0.02em] text-ink">
            {job.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.82rem] text-ink-muted">
            <span className="rounded-full border border-line bg-surface px-2.5 py-1 font-mono text-[0.68rem]">
              {job.category}
            </span>
            {posted && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock size={14} aria-hidden />
                Posted {posted}
                {job.clientName && <> by {job.clientName}</>}
              </span>
            )}
            {job.deadline && <span>Needed by {job.deadline}</span>}
          </div>

          <section className="mt-8 border-t border-line pt-7">
            <h2 className="mb-3 font-display text-xl font-bold text-ink">The work</h2>
            <p className="whitespace-pre-line text-[0.98rem] leading-relaxed text-ink-muted">
              {job.description}
            </p>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="mb-4 rounded-2xl border border-line bg-surface-raised p-5">
            <p className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-ink-faint">Budget</p>
            <p className="mt-1 font-display text-[1.6rem] font-extrabold text-ink">
              {budget(job.budgetMin, job.budgetMax)}
            </p>
            <p className="mt-2 flex items-start gap-2 text-[0.8rem] leading-relaxed text-ink-muted">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-grove-300" aria-hidden />
              Escrow-protected: the client funds up front, the creator is paid on approval — and
              keeps 100%.
            </p>
          </div>

          {isOwner ? (
            <JobOwnerPanel
              job={{ id: job.id, status: job.status, awardedTo: job.awardedTo }}
              applications={applications}
            />
          ) : job.status !== "open" ? (
            <div className="rounded-2xl border border-line bg-surface p-5">
              <p className="text-[0.92rem] font-semibold text-ink">
                This job is no longer taking quotes
              </p>
              <p className="mt-1.5 text-[0.85rem] text-ink-muted">
                It's been {job.status === "closed" ? "closed by the poster" : "awarded to a creator"}.
                More work is waiting on the board.
              </p>
              <Button href="/jobs" variant="outline" size="sm" className="mt-4 rounded-full">
                Back to the board
              </Button>
            </div>
          ) : !token ? (
            <div className="rounded-2xl border border-line bg-surface p-5">
              <p className="text-[0.92rem] font-semibold text-ink">Want this job?</p>
              <p className="mt-1.5 text-[0.85rem] text-ink-muted">
                Sign in to send the client your quote — price, timeline, and pitch.
              </p>
              <Button href={`/signin?next=/jobs/${job.id}`} size="sm" className="mt-4 rounded-full">
                Sign in to quote
              </Button>
            </div>
          ) : myApplication ? (
            <div className="rounded-2xl border border-grove-700/60 bg-grove-800/20 p-5">
              <p className="text-[0.92rem] font-semibold text-ink">Your quote is in</p>
              <p className="mt-1.5 text-[0.85rem] leading-relaxed text-ink-muted">
                ${myApplication.price}
                {myApplication.days ? ` · ${myApplication.days} days` : ""} — the client will get
                back to you here or by notification.
              </p>
            </div>
          ) : (
            <JobApplyForm jobId={job.id} />
          )}
        </aside>
      </div>
    </Container>
  );
}
