import { getDisputedEscrow } from "@/lib/data/escrow";
import { PageHeader, Panel } from "@/components/admin/ui";
import { EscrowCard } from "@/components/escrow/EscrowCard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function AdminEscrowPage() {
  const disputes = await getDisputedEscrow();

  return (
    <div>
      <PageHeader
        title="Escrow disputes"
        description="Held service payments flagged by a buyer. Release to the creator or refund the buyer."
      />
      <Panel>
        {disputes.length === 0 ? (
          <p className="py-8 text-center text-[0.85rem] text-ink-faint">
            No open disputes. Escrow jobs resolve between buyer and creator unless one is flagged here.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {disputes.map((j) => (
              <EscrowCard key={j.id} job={j} role="admin" />
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
