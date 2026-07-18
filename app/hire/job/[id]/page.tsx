import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { ShieldCheck } from "lucide-react";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { getJob, getJobApplications } from "@/lib/data/jobs";
import { Container } from "@/components/ui/Container";
import { PriceTag } from "@/components/ui/PriceTag";
import { HireCheckout } from "@/components/escrow/HireCheckout";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Escrow funding for an awarded jobs-board post (mirrors /hire/[id]). */
export default async function FundJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);
  if (!token) redirect(`/signin?next=/hire/job/${id}`);

  const job = await getJob(id);
  if (!job || job.clientId !== token.uid) notFound();
  if (job.status !== "awarded" || !job.awardedTo) redirect(`/jobs/${id}`);

  const accepted = (await getJobApplications(id)).find(
    (a) => a.creatorId === job.awardedTo && a.status === "accepted",
  );
  if (!accepted) redirect(`/jobs/${id}`);

  return (
    <Container className="py-10 md:py-14">
      <div className="mx-auto grid max-w-4xl gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div>
          <h1 className="font-display text-[clamp(1.6rem,3.5vw,2.2rem)] font-extrabold tracking-[-0.02em] text-ink">
            Fund your job
          </h1>
          <p className="mt-2 text-[0.98rem] text-ink-muted">
            You're funding <strong className="text-ink">{job.title}</strong> with{" "}
            <strong className="text-ink">{accepted.creatorName}</strong>. We hold your payment
            safely — it's only released once you approve the delivered work.
          </p>
          <div className="mt-5 rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-[0.9rem] text-ink-muted">Accepted quote</span>
              <PriceTag price={accepted.price} size="lg" />
            </div>
            <ul className="mt-4 flex flex-col gap-2.5 text-[0.85rem] text-ink-muted">
              {[
                "Your money is held in escrow, not paid out yet",
                `${accepted.creatorName} delivers the work${accepted.days ? ` (est. ${accepted.days} days)` : ""}`,
                "You approve → they get paid (they keep 100%)",
                "Not right? Open a dispute and our team steps in",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <ShieldCheck size={15} className="mt-0.5 shrink-0 text-grove-300" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div>
          <HireCheckout jobId={id} />
        </div>
      </div>
    </Container>
  );
}
