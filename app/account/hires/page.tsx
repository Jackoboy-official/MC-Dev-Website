import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { getBuyerEscrow } from "@/lib/data/escrow";
import { EscrowCard } from "@/components/escrow/EscrowCard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function HiresPage() {
  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);
  if (!token) redirect("/signin?next=/account/hires");
  const jobs = await getBuyerEscrow(token.uid);

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Hires
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">
        Services you've funded through escrow. Payment releases only when you approve the delivered work.
      </p>
      <div className="mt-6 flex flex-col gap-3">
        {jobs.length === 0 ? (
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
