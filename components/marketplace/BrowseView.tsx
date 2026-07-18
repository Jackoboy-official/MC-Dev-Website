import { PackageOpen } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  applyBrowseParams,
  computeFacets,
  type Listing,
  type BrowseParams,
} from "@/lib/data/listings";
import { FilterSidebar } from "./FilterSidebar";
import { BrowseToolbar } from "./BrowseToolbar";
import { ListingRow } from "./ListingRow";
import { PromotedSlot } from "./PromotedSlot";

/**
 * Shared layout for /browse and every /browse/[category]: a sticky faceted
 * filter rail beside a single results column (search-within, sort, one clearly
 * labelled promoted slot, then rows). Reads are done by the page (server);
 * this applies the URL filters/sort and renders.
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
  const facets = computeFacets(listings);
  const filtered =
    results.length !== listings.length &&
    (params.price || params.version || params.loader || params.q);

  return (
    <Container className="py-10 md:py-14">
      <header className="mb-8 max-w-2xl">
        <h1 className="font-display text-[clamp(2rem,4vw,2.8rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink">
          {title}
        </h1>
        <p className="mt-3 text-[1.02rem] leading-relaxed text-ink-muted">{description}</p>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <FilterSidebar
            activeSlug={activeSlug}
            versions={facets.versions}
            loaders={facets.loaders}
          />
        </aside>

        <div className="min-w-0">
          <div className="mb-5">
            <BrowseToolbar total={results.length} />
          </div>

          {/* Promoted slot — renders only when a campaign is running for this placement. */}
          <div className="mb-4 empty:mb-0">
            <PromotedSlot placement="browse" />
          </div>

          {results.length === 0 ? (
            <EmptyState
              icon={PackageOpen}
              title={filtered ? "Nothing matches those filters" : "No listings here yet"}
              body={
                filtered
                  ? "Try clearing a filter or two — or search with a broader term."
                  : (emptyBody ??
                    "MC Dev is brand new. As founding creators publish their work, it shows up here — real listings only, never placeholders.")
              }
              action={
                filtered
                  ? { label: "Browse everything", href: "/browse" }
                  : { label: "Start selling", href: "/signup?intent=sell" }
              }
            />
          ) : (
            <div className="flex flex-col gap-3">
              {results.map((l) => (
                <ListingRow key={`${l.collection}-${l.id}`} listing={l} />
              ))}
            </div>
          )}
        </div>
      </div>
    </Container>
  );
}
