import { edgeGetDoc, edgeRunQuery } from "@/lib/firebase/edge";
import type { UserDoc } from "./types";
import { getListingsByCreator, type Listing } from "./listings";

export interface StorePost { id: string; text?: string; createdAt?: Date | number }

export interface Storefront {
  uid: string;
  handle: string;
  profile: UserDoc;
  listings: Listing[];
  posts: StorePost[];
}

/**
 * Resolve a public storefront by handle (the part after `@`). Looks up the
 * `usernames/{lower}` reservation → `users/{uid}` profile → their approved
 * listings. Returns null if the handle isn't claimed or the account is
 * banned/suspended. Edge-safe (REST reads only).
 */
export async function getStorefront(handle: string): Promise<Storefront | null> {
  const lower = handle.trim().toLowerCase();
  if (!lower) return null;

  // Handle reservations are immutable once claimed — cache them.
  const reservation = await edgeGetDoc<{ uid?: string }>(`usernames/${lower}`, { revalidate: 300 });
  const uid = reservation?.uid;
  if (!uid) return null;

  // The profile IS the storefront (pages, accent, headline). Read it fresh so
  // a creator's publish shows on the very next request — a stale cache here is
  // what makes publishing feel broken.
  const profile = await edgeGetDoc<UserDoc>(`users/${uid}`, { revalidate: 0 });
  if (!profile || profile.banned === true || profile.suspended === true) return null;

  const [listings, rawPosts] = await Promise.all([
    getListingsByCreator(uid, { fresh: true }),
    edgeRunQuery<StorePost>("posts", { where: [{ field: "creatorId", op: "EQUAL", value: uid }], limit: 8, revalidate: 0 }).catch(() => []),
  ]);
  const posts = rawPosts
    .sort((a, b) => (b.createdAt instanceof Date ? b.createdAt.getTime() : 0) - (a.createdAt instanceof Date ? a.createdAt.getTime() : 0))
    .slice(0, 5);
  return { uid, handle: (profile.username as string) ?? lower, profile, listings, posts };
}
