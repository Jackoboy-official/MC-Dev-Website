import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { getCreatorEscrow } from "@/lib/data/escrow";
import { EscrowCard } from "@/components/escrow/EscrowCard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function JobsPage() {
  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);
  if (!token) redirect("/signin?next=/studio/jobs");
  const jobs = await getCreatorEscrow(token.uid);

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Jobs
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">
        Service work you've been hired for. Deliver, and the client releases your payment from escrow — you keep 100%.
      </p>
      <a
        href="/jobs"
        className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-grove-700/60 bg-grove-800/25 px-4 py-2 text-[0.85rem] font-semibold text-grove-200 transition-colors hover:border-grove-500 hover:text-lime"
      >
        Find open work on the jobs board →
      </a>
      <div className="mt-6 flex flex-col gap-3">
        {jobs.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-6 py-12 text-center text-[0.88rem] text-ink-faint">
            No jobs yet. Quote on open posts from the jobs board, or wait for a client to hire you through escrow.
          </p>
        ) : (
          jobs.map((j) => <EscrowCard key={j.id} job={j} role="creator" />)
        )}
      </div>
    </div>
  );
}
