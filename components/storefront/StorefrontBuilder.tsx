"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { doc, updateDoc } from "firebase/firestore";
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import {
  Plus, GripVertical, ChevronUp, ChevronDown, Trash2, Loader2, Check,
  ExternalLink, Home, FileText, Settings2, Sparkles, Code2, ShoppingBag,
} from "lucide-react";
import { db } from "@/lib/firebase/client";
import { getStripeJs } from "@/lib/stripe/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { subscriptionTier } from "@/lib/data/types";
import {
  BLOCK_META, PAGE_SLUG_REGEX, RESERVED_PAGE_SLUGS, defaultBlock, defaultPages,
  pageAllowance, type StorefrontBlock, type StorefrontBlockType,
  type StorefrontPage,
} from "@/lib/storefront/blocks";
import { Button } from "@/components/ui/Button";
import { authFieldClass } from "@/components/auth/AuthShell";
import { cn } from "@/lib/utils/cn";

const BASIC_BLOCKS: StorefrontBlockType[] = [
  "hero", "listings", "linktree", "text", "image", "updates", "cta",
];

/**
 * The storefront builder: the creator's whole mini-website in one editor.
 * Left rail = pages (plan-capped, extras purchasable). Main = the selected
 * page's blocks: add from the palette, drag or nudge to reorder, expand to
 * edit. Basic mode is building blocks; Advanced mode unlocks raw-HTML blocks.
 * Saving writes `users.storefront.pages` — the public site renders exactly
 * what's here (capped server-side by the plan allowance).
 */
