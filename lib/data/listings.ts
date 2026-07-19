import { edgeRunQuery, edgeGetDoc, type WithId } from "@/lib/firebase/edge";

/**
 * Unified read model over the four listing collections (`products`, `models`,
 * `mixes`, `services`). Public pages read only APPROVED listings
 * (`status === 'active'`), matching the moderation flow (`pending_review` →
 * `active`). Everything returns [] / null when there's nothing — pre-launch
 * that's the honest state, never filler.
 */

export type ListingType = "plugin" | "mod" | "model" | "asset" | "mix" | "service";

export interface Listing {
  id: string;
  type: ListingType;
  collection: string;
  name: string;
  shortDesc?: string;
  description?: string;
  price: number;
  images: string[];
  creatorId?: string;
  creatorName?: string;
  rating?: number;
  reviewCount?: number;
  downloads?: number;
  category?: string;
  mcVersion?: string;
  loader?: string;
  tags?: string[];
  featured?: boolean;
  createdAt?: number;
  href: string;
}

interface RawListing {
  name?: string;
  title?: string;
  type?: string;
  category?: string;
  shortDesc?: string;
  description?: string;
  price?: number;
  images?: string[];
  gallery?: string[];
  thumbnail?: string;
  image?: string;
  creatorId?: string;
  creatorName?: string;
  rating?: number;
  reviewCount?: number;
  downloads?: number;
  mcVersion?: string;
  loader?: string;
  tags?: string[];
  featured?: boolean;
  status?: string;
  createdAt?: Date | number;
}

const SOURCES: { collection: string; defaultType: ListingType }[] = [
  { collection: "products", defaultType: "plugin" },
  { collection: "models", defaultType: "model" },
  { collection: "services", defaultType: "service" },
];

/** Which collection a public listing type lives in. */
export const TYPE_TO_COLLECTION: Record<ListingType, string> = {
  plugin: "products",
  mod: "products",
  model: "models",
  asset: "products",
  mix: "mixes",
  service: "services",
};

function resolveType(raw: RawListing, fallback: ListingType): ListingType {
  const t = (raw.type ?? raw.category ?? "").toString().toLowerCase();
  if (t === "mod" || t === "mods") return "mod";
  if (t === "plugin" || t === "plugins") return "plugin";
  if (t === "asset" || t === "assets") return "asset";
  return fallback;
}

function toMillis(v: Date | number | undefined): number | undefined {
  if (v == null) return undefined;
  return v instanceof Date ? v.getTime() : v;
}

function normalize(raw: WithId<RawListing>, collection: string, fallback: ListingType): Listing {
  const type = collection === "products" ? resolveType(raw, fallback) : fallback;
  const images =
    (raw.images?.length ? raw.images : raw.gallery) ??
    [raw.thumbnail ?? raw.image].filter((s): s is string => Boolean(s));
  return {
    id: raw.id,
    type,
    collection,
    name: raw.name ?? raw.title ?? "Untitled",
    shortDesc: raw.shortDesc,
    description: raw.description,
    price: typeof raw.price === "number" ? raw.price : 0,
    images,
    creatorId: raw.creatorId,
    creatorName: raw.creatorName,
    rating: raw.rating,
    reviewCount: raw.reviewCount,
    downloads: raw.downloads,
    category: raw.category,
    mcVersion: raw.mcVersion,
    loader: raw.loader,
    tags: raw.tags,
    featured: raw.featured,
    createdAt: toMillis(raw.createdAt),
    href: `/l/${type}/${raw.id}`,
  };
}

function byNewest(a: Listing, b: Listing): number {
  return (b.createdAt ?? 0) - (a.createdAt ?? 0);
}

async function readActive(
  collection: string,
  fallback: ListingType,
  limit: number,
): Promise<Listing[]> {
  // Single-field equality filter uses an automatic index (no composite index
  // needed); sort client-side to stay resilient pre-index.
  const rows = await edgeRunQuery<RawListing>(collection, {
    where: [{ field: "status", op: "EQUAL", value: "active" }],
    limit,
  });
  return rows.map((r) => normalize(r, collection, fallback));
}

/** All approved listings across every collection, newest first. */
export async function getAllListings(limit = 60): Promise<Listing[]> {
  const batches = await Promise.all(
    SOURCES.map((s) => readActive(s.collection, s.defaultType, limit)),
  );
  return batches.flat().sort(byNewest);
}

