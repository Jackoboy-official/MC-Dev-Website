import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getListingsByType } from "@/lib/data/listings";
import { CATEGORIES, CATEGORY_TYPE } from "@/lib/data/categories";
import { BrowseView } from "@/components/marketplace/BrowseView";

const DESCRIPTIONS: Record<string, string> = {
  plugins: "Add features, minigames, and moderation tools to your server.",
  mods: "Change how the game plays — new content, mechanics, and worlds.",
  models: "Custom mobs, items, blocks, and animations for your world.",
  assets: "Worlds, schematics, server setups, art, and everything in between.",
  services: "Hire a verified developer for custom work, under escrow.",
};

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const cat = CATEGORIES.find((c) => c.slug === category);
  if (!cat) return {};
  return { title: cat.name, description: DESCRIPTIONS[category] ?? cat.blurb };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ sort?: string; price?: string; version?: string; loader?: string; q?: string }>;
}) {
  const { category } = await params;
  const cat = CATEGORIES.find((c) => c.slug === category);
  const type = CATEGORY_TYPE[category];
  if (!cat || !type) notFound();

  const [sp, listings] = await Promise.all([searchParams, getListingsByType(type)]);

  return (
    <BrowseView
      title={cat.name}
      description={DESCRIPTIONS[category] ?? cat.blurb}
      listings={listings}
      params={{ sort: sp.sort, price: sp.price, version: sp.version, loader: sp.loader, q: sp.q }}
      activeSlug={category}
      emptyBody="No listings in this category yet. As founding creators publish, real work shows up here — never placeholders."
    />
  );
}
