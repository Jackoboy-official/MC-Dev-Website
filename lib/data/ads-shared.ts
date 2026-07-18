import type { ListingType } from "./listings";

/**
 * Client-safe Ad Engine constants, types, and pure helpers — no server-only
 * imports, so both client components (the builder, the promoted card) and
 * server code can use them. Server-only reads live in `ads.ts`.
 */

export type AdPlacement = "browse" | "search" | "home";
export type AdStatus = "pending_review" | "active" | "rejected" | "paused" | "completed";

export interface PlacementMeta {
  key: AdPlacement;
  label: string;
  ratePerDay: number; // credits per day
  description: string;
}

export const AD_PLACEMENTS: Record<AdPlacement, PlacementMeta> = {
  browse: {
    key: "browse",
    label: "Browse pages",
    ratePerDay: 5,
    description: "A promoted slot across the category browse pages.",
  },
  search: {
    key: "search",
    label: "Search results",
    ratePerDay: 8,
    description: "Top of the results when buyers search the marketplace.",
  },
  home: {
    key: "home",
    label: "Homepage",
    ratePerDay: 15,
    description: "The landing page's featured promotion slot — highest traffic.",
  },
};

export const AD_DURATIONS = [3, 7, 14, 30] as const;
export type AdDuration = (typeof AD_DURATIONS)[number];

export const AD_DAY_MS = 86_400_000;

/** Flat campaign cost in credits. */
export function campaignCost(placement: AdPlacement, days: number): number {
  const meta = AD_PLACEMENTS[placement];
  if (!meta) return 0;
  return meta.ratePerDay * days;
}

export interface AdCampaign {
  id: string;
  creatorId: string;
  creatorName?: string;
  listingCollection: string;
  listingId: string;
  listingType: ListingType;
  listingName: string;
  listingImage?: string;
  price: number;
  headline?: string;
  placement: AdPlacement;
  durationDays: number;
  budgetCredits: number;
  status: AdStatus;
  impressions: number;
  clicks: number;
  createdAt?: number;
  startAt?: number;
  endAt?: number;
  rejectionReason?: string;
}

function toMillis(v: unknown): number | undefined {
  if (v == null) return undefined;
  if (typeof v === "number") return v;
  if (v instanceof Date) return v.getTime();
  if (typeof (v as { toMillis?: () => number }).toMillis === "function") {
    return (v as { toMillis: () => number }).toMillis();
  }
  return undefined;
}

export function normalizeCampaign(id: string, d: Record<string, unknown>): AdCampaign {
  return {
    id,
    creatorId: (d.creatorId as string) ?? "",
    creatorName: d.creatorName as string | undefined,
    listingCollection: (d.listingCollection as string) ?? "products",
    listingId: (d.listingId as string) ?? "",
    listingType: (d.listingType as ListingType) ?? "plugin",
    listingName: (d.listingName as string) ?? "Untitled",
    listingImage: d.listingImage as string | undefined,
    price: typeof d.price === "number" ? d.price : 0,
    headline: d.headline as string | undefined,
    placement: (d.placement as AdPlacement) ?? "browse",
    durationDays: typeof d.durationDays === "number" ? d.durationDays : 0,
    budgetCredits: typeof d.budgetCredits === "number" ? d.budgetCredits : 0,
    status: (d.status as AdStatus) ?? "pending_review",
    impressions: typeof d.impressions === "number" ? d.impressions : 0,
    clicks: typeof d.clicks === "number" ? d.clicks : 0,
    createdAt: toMillis(d.createdAt),
    startAt: toMillis(d.startAt),
    endAt: toMillis(d.endAt),
    rejectionReason: d.rejectionReason as string | undefined,
  };
}