/** Approved listings of one public type (plugins/mods split within products). */
export async function getListingsByType(type: ListingType, limit = 60): Promise<Listing[]> {
  const collection = TYPE_TO_COLLECTION[type];
  const fallback = SOURCES.find((s) => s.collection === collection)!.defaultType;
  const rows = await readActive(collection, fallback, limit);
  // For plugins/mods the collection is shared — narrow by resolved type.
  const narrowed = collection === "products" ? rows.filter((r) => r.type === type) : rows;
  return narrowed.sort(byNewest);
}

/** All approved listings by one creator (across every collection), newest
 *  first. `fresh` skips the fetch cache — storefronts read live. */
export async function getListingsByCreator(
  uid: string,
  opts: { limit?: number; fresh?: boolean } = {},
): Promise<Listing[]> {
  const { limit = 60, fresh = false } = opts;
  const batches = await Promise.all(
    SOURCES.map(async (s) => {
      const rows = await edgeRunQuery<RawListing>(s.collection, {
        where: [{ field: "creatorId", op: "EQUAL", value: uid }],
        limit,
        ...(fresh ? { revalidate: 0 } : {}),
      });
      return rows
        .filter((r) => r.status === "active")
        .map((r) => normalize(r, s.collection, s.defaultType));
    }),
  );
  return batches.flat().sort(byNewest);
}

/** Featured approved listings for the landing rail. */
export async function getFeaturedListings(limit = 8): Promise<Listing[]> {
  const all = await getAllListings(120);
  const featured = all.filter((l) => l.featured);
  return (featured.length ? featured : all).slice(0, limit);
}

/** A single approved listing by type + id, or null. */
export async function getListing(type: ListingType, id: string): Promise<Listing | null> {
  const collection = TYPE_TO_COLLECTION[type];
  const raw = await edgeGetDoc<RawListing>(`${collection}/${id}`);
  if (!raw || raw.status !== "active") return null;
  const fallback = SOURCES.find((s) => s.collection === collection)!.defaultType;
  return normalize({ id, ...raw }, collection, fallback);
}

export interface BrowseParams {
  sort?: string;
  price?: string;
  version?: string;
  loader?: string;
  q?: string;
}

/** Apply URL-driven filters + sort to an already-read listing set. */
export function applyBrowseParams(listings: Listing[], params: BrowseParams): Listing[] {
  let out = listings;
  if (params.price === "free") out = out.filter((l) => !l.price || l.price <= 0);
  else if (params.price === "paid") out = out.filter((l) => l.price > 0);

  if (params.version) out = out.filter((l) => l.mcVersion === params.version);
  if (params.loader) out = out.filter((l) => l.loader === params.loader);

  const needle = params.q?.trim().toLowerCase();
  if (needle) {
    out = out.filter((l) =>
      [l.name, l.shortDesc, l.creatorName, ...(l.tags ?? [])]
        .filter(Boolean)
        .some((s) => s!.toString().toLowerCase().includes(needle)),
    );
  }

  const sorted = [...out];
  switch (params.sort) {
    case "top":
      sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
      break;
    case "downloads":
      sorted.sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0));
      break;
    case "price-asc":
      sorted.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      sorted.sort((a, b) => b.price - a.price);
      break;
    default:
      sorted.sort(byNewest);
  }
  return sorted;
}

export interface FacetValue {
  value: string;
  count: number;
}

/**
 * Facet values (MC version, loader) present in a listing set, most common
 * first. Computed from the *unfiltered* set so options don't vanish as you
 * narrow — matching how faceted marketplaces behave.
 */
export function computeFacets(listings: Listing[]): {
  versions: FacetValue[];
  loaders: FacetValue[];
} {
  const tally = (pick: (l: Listing) => string | undefined): FacetValue[] => {
    const counts = new Map<string, number>();
    for (const l of listings) {
      const v = pick(l)?.trim();
      if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value))
      .slice(0, 12);
  };
  return { versions: tally((l) => l.mcVersion), loaders: tally((l) => l.loader) };
}

/** Naive text search across approved listings (name/desc/creator/tags). */
export async function searchListings(q: string, limit = 60): Promise<Listing[]> {
  const needle = q.trim().toLowerCase();
  if (!needle) return [];
  const all = await getAllListings(120);
  return all
    .filter((l) =>
      [l.name, l.shortDesc, l.description, l.creatorName, ...(l.tags ?? [])]
        .filter(Boolean)
        .some((s) => s!.toString().toLowerCase().includes(needle)),
    )
    .slice(0, limit);
}
