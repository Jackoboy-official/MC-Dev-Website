"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Megaphone } from "lucide-react";
import { PriceTag } from "@/components/ui/PriceTag";
import type { AdPlacement } from "@/lib/data/ads-shared";

interface ServedAd {
  id: string;
  listingName: string;
  headline: string | null;
  listingImage: string | null;
  listingType: string;
  listingId: string;
  price: number;
  href: string;
}

/**
 * A promoted-listing slot. Fetches one active campaign for its placement on
 * mount (which records the impression server-side) and renders it as a clearly
 * labelled "Promoted" card. Renders nothing when no campaign is running — an
 * honest empty slot, never filler. The click goes through /api/ads/click so
 * the Ad Engine can count it.
 */
export function PromotedSlot({ placement }: { placement: AdPlacement }) {
  const [ad, setAd] = useState<ServedAd | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/ads/serve?placement=${placement}`)
      .then((r) => r.json())
      .then((d: { ad: ServedAd | null }) => {
        if (alive) {
          setAd(d.ad);
          setLoaded(true);
        }
      })
      .catch(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [placement]);

  if (!loaded || !ad) return null;

  return (
    <a
      href={ad.href}
      className="group relative flex overflow-hidden rounded-2xl border border-grove-700/60 bg-grove-800/15 transition-all duration-200 ease-brand hover:-translate-y-0.5 hover:border-grove-500"
    >
      <span className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-grove-700/60 bg-bg/70 px-2.5 py-1 font-mono text-[0.6rem] font-bold uppercase tracking-[0.1em] text-grove-200 backdrop-blur-sm">
        <Megaphone size={10} strokeWidth={2} aria-hidden />
        Promoted
      </span>

      <div className="relative aspect-square w-32 shrink-0 overflow-hidden bg-surface-raised sm:w-40">
        {ad.listingImage ? (
          <Image
            src={ad.listingImage}
            alt=""
            fill
            unoptimized
            sizes="160px"
            className="object-cover transition-transform duration-500 ease-brand group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-grove-800/25">
            <Megaphone size={28} strokeWidth={1.5} className="text-grove-500/70" aria-hidden />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 p-5">
        <p className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-grove-300">
          Featured by a creator
        </p>
        <h3 className="line-clamp-2 font-display text-[1.15rem] font-bold text-ink">
          {ad.headline || ad.listingName}
        </h3>
        {ad.headline && ad.headline !== ad.listingName && (
          <p className="line-clamp-1 text-[0.85rem] text-ink-muted">{ad.listingName}</p>
        )}
        <div className="mt-1">
          <PriceTag price={ad.price} />
        </div>
      </div>
    </a>
  );
}
