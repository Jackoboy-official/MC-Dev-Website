import { getPendingListings } from "@/lib/data/moderation";
import { ModerationQueue } from "@/components/admin/ModerationQueue";
import { PageHeader } from "@/components/admin/ui";

export const runtime = "nodejs";
// Always reflect the live queue — never serve a cached, stale review list.
export const dynamic = "force-dynamic";

export default async function ModerationPage() {
  const pending = await getPendingListings();

  return (
    <div>
      <PageHeader
        title="Moderation queue"
        description="Approving publishes to the marketplace; rejecting keeps it off."
      />
      <ModerationQueue initial={pending} />
    </div>
  );
}
