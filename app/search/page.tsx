import type { Metadata } from "next";
import { Search, SearchX, PackageOpen } from "lucide-react";
import {
  applyBrowseParams,
  computeFacets,
  searchListings,
} from "@/lib/data/listings";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterSidebar } from "@/components/marketplace/FilterSidebar";
import { BrowseToolbar } from "@/components/marketplace/BrowseToolbar";
import { ListingRow } from "@/components/marketplace/ListingRow";
import { PromotedSlot } from "@/components/marketplace/PromotedSlot";

export const metadata: Metadata = {
  title: "Search",
  description: "Search Minecraft plugins, mods, models, assets, and creators.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; price?: string; version?: string; loader?: string }>;
}) {
  const sp = await searchParams;
  const query = (sp.q ?? "").trim();
  const matches = query ? await searchListings(query) : [];
  const results = applyBrowseParams(matches, {
    sort: sp.sort,
    price: sp.price,
    version: sp.version,
    loader: sp.loader,
  });
  const facets = computeFacets(matches);

  return (
    <Container className="py-10 md:py-14">
      <form action="/search" className="mb-8">
        <div className="flex items-center gap-3 rounded-2xl border border-line-strong bg-surface px-4 focus-within:border-grove-500">
          <Search size={20} className="shrink-0 text-ink-muted" aria-hidden />
          <input
            name="q"
            defaultValue={query}
            type="search"
            enterKeyHint="search"
            autoFocus
            placeholder="Search plugins, mods, models, or creators"
            aria-label="Search the marketplace"
            className="h-14 flex-1 bg-transparent text-[1.05rem] text-ink outline-none placeholder:text-ink-faint"
          />
        </div>
      </form>

      {query ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <FilterSidebar activeSlug={null} versions={facets.versions} loaders={facets.loaders} />
          </aside>

          <div className="min-w-0">
            <div className="mb-5">
              <BrowseToolbar total={results.length} showSearch={false} />
            </div>

            <div className="mb-4 empty:mb-0">
              <PromotedSlot placement="search" />
            </div>

            {results.length === 0 ? (
              <EmptyState
                icon={PackageOpen}
                title="No matches yet"
                body={`Nothing matches “${query}” right now. Try a broader term, or browse by category.`}
                action={{ label: "Browse everything", href: "/browse" }}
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
      ) : (
        <EmptyState
          icon={SearchX}
          title="Search the marketplace"
          body="Find plugins, mods, models, assets, and developers by name, tag, or creator."
          action={{ label: "Browse everything", href: "/browse" }}
        />
      )}
    </Container>
  );
}
