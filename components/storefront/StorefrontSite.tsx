import Link from "next/link";
import { cookies } from "next/headers";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import type { Storefront } from "@/lib/data/storefront";
import { subscriptionTier } from "@/lib/data/types";
import { effectivePages, renderablePages, type StorefrontPage } from "@/lib/storefront/blocks";
import { orderedSectionKeys, isSectionHidden, type SectionKey } from "@/lib/storefront/sections";
import { getFollowerCount, isFollowing } from "@/lib/data/follows";
import { Container } from "@/components/ui/Container";
import { ListingGrid } from "@/components/marketplace/ListingGrid";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { LinkTree } from "./LinkTree";
import { StorefrontHeader } from "./StorefrontHeader";
import { BlockRenderer, type StorefrontRenderContext } from "./BlockRenderer";
import { cn } from "@/lib/utils/cn";

const DEFAULT_ACCENT = "#1A8049";

/** The renderable pages of a storefront (plan-capped), or null in legacy mode. */
export function storefrontPages(store: Storefront): StorefrontPage[] | null {
  const sf = store.profile.storefront ?? {};
  const pages = renderablePages(
    effectivePages(sf),
    subscriptionTier(store.profile),
    store.profile.storefrontExtraPages,
  );
  return pages.length > 0 ? pages : null;
}

/**
 * A creator's mini-website: page nav (when they have several pages), the
 * active page's blocks, and the plan-aware "Powered by MC Dev" mark. Falls
 * back to the classic single-page section layout for creators who haven't
 * opened the builder yet.
 */
export async function StorefrontSite({
  store,
  activeSlug,
}: {
  store: Storefront;
  activeSlug: string;
}) {
  const { profile, listings } = store;
  const displayName = profile.name || store.handle;
  const sf = profile.storefront ?? {};
  const accent = sf.accent || DEFAULT_ACCENT;
  const isPaid = subscriptionTier(profile) !== "free";
  const showWatermark = !isPaid || sf.showWatermark === true;

  // Merge any legacy top-level social fields with the links map (map wins).
  const legacyKeys = ["website", "discord", "youtube", "twitter", "github", "tiktok", "instagram", "twitch"];
  const legacyLinks: Record<string, string> = {};
  for (const k of legacyKeys) {
    const v = (profile as Record<string, unknown>)[k];
    if (typeof v === "string" && v) legacyLinks[k] = v;
  }
  const links = { ...legacyLinks, ...(profile.links ?? {}) };

  const jar = await cookies();
  const viewer = await verifyFirebaseIdToken(jar.get("__session")?.value);
  const [followerCount, following] = await Promise.all([
    getFollowerCount(store.uid),
    isFollowing(viewer?.uid, store.uid),
  ]);

  const ctx: StorefrontRenderContext = {
    profile,
    handle: store.handle,
    uid: store.uid,
    displayName,
    listings,
    posts: store.posts,
    links,
    following,
    followerCount,
    isSelf: viewer?.uid === store.uid,
  };

  const pages = storefrontPages(store);
  const activePage = pages?.find((p) => p.slug === activeSlug) ?? null;

  return (
    <div style={{ "--sf-accent": accent } as React.CSSProperties}>
      {pages && activePage ? (
        <>
          {pages.length > 1 && (
            <PageTabs handle={store.handle} pages={pages} activeSlug={activeSlug} />
          )}
          <div className="pt-2">
            <BlockRenderer blocks={activePage.blocks} ctx={ctx} />
          </div>
        </>
      ) : (
        <LegacyLayout ctx={ctx} />
      )}

      {showWatermark && (
        <Container className="pb-12">
          <div className="flex justify-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 font-mono text-[0.72rem] uppercase tracking-[0.1em] text-ink-faint transition-colors hover:text-ink-muted"
            >
              <svg width="14" height="14" viewBox="0 0 40 40" fill="none" aria-hidden>
                <path d="M8 13L17 20L8 27" stroke="var(--color-grove-500)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="20" y1="28" x2="32" y2="28" stroke="var(--color-grove-500)" strokeWidth="4.5" strokeLinecap="round" />
              </svg>
              Powered by MC Dev
            </Link>
          </div>
        </Container>
      )}
    </div>
  );
}

/** The storefront's own page navigation — this is the creator's site menu. */
function PageTabs({
  handle,
  pages,
  activeSlug,
}: {
  handle: string;
  pages: StorefrontPage[];
  activeSlug: string;
}) {
  return (
    <Container className="pt-6">
      <nav
        aria-label={`${handle}'s pages`}
        className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {pages.map((p) => {
          const href = p.slug === "" ? `/@${handle}` : `/@${handle}/${p.slug}`;
          const active = p.slug === activeSlug;
          return (
            <Link
              key={p.slug || "__home"}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-[0.85rem] font-medium transition-colors duration-200 ease-brand",
                active
                  ? "border-transparent text-white"
                  : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink",
              )}
              style={active ? { backgroundColor: "var(--sf-accent)" } : undefined}
            >
              {p.title}
            </Link>
          );
        })}
      </nav>
    </Container>
  );
}

/** The pre-builder storefront: header + movable sections. */
function LegacyLayout({ ctx }: { ctx: StorefrontRenderContext }) {
  const sf = ctx.profile.storefront ?? {};
  const about = ctx.profile.extendedBio;

  const sectionNodes: Record<SectionKey, React.ReactNode> = {
    links: Object.keys(ctx.links).length > 0 ? (
      <div className="mb-16">
        <LinkTree links={ctx.links} />
      </div>
    ) : null,
    listings: (
      <section className="mb-16">
        <div className="mb-6">
          <SectionHeading title={`Work by ${ctx.displayName}`} />
        </div>
        <ListingGrid
          listings={ctx.listings}
          empty={{
            title: "No listings yet",
            body: `${ctx.displayName} hasn't published anything yet. Follow along — new work will show up right here.`,
            action: { label: "Explore the marketplace", href: "/browse" },
          }}
        />
      </section>
    ),
    updates: ctx.posts.length > 0 ? (
      <section className="mx-auto mb-16 max-w-[34rem]">
        <div className="mb-4"><SectionHeading title="Updates" /></div>
        <ul className="flex flex-col gap-3">
          {ctx.posts.map((p) => (
            <li key={p.id} className="rounded-2xl border border-line bg-surface p-4">
              <p className="whitespace-pre-line text-[0.95rem] leading-relaxed text-ink">{p.text}</p>
            </li>
          ))}
        </ul>
      </section>
    ) : null,
    about: about ? (
      <section className="mx-auto mb-16 max-w-[68ch]">
        <div className="mb-4">
          <SectionHeading title="About" />
        </div>
        <p className="whitespace-pre-line text-[1rem] leading-relaxed text-ink-muted">{about}</p>
      </section>
    ) : null,
  };

  const ordered = orderedSectionKeys(sf).filter(
    (key) => !isSectionHidden(sf, key) && sectionNodes[key] != null,
  );

  return (
    <>
      <StorefrontHeader
        profile={ctx.profile}
        handle={ctx.handle}
        listingCount={ctx.listings.length}
        creatorId={ctx.uid}
        following={ctx.following}
        followerCount={ctx.followerCount}
        isSelf={ctx.isSelf}
      />
      <Container className="pb-8 pt-12">
        {ordered.map((key) => (
          <div key={key}>{sectionNodes[key]}</div>
        ))}
      </Container>
    </>
  );
}
