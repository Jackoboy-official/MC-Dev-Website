"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, SlidersHorizontal, ChevronDown, X } from "lucide-react";
import { CATEGORIES } from "@/lib/data/categories";
import type { FacetValue } from "@/lib/data/listings";
import { cn } from "@/lib/utils/cn";

const PRICES = [
  { value: "all", label: "Any price" },
  { value: "free", label: "Free" },
  { value: "paid", label: "Paid" },
];

/**
 * Faceted filter rail for the browse/search surfaces. All state lives in the
 * URL so filtered views are shareable and server-rendered. On desktop it's a
 * sticky left rail; on mobile it collapses behind a "Filters" disclosure.
 * Facet groups (version, loader) only render when the listing set actually
 * contains those values — no dead controls on an empty marketplace.
 */
export function FilterSidebar({
  activeSlug,
  versions,
  loaders,
}: {
  activeSlug: string | null;
  versions: FacetValue[];
  loaders: FacetValue[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);

  const price = params.get("price") ?? "all";
  const version = params.get("version") ?? "";
  const loader = params.get("loader") ?? "";
  const activeCount = [price !== "all", Boolean(version), Boolean(loader)].filter(Boolean).length;

  const setParam = useCallback(
    (key: string, value: string, fallback: string) => {
      const next = new URLSearchParams(params.toString());
      if (value === fallback || !value) next.delete(key);
      else next.set(key, value);
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  const clearAll = useCallback(() => {
    const next = new URLSearchParams(params.toString());
    next.delete("price");
    next.delete("version");
    next.delete("loader");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [params, pathname, router]);

  const categories = [
    { slug: null as string | null, name: "All listings", href: "/browse", icon: LayoutGrid },
    ...CATEGORIES.map((c) => ({ slug: c.slug, name: c.name, href: c.href, icon: c.icon })),
  ];

  return (
    <div>
      {/* Mobile disclosure */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mb-4 flex w-full items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3 text-[0.9rem] font-medium text-ink transition-colors hover:border-line-strong lg:hidden"
      >
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal size={16} className="text-grove-300" aria-hidden />
          Filters
          {activeCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-grove-500 px-1.5 font-mono text-[0.68rem] font-bold text-white">
              {activeCount}
            </span>
          )}
        </span>
        <ChevronDown
          size={16}
          className={cn("text-ink-muted transition-transform duration-200 ease-brand", open && "rotate-180")}
          aria-hidden
        />
      </button>

      <div className={cn("flex-col gap-7", open ? "flex" : "hidden lg:flex")}>
        {/* Categories */}
        <nav aria-label="Categories" className="flex flex-col gap-0.5">
          {categories.map((c) => {
            const Icon = c.icon;
            const active = c.slug === activeSlug && pathname.startsWith("/browse");
            return (
              <Link
                key={c.slug ?? "all"}
                href={c.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[0.88rem] transition-colors duration-200 ease-brand",
                  active
                    ? "bg-grove-800/40 font-semibold text-ink"
                    : "text-ink-muted hover:bg-surface-hover hover:text-ink",
                )}
              >
                <Icon size={16} strokeWidth={1.75} className={active ? "text-lime" : "text-grove-300"} aria-hidden />
                {c.name}
              </Link>
            );
          })}
        </nav>

        {/* Price */}
        <FilterGroup label="Price">
          <div role="radiogroup" aria-label="Price" className="flex flex-col gap-0.5">
            {PRICES.map((p) => {
              const active = price === p.value;
              return (
                <button
                  key={p.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setParam("price", p.value, "all")}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-[0.85rem] transition-colors duration-200 ease-brand",
                    active ? "font-semibold text-ink" : "text-ink-muted hover:text-ink",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex h-4 w-4 items-center justify-center rounded-full border transition-colors duration-200 ease-brand",
                      active ? "border-grove-500" : "border-line-strong",
                    )}
                  >
                    {active && <span className="h-2 w-2 rounded-full bg-lime" />}
                  </span>
                  {p.label}
                </button>
              );
            })}
          </div>
        </FilterGroup>

        {/* Facets — only when the data has them */}
        {versions.length > 0 && (
          <FacetGroup
            label="Game version"
            values={versions}
            selected={version}
            onSelect={(v) => setParam("version", v === version ? "" : v, "")}
          />
        )}
        {loaders.length > 0 && (
          <FacetGroup
            label="Platform"
            values={loaders}
            selected={loader}
            onSelect={(v) => setParam("loader", v === loader ? "" : v, "")}
          />
        )}

        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-[0.8rem] font-medium text-ink-muted transition-colors hover:text-ink"
          >
            <X size={13} aria-hidden />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line pt-5">
      <p className="mb-2 px-3 text-[0.78rem] font-semibold text-ink">{label}</p>
      {children}
    </div>
  );
}

function FacetGroup({
  label,
  values,
  selected,
  onSelect,
}: {
  label: string;
  values: FacetValue[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <FilterGroup label={label}>
      <div className="flex flex-col gap-0.5">
        {values.map((v) => {
          const active = selected === v.value;
          return (
            <button
              key={v.value}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(v.value)}
              className={cn(
                "flex items-center justify-between rounded-xl px-3 py-1.5 text-left text-[0.85rem] transition-colors duration-200 ease-brand",
                active
                  ? "bg-grove-800/40 font-semibold text-ink"
                  : "text-ink-muted hover:bg-surface-hover hover:text-ink",
              )}
            >
              <span className="truncate">{v.value}</span>
              <span className="ml-3 font-mono text-[0.7rem] text-ink-faint">{v.count}</span>
            </button>
          );
        })}
      </div>
    </FilterGroup>
  );
}
