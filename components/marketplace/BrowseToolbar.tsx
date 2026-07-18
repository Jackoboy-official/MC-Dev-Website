"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

const SORTS = [
  { value: "new", label: "Newest" },
  { value: "top", label: "Top rated" },
  { value: "downloads", label: "Most downloaded" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

/**
 * Search-within-results + sort + count, above the listing rows. Everything
 * writes to the URL (shareable, server-rendered); the q input applies on
 * submit so typing doesn't thrash the router.
 */
export function BrowseToolbar({ total, showSearch = true }: { total: number; showSearch?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const sort = params.get("sort") ?? "new";
  const q = params.get("q") ?? "";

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

  return (
    <div className="flex flex-col gap-3">
      {showSearch && (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const value = new FormData(e.currentTarget).get("q");
          setParam("q", String(value ?? "").trim(), "");
        }}
        className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 transition-colors focus-within:border-grove-500"
      >
        <Search size={17} className="shrink-0 text-ink-muted" aria-hidden />
        <input
          name="q"
          key={q}
          defaultValue={q}
          type="search"
          enterKeyHint="search"
          placeholder="Filter these results…"
          aria-label="Filter results"
          className="h-11 min-w-0 flex-1 bg-transparent text-[0.92rem] text-ink outline-none placeholder:text-ink-faint"
        />
      </form>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[0.82rem] text-ink-faint" aria-live="polite">
          {total} {total === 1 ? "result" : "results"}
          {q && (
            <>
              {" "}for <span className="font-semibold text-ink">“{q}”</span>
            </>
          )}
        </span>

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
      </div>
    </div>
  );
}
