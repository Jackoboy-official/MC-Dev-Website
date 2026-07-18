import { Puzzle, Boxes, Shapes, Package, Layers, Wrench, type LucideIcon } from "lucide-react";
import type { ListingType } from "@/lib/data/listings";

/** Icon + label per listing type — shared by cards, badges, and detail pages. */
export const LISTING_TYPE_META: Record<ListingType, { label: string; icon: LucideIcon }> = {
  plugin: { label: "Plugin", icon: Puzzle },
  mod: { label: "Mod", icon: Boxes },
  model: { label: "3D Model", icon: Shapes },
  asset: { label: "Asset", icon: Package },
  mix: { label: "Modpack", icon: Layers },
  service: { label: "Service", icon: Wrench },
};
