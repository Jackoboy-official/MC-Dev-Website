import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import { CATEGORIES } from "@/lib/data/categories";
import { cn } from "@/lib/utils/cn";

/**
 * Horizontal category switcher for the browse surfaces. `activeSlug === null`
 * means the "All" tab. Scrolls horizontally on narrow screens.
 */
export function CategoryTabs({ activeSlug }: { activeSlug: string | null }) {
  const tabs = [
    { slug: null as string | null, name: "All", href: "/browse", icon: LayoutGrid },
    ...CATEGORIES.map((c) => ({ slug: c.slug, name: c.name, href: c.href, icon: c.icon })),
  ];

  return (
    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {tabs.map((t) => {
        const Icon = t.icon;
        const active = t.slug === activeSlug;
        return (
          <Link
            key={t.slug ?? "all"}
            href={t.href}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[0.85rem] font-medium transition-colors duration-200 ease-brand",
              active
                ? "border-grove-500 bg-grove-800/40 text-ink"
                : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink",
            )}
          >
            <Icon
              size={15}
              strokeWidth={1.75}
              className={active ? "text-lime" : "text-grove-300"}
              aria-hidden
            />
            {t.name}
          </Link>
        );
      })}
    </div>
  );
}
