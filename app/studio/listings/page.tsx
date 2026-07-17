"use client";

import Link from "next/link";
import Image from "next/image";
import { Plus, Package, Loader2 } from "lucide-react";
import { useMyListings } from "@/lib/hooks/useMyListings";
import { EmptyState } from "@/components/ui/EmptyState";
import { LISTING_TYPE_META } from "@/components/marketplace/listingTypeMeta";
import { formatPrice } from "@/components/ui/PriceTag";
import { cn } from "@/lib/utils/cn";

const STATUS_STYLE: Record<string, string> = {
  active: "border-grove-500/50 bg-grove-800/40 text-grove-200",
  pending_review: "border-warning/40 bg-warning/10 text-warning",
  rejected: "border-danger/40 bg-danger/10 text-danger",
};

export default function StudioListingsPage() {
  const { listings, loading } = useMyListings();

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
          Listings
        </h1>
        <Link
          href="/studio/listings/new"
          className="inline-flex items-center gap-2 rounded-full bg-grove-500 px-5 py-2.5 text-[0.88rem] font-semibold text-white transition-colors hover:bg-grove-400"
        >
          <Plus size={16} aria-hidden />
          New
        </Link>
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 size={22} className="animate-spin text-ink-muted" aria-hidden /></div>
        ) : listings.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No listings yet"
            body="Publish your first plugin, mod, model, modpack, or service — and keep every cent."
            action={{ label: "Create a listing", href: "/studio/listings/new" }}
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {listings.map((l) => {
              const meta = LISTING_TYPE_META[l.type];
              const Icon = meta.icon;
              return (
                <li key={`${l.collection}-${l.id}`} className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4">
                  <span className="relative flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-raised">
                    {l.images[0] ? (
                      <Image src={l.images[0]} alt="" fill unoptimized sizes="80px" className="object-cover" />
                    ) : (
                      <Icon size={20} className="text-grove-500/70" aria-hidden />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[1rem] font-semibold text-ink">{l.name}</p>
                    <p className="text-[0.8rem] text-ink-muted">{meta.label} · {formatPrice(l.price)}</p>
                  </div>
                  <span className={cn("hidden shrink-0 rounded-full border px-2.5 py-1 font-mono text-[0.6rem] font-bold uppercase tracking-[0.06em] sm:inline-block", STATUS_STYLE[l.status] ?? "border-line text-ink-muted")}>
                    {l.status === "pending_review" ? "In review" : l.status}
                  </span>
                  <Link
                    href={`/studio/listings/${l.type}/${l.id}/edit`}
                    className="shrink-0 rounded-full border border-line-strong px-4 py-2 text-[0.83rem] font-semibold text-ink transition-colors hover:border-grove-500"
                  >
                    Edit
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
