import { getCampaignsForModeration } from "@/lib/data/ads";
import { PageHeader, Panel } from "@/components/admin/ui";
import { AdModerationQueue } from "@/components/admin/AdModerationQueue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function AdminAdsPage() {
  const pending = await getCampaignsForModeration();

  return (
    <div>
      <PageHeader
        title="Ad campaigns"
        description="Review promotions before they run. Rejecting refunds the advertiser's credits in full."
      />
      <Panel>
        <AdModerationQueue initial={pending} />
      </Panel>
    </div>
  );
}
