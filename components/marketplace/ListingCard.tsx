import Link from "next/link";
import Image from "next/image";
import { Star, Download } from "lucide-react";
import type { Listing } from "@/lib/data/listings";
import { LISTING_TYPE_META } from "./listingTypeMeta";
import { PriceTag } from "@/components/ui/PriceTag";

/** Compact metric like 1.2k. */
function compact(n: number): string {
  return Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

/**
 * A marketplace listing card. When a listing has no uploaded imagery (common
 * pre-launch), it falls back to a branded, icon-led tile rather than a broken
 * image or a fake photo.
 */
export function ListingCard({ listing }: { listing: Listing }) {
  const meta = LISTING_TYPE_META[listing.type];
  const Icon = meta.icon;
  const cover = listing.images[0];
  const hasReviews = (listing.reviewCount ?? 0) > 0 && typeof listing.rating === "number";

  return (
    <Link
      href={listing.href}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-200 ease-brand hover:-translate-y-0.5 hover:border-line-strong hover:bg-surface-raised"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-surface-raised">
        {cover ? (
          <Image
            src={cover}
            alt={listing.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
            className="object-cover transition-transform duration-500 ease-brand group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-grove-800/25">
            <Icon size={34} strokeWidth={1.5} className="text-grove-500/70" aria-hidden />
          </div>
        )}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-bg/70 px-2.5 py-1 font-mono text-[0.62rem] font-bold uppercase tracking-[0.08em] text-ink-muted backdrop-blur-sm">
          <Icon size={11} strokeWidth={2} aria-hidden />
          {meta.label}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-1 font-display text-[1rem] font-semibold text-ink">
          {listing.name}
        </h3>
        {listing.creatorName && (
          <p className="line-clamp-1 text-[0.82rem] text-ink-muted">by {listing.creatorName}</p>
        )}

        <div className="mt-auto flex items-center justify-between pt-2">
          <PriceTag price={listing.price} />
          <div className="flex items-center gap-3 text-[0.78rem] text-ink-muted">
            {hasReviews && (
              <span className="inline-flex items-center gap-1">
                <Star size={13} className="text-lime" fill="currentColor" aria-hidden />
                {listing.rating!.toFixed(1)}
              </span>
            )}
            {typeof listing.downloads === "number" && listing.downloads > 0 && (
              <span className="inline-flex items-center gap-1">
                <Download size={13} aria-hidden />
                {compact(listing.downloads)}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
