import { Container } from "@/components/ui/Container";
import { applyBrowseParams, type Listing, type BrowseParams } from "@/lib/data/listings";
import { CategoryTabs } from "./CategoryTabs";
import { BrowseControls } from "./BrowseControls";
import { ListingGrid } from "./ListingGrid";
import { PromotedSlot } from "./PromotedSlot";

/**
 * Shared layout for /browse and every /browse/[category]. Reads are done by the
 * page (server); this applies the URL filters/sort and renders the grid.
 */
export function BrowseView({
  title,
  description,
  listings,
  params,
  activeSlug,
  emptyBody,
}: {
  title: string;
  description: string;
  listings: Listing[];
  params: BrowseParams;
  activeSlug: string | null;
  emptyBody?: string;
}) {
  const results = applyBrowseParams(listings, params);

  return (
    <Container className="py-10 md:py-14">
      <header className="mb-7 max-w-2xl">
        <h1 className="font-display text-[clamp(2rem,4vw,2.8rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink">
          {title}
        </h1>
        <p className="mt-3 text-[1.02rem] leading-relaxed text-ink-muted">{description}</p>
      </header>

      <div className="mb-6">
        <CategoryTabs activeSlug={activeSlug} />
      </div>

      <div className="mb-6">
        <BrowseControls total={results.length} />
      </div>

      {/* Promoted slot — renders only when a campaign is running for this placement. */}
      <div className="mb-6 empty:mb-0">
        <PromotedSlot placement="browse" />
      </div>

      <ListingGrid
        listings={results}
        empty={{
          title: "No listings here yet",
          body:
            emptyBody ??
            "MC Dev is brand new. As founding creators publish their work, it shows up here — real listings only, never placeholders.",
          action: { label: "Start selling", href: "/signup" },
        }}
      />
    </Container>
  );
}
