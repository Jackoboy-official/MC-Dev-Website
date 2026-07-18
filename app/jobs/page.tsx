import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { BriefcaseBusiness, Plus } from "lucide-react";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { getOpenJobs, getJobsByClient, type JobPost } from "@/lib/data/jobs";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { JobRow } from "@/components/jobs/JobRow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Jobs board",
  description:
    "Post Minecraft development work and get quotes from verified creators — plugins, mods, models, builds, and more. Funded with escrow, released when you approve.",
};

export default async function JobsPage() {
  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);

  const [open, mine] = await Promise.all([
    getOpenJobs(),
    token ? getJobsByClient(token.uid) : Promise.resolve([] as JobPost[]),
  ]);
  const openOthers = token ? open.filter((j) => j.clientId !== token.uid) : open;

  return (
    <Container className="py-10 md:py-14">
      <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-[clamp(2rem,4vw,2.8rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink">
            Jobs board
          </h1>
          <p className="mt-3 text-[1.02rem] leading-relaxed text-ink-muted">
            Describe the work, set a budget, and let creators come to you with quotes. Payment is
            held in escrow and only released when you approve the result.
          </p>
        </div>
        <Button href="/jobs/new" size="md" className="shrink-0 rounded-full">
          <Plus size={16} aria-hidden />
          Post a job
        </Button>
      </header>

      {mine.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 font-display text-lg font-bold text-ink">Your posts</h2>
          <div className="flex flex-col gap-3">
            {mine.map((j) => (
              <JobRow key={j.id} job={j} mine />
            ))}
          </div>
        </section>
      )}

      <section>
        {mine.length > 0 && (
          <h2 className="mb-4 font-display text-lg font-bold text-ink">Open jobs</h2>
        )}
        {openOthers.length === 0 ? (
          <EmptyState
            icon={BriefcaseBusiness}
            title="No open jobs right now"
            body="When someone needs a plugin, mod, model, or build made, it shows up here. Need something built yourself?"
            action={{ label: "Post the first job", href: "/jobs/new" }}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {openOthers.map((j) => (
              <JobRow key={j.id} job={j} />
            ))}
          </div>
        )}
      </section>

      <p className="mt-10 text-[0.82rem] text-ink-faint">
        Are you a creator?{" "}
        <Link href="/signup?intent=sell" className="font-medium text-grove-300 hover:text-lime">
          Set up a storefront
        </Link>{" "}
        and quote on jobs — you keep 100% of what you earn.
      </p>
    </Container>
  );
}
