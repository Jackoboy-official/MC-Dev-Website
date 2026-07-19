import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { getBuyerEscrow } from "@/lib/data/escrow";
import { getJobsByClient } from "@/lib/data/jobs";
import { EscrowCard } from "@/components/escrow/EscrowCard";
import { Button } from "@/components/ui/Button";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function HiresPage() {
  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);
  if (!token) redirect("/signin?next=/account/hires");
  const [jobs, posts] = await Promise.all([
    getBuyerEscrow(token.uid),
    getJobsByClient(token.uid),
  ]);
  // Job-board posts you've accepted a quote on but not funded yet.
  const awaitingFunding = posts.filter((p) => p.status === "awarded");

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Hires
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">
        Services you've funded through escrow. Payment releases only when you approve the delivered work.
      </p>

      {awaitingFunding.length > 0 && (
        <div className="mt-6 flex flex-col gap-3">
          {awaitingFunding.map((p) => (
            <div key={p.id} className="rounded-2xl border border-grove-700/60 bg-grove-800/20 p-5">
              <p className="flex items-center gap-2 text-[0.95rem] font-semibold text-ink">
                <ShieldCheck size={17} className="text-lime" aria-hidden />
                &quot;{p.title}&quot; is waiting on escrow funding
              </p>
              <p className="mt-1.5 text-[0.85rem] leading-relaxed text-ink-muted">
                You accepted a quote — fund it and the creator gets to work. The money stays held
                until you approve the result.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button href={`/hire/job/${p.id}`} size="sm" className="rounded-full">
                  Fund escrow
                </Button>
                <Link
                  href={`/jobs/${p.id}`}
                  className="inline-flex items-center rounded-full border border-line px-4 py-2 text-[0.82rem] font-medium text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
                >
                  View job post
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3">
        {jobs.length === 0 && awaitingFunding.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-6 py-12 text-center text-[0.88rem] text-ink-faint">
            You haven't hired anyone yet. Find a developer under <a href="/browse/services" className="font-semibold text-grove-300 hover:text-lime">Hire</a>.
          </p>
        ) : (
          jobs.map((j) => <EscrowCard key={j.id} job={j} role="buyer" />)
        )}
      </div>
    </div>
  );
}
