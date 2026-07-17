"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils/cn";

const SORTS = [
  { value: "new", label: "Newest" },
  { value: "top", label: "Top rated" },
  { value: "downloads", label: "Most downloaded" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

const PRICES = [
  { value: "all", label: "All" },
  { value: "free", label: "Free" },
  { value: "paid", label: "Paid" },
];

/**
 * Faceted browse controls. State lives in the URL so results are shareable and
 * server-rendered; changing a control replaces the query and re-reads.
 */
export function BrowseControls({ total }: { total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const sort = params.get("sort") ?? "new";
  const price = params.get("price") ?? "all";

  const setParam = useCallback(
    (key: string, value: string, fallback: string) => {
      const next = new URLSearchParams(params.toString());
      if (value === fallback) next.delete(key);
      else next.set(key, value);
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [params, pathname, router],
  );

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-1 rounded-full border border-line bg-surface p-1">
        {PRICES.map((p) => (
          <button
            key={p.value}
            type="button"
            onClick={() => setParam("price", p.value, "all")}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[0.82rem] font-medium transition-colors duration-200 ease-brand",
              price === p.value
                ? "bg-surface-hover text-ink"
                : "text-ink-muted hover:text-ink",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      <label className="relative ml-auto flex items-center">
        <span className="sr-only">Sort listings</span>
        <select
          value={sort}
          onChange={(e) => setParam("sort", e.target.value, "new")}
          className="cursor-pointer appearance-none rounded-full border border-line bg-surface py-2 pl-4 pr-9 text-[0.85rem] text-ink outline-none transition-colors duration-200 ease-brand hover:border-line-strong focus-visible:border-grove-500"
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value} className="bg-surface-raised text-ink">
              {s.label}
            </option>
          ))}
        </select>
        <svg
          className="pointer-events-none absolute right-3.5 h-4 w-4 text-ink-muted"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
        >
          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </label>

      <span className="order-last w-full text-[0.8rem] text-ink-faint sm:order-none sm:w-auto">
        {total} {total === 1 ? "result" : "results"}
      </span>
    </div>
  );
}
