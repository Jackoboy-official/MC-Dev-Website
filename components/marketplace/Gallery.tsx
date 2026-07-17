"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils/cn";
import type { ListingType } from "@/lib/data/listings";
import { LISTING_TYPE_META } from "./listingTypeMeta";

/**
 * Listing image gallery. Falls back to a branded icon panel when a listing has
 * no uploaded imagery (common pre-launch) — never a broken image or fake photo.
 * Takes the listing `type` (not an icon component) so it stays serializable
 * across the server→client boundary.
 */
export function Gallery({
  images,
  name,
  type,
}: {
  images: string[];
  name: string;
  type: ListingType;
}) {
  const [active, setActive] = useState(0);
  const Icon = LISTING_TYPE_META[type].icon;

  if (images.length === 0) {
    return (
      <div className="flex aspect-[16/10] w-full items-center justify-center rounded-3xl border border-line bg-grove-800/20">
        <Icon size={56} strokeWidth={1.25} className="text-grove-500/60" aria-hidden />
      </div>
    );
  }

  return (
    <div>
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-line bg-surface-raised">
        <Image
          src={images[active]}
          alt={`${name} — screenshot ${active + 1}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 720px"
          className="object-cover"
        />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`View screenshot ${i + 1}`}
              aria-current={i === active}
              className={cn(
                "relative aspect-[16/10] w-24 shrink-0 overflow-hidden rounded-xl border transition-colors duration-200 ease-brand",
                i === active ? "border-grove-500" : "border-line hover:border-line-strong",
              )}
            >
              <Image src={src} alt="" fill sizes="96px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
