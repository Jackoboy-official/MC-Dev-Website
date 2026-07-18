import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { getListingsByCreator } from "@/lib/data/listings";
import { getCreatorCampaigns } from "@/lib/data/ads";
import { adminDb } from "@/lib/firebase/admin";
import { CampaignBuilder } from "@/components/studio/CampaignBuilder";
import { CampaignList } from "@/components/studio/CampaignList";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PromotePage() {
  const jar = await cookies();
  const token = await verifyFirebaseIdToken(jar.get("__session")?.value);
  if (!token) redirect("/signin?next=/studio/promote");

  const [listings, campaigns, userSnap] = await Promise.all([
    getListingsByCreator(token.uid),
    getCreatorCampaigns(token.uid),
    adminDb().collection("users").doc(token.uid).get().catch(() => null),
  ]);
  const balance =
    typeof userSnap?.data()?.promotionCredits === "number"
      ? (userSnap!.data()!.promotionCredits as number)
      : 0;

  const promotable = listings.map((l) => ({
    collection: l.collection,
    id: l.id,
    name: l.name,
    type: l.type,
    image: l.images[0] ?? null,
    price: l.price,
  }));

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Promote
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">
        Put your work in front of more buyers with the Ad Engine. Campaigns run on promotion
        credits — no per-click surprises.
      </p>

      <CampaignBuilder listings={promotable} balance={balance} />

      <div className="mt-10">
        <h2 className="mb-4 font-display text-lg font-bold text-ink">Your campaigns</h2>
        <CampaignList initial={campaigns} />
      </div>
    </div>
  );
}
