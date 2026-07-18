import type { Metadata } from "next";
import { getAllListings } from "@/lib/data/listings";
import { BrowseView } from "@/components/marketplace/BrowseView";

export const metadata: Metadata = {
  title: "Browse the marketplace",
  description:
    "Browse Minecraft plugins, mods, 3D models, and assets — and hire verified developers. Every creator keeps 100% of the sale.",
};

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; price?: string; version?: string; loader?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const listings = await getAllListings();

  return (
    <BrowseView
      title="Browse the marketplace"
      description="Plugins, mods, models, assets, and developers for hire — all in one place, with zero platform fees for the people who make them."
      listings={listings}
      params={{ sort: sp.sort, price: sp.price, version: sp.version, loader: sp.loader, q: sp.q }}
      activeSlug={null}
    />
  );
}
