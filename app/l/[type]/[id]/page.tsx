import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Star, Download, ChevronRight, MessagesSquare, ShieldCheck } from "lucide-react";
import { getListing, type ListingType } from "@/lib/data/listings";
import { getReviews } from "@/lib/data/reviews";
import { edgeGetDoc } from "@/lib/firebase/edge";
import { verificationTier, type UserDoc } from "@/lib/data/types";
import { Container } from "@/components/ui/Container";
import { PriceTag } from "@/components/ui/PriceTag";
import { TierBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Gallery } from "@/components/marketplace/Gallery";
import { LISTING_TYPE_META } from "@/components/marketplace/listingTypeMeta";
import { AddToCartButton } from "@/components/marketplace/AddToCartButton";
import { RequestQuoteButton } from "@/components/marketplace/RequestQuoteButton";
import { ReportButton } from "@/components/marketplace/ReportButton";
import { ReviewForm } from "@/components/marketplace/ReviewForm";
import { BookingWidget } from "@/components/marketplace/BookingWidget";
import { getCreatorSlots } from "@/lib/data/booking";

const VALID_TYPES: ListingType[] = ["plugin", "mod", "model", "asset", "mix", "service"];
const CATEGORY_HREF: Record<ListingType, string> = {
  plugin: "/browse/plugins",
  mod: "/browse/mods",
  model: "/browse/models",
  asset: "/browse/assets",
  mix: "/browse",
  service: "/browse/services",
};

function initials(name?: string): string {
  if (!name) return "?";
  return name.trim().slice(0, 2).toUpperCase();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}): Promise<Metadata> {
  const { type, id } = await params;
  if (!VALID_TYPES.includes(type as ListingType)) return {};
  const listing = await getListing(type as ListingType, id);
  if (!listing) return {};
  return {
    title: listing.name,
    description: listing.shortDesc ?? listing.description?.slice(0, 150),
  };
}

