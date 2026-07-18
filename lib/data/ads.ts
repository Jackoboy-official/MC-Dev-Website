import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { normalizeCampaign, type AdCampaign, type AdPlacement } from "./ads-shared";

/**
 * The Ad Engine — self-serve promotion funded by promotion credits ($1 = 1
 * credit). v1 is a FLAT-RATE model: a creator buys a placement for a fixed
 * number of days, credits are deducted up front, and the campaign runs for the
 * window. Impressions and clicks are tracked for advertiser analytics but are
 * NOT charged per-event (real-time CPC/CPM bidding is a future enhancement).
 * All campaign writes/serving go through the Admin SDK, so `ad_campaigns` needs
 * no public read.
 *
 * Client-safe constants, types, and pure helpers live in `ads-shared.ts` and
 * are re-exported here for server callers' convenience.
 */
export * from "./ads-shared";

/** A creator's own campaigns, newest first. */
export async function getCreatorCampaigns(uid: string): Promise<AdCampaign[]> {
  const snap = await adminDb()
    .collection("ad_campaigns")
    .where("creatorId", "==", uid)
    .limit(100)
    .get()
    .catch(() => null);
  return (snap?.docs ?? [])
    .map((doc) => normalizeCampaign(doc.id, doc.data()))
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
}

/** Campaigns awaiting admin review, oldest first (FIFO). */
export async function getCampaignsForModeration(): Promise<AdCampaign[]> {
  const snap = await adminDb()
    .collection("ad_campaigns")
    .where("status", "==", "pending_review")
    .limit(200)
    .get()
    .catch(() => null);
  return (snap?.docs ?? [])
    .map((doc) => normalizeCampaign(doc.id, doc.data()))
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
}

/**
 * Pick one active, in-window campaign to serve for a placement. Random rotation
 * among eligible campaigns so no single advertiser monopolizes the slot.
 * Returns null when nothing's running.
 */
export async function pickCampaignForPlacement(placement: AdPlacement): Promise<AdCampaign | null> {
  const snap = await adminDb()
    .collection("ad_campaigns")
    .where("placement", "==", placement)
    .where("status", "==", "active")
    .limit(50)
    .get()
    .catch(() => null);
  const now = Date.now();
  const eligible = (snap?.docs ?? [])
    .map((doc) => normalizeCampaign(doc.id, doc.data()))
    .filter((c) => (c.endAt ?? 0) > now);
  if (eligible.length === 0) return null;
  return eligible[Math.floor(Math.random() * eligible.length)];
}
