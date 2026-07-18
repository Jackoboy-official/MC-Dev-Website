import Link from "next/link";
import Image from "next/image";
import { Star, Download, CalendarPlus } from "lucide-react";
import type { Listing } from "@/lib/data/listings";
import { LISTING_TYPE_META } from "./listingTypeMeta";
import { PriceTag } from "@/components/ui/PriceTag";

function compact(n: number): string {
  return Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

function added(ms?: number): string | null {
  if (!ms) return null;
  return new Date(ms).toLocaleDateString("en", { month: "short", year: "numeric" });
}

/**
 * A full-width listing row for browse/search results: artwork, name + creator,
 * one-line pitch, compatibility chips, and the numbers a buyer actually
 * compares (price, rating, downloads). Falls back to a branded icon tile when
 * a listing has no imagery — never a broken image.
 */
export function ListingRow({ listing }: { listing: Listing }) {
  const meta = LISTING_TYPE_META[listing.type];
  const Icon = meta.icon;
  const cover = listing.images[0];
  const hasReviews = (listing.reviewCount ?? 0) > 0 && typeof listing.rating === "number";
  const hasDownloads = typeof listing.downloads === "number" && listing.downloads > 0;
  const chips = [listing.category, listing.mcVersion, listing.loader].filter(Boolean) as string[];
  const addedLabel = added(listing.createdAt);

  return (
    <Link
      href={listing.href}
      className="group flex gap-4 rounded-2xl border border-line bg-surface p-4 transition-all duration-200 ease-brand hover:-translate-y-0.5 hover:border-line-strong hover:bg-surface-raised sm:gap-5"
    >
      {/* Artwork */}
      <span className="relative h-[4.5rem] w-[4.5rem] shrink-0 overflow-hidden rounded-xl bg-surface-raised sm:h-20 sm:w-20">
        {cover ? (
          <Image
            src={cover}
            alt=""
            fill
            sizes="80px"
            className="object-cover transition-transform duration-500 ease-brand group-hover:scale-[1.04]"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-grove-800/25">
            <Icon size={26} strokeWidth={1.5} className="text-grove-500/70" aria-hidden />
          </span>
        )}
      </span>

      {/* Identity + pitch */}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h3 className="truncate font-display text-[1.02rem] font-semibold text-ink transition-colors group-hover:text-lime">
            {listing.name}
          </h3>
          {listing.creatorName && (
            <span className="truncate text-[0.8rem] text-ink-muted">by {listing.creatorName}</span>
          )}
        </div>

        {listing.shortDesc && (
          <span className="line-clamp-2 text-[0.86rem] leading-relaxed text-ink-muted sm:line-clamp-1">
            {listing.shortDesc}
          </span>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-grove-700/60 bg-grove-800/30 px-2 py-0.5 font-mono text-[0.62rem] font-bold uppercase tracking-[0.08em] text-grove-200">
            <Icon size={10} strokeWidth={2} aria-hidden />
            {meta.label}
          </span>
          {chips.map((c) => (
            <span
              key={c}
              className="rounded-full border border-line bg-surface-raised px-2 py-0.5 font-mono text-[0.62rem] text-ink-muted"
            >
              {c}
            </span>
          ))}
        </div>
      </div>

      {/* The numbers a buyer compares */}
      <div className="hidden shrink-0 flex-col items-end justify-between text-right sm:flex">
        <PriceTag price={listing.price} />
        <div className="flex flex-col items-end gap-1 text-[0.78rem] text-ink-muted">
          {hasReviews && (
            <span className="inline-flex items-center gap-1">
              <Star size={12} className="text-lime" fill="currentColor" aria-hidden />
              {listing.rating!.toFixed(1)}
              <span className="text-ink-faint">({listing.reviewCount})</span>
            </span>
          )}
          {hasDownloads && (
            <span className="inline-flex items-center gap-1">
              <Download size={12} aria-hidden />
              {compact(listing.downloads!)}
            </span>
          )}
          {addedLabel && (
            <span className="inline-flex items-center gap-1 text-ink-faint">
              <CalendarPlus size={12} aria-hidden />
              {addedLabel}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
