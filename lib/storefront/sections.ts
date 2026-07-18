import type { StorefrontConfig } from "@/lib/data/types";

/** The movable sections of a public storefront (the header/CTA are fixed on top). */
export type SectionKey = "links" | "listings" | "updates" | "about";

export interface SectionMeta {
  key: SectionKey;
  label: string;
  /** The `StorefrontConfig` flag that hides this section when true. */
  hideFlag: "hideLinks" | "hideListings" | "hideUpdates" | "hideAbout";
  /** One line shown in the builder so creators know what each section is. */
  description: string;
}

/** Canonical section list, in the default order. */
export const STOREFRONT_SECTIONS: readonly SectionMeta[] = [
  { key: "links", label: "Links", hideFlag: "hideLinks", description: "Your link-tree of social buttons." },
  { key: "listings", label: "Listings", hideFlag: "hideListings", description: "The work you've published." },
  { key: "updates", label: "Updates", hideFlag: "hideUpdates", description: "Posts from your studio." },
  { key: "about", label: "About", hideFlag: "hideAbout", description: "Your extended bio." },
] as const;

const DEFAULT_ORDER: SectionKey[] = STOREFRONT_SECTIONS.map((s) => s.key);
const KEY_SET = new Set<string>(DEFAULT_ORDER);

/**
 * Every section key in the creator's chosen order. Saved order wins; any
 * unknown values are dropped and any sections missing from the saved order are
 * appended in the default order (so newly-added sections always show up).
 */
export function orderedSectionKeys(sf?: StorefrontConfig | null): SectionKey[] {
  const saved = (sf?.sectionOrder ?? []).filter((k): k is SectionKey => KEY_SET.has(k));
  const seen = new Set<SectionKey>(saved);
  return [...saved, ...DEFAULT_ORDER.filter((k) => !seen.has(k))];
}

/** Whether a section is hidden by its visibility flag. */
export function isSectionHidden(sf: StorefrontConfig | null | undefined, key: SectionKey): boolean {
  const meta = STOREFRONT_SECTIONS.find((s) => s.key === key);
  return meta ? Boolean(sf?.[meta.hideFlag]) : false;
}
