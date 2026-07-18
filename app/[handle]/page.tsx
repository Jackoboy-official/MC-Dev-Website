import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStorefront } from "@/lib/data/storefront";
import { Container } from "@/components/ui/Container";
import { ListingGrid } from "@/components/marketplace/ListingGrid";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StorefrontHeader } from "@/components/storefront/StorefrontHeader";
import { LinkTree } from "@/components/storefront/LinkTree";
import { subscriptionTier } from "@/lib/data/types";
import { orderedSectionKeys, isSectionHidden, type SectionKey } from "@/lib/storefront/sections";
import { cookies } from "next/headers";
import { verifyFirebaseIdToken } from "@/lib/firebase/auth-edge";
import { getFollowerCount, isFollowing } from "@/lib/data/follows";

const DEFAULT_ACCENT = "#1A8049";

/** Only `@`-prefixed segments are storefronts; anything else is a real 404. */
function parseHandle(raw: string): string | null {
  const decoded = decodeURIComponent(raw);
  return decoded.startsWith("@") ? decoded.slice(1) : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const name = parseHandle(handle);
  if (!name) return {};
  const store = await getStorefront(name);
  if (!store) return {};
  const display = store.profile.name || store.handle;
  return {
    title: `${display} (@${store.handle})`,
    description:
      store.profile.storefront?.headline ||
      store.profile.bio ||
      `${display}'s storefront on MC Dev — Minecraft plugins, mods, models, and more.`,
  };
}

export default async function StorefrontPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const name = parseHandle(handle);
  if (!name) notFound();

  const store = await getStorefront(name);
  if (!store) notFound();

  const { profile, listings } = store;
  const displayName = profile.name || store.handle;
  const sf = profile.storefront ?? {};
  const accent = sf.accent || DEFAULT_ACCENT;
  const about = profile.extendedBio;
  const isPaid = subscriptionTier(profile) !== "free";

  // Merge any legacy top-level social fields with the links map (map wins).
  const legacyKeys = ["website", "discord", "youtube", "twitter", "github", "tiktok", "instagram", "twitch"];
  const legacyLinks: Record<string, string> = {};
  for (const k of legacyKeys) {
    const v = (profile as Record<string, unknown>)[k];
    if (typeof v === "string" && v) legacyLinks[k] = v;
  }
  const links = { ...legacyLinks, ...(profile.links ?? {}) };

  // Movable sections, rendered in the creator's chosen order. A section is
  // shown only when it isn't hidden and actually has content.
  const sectionNodes: Record<SectionKey, React.ReactNode> = {
    links: (
      <div className="mb-16">
        <LinkTree links={links} />
      </div>
    ),
    listings: (
      <section className="mb-16">
        <div className="mb-6">
          <SectionHeading title={`Work by ${displayName}`} />
        </div>
        <ListingGrid
          listings={listings}
          empty={{
            title: "No listings yet",
            body: `${displayName} hasn't published anything yet. Follow along — new work will show up right here.`,
            action: { label: "Explore the marketplace", href: "/browse" },
          }}
        />
      </section>
    ),
    updates: store.posts.length > 0 ? (
      <section className="mx-auto mb-16 max-w-[34rem]">
        <div className="mb-4"><SectionHeading title="Updates" /></div>
        <ul className="flex flex-col gap-3">
          {store.posts.map((p) => (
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

  const orderedSections = orderedSectionKeys(sf)
    .filter((key) => !isSectionHidden(sf, key) && sectionNodes[key] != null);

  // Follow state for the viewer.
  const jar = await cookies();
  const viewer = await verifyFirebaseIdToken(jar.get("__session")?.value);
  const [followerCount, following] = await Promise.all([
    getFollowerCount(store.uid),
    isFollowing(viewer?.uid, store.uid),
  ]);

  return (
    <div style={{ "--sf-accent": accent } as React.CSSProperties}>
      <StorefrontHeader
        profile={profile}
        handle={store.handle}
        listingCount={listings.length}
        creatorId={store.uid}
        following={following}
        followerCount={followerCount}
        isSelf={viewer?.uid === store.uid}
      />

      <Container className="pb-20 pt-12">
        {orderedSections.map((key) => (
          <div key={key}>{sectionNodes[key]}</div>
        ))}

        {/* Free-tier badge — removed on paid plans. */}
        {!isPaid && (
        <div className="mt-20 flex justify-center">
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
        )}
      </Container>
    </div>
  );
}
