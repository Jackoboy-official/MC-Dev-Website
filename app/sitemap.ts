import type { MetadataRoute } from "next";
import { getAllListings } from "@/lib/data/listings";
import { edgeRunQuery } from "@/lib/firebase/edge";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://mcdev.store";

// Regenerate hourly so newly-approved listings enter the sitemap without a redeploy.
export const revalidate = 3600;

/** Public sitemap: static surfaces, every approved listing, every storefront. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticPaths = [
    "", "/browse", "/browse/plugins", "/browse/mods", "/browse/models",
    "/browse/assets", "/browse/services", "/jobs", "/forums", "/pricing", "/news",
    "/about", "/verification", "/terms", "/privacy", "/dmca", "/contact",
  ];
  const staticEntries: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: `${BASE}${p}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: p === "" ? 1 : 0.7,
  }));

  let listings: Awaited<ReturnType<typeof getAllListings>> = [];
  try {
    listings = await getAllListings(500);
  } catch {
    listings = []; // sitemap should never hard-fail the build on a read hiccup
  }
  const listingEntries: MetadataRoute.Sitemap = listings.map((l) => ({
    url: `${BASE}${l.href}`,
    lastModified: l.createdAt ? new Date(l.createdAt) : now,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  // Creator storefronts — the SEO surface creators send everywhere. Handles
  // are the doc ids of the public `usernames` reservations.
  let handles: string[] = [];
  try {
    const rows = await edgeRunQuery<{ uid?: string }>("usernames", { limit: 1000 });
    handles = rows.map((r) => r.id).filter(Boolean);
  } catch {
    handles = [];
  }
  const storefrontEntries: MetadataRoute.Sitemap = handles.map((h) => ({
    url: `${BASE}/@${h}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  return [...staticEntries, ...listingEntries, ...storefrontEntries];
}
