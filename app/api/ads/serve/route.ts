import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { AD_PLACEMENTS, pickCampaignForPlacement, type AdPlacement } from "@/lib/data/ads";

export const runtime = "nodejs";

/**
 * Serve one promoted listing for a placement. Picks an eligible active
 * campaign, records an impression, and returns the creative the client needs
 * to render the promoted card. Returns `{ ad: null }` when nothing's running —
 * the slot then renders nothing (honest empty, no filler).
 */
export async function GET(req: NextRequest) {
  const placement = req.nextUrl.searchParams.get("placement") ?? "";
  if (!AD_PLACEMENTS[placement as AdPlacement]) {
    return NextResponse.json({ error: "Invalid placement." }, { status: 400 });
  }

  const campaign = await pickCampaignForPlacement(placement as AdPlacement);
  if (!campaign) return NextResponse.json({ ad: null });

  // Record the impression (fire-and-forget; never block the render on it).
  adminDb()
    .collection("ad_campaigns")
    .doc(campaign.id)
    .update({ impressions: FieldValue.increment(1) })
    .catch(() => {});

  return NextResponse.json({
    ad: {
      id: campaign.id,
      listingName: campaign.listingName,
      headline: campaign.headline ?? null,
      listingImage: campaign.listingImage ?? null,
      listingType: campaign.listingType,
      listingId: campaign.listingId,
      price: campaign.price,
      href: `/api/ads/click?c=${campaign.id}`,
    },
  });
}