export function StorefrontBuilder() {
  const { user, profile, loading } = useAuth();
  const [pages, setPages] = useState<StorefrontPage[] | null>(null);
  const [selected, setSelected] = useState(0);
  const [advanced, setAdvanced] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buying, setBuying] = useState(false);

  const tier = subscriptionTier(profile ?? {});
  const extra = typeof profile?.storefrontExtraPages === "number" ? profile.storefrontExtraPages : 0;
  const allowance = pageAllowance(tier, extra);
  const isPaid = tier !== "free";
  const showWatermark = profile?.storefront?.showWatermark === true;

  // Initialise from the saved site, or seed a starter site once the profile loads.
  useEffect(() => {
    if (pages !== null || loading || !profile) return;
    const saved = profile.storefront?.pages;
    if (Array.isArray(saved) && saved.length > 0) {
      setPages(saved.map((p) => ({ ...p, blocks: p.blocks?.map((b) => ({ ...b })) ?? [] })));
    } else {
      const starter = defaultPages();
      const about = typeof profile.extendedBio === "string" ? profile.extendedBio : "";
      for (const p of starter) {
        for (const b of p.blocks) {
          if (b.type === "text" && about) b.body = about;
        }
      }
      setPages(starter);
    }
  }, [pages, loading, profile]);

  const page = pages?.[selected];

  const mutate = useCallback((fn: (draft: StorefrontPage[]) => void) => {
    setPages((prev) => {
      if (!prev) return prev;
      const next = prev.map((p) => ({ ...p, blocks: p.blocks.map((b) => ({ ...b })) }));
      fn(next);
      return next;
    });
    setDirty(true);
    setSavedAt(null);
  }, []);

  const slugTaken = useCallback(
    (slug: string, exceptIndex: number) =>
      pages?.some((p, i) => i !== exceptIndex && p.slug === slug) ?? false,
    [pages],
  );

  async function save() {
    if (!user || !pages) return;
    setSaving(true);
    setError(null);
    try {
      // Strip empty-invalid pages client-side too (the renderer re-validates).
      const clean = pages.map((p, i) => ({
        slug: i === 0 ? "" : p.slug,
        title: p.title.trim() || "Untitled",
        seo: p.seo?.trim() ?? "",
        blocks: p.blocks,
      }));
      await updateDoc(doc(db(), "users", user.uid), {
        "storefront.pages": clean,
        "storefront.showWatermark": showWatermarkDraft,
      });
      setDirty(false);
      setSavedAt(Date.now());
    } catch {
      setError("Couldn't save. Check your connection and try again.");
    }
    setSaving(false);
  }

  const [showWatermarkDraft, setShowWatermarkDraft] = useState(showWatermark);
  useEffect(() => setShowWatermarkDraft(showWatermark), [showWatermark]);

  const fetchClientSecret = useCallback(async () => {
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "storefront_page" }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data.clientSecret as string;
  }, []);

  if (loading || !profile || !pages) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 size={22} className="animate-spin text-ink-muted" aria-hidden />
      </div>
    );
  }

  const overCap = pages.length > allowance;

  return (
    <div>
      {/* ── Toolbar ── */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
            Storefront builder
          </h1>
          <p className="mt-1 text-[0.9rem] text-ink-muted">
            Your storefront is your website. Build it page by page — buyers see exactly what you
            ship here.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-line bg-surface p-1" role="radiogroup" aria-label="Builder mode">
          {(["basic", "advanced"] as const).map((m) => {
            const active = (m === "advanced") === advanced;
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setAdvanced(m === "advanced")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.82rem] font-medium transition-colors duration-200 ease-brand",
                  active ? "bg-surface-hover text-ink" : "text-ink-muted hover:text-ink",
                )}
              >
                {m === "basic" ? <Sparkles size={13} aria-hidden /> : <Code2 size={13} aria-hidden />}
                {m === "basic" ? "Basic" : "Advanced"}
              </button>
            );
          })}
        </div>

        {profile.username && (
          <Button
            href={`/@${profile.username}`}
            variant="outline"
            size="sm"
            className="rounded-full"
          >
            <ExternalLink size={14} aria-hidden />
            View site
          </Button>
        )}
        <Button size="sm" className="rounded-full" onClick={save} disabled={saving || !dirty}>
          {saving ? (
            <Loader2 size={14} className="animate-spin" aria-hidden />
          ) : savedAt ? (
            <>
              <Check size={14} aria-hidden />
              Saved
            </>
          ) : (
            "Save & publish"
          )}
        </Button>
      </div>

      {error && <p className="mb-4 text-[0.85rem] text-danger">{error}</p>}
      {overCap && (
        <p className="mb-4 rounded-xl border border-amber-700/50 bg-amber-950/30 px-4 py-3 text-[0.85rem] text-amber-200">
          You have {pages.length} pages but your plan renders {allowance}. Pages beyond the limit
          stay saved here but won&apos;t show publicly — remove some, upgrade, or buy an extra page.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        {/* ── Pages rail ── */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-line bg-surface p-3">
            <p className="mb-2 px-1 text-[0.78rem] font-semibold text-ink">Pages</p>
            <ul className="flex flex-col gap-1">
              {pages.map((p, i) => {
                const active = i === selected;
                const beyondCap = i >= allowance;
                return (
                  <li key={i} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setSelected(i)}
                      className={cn(
                        "flex min-w-0 flex-1 items-center gap-2 rounded-xl px-3 py-2 text-left text-[0.88rem] transition-colors duration-200 ease-brand",
                        active
                          ? "bg-grove-800/40 font-semibold text-ink"
                          : "text-ink-muted hover:bg-surface-hover hover:text-ink",
                        beyondCap && "opacity-50",
                      )}
                    >
                      {i === 0 ? (
                        <Home size={14} className={active ? "text-lime" : "text-grove-300"} aria-hidden />
                      ) : (
                        <FileText size={14} className={active ? "text-lime" : "text-grove-300"} aria-hidden />
                      )}
                      <span className="truncate">{p.title || "Untitled"}</span>
                      {beyondCap && (
                        <span className="ml-auto shrink-0 font-mono text-[0.58rem] uppercase text-amber-300">
                          hidden
                        </span>
                      )}
                    </button>
                    {i > 0 && (
                      <button
                        type="button"
                        aria-label={`Delete page ${p.title}`}
                        onClick={() => {
                          mutate((d) => {
                            d.splice(i, 1);
                          });
                          setSelected((s) => Math.max(0, s >= i ? s - 1 : s));
                        }}
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-faint transition-colors hover:text-danger"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              disabled={pages.length >= allowance}
              onClick={() => {
                mutate((d) => {
                  let n = d.length;
                  let slug = `page-${n}`;
                  while (d.some((p) => p.slug === slug)) slug = `page-${++n}`;
                  d.push({ slug, title: "New page", seo: "", blocks: [defaultBlock("text")] });
                });
                setSelected(pages.length);
              }}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong px-3 py-2 text-[0.82rem] font-medium text-ink-muted transition-colors hover:border-grove-500 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={14} aria-hidden />
              Add page
            </button>

            <p className="mt-3 px-1 text-[0.74rem] text-ink-faint">
              {Math.min(pages.length, allowance)} of {allowance} pages used ·{" "}
              {tier === "free" ? "Free plan" : tier === "pro" ? "Pro" : "Pro Max"}
              {extra > 0 && ` +${extra} purchased`}
            </p>
          </div>

          {/* Buy an extra page */}
          <div className="rounded-2xl border border-line bg-surface p-4">
            {!buying ? (
              <>
                <p className="text-[0.85rem] font-semibold text-ink">Need another page?</p>
                <p className="mt-1 text-[0.76rem] leading-relaxed text-ink-muted">
                  Add one more page to your site for a one-time $5 — yours forever, on any plan.
                </p>
                <Button size="sm" variant="outline" className="mt-3 w-full rounded-full" onClick={() => setBuying(true)}>
                  <ShoppingBag size={13} aria-hidden />
                  Buy extra page · $5
                </Button>
              </>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={() => setBuying(false)}
                  className="mb-3 text-[0.78rem] font-medium text-ink-muted transition-colors hover:text-ink"
                >
                  ← Cancel
                </button>
                <div className="overflow-hidden rounded-xl border border-line bg-white">
                  <EmbeddedCheckoutProvider stripe={getStripeJs()} options={{ fetchClientSecret }}>
                    <EmbeddedCheckout />
                  </EmbeddedCheckoutProvider>
                </div>
              </div>
            )}
          </div>

          {/* Watermark */}
          <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-[0.85rem] font-semibold text-ink">&quot;Powered by MC Dev&quot; mark</p>
            {isPaid ? (
              <label className="mt-2 flex items-center gap-2.5 text-[0.82rem] text-ink-muted">
                <input
                  type="checkbox"
                  checked={showWatermarkDraft}
                  onChange={(e) => {
                    setShowWatermarkDraft(e.target.checked);
                    setDirty(true);
                    setSavedAt(null);
                  }}
                  className="h-4 w-4 accent-grove-500"
                />
                Show it on my storefront
              </label>
            ) : (
              <p className="mt-1 text-[0.76rem] leading-relaxed text-ink-muted">
                Included on the free plan.{" "}
                <Link href="/pricing" className="font-medium text-grove-300 hover:text-lime">
                  Upgrade
                </Link>{" "}
                to remove it.
              </p>
            )}
          </div>
        </aside>

        {/* ── Page editor ── */}
        {page && (
          <div className="min-w-0">
            {/* Page settings */}
            <details className="group mb-4 rounded-2xl border border-line bg-surface" open={selected !== 0}>
              <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-[0.88rem] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                <Settings2 size={15} className="text-grove-300" aria-hidden />
                Page settings — {page.title || "Untitled"}
                <ChevronDown size={15} className="ml-auto text-ink-faint transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="grid grid-cols-1 gap-4 border-t border-line p-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[0.8rem] font-medium text-ink-muted">Page title</span>
                  <input
                    value={page.title}
                    onChange={(e) => mutate((d) => void (d[selected].title = e.target.value))}
                    className={authFieldClass}
                    placeholder="About"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[0.8rem] font-medium text-ink-muted">URL</span>
                  {selected === 0 ? (
                    <span className={cn(authFieldClass, "cursor-not-allowed opacity-60")}>
                      /@{profile.username || "you"} <span className="text-ink-faint">(home)</span>
                    </span>
                  ) : (
                    <div className="relative">
                      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[0.85rem] text-ink-faint">
                        /@{profile.username || "you"}/
                      </span>
                      <input
                        value={page.slug}
                        onChange={(e) => {
                          const slug = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
                          mutate((d) => void (d[selected].slug = slug));
                        }}
                        className={cn(authFieldClass, "pl-[7.5rem]")}
                        placeholder="about"
                      />
                    </div>
                  )}
                  {selected !== 0 &&
                    page.slug &&
                    (!PAGE_SLUG_REGEX.test(page.slug) ||
                      RESERVED_PAGE_SLUGS.has(page.slug) ||
                      slugTaken(page.slug, selected)) && (
                      <span className="text-[0.74rem] text-danger">
                        {slugTaken(page.slug, selected)
                          ? "Another page already uses this URL."
                          : "Lowercase letters, numbers, and dashes — a few words at most."}
                      </span>
                    )}
                </label>
                <label className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="text-[0.8rem] font-medium text-ink-muted">
                    Search description <span className="text-ink-faint">(SEO)</span>
                  </span>
                  <input
                    value={page.seo ?? ""}
                    onChange={(e) => mutate((d) => void (d[selected].seo = e.target.value))}
                    maxLength={160}
                    className={authFieldClass}
                    placeholder="What search engines show for this page — one crisp sentence."
                  />
                </label>
              </div>
            </details>

            {/* Blocks */}
            <BlockList
              blocks={page.blocks}
              advanced={advanced}
              onChange={(blocks) => mutate((d) => void (d[selected].blocks = blocks))}
            />

            {/* Palette */}
            <div className="mt-5">
              <p className="mb-2.5 text-[0.82rem] font-semibold text-ink">Add a block</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {(advanced ? [...BASIC_BLOCKS, "html" as const] : BASIC_BLOCKS).map((t) => {
                  const meta = BLOCK_META[t];
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => mutate((d) => void d[selected].blocks.push(defaultBlock(t)))}
                      className="flex flex-col gap-1 rounded-xl border border-dashed border-line-strong p-3 text-left transition-colors hover:border-grove-500 hover:bg-grove-800/10"
                    >
                      <span className="flex items-center gap-1.5 text-[0.84rem] font-semibold text-ink">
                        <Plus size={13} className="text-grove-300" aria-hidden />
                        {meta.label}
                        {meta.advanced && (
                          <span className="rounded-full border border-grove-700/60 bg-grove-800/40 px-1.5 font-mono text-[0.56rem] uppercase tracking-[0.08em] text-grove-200">
                            Adv
                          </span>
                        )}
                      </span>
                      <span className="text-[0.72rem] leading-snug text-ink-faint">{meta.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ────────────────────────── Block list ────────────────────────── */

function BlockList({
  blocks,
  advanced,
  onChange,
}: {
  blocks: StorefrontBlock[];
  advanced: boolean;
  onChange: (next: StorefrontBlock[]) => void;
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  function move(from: number, to: number) {
    if (to < 0 || to >= blocks.length || from === to) return;
    const next = [...blocks];
    const [b] = next.splice(from, 1);
    next.splice(to, 0, b);
    onChange(next);
  }

  function patch(id: string, partial: Partial<StorefrontBlock>) {
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...partial } : b)));
  }

  if (blocks.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-line px-6 py-10 text-center text-[0.85rem] text-ink-faint">
        This page is empty — add a block below to start building it.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {blocks.map((b, i) => {
        const meta = BLOCK_META[b.type];
        const open = openId === b.id;
        const isDragging = dragId === b.id;
        const isOver = overId === b.id && dragId !== null && dragId !== b.id;
        return (
          <li
            key={b.id}
            draggable={!open}
            onDragStart={() => setDragId(b.id)}
            onDragEnter={() => setOverId(b.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragId) {
                const from = blocks.findIndex((x) => x.id === dragId);
                move(from, i);
              }
              setDragId(null);
              setOverId(null);
            }}
            onDragEnd={() => {
              setDragId(null);
              setOverId(null);
            }}
            className={cn(
              "rounded-2xl border bg-surface transition-colors",
              isOver ? "border-grove-500" : "border-line",
              isDragging && "opacity-50",
            )}
          >
            <div className="flex items-center gap-2.5 px-3 py-2.5">
              <span className="cursor-grab touch-none text-ink-faint hover:text-ink-muted active:cursor-grabbing" aria-hidden title="Drag to reorder">
                <GripVertical size={16} />
              </span>
              <button
                type="button"
                onClick={() => setOpenId(open ? null : b.id)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                aria-expanded={open}
              >
                <span className="truncate text-[0.88rem] font-semibold text-ink">
                  {b.heading || meta.label}
                </span>
                <span className="hidden shrink-0 font-mono text-[0.62rem] uppercase tracking-[0.08em] text-ink-faint sm:inline">
                  {meta.label}
                </span>
              </button>
              <div className="flex items-center gap-0.5">
                <RowButton label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}>
                  <ChevronUp size={15} />
                </RowButton>
                <RowButton label="Move down" disabled={i === blocks.length - 1} onClick={() => move(i, i + 1)}>
                  <ChevronDown size={15} />
                </RowButton>
                <RowButton label={open ? "Close settings" : "Edit block"} onClick={() => setOpenId(open ? null : b.id)} active={open}>
                  <Settings2 size={15} />
                </RowButton>
                <RowButton label="Delete block" onClick={() => onChange(blocks.filter((x) => x.id !== b.id))} danger>
                  <Trash2 size={15} />
                </RowButton>
              </div>
            </div>

            {open && (
              <div className="border-t border-line p-4">
                <BlockSettings block={b} advanced={advanced} onPatch={(p) => patch(b.id, p)} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function RowButton({
  label, onClick, disabled, active, danger, children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "grid h-8 w-8 place-items-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-30",
        danger
          ? "text-ink-faint hover:text-danger"
          : active
            ? "text-grove-300 hover:text-lime"
            : "text-ink-muted hover:bg-line-strong/40 hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

/* ────────────────────────── Per-type settings ────────────────────────── */

function BlockSettings({
  block,
  advanced,
  onPatch,
}: {
  block: StorefrontBlock;
  advanced: boolean;
  onPatch: (partial: Partial<StorefrontBlock>) => void;
}) {
  const field = (label: string, node: React.ReactNode, span2 = false) => (
    <label className={cn("flex flex-col gap-1.5", span2 && "sm:col-span-2")}>
      <span className="text-[0.8rem] font-medium text-ink-muted">{label}</span>
      {node}
    </label>
  );

  switch (block.type) {
    case "hero":
      return (
        <p className="text-[0.82rem] leading-relaxed text-ink-muted">
          Shows your banner, avatar, name, tier badge, headline, and the follow/message buttons.
          Edit those in{" "}
          <Link href="/account/settings" className="font-medium text-grove-300 hover:text-lime">
            profile settings
          </Link>
          .
        </p>
      );

    case "listings":
      return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field("Heading", (
            <input value={block.heading ?? ""} onChange={(e) => onPatch({ heading: e.target.value })} className={authFieldClass} placeholder="My work" />
          ))}
          {field("Layout", (
            <select value={block.mode ?? "grid"} onChange={(e) => onPatch({ mode: e.target.value })} className={authFieldClass}>
              <option value="grid" className="bg-surface-raised">Grid</option>
              <option value="carousel" className="bg-surface-raised">Carousel</option>
            </select>
          ))}
          {field("Max items", (
            <input type="number" min={1} max={48} value={block.limit ?? 12} onChange={(e) => onPatch({ limit: Number(e.target.value) || 12 })} className={authFieldClass} />
          ))}
        </div>
      );

    case "linktree":
      return (
        <div className="grid grid-cols-1 gap-4">
          {field("Heading (optional)", (
            <input value={block.heading ?? ""} onChange={(e) => onPatch({ heading: e.target.value })} className={authFieldClass} placeholder="Find me" />
          ))}
          <p className="text-[0.76rem] text-ink-faint">
            Buttons come from the links on your{" "}
            <Link href="/account/settings" className="font-medium text-grove-300 hover:text-lime">
              profile
            </Link>
            .
          </p>
        </div>
      );

    case "text":
      return (
        <div className="grid grid-cols-1 gap-4">
          {field("Heading", (
            <input value={block.heading ?? ""} onChange={(e) => onPatch({ heading: e.target.value })} className={authFieldClass} placeholder="About" />
          ))}
          {field("Text", (
            <textarea rows={6} value={block.body ?? ""} onChange={(e) => onPatch({ body: e.target.value })} className={`${authFieldClass} resize-y`} placeholder="Write it like your own website — because it is." />
          ))}
        </div>
      );

    case "image":
      return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field("Image URL", (
            <input value={block.url ?? ""} onChange={(e) => onPatch({ url: e.target.value })} className={authFieldClass} placeholder="https://…" />
          ), true)}
          {field("Alt text", (
            <input value={block.alt ?? ""} onChange={(e) => onPatch({ alt: e.target.value })} className={authFieldClass} placeholder="What's in the image" />
          ))}
          {field("Caption (optional)", (
            <input value={block.heading ?? ""} onChange={(e) => onPatch({ heading: e.target.value })} className={authFieldClass} />
          ))}
        </div>
      );

    case "updates":
      return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field("Heading", (
            <input value={block.heading ?? ""} onChange={(e) => onPatch({ heading: e.target.value })} className={authFieldClass} placeholder="Updates" />
          ))}
          {field("Max posts", (
            <input type="number" min={1} max={20} value={block.limit ?? 5} onChange={(e) => onPatch({ limit: Number(e.target.value) || 5 })} className={authFieldClass} />
          ))}
        </div>
      );

    case "cta":
      return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {field("Heading", (
            <input value={block.heading ?? ""} onChange={(e) => onPatch({ heading: e.target.value })} className={authFieldClass} placeholder="Work with me" />
          ))}
          {field("Button label", (
            <input value={block.label ?? ""} onChange={(e) => onPatch({ label: e.target.value })} className={authFieldClass} placeholder="Get in touch" />
          ))}
          {field("Button link", (
            <input value={block.url ?? ""} onChange={(e) => onPatch({ url: e.target.value })} className={authFieldClass} placeholder="https://discord.gg/… or /jobs" />
          ), true)}
          {field("Supporting line (optional)", (
            <input value={block.body ?? ""} onChange={(e) => onPatch({ body: e.target.value })} className={authFieldClass} />
          ), true)}
        </div>
      );

    case "html":
      return (
        <div className="grid grid-cols-1 gap-3">
          {!advanced && (
            <p className="text-[0.78rem] text-amber-300">
              This is an Advanced block — switch to Advanced mode to keep editing it.
            </p>
          )}
          {field("HTML", (
            <textarea
              rows={10}
              value={block.html ?? ""}
              onChange={(e) => onPatch({ html: e.target.value })}
              spellCheck={false}
              className={`${authFieldClass} resize-y font-mono text-[0.82rem]`}
              placeholder={'<div style="text-align:center">\n  <h2>Anything you want</h2>\n</div>'}
            />
          ))}
          <p className="text-[0.74rem] leading-relaxed text-ink-faint">
            Sanitized on render: structure, text, images, tables, and inline styles work; scripts,
            embeds, and forms are stripped.
          </p>
        </div>
      );

    default:
      return null;
  }
}

