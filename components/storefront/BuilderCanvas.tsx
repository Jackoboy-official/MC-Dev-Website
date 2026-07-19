"use client";

import Image from "next/image";
import { ChevronUp, ChevronDown, Trash2, Star, Download, ArrowUpRight, Link2 } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useMyListings } from "@/lib/hooks/useMyListings";
import type { StorefrontBlock, StorefrontPage } from "@/lib/storefront/blocks";
import { BLOCK_META } from "@/lib/storefront/blocks";
import { cn } from "@/lib/utils/cn";

/**
 * The builder's live canvas — a faithful client-side preview of the public
 * storefront page. Click a block to select and edit it; hover shows the
 * block's outline and toolbar. Real profile + listings data where available,
 * honest placeholders where not.
 */
export function BuilderCanvas({
  page,
  pages,
  accent,
  selectedId,
  onSelect,
  onMove,
  onDelete,
}: {
  page: StorefrontPage;
  pages: StorefrontPage[];
  accent: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-line bg-bg"
      style={{ "--sf-accent": accent } as React.CSSProperties}
    >
      {/* Faux browser chrome */}
      <div className="flex items-center gap-1.5 border-b border-line bg-surface px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-line-strong" aria-hidden />
        <span className="h-2.5 w-2.5 rounded-full bg-line-strong" aria-hidden />
        <span className="h-2.5 w-2.5 rounded-full bg-line-strong" aria-hidden />
        <span className="ml-3 truncate font-mono text-[0.7rem] text-ink-faint">
          {page.slug === "" ? "your storefront" : `…/${page.slug}`}
        </span>
      </div>

      {/* Page tabs preview */}
      {pages.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto px-5 pt-4">
          {pages.map((p) => (
            <span
              key={p.slug || "__home"}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-[0.72rem] font-medium",
                p.slug === page.slug
                  ? "border-transparent text-white"
                  : "border-line bg-surface text-ink-muted",
              )}
              style={p.slug === page.slug ? { backgroundColor: "var(--sf-accent)" } : undefined}
            >
              {p.title}
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-col">
        {page.blocks.length === 0 ? (
          <p className="px-6 py-16 text-center text-[0.85rem] text-ink-faint">
            This page is empty — add a block from the panel.
          </p>
        ) : (
          page.blocks.map((b, i) => (
            <SelectableBlock
              key={b.id}
              block={b}
              index={i}
              count={page.blocks.length}
              selected={selectedId === b.id}
              onSelect={() => onSelect(b.id)}
              onMove={onMove}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}

function SelectableBlock({
  block,
  index,
  count,
  selected,
  onSelect,
  onMove,
  onDelete,
}: {
  block: StorefrontBlock;
  index: number;
  count: number;
  selected: boolean;
  onSelect: () => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onDelete: (id: string) => void;
}) {
  const meta = BLOCK_META[block.type];
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Edit ${meta.label} block`}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "group relative cursor-pointer outline-none transition-shadow",
        selected
          ? "shadow-[inset_0_0_0_2px_var(--color-lime)]"
          : "hover:shadow-[inset_0_0_0_1px_var(--color-grove-500)] focus-visible:shadow-[inset_0_0_0_2px_var(--color-grove-500)]",
      )}
    >
      {/* Block label + toolbar */}
      <div
        className={cn(
          "absolute right-2 top-2 z-10 flex items-center gap-0.5 rounded-full border border-line bg-bg/90 px-1 py-0.5 backdrop-blur-sm transition-opacity",
          selected ? "opacity-100" : "opacity-0 group-hover:opacity-100",
        )}
      >
        <span className="px-2 font-mono text-[0.6rem] font-bold uppercase tracking-[0.08em] text-ink-muted">
          {meta.label}
        </span>
        <CanvasButton
          label="Move up"
          disabled={index === 0}
          onClick={(e) => {
            e.stopPropagation();
            onMove(block.id, -1);
          }}
        >
          <ChevronUp size={13} />
        </CanvasButton>
        <CanvasButton
          label="Move down"
          disabled={index === count - 1}
          onClick={(e) => {
            e.stopPropagation();
            onMove(block.id, 1);
          }}
        >
          <ChevronDown size={13} />
        </CanvasButton>
        <CanvasButton
          label="Delete block"
          danger
          onClick={(e) => {
            e.stopPropagation();
            onDelete(block.id);
          }}
        >
          <Trash2 size={13} />
        </CanvasButton>
      </div>

      <div className="pointer-events-none">
        <BlockPreview block={block} />
      </div>
    </div>
  );
}

function CanvasButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: (e: React.MouseEvent) => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "grid h-6 w-6 place-items-center rounded-full transition-colors disabled:opacity-30",
        danger ? "text-ink-faint hover:text-danger" : "text-ink-muted hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

/* ─────────────── Per-type previews (faithful, client-side) ─────────────── */

function BlockPreview({ block }: { block: StorefrontBlock }) {
  switch (block.type) {
    case "hero":
      return <HeroPreview />;
    case "listings":
      return <ListingsPreview block={block} />;
    case "linktree":
      return <LinktreePreview block={block} />;
    case "text":
      return (
        <Pad narrow>
          {block.heading && <PreviewHeading text={block.heading} />}
          <p className="whitespace-pre-line text-[0.9rem] leading-relaxed text-ink-muted">
            {block.body?.trim() || "Your text shows here — open the panel to write it."}
          </p>
        </Pad>
      );
    case "image":
      return (
        <Pad>
          {block.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={block.url}
              alt={block.alt ?? ""}
              className="w-full rounded-2xl border border-line object-cover"
            />
          ) : (
            <div className="grid aspect-[16/7] w-full place-items-center rounded-2xl border border-dashed border-line-strong text-[0.8rem] text-ink-faint">
              Add an image URL in the panel
            </div>
          )}
          {block.heading && (
            <p className="mt-2 text-center text-[0.76rem] text-ink-faint">{block.heading}</p>
          )}
        </Pad>
      );
    case "updates":
      return (
        <Pad narrow>
          <PreviewHeading text={block.heading || "Updates"} />
          <div className="rounded-xl border border-line bg-surface p-3.5 text-[0.85rem] text-ink-muted">
            Your latest studio posts appear here automatically.
          </div>
        </Pad>
      );
    case "cta":
      return (
        <Pad narrow>
          <div className="rounded-2xl border border-line bg-surface-raised p-6 text-center">
            {block.heading && (
              <p className="font-display text-[1.15rem] font-extrabold text-ink">{block.heading}</p>
            )}
            {block.body && <p className="mt-1.5 text-[0.82rem] text-ink-muted">{block.body}</p>}
            <span
              className="mt-4 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[0.85rem] font-bold text-white"
              style={{ backgroundColor: "var(--sf-accent)" }}
            >
              {block.label || "Button label"}
              <ArrowUpRight size={14} aria-hidden />
            </span>
          </div>
        </Pad>
      );
    case "html":
      return (
        <Pad>
          {block.html?.trim() ? (
            <iframe
              title="Custom HTML preview"
              sandbox=""
              srcDoc={`<style>body{margin:0;font-family:system-ui;color:#a3a39b;background:transparent}</style>${block.html}`}
              className="min-h-24 w-full"
            />
          ) : (
            <div className="grid min-h-20 place-items-center rounded-2xl border border-dashed border-line-strong text-[0.8rem] text-ink-faint">
              Custom HTML renders here
            </div>
          )}
        </Pad>
      );
    default:
      return null;
  }
}

function HeroPreview() {
  const { profile } = useAuth();
  const name = (profile?.name as string) || profile?.username || "Your name";
  const avatar = profile?.avatar as string | undefined;
  const headline = profile?.storefront?.headline || (profile?.bio as string | undefined);
  return (
    <div>
      <div
        className="h-28 w-full"
        style={{
          background:
            "radial-gradient(120% 140% at 50% -20%, color-mix(in oklab, var(--sf-accent) 32%, transparent) 0%, transparent 60%), var(--color-bg)",
        }}
      />
      <div className="relative z-10 -mt-10 flex flex-col items-center px-5 pb-6 text-center">
        <span className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-bg bg-grove-800 font-display text-xl font-bold text-lime">
          {avatar ? (
            <Image src={avatar} alt="" width={80} height={80} unoptimized className="h-full w-full object-cover" />
          ) : (
            String(name).trim().slice(0, 2).toUpperCase()
          )}
        </span>
        <p className="mt-3 font-display text-[1.4rem] font-extrabold text-ink">{name}</p>
        {profile?.username && (
          <p className="font-mono text-[0.74rem] text-ink-muted">@{profile.username}</p>
        )}
        {headline && <p className="mt-2 max-w-sm text-[0.82rem] text-ink-muted">{headline}</p>}
        <div className="mt-4 flex gap-2">
          <span
            className="rounded-full px-4 py-1.5 text-[0.76rem] font-bold text-white"
            style={{ backgroundColor: "var(--sf-accent)" }}
          >
            Follow
          </span>
          <span className="rounded-full border border-line-strong px-4 py-1.5 text-[0.76rem] font-bold text-ink">
            Message
          </span>
        </div>
      </div>
    </div>
  );
}

function ListingsPreview({ block }: { block: StorefrontBlock }) {
  const { listings } = useMyListings();
  const shown = listings
    .filter((l) => l.status === "active")
    .slice(0, Math.min(block.limit ?? 12, 6));
  const carousel = block.mode === "carousel";
  return (
    <Pad>
      <PreviewHeading text={block.heading || "My work"} />
      {shown.length === 0 ? (
        <div className="grid min-h-24 place-items-center rounded-2xl border border-dashed border-line-strong px-6 text-center text-[0.8rem] text-ink-faint">
          Your published listings render here — grid or carousel.
        </div>
      ) : (
        <div className={carousel ? "flex gap-3 overflow-hidden" : "grid grid-cols-2 gap-3 sm:grid-cols-3"}>
          {shown.map((l) => (
            <div
              key={`${l.collection}-${l.id}`}
              className={cn("overflow-hidden rounded-xl border border-line bg-surface", carousel && "w-36 shrink-0")}
            >
              <div className="relative aspect-[16/10] bg-grove-800/25">
                {l.images[0] && (
                  <Image src={l.images[0]} alt="" fill unoptimized sizes="150px" className="object-cover" />
                )}
              </div>
              <div className="p-2.5">
                <p className="truncate text-[0.78rem] font-semibold text-ink">{l.name}</p>
                <p className="mt-1 flex items-center gap-2 text-[0.68rem] text-ink-muted">
                  {l.price > 0 ? `$${l.price}` : "Free"}
                  {(l.downloads ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-0.5">
                      <Download size={9} aria-hidden />
                      {l.downloads}
                    </span>
                  )}
                  <Star size={9} className="text-lime" aria-hidden />
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Pad>
  );
}

function LinktreePreview({ block }: { block: StorefrontBlock }) {
  const { profile } = useAuth();
  const links = Object.entries((profile?.links as Record<string, string>) ?? {}).filter(([, v]) => v);
  return (
    <Pad narrow>
      {block.heading && <PreviewHeading text={block.heading} center />}
      {links.length === 0 ? (
        <div className="grid min-h-16 place-items-center rounded-2xl border border-dashed border-line-strong text-[0.8rem] text-ink-faint">
          Your profile links become buttons here
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {links.slice(0, 5).map(([k]) => (
            <span
              key={k}
              className="flex items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 text-[0.82rem] font-semibold capitalize text-ink"
            >
              <Link2 size={13} className="text-grove-300" aria-hidden />
              {k}
            </span>
          ))}
        </div>
      )}
    </Pad>
  );
}

function Pad({ children, narrow = false }: { children: React.ReactNode; narrow?: boolean }) {
  return (
    <div className="px-5 py-6">
      <div className={narrow ? "mx-auto max-w-md" : undefined}>{children}</div>
    </div>
  );
}

function PreviewHeading({ text, center = false }: { text: string; center?: boolean }) {
  return (
    <p className={cn("mb-3 font-display text-[1.05rem] font-bold text-ink", center && "text-center")}>
      {text}
    </p>
  );
}
