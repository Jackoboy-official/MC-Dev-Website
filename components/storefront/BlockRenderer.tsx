import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { Listing } from "@/lib/data/listings";
import type { UserDoc } from "@/lib/data/types";
import type { StorePost } from "@/lib/data/storefront";
import type { StorefrontBlock } from "@/lib/storefront/blocks";
import { sanitizeStorefrontHtml } from "@/lib/storefront/sanitize";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ListingGrid } from "@/components/marketplace/ListingGrid";
import { ListingCard } from "@/components/marketplace/ListingCard";
import { LinkTree } from "./LinkTree";
import { StorefrontHeader } from "./StorefrontHeader";

export interface StorefrontRenderContext {
  profile: UserDoc;
  handle: string;
  uid: string;
  displayName: string;
  listings: Listing[];
  posts: StorePost[];
  links: Record<string, string>;
  following: boolean;
  followerCount: number;
  isSelf: boolean;
}

/**
 * Renders one storefront page's blocks, in order. The hero is full-bleed;
 * everything else sits in the content column. Blocks with nothing to show
 * render nothing — a storefront never shows empty scaffolding to buyers.
 */
export function BlockRenderer({
  blocks,
  ctx,
}: {
  blocks: StorefrontBlock[];
  ctx: StorefrontRenderContext;
}) {
  return (
    <>
      {blocks.map((b) => (
        <Block key={b.id} block={b} ctx={ctx} />
      ))}
    </>
  );
}

function Block({ block, ctx }: { block: StorefrontBlock; ctx: StorefrontRenderContext }) {
  switch (block.type) {
    case "hero":
      return (
        <StorefrontHeader
          profile={ctx.profile}
          handle={ctx.handle}
          listingCount={ctx.listings.length}
          creatorId={ctx.uid}
          following={ctx.following}
          followerCount={ctx.followerCount}
          isSelf={ctx.isSelf}
        />
      );

    case "listings": {
      const items = ctx.listings.slice(0, block.limit && block.limit > 0 ? block.limit : 24);
      return (
        <Section>
          <div className="mb-6">
            <SectionHeading title={block.heading || `Work by ${ctx.displayName}`} />
          </div>
          {block.mode === "carousel" && items.length > 0 ? (
            <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2">
              {items.map((l) => (
                <div key={`${l.collection}-${l.id}`} className="w-[17rem] shrink-0 snap-start">
                  <ListingCard listing={l} />
                </div>
              ))}
            </div>
          ) : (
            <ListingGrid
              listings={items}
              empty={{
                title: "No listings yet",
                body: `${ctx.displayName} hasn't published anything yet. Follow along — new work will show up right here.`,
                action: { label: "Explore the marketplace", href: "/browse" },
              }}
            />
          )}
        </Section>
      );
    }

    case "linktree":
      if (Object.keys(ctx.links).length === 0) return null;
      return (
        <Section narrow>
          {block.heading && (
            <div className="mb-4 text-center">
              <SectionHeading title={block.heading} />
            </div>
          )}
          <LinkTree links={ctx.links} />
        </Section>
      );

    case "text":
      if (!block.body?.trim()) return null;
      return (
        <Section prose>
          {block.heading && (
            <div className="mb-4">
              <SectionHeading title={block.heading} />
            </div>
          )}
          <p className="whitespace-pre-line text-[1rem] leading-relaxed text-ink-muted">
            {block.body}
          </p>
        </Section>
      );

    case "image":
      if (!block.url) return null;
      return (
        <Section>
          <figure>
            <span className="relative block overflow-hidden rounded-3xl border border-line">
              <Image
                src={block.url}
                alt={block.alt ?? ""}
                width={1600}
                height={900}
                unoptimized
                className="h-auto w-full object-cover"
              />
            </span>
            {block.heading && (
              <figcaption className="mt-3 text-center text-[0.82rem] text-ink-faint">
                {block.heading}
              </figcaption>
            )}
          </figure>
        </Section>
      );

    case "updates": {
      const posts = ctx.posts.slice(0, block.limit && block.limit > 0 ? block.limit : 5);
      if (posts.length === 0) return null;
      return (
        <Section narrow>
          <div className="mb-4">
            <SectionHeading title={block.heading || "Updates"} />
          </div>
          <ul className="flex flex-col gap-3">
            {posts.map((p) => (
              <li key={p.id} className="rounded-2xl border border-line bg-surface p-4">
                <p className="whitespace-pre-line text-[0.95rem] leading-relaxed text-ink">{p.text}</p>
              </li>
            ))}
          </ul>
        </Section>
      );
    }

    case "cta": {
      if (!block.label || !block.url) return null;
      const href = /^https?:\/\//.test(block.url) || block.url.startsWith("/") ? block.url : `https://${block.url}`;
      return (
        <Section narrow>
          <div className="rounded-3xl border border-line bg-surface-raised p-8 text-center">
            {block.heading && (
              <h2 className="font-display text-[1.4rem] font-extrabold text-ink">{block.heading}</h2>
            )}
            {block.body && (
              <p className="mx-auto mt-2 max-w-md text-[0.92rem] leading-relaxed text-ink-muted">{block.body}</p>
            )}
            <a
              href={href}
              target={href.startsWith("/") ? undefined : "_blank"}
              rel={href.startsWith("/") ? undefined : "noopener"}
              className="mt-5 inline-flex items-center gap-2 rounded-full px-6 py-3 text-[0.95rem] font-bold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--sf-accent)" }}
            >
              {block.label}
              <ArrowUpRight size={16} aria-hidden />
            </a>
          </div>
        </Section>
      );
    }

    case "html": {
      if (!block.html?.trim()) return null;
      const clean = sanitizeStorefrontHtml(block.html);
      if (!clean.trim()) return null;
      return (
        <Section>
          <div
            className="sf-html text-[0.95rem] leading-relaxed text-ink-muted [&_a]:text-grove-300 [&_a:hover]:text-lime [&_h1]:font-display [&_h1]:text-ink [&_h2]:font-display [&_h2]:text-ink [&_h3]:font-display [&_h3]:text-ink [&_img]:max-w-full [&_img]:rounded-xl"
            dangerouslySetInnerHTML={{ __html: clean }}
          />
        </Section>
      );
    }

    default:
      return null;
  }
}

function Section({
  children,
  narrow = false,
  prose = false,
}: {
  children: React.ReactNode;
  narrow?: boolean;
  prose?: boolean;
}) {
  return (
    <Container className="mb-16">
      <div className={narrow ? "mx-auto max-w-[34rem]" : prose ? "mx-auto max-w-[68ch]" : undefined}>
        {children}
      </div>
    </Container>
  );
}
