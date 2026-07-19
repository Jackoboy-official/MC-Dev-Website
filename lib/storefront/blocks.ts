import type { SubscriptionTier } from "@/lib/data/types";

/**
 * The storefront page/block model — the creator's mini-website. Pages and
 * blocks live on `users.storefront.pages` (creator-writable per the Firestore
 * rules); the number of pages that actually RENDER is enforced server-side
 * from the plan allowance + purchased extras (`storefrontExtraPages`, which is
 * webhook-written only and NOT client-writable).
 */

export type StorefrontBlockType =
  | "hero"
  | "listings"
  | "linktree"
  | "text"
  | "image"
  | "updates"
  | "cta"
  | "html";

export interface StorefrontBlock {
  id: string;
  type: StorefrontBlockType;
  /** Optional heading shown above the block (most blocks). */
  heading?: string;
  /** text: body copy · cta: supporting line. */
  body?: string;
  /** listings: "carousel" | "grid". */
  mode?: string;
  /** listings/updates: max items. */
  limit?: number;
  /** image: URL · cta: destination. */
  url?: string;
  /** image alt text. */
  alt?: string;
  /** cta button label. */
  label?: string;
  /** html: raw markup (sanitized server-side at render). */
  html?: string;
}

export interface StorefrontPage {
  /** URL segment under the storefront ("" = the home page). */
  slug: string;
  title: string;
  /** Meta description for SEO/AEO. */
  seo?: string;
  blocks: StorefrontBlock[];
}

/**
 * The working copy of the site. Saving a draft never touches the live pages;
 * publishing copies draft → pages. A scheduled draft (publishAt in the future)
 * goes live automatically: the renderer serves the draft once its time comes.
 */
export interface StorefrontDraft {
  pages: StorefrontPage[];
  /** Epoch ms when this draft should go live; null/absent = manual publish. */
  publishAt?: number | null;
  updatedAt?: number;
}

/** The pages the PUBLIC site should serve right now: published pages, or the
 *  draft once its scheduled moment has passed. */
export function effectivePages(sf?: {
  pages?: StorefrontPage[];
  draft?: StorefrontDraft;
} | null): StorefrontPage[] | undefined {
  const draft = sf?.draft;
  if (
    draft &&
    Array.isArray(draft.pages) &&
    typeof draft.publishAt === "number" &&
    draft.publishAt <= Date.now()
  ) {
    return draft.pages;
  }
  return sf?.pages;
}

/** Included pages per plan. Extras are purchased one-time via Stripe. */
export const PAGE_ALLOWANCE: Record<SubscriptionTier, number> = {
  free: 2,
  pro: 3,
  promax: 5,
};

/** One-time price of an extra storefront page, in cents (server re-derives). */
export const EXTRA_PAGE_PRICE_CENTS = 500;

export function pageAllowance(tier: SubscriptionTier, extraPages?: number): number {
  return PAGE_ALLOWANCE[tier] + Math.max(0, Math.floor(extraPages ?? 0));
}

export const PAGE_SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,28}[a-z0-9])?$/;

/** Slugs that collide with real routes or the storefront root. */
export const RESERVED_PAGE_SLUGS = new Set(["", "home", "index", "admin", "api", "studio", "account"]);

export const BLOCK_META: Record<
  StorefrontBlockType,
  { label: string; description: string; advanced?: boolean }
> = {
  hero: { label: "Identity header", description: "Your avatar, name, tier badge, headline, and follow/message buttons." },
  listings: { label: "Your work", description: "Your published listings as a carousel or grid." },
  linktree: { label: "Link tree", description: "Buttons for every social/community link on your profile." },
  text: { label: "Text section", description: "A heading and rich paragraph — about, FAQs, terms of service." },
  image: { label: "Image", description: "A full-width image with an optional caption." },
  updates: { label: "Updates feed", description: "Your latest posts, straight from the studio." },
  cta: { label: "Call to action", description: "A big button — commissions open, join the Discord, anything." },
  html: { label: "Custom HTML", description: "Advanced: your own markup, sanitized. Full control of a section.", advanced: true },
};

let counter = 0;
export function newBlockId(): string {
  counter += 1;
  return `b${Date.now().toString(36)}${counter}`;
}

export function defaultBlock(type: StorefrontBlockType): StorefrontBlock {
  const base = { id: newBlockId(), type };
  switch (type) {
    case "listings":
      return { ...base, heading: "My work", mode: "grid", limit: 12 };
    case "linktree":
      return { ...base, heading: "Find me" };
    case "text":
      return { ...base, heading: "About", body: "" };
    case "image":
      return { ...base, url: "", alt: "" };
    case "updates":
      return { ...base, heading: "Updates", limit: 5 };
    case "cta":
      return { ...base, heading: "Work with me", body: "", label: "Get in touch", url: "" };
    case "html":
      return { ...base, html: "" };
    default:
      return base;
  }
}

/** The starter site a creator gets when they first open the builder. */
export function defaultPages(): StorefrontPage[] {
  return [
    {
      slug: "",
      title: "Home",
      blocks: [
        { id: newBlockId(), type: "hero" },
        { id: newBlockId(), type: "listings", heading: "My work", mode: "grid", limit: 12 },
        { id: newBlockId(), type: "linktree", heading: "Find me" },
      ],
    },
    {
      slug: "about",
      title: "About",
      blocks: [
        { id: newBlockId(), type: "text", heading: "About me", body: "" },
        { id: newBlockId(), type: "cta", heading: "Work with me", label: "Get in touch", url: "" },
      ],
    },
  ];
}

/** Pages that actually render publicly, capped by the plan allowance. */
export function renderablePages(
  pages: StorefrontPage[] | undefined,
  tier: SubscriptionTier,
  extraPages?: number,
): StorefrontPage[] {
  if (!Array.isArray(pages) || pages.length === 0) return [];
  const cap = pageAllowance(tier, extraPages);
  const seen = new Set<string>();
  const clean = pages.filter((p) => {
    const slug = (p.slug ?? "").toLowerCase();
    if (slug !== "" && (!PAGE_SLUG_REGEX.test(slug) || RESERVED_PAGE_SLUGS.has(slug))) return false;
    if (seen.has(slug)) return false;
    seen.add(slug);
    return Array.isArray(p.blocks);
  });
  // The home page (slug "") always renders first if present.
  clean.sort((a, b) => (a.slug === "" ? -1 : b.slug === "" ? 1 : 0));
  return clean.slice(0, cap);
}
