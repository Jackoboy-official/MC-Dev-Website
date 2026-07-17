"use client";

import Link from "next/link";
import { Library, Download, Loader2, ExternalLink } from "lucide-react";
import { useLibrary } from "@/lib/hooks/useLibrary";
import { EmptyState } from "@/components/ui/EmptyState";
import { LISTING_TYPE_META } from "@/components/marketplace/listingTypeMeta";
import type { ListingType } from "@/lib/data/listings";

export default function LibraryPage() {
  const { items, loading } = useLibrary();

  return (
    <div>
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Library
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">
        Everything you&apos;ve bought — download anytime, licenses included.
      </p>

      <div className="mt-8">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={22} className="animate-spin text-ink-muted" aria-hidden />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Library}
            title="Your library is empty"
            body="Plugins, mods, and models you buy show up here with secure, re-downloadable files and your license."
            action={{ label: "Browse the marketplace", href: "/browse" }}
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {items.map((item) => {
              const listingId = item.listingId || item.id;
              const meta = LISTING_TYPE_META[item.type as ListingType];
              const Icon = meta?.icon ?? Library;
              const isService = item.type === "service";
              return (
                <li
                  key={item.id}
                  className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-grove-700/60 bg-grove-800/40 text-grove-300">
                    <Icon size={19} strokeWidth={1.75} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link href={item.href || `/l/${item.type}/${listingId}`} className="block truncate font-display text-[1rem] font-semibold text-ink hover:text-grove-200">
                      {item.name}
                    </Link>
                    {item.creator && <p className="truncate text-[0.8rem] text-ink-muted">by {item.creator}</p>}
                  </div>
                  {isService ? (
                    <Link
                      href={item.href || `/l/service/${listingId}`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line-strong px-4 py-2 text-[0.83rem] font-semibold text-ink transition-colors hover:border-grove-500"
                    >
                      <ExternalLink size={14} aria-hidden />
                      View
                    </Link>
                  ) : (
                    <a
                      href={`/api/download?type=${item.type}&id=${listingId}`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-grove-500 px-4 py-2 text-[0.83rem] font-semibold text-white transition-colors hover:bg-grove-400"
                    >
                      <Download size={14} aria-hidden />
                      Download
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
