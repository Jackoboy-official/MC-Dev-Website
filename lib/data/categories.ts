import { Puzzle, Boxes, Shapes, Layers, Wrench, type LucideIcon } from "lucide-react";
import type { ListingType } from "./listings";

/**
 * The marketplace's top-level categories. Plain-language names/descriptions —
 * these pages are for buyers (server owners, players), not just developers.
 * `mixes` keeps the platform's term but is described as modpacks for clarity.
 * Shared by the nav's Browse menu and the browse/search surfaces.
 */
export interface Category {
  slug: string;
  name: string;
  blurb: string;
  href: string;
  icon: LucideIcon;
}

export const CATEGORIES: Category[] = [
  {
    slug: "plugins",
    name: "Plugins",
    blurb: "Add features to your server",
    href: "/browse/plugins",
    icon: Puzzle,
  },
  {
    slug: "mods",
    name: "Mods",
    blurb: "Change how the game plays",
    href: "/browse/mods",
    icon: Boxes,
  },
  {
    slug: "models",
    name: "3D Models",
    blurb: "Mobs, items, and animations",
    href: "/browse/models",
    icon: Shapes,
  },
  {
    slug: "mixes",
    name: "Modpacks",
    blurb: "Ready-to-play curated bundles",
    href: "/browse/mixes",
    icon: Layers,
  },
  {
    slug: "services",
    name: "Hire a developer",
    blurb: "Custom work, built to order",
    href: "/browse/services",
    icon: Wrench,
  },
];

/** Browse-category slug → unified listing type. */
export const CATEGORY_TYPE: Record<string, ListingType> = {
  plugins: "plugin",
  mods: "mod",
  models: "model",
  mixes: "mix",
  services: "service",
};

/** Secondary quick entry points shown alongside the categories. */
export const BROWSE_SHORTCUTS: { label: string; href: string }[] = [
  { label: "New arrivals", href: "/browse?sort=new" },
  { label: "Top rated", href: "/browse?sort=top" },
  { label: "Free", href: "/browse?price=free" },
];
