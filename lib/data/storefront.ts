import { edgeGetDoc } from "@/lib/firebase/edge";
import type { UserDoc } from "./types";
import { getListingsByCreator, type Listing } from "./listings";

export interface Storefront {
  uid: string;
  handle: string;
  profile: UserDoc;
  listings: Listing[];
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

  const reservation = await edgeGetDoc<{ uid?: string }>(`usernames/${lower}`);
  const uid = reservation?.uid;
  if (!uid) return null;

  const profile = await edgeGetDoc<UserDoc>(`users/${uid}`);
  if (!profile || profile.banned === true || profile.suspended === true) return null;

  const listings = await getListingsByCreator(uid);
  return { uid, handle: (profile.username as string) ?? lower, profile, listings };
}
