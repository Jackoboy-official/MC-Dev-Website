import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import type { ListingType } from "./listings";

/**
 * Admin-side read model for the moderation queue. Reads listings awaiting
 * review (`status === 'pending_review'`) across the four listing collections
 * via the Admin SDK (trust-authoritative, bypasses public read rules). This is
 * the launch-critical counterpart to the public reader in `listings.ts`, which
 * only surfaces `active` listings — without an approval path nothing a creator
 * publishes ever reaches buyers.
 */

/** The listing collections that carry a moderation status. */
export const MODERATION_COLLECTIONS = ["products", "models", "mixes", "services"] as const;
export type ModerationCollection = (typeof MODERATION_COLLECTIONS)[number];

const COLLECTION_DEFAULT_TYPE: Record<ModerationCollection, ListingType> = {
  products: "plugin",
  models: "model",
  mixes: "mix",
  services: "service",
};

export interface PendingListing {
  id: string;
  collection: ModerationCollection;
  type: ListingType;
  name: string;
  shortDesc?: string;
  description?: string;
  price: number;
  images: string[];
  creatorId?: string;
  creatorName?: string;
  createdAt?: number;
}

function toMillis(v: unknown): number | undefined {
  if (v == null) return undefined;
  if (typeof v === "number") return v;
  if (v instanceof Date) return v.getTime();
  // Firestore Timestamp (Admin SDK) exposes toMillis().
  if (typeof (v as { toMillis?: () => number }).toMillis === "function") {
    return (v as { toMillis: () => number }).toMillis();
  }
  return undefined;
}

function resolveType(raw: Record<string, unknown>, collection: ModerationCollection): ListingType {
  if (collection !== "products") return COLLECTION_DEFAULT_TYPE[collection];
  const t = String(raw.type ?? raw.category ?? "").toLowerCase();
  return t === "mod" || t === "mods" ? "mod" : "plugin";
}

function normalize(
  id: string,
  raw: Record<string, unknown>,
  collection: ModerationCollection,
): PendingListing {
  const images =
    (Array.isArray(raw.images) && raw.images.length
      ? (raw.images as string[])
      : Array.isArray(raw.gallery)
        ? (raw.gallery as string[])
        : [raw.thumbnail ?? raw.image].filter((s): s is string => Boolean(s))) ?? [];
  return {
    id,
    collection,
    type: resolveType(raw, collection),
    name: (raw.name as string) ?? (raw.title as string) ?? "Untitled",
    shortDesc: raw.shortDesc as string | undefined,
    description: raw.description as string | undefined,
    price: typeof raw.price === "number" ? raw.price : 0,
    images,
    creatorId: raw.creatorId as string | undefined,
    creatorName: raw.creatorName as string | undefined,
    createdAt: toMillis(raw.createdAt),
  };
}

export interface AdminListing extends PendingListing {
  status: string;
  featured: boolean;
  downloads?: number;
}

/**
 * Every listing across the four collections regardless of status — the admin
 * listings manager. Optional status filter narrows at the query level.
 */
export async function getAllListingsAdmin(status?: string): Promise<AdminListing[]> {
  const db = adminDb();
  const batches = await Promise.all(
    MODERATION_COLLECTIONS.map(async (collection) => {
      let q: FirebaseFirestore.Query = db.collection(collection);
      if (status) q = q.where("status", "==", status);
      const snap = await q.limit(500).get().catch(() => null);
      if (!snap) return [];
      return snap.docs.map((d) => {
        const raw = d.data();
        return {
          ...normalize(d.id, raw, collection),
          status: (raw.status as string) ?? "unknown",
          featured: raw.featured === true,
          downloads: typeof raw.downloads === "number" ? raw.downloads : undefined,
        };
      });
    }),
  );
  return batches.flat().sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
}

/** All listings awaiting review, across every collection, oldest first (FIFO). */
export async function getPendingListings(): Promise<PendingListing[]> {
  const db = adminDb();
  const batches = await Promise.all(
    MODERATION_COLLECTIONS.map(async (collection) => {
      const snap = await db
        .collection(collection)
        .where("status", "==", "pending_review")
        .get()
        .catch(() => null);
      return (snap?.docs ?? []).map((d) => normalize(d.id, d.data(), collection));
    }),
  );
  // Oldest first — the fairest queue order (creators waiting longest go first).
  return batches.flat().sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
}
