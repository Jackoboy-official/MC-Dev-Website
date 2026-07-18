import type { Metadata } from "next";
import { Search, SearchX } from "lucide-react";
import { searchListings } from "@/lib/data/listings";
import { Container } from "@/components/ui/Container";
import { ListingGrid } from "@/components/marketplace/ListingGrid";
import { PromotedSlot } from "@/components/marketplace/PromotedSlot";
import { EmptyState } from "@/components/ui/EmptyState";
import { CategoryTabs } from "@/components/marketplace/CategoryTabs";

export const metadata: Metadata = {
  title: "Search",
  description: "Search Minecraft plugins, mods, models, modpacks, and creators.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const results = query ? await searchListings(query) : [];

  return (
    <Container className="py-10 md:py-14">
      <form action="/search" className="mb-7">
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

      <div className="mb-6">
        <CategoryTabs activeSlug={null} />
      </div>

      {query ? (
        <>
          <p className="mb-6 text-[0.9rem] text-ink-muted">
            {results.length} {results.length === 1 ? "result" : "results"} for{" "}
            <span className="font-semibold text-ink">“{query}”</span>
          </p>
          <div className="mb-6 empty:mb-0">
            <PromotedSlot placement="search" />
          </div>
          <ListingGrid
            listings={results}
            empty={{
              title: "No matches yet",
              body: `Nothing matches “${query}” right now. Try a broader term, or browse by category above.`,
              action: { label: "Browse everything", href: "/browse" },
            }}
          />
        </>
      ) : (
        <EmptyState
          icon={SearchX}
          title="Search the marketplace"
          body="Find plugins, mods, models, modpacks, and developers by name, tag, or creator."
          action={{ label: "Browse everything", href: "/browse" }}
        />
      )}
    </Container>
  );
}