export default async function ListingPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = await params;
  if (!VALID_TYPES.includes(type as ListingType)) notFound();

  const listing = await getListing(type as ListingType, id);
  if (!listing) notFound();

  const reviews = await getReviews(listing.id);

  // Creator verification tier (for the earned trust badge in the creator rail).
  const creator = listing.creatorId
    ? await edgeGetDoc<UserDoc>(`users/${listing.creatorId}`).catch(() => null)
    : null;

  // Open booking slots (services only).
  const slots =
    type === "service" && listing.creatorId
      ? await getCreatorSlots(listing.creatorId).catch(() => [])
      : [];
  const creatorTier = creator ? verificationTier(creator) : null;
  const meta = LISTING_TYPE_META[listing.type];
  const Icon = meta.icon;
  const isService = listing.type === "service";
  const compat = [listing.mcVersion, listing.loader].filter(Boolean) as string[];

  return (
    <Container className="py-8 md:py-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-1.5 text-[0.82rem] text-ink-muted"
      >
        <Link href="/browse" className="transition-colors hover:text-ink">
          Browse
        </Link>
        <ChevronRight size={14} aria-hidden />
        <Link href={CATEGORY_HREF[listing.type]} className="transition-colors hover:text-ink">
          {meta.label}s
        </Link>
        <ChevronRight size={14} aria-hidden />
        <span className="truncate text-ink">{listing.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* ── Main ── */}
        <div className="min-w-0">
          <Gallery images={listing.images} name={listing.name} type={listing.type} />

          <div className="mt-8">
            <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.4rem)] font-extrabold leading-tight tracking-[-0.02em] text-ink">
              {listing.name}
            </h1>
            {listing.shortDesc && (
              <p className="mt-3 text-[1.05rem] leading-relaxed text-ink-muted">
                {listing.shortDesc}
              </p>
            )}
          </div>

          {compat.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {compat.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 font-mono text-[0.72rem] text-ink-muted"
                >
                  <ShieldCheck size={13} className="text-grove-400" aria-hidden />
                  {c}
                </span>
              ))}
            </div>
          )}

          {listing.description && (
            <section className="mt-8 border-t border-line pt-8">
              <h2 className="mb-3 font-display text-xl font-bold text-ink">About</h2>
              <p className="whitespace-pre-line text-[0.98rem] leading-relaxed text-ink-muted">
                {listing.description}
              </p>
            </section>
          )}

          {/* Reviews */}
          <section className="mt-8 border-t border-line pt-8">
            <h2 className="mb-5 font-display text-xl font-bold text-ink">Reviews</h2>
            <div className="mb-6">
              <ReviewForm type={listing.type} listingId={listing.id} />
            </div>
            {reviews.length === 0 ? (
              <EmptyState
                icon={MessagesSquare}
                title="No reviews yet"
                body="This listing hasn't been reviewed yet. Reviews come from verified buyers after purchase — so every rating here is real."
              />
            ) : (
              <ul className="flex flex-col gap-4">
                {reviews.map((r) => (
                  <li key={r.id} className="rounded-2xl border border-line bg-surface p-5">
                    <div className="mb-2 flex items-center gap-2">
                      <div className="flex items-center gap-0.5" aria-label={`${r.rating} out of 5`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            size={14}
                            className={n <= r.rating ? "text-lime" : "text-line-strong"}
                            fill="currentColor"
                            aria-hidden
                          />
                        ))}
                      </div>
                      {r.reviewerName && (
                        <span className="text-[0.85rem] font-medium text-ink">{r.reviewerName}</span>
                      )}
                    </div>
                    {r.comment && (
                      <p className="text-[0.92rem] leading-relaxed text-ink-muted">{r.comment}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* ── Purchase rail ── */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-line bg-surface-raised p-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-grove-700/60 bg-grove-800/40 px-2.5 py-1 font-mono text-[0.62rem] font-bold uppercase tracking-[0.08em] text-grove-200">
              <Icon size={12} strokeWidth={2} aria-hidden />
              {meta.label}
            </span>

            <div className="mt-4 flex items-baseline gap-2">
              <PriceTag price={listing.price} size="lg" />
              {listing.price > 0 && !isService && (
                <span className="text-[0.82rem] text-ink-faint">one-time</span>
              )}
            </div>

            <div className="mt-5">
              <AddToCartButton
                item={{
                  id: listing.id,
                  type: listing.type,
                  name: listing.name,
                  price: listing.price,
                  image: listing.images[0],
                  creatorId: listing.creatorId,
                  creatorName: listing.creatorName,
                }}
              />
            </div>
            <p className="mt-3 text-center text-[0.78rem] text-ink-faint">
              {listing.price > 0 ? "Instant delivery to your library." : "Yours instantly — free."}
            </p>
            {isService && listing.price > 0 && (
              <Link
                href={`/hire/${listing.id}`}
                className="mt-3 flex items-center justify-center gap-2 rounded-full bg-grove-500 px-6 py-3 text-[0.92rem] font-bold text-white transition-colors hover:bg-grove-400"
              >
                <ShieldCheck size={16} aria-hidden />
                Hire with escrow
              </Link>
            )}
            {isService && listing.creatorId && slots.length > 0 && (
              <BookingWidget creatorId={listing.creatorId} slots={slots} />
            )}
            {isService && (
              <RequestQuoteButton serviceId={listing.id} serviceName={listing.name} creatorId={listing.creatorId} href={listing.href} />
            )}

            {/* Creator — links through to their storefront when they have one */}
            {listing.creatorName &&
              (creator?.username ? (
                <Link
                  href={`/@${creator.username}`}
                  className="group mt-6 flex items-center gap-3 border-t border-line pt-6"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-grove-800 font-display text-[0.85rem] font-bold text-lime">
                    {initials(listing.creatorName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[0.9rem] font-semibold text-ink transition-colors group-hover:text-lime">
                      {listing.creatorName}
                    </p>
                    {creatorTier ? (
                      <div className="mt-1"><TierBadge tier={creatorTier} /></div>
                    ) : (
                      <p className="text-[0.78rem] text-ink-muted">Creator</p>
                    )}
                  </div>
                  <span className="ml-auto inline-flex items-center gap-1 text-[0.78rem] font-medium text-ink-faint transition-colors group-hover:text-ink">
                    Storefront
                    <ChevronRight size={14} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ) : (
                <div className="mt-6 flex items-center gap-3 border-t border-line pt-6">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-grove-800 font-display text-[0.85rem] font-bold text-lime">
                    {initials(listing.creatorName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[0.9rem] font-semibold text-ink">
                      {listing.creatorName}
                    </p>
                    {creatorTier ? (
                      <div className="mt-1"><TierBadge tier={creatorTier} /></div>
                    ) : (
                      <p className="text-[0.78rem] text-ink-muted">Creator</p>
                    )}
                  </div>
                </div>
              ))}

            {/* Stats */}
            {((listing.downloads ?? 0) > 0 || (listing.reviewCount ?? 0) > 0) && (
              <div className="mt-4 flex gap-6 border-t border-line pt-4 text-[0.82rem] text-ink-muted">
                {(listing.downloads ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <Download size={14} aria-hidden />
                    {Intl.NumberFormat("en", { notation: "compact" }).format(listing.downloads!)}
                  </span>
                )}
                {(listing.reviewCount ?? 0) > 0 && typeof listing.rating === "number" && (
                  <span className="inline-flex items-center gap-1.5">
                    <Star size={14} className="text-lime" fill="currentColor" aria-hidden />
                    {listing.rating.toFixed(1)} ({listing.reviewCount})
                  </span>
                )}
              </div>
            )}
          </div>

          <ReportButton
            targetId={listing.id}
            targetName={listing.name}
            targetType="listing"
            creatorId={listing.creatorId}
          />
        </aside>
      </div>
    </Container>
  );
}
