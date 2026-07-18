import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { createNotifications } from "./notifications";

/**
 * Follows — buyers follow creators to hear about new work. `follows` docs use a
 * deterministic id `${followerId}_${creatorId}` so a toggle is idempotent.
 * Reads/fan-out go through the Admin SDK.
 */

export function followDocId(followerId: string, creatorId: string): string {
  return `${followerId}_${creatorId}`;
}

export async function getFollowerCount(creatorId: string): Promise<number> {
  try {
    const snap = await adminDb().collection("follows").where("creatorId", "==", creatorId).count().get();
    return snap.data().count;
  } catch {
    return 0;
  }
}

export async function isFollowing(followerId: string | undefined, creatorId: string): Promise<boolean> {
  if (!followerId) return false;
  try {
    const snap = await adminDb().collection("follows").doc(followDocId(followerId, creatorId)).get();
    return snap.exists;
  } catch {
    return false;
  }
}

/** uids a user follows (for a "following" list / feed). */
export async function getFollowingCreatorIds(followerId: string): Promise<string[]> {
  try {
    const snap = await adminDb().collection("follows").where("followerId", "==", followerId).limit(500).get();
    return snap.docs.map((d) => d.data().creatorId as string).filter(Boolean);
  } catch {
    return [];
  }
}

/** Fan a "new work" notification out to a creator's followers. */
export async function notifyFollowersOfNewWork(
  creatorId: string,
  listingName: string,
  href: string,
): Promise<void> {
  try {
    const db = adminDb();
    const [followsSnap, creatorSnap] = await Promise.all([
      db.collection("follows").where("creatorId", "==", creatorId).limit(500).get(),
      db.collection("users").doc(creatorId).get(),
    ]);
    const followerIds = followsSnap.docs.map((d) => d.data().followerId as string).filter(Boolean);
    if (followerIds.length === 0) return;
    const creatorName =
      (creatorSnap.data()?.name as string) || (creatorSnap.data()?.username as string) || "A creator you follow";
    await createNotifications(followerIds, {
      type: "new_work",
      text: `${creatorName} just published "${listingName}".`,
      href,
    });
  } catch (e) {
    console.warn("[follows] new-work fan-out failed:", e);
  }
}
