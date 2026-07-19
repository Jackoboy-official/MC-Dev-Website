"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { deleteField, doc, updateDoc } from "firebase/firestore";
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import {
  Plus, Loader2, Check, ExternalLink, Home, FileText, Settings2, Sparkles,
  Code2, ShoppingBag, Trash2, ChevronDown, CalendarClock, Rocket, ArrowLeft,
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
import { BuilderCanvas } from "./BuilderCanvas";
import { cn } from "@/lib/utils/cn";

const BASIC_BLOCKS: StorefrontBlockType[] = [
  "hero", "listings", "linktree", "text", "image", "updates", "cta",
];

const DEFAULT_ACCENT = "#1A8049";

type SaveState = "idle" | "saving" | "draft-saved" | "published" | "scheduled";

/**
 * The storefront builder — see the site while you build it. Left: pages.
 * Center: a live canvas of the actual page (click a block to edit it).
 * Right: the selected block's settings, or page settings + block palette.
 * Work is saved as a DRAFT; "Publish" pushes it live now or on a schedule.
 */
export function StorefrontBuilder() {
  const { user, profile, loading } = useAuth();
  const [pages, setPages] = useState<StorefrontPage[] | null>(null);
  const [selected, setSelected] = useState(0);
  const [selectedBlock, setSelectedBlock] = useState<string | null>(null);
  const [advanced, setAdvanced] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [buying, setBuying] = useState(false);
  const [publishMenu, setPublishMenu] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [scheduleValue, setScheduleValue] = useState("");
  const [publishAt, setPublishAt] = useState<number | null>(null);
  const [showWatermarkDraft, setShowWatermarkDraft] = useState(false);

  const tier = subscriptionTier(profile ?? {});
  const extra = typeof profile?.storefrontExtraPages === "number" ? profile.storefrontExtraPages : 0;
  const allowance = pageAllowance(tier, extra);
  const isPaid = tier !== "free";
  const accent = profile?.storefront?.accent || DEFAULT_ACCENT;

  // Initialise from the saved draft (falling back to the live site, then a starter).
  useEffect(() => {
    if (pages !== null || loading || !profile) return;
    const sf = profile.storefront;
    const source = sf?.draft?.pages ?? sf?.pages;
    if (Array.isArray(source) && source.length > 0) {
      setPages(source.map((p) => ({ ...p, blocks: p.blocks?.map((b) => ({ ...b })) ?? [] })));
      setPublishAt(typeof sf?.draft?.publishAt === "number" ? sf.draft.publishAt : null);
    } else {
      const starter = defaultPages();
      const about = typeof profile.extendedBio === "string" ? profile.extendedBio : "";
      for (const p of starter) {
        for (const b of p.blocks) if (b.type === "text" && about) b.body = about;
      }
      setPages(starter);
    }
    setShowWatermarkDraft(sf?.showWatermark === true);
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
    setSaveState("idle");
  }, []);

  const cleanPages = useCallback(
    () =>
      (pages ?? []).map((p, i) => ({
        slug: i === 0 ? "" : p.slug,
        title: p.title.trim() || "Untitled",
        seo: p.seo?.trim() ?? "",
        blocks: p.blocks,
      })),
    [pages],
  );

  async function saveDraft(at: number | null) {
    if (!user || !pages) return;
    setSaveState("saving");
    setError(null);
    try {
      await updateDoc(doc(db(), "users", user.uid), {
        "storefront.draft": { pages: cleanPages(), publishAt: at, updatedAt: Date.now() },
        "storefront.showWatermark": showWatermarkDraft,
      });
      setPublishAt(at);
      setDirty(false);
      setSaveState(at ? "scheduled" : "draft-saved");
    } catch {
      setError("Couldn't save. Check your connection and try again.");
      setSaveState("idle");
    }
  }

  async function publishNow() {
    if (!user || !pages) return;
    setSaveState("saving");
    setError(null);
    try {
      await updateDoc(doc(db(), "users", user.uid), {
        "storefront.pages": cleanPages(),
        "storefront.draft": deleteField(),
        "storefront.showWatermark": showWatermarkDraft,
      });
      setPublishAt(null);
      setDirty(false);
      setSaveState("published");
    } catch {
      setError("Couldn't publish. Check your connection and try again.");
      setSaveState("idle");
    }
  }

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
  const activeBlock = page?.blocks.find((b) => b.id === selectedBlock) ?? null;

  const statusLine =
    saveState === "published"
      ? "Published — your site is live"
      : saveState === "scheduled" && publishAt
        ? `Scheduled for ${new Date(publishAt).toLocaleString("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`
        : saveState === "draft-saved"
          ? "Draft saved — not live yet"
          : publishAt
            ? `Draft scheduled for ${new Date(publishAt).toLocaleString("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`
            : dirty
              ? "Unsaved changes"
              : " ";

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-bg">
      {/* ── Top bar ── */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-surface/60 px-4 py-2.5 backdrop-blur-sm md:px-5">
        <Link
          href="/studio"
          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-[0.82rem] font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft size={15} aria-hidden />
          Studio
        </Link>
        <div className="mr-auto flex min-w-0 items-baseline gap-3">
          <h1 className="shrink-0 font-display text-[1.05rem] font-extrabold tracking-[-0.01em] text-ink">
            Storefront builder
          </h1>
          <p className="hidden truncate text-[0.76rem] text-ink-faint sm:block" aria-live="polite">
            {statusLine}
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
          <Button href={`/@${profile.username}`} variant="outline" size="sm" className="rounded-full">
            <ExternalLink size={14} aria-hidden />
            View live site
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => saveDraft(publishAt)}
          disabled={saveState === "saving" || !dirty}
        >
          {saveState === "saving" ? (
            <Loader2 size={14} className="animate-spin" aria-hidden />
          ) : saveState === "draft-saved" ? (
            <>
              <Check size={14} aria-hidden />
              Draft saved
            </>
          ) : (
            "Save draft"
          )}
        </Button>

        {/* Publish split control */}
        <div className="relative">
          <Button
            size="sm"
            className="rounded-full"
            onClick={() => setPublishMenu((o) => !o)}
            disabled={saveState === "saving"}
            aria-expanded={publishMenu}
            aria-haspopup="menu"
          >
            <Rocket size={14} aria-hidden />
            Publish
            <ChevronDown size={13} aria-hidden className={cn("transition-transform", publishMenu && "rotate-180")} />
          </Button>
          {publishMenu && (
            <div
              role="menu"
              className="absolute right-0 top-full z-20 mt-2 w-72 rounded-2xl border border-line bg-surface-raised p-2 shadow-xl shadow-black/40"
            >
              {!scheduling ? (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setPublishMenu(false);
                      publishNow();
                    }}
                    className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-hover"
                  >
                    <Rocket size={15} className="mt-0.5 text-lime" aria-hidden />
                    <span>
                      <span className="block text-[0.86rem] font-semibold text-ink">Publish now</span>
                      <span className="block text-[0.74rem] text-ink-muted">Your changes go live immediately.</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setScheduling(true)}
                    className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-hover"
                  >
                    <CalendarClock size={15} className="mt-0.5 text-grove-300" aria-hidden />
                    <span>
                      <span className="block text-[0.86rem] font-semibold text-ink">Schedule…</span>
                      <span className="block text-[0.74rem] text-ink-muted">Pick a date & time to go live.</span>
                    </span>
                  </button>
                </>
              ) : (
                <div className="p-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[0.78rem] font-medium text-ink-muted">Go live at</span>
                    <input
                      type="datetime-local"
                      value={scheduleValue}
                      onChange={(e) => setScheduleValue(e.target.value)}
                      className={authFieldClass}
                    />
                  </label>
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      className="rounded-full"
                      onClick={() => {
                        const ts = new Date(scheduleValue).getTime();
                        if (!scheduleValue || Number.isNaN(ts) || ts <= Date.now()) {
                          setError("Pick a future date and time.");
                          return;
                        }
                        setPublishMenu(false);
                        setScheduling(false);
                        setError(null);
                        saveDraft(ts);
                      }}
                    >
                      Schedule
                    </Button>
                    <button
                      type="button"
                      onClick={() => setScheduling(false)}
                      className="rounded-full px-3 text-[0.8rem] font-medium text-ink-muted hover:text-ink"
                    >
                      Back
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Editor body: pages rail · canvas stage · inspector ── */}
      <div className="flex flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        {/* ── Pages rail ── */}
        <aside className="flex shrink-0 flex-col gap-4 border-b border-line p-4 lg:w-[16.5rem] lg:overflow-y-auto lg:border-b-0 lg:border-r">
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
                      onClick={() => {
                        setSelected(i);
                        setSelectedBlock(null);
                      }}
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
                          setSelectedBlock(null);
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
                setSelectedBlock(null);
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
                  One more page for a one-time $5 — yours forever, on any plan.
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
                    setSaveState("idle");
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

        {/* ── Canvas stage ── */}
        {page && (
          <div className="min-w-0 flex-1 bg-black/25 lg:overflow-y-auto">
            <div className="px-4 py-6 md:px-8 md:py-8">
              {error && <p className="mx-auto mb-4 max-w-4xl text-[0.85rem] text-danger">{error}</p>}
              {overCap && (
                <p className="mx-auto mb-4 max-w-4xl rounded-xl border border-amber-700/50 bg-amber-950/30 px-4 py-3 text-[0.85rem] text-amber-200">
                  You have {pages.length} pages but your plan renders {allowance}. Pages beyond the
                  limit stay saved but won&apos;t show publicly — remove some, upgrade, or buy an
                  extra page.
                </p>
              )}
              <div className="mx-auto max-w-4xl">
                <BuilderCanvas
              page={page}
              pages={pages.slice(0, allowance)}
              accent={accent}
              selectedId={selectedBlock}
              onSelect={(id) => setSelectedBlock(id)}
              onMove={(id, dir) =>
                mutate((d) => {
                  const blocks = d[selected].blocks;
                  const from = blocks.findIndex((b) => b.id === id);
                  const to = from + dir;
                  if (from === -1 || to < 0 || to >= blocks.length) return;
                  const [b] = blocks.splice(from, 1);
                  blocks.splice(to, 0, b);
                })
              }
              onDelete={(id) => {
                mutate((d) => {
                  d[selected].blocks = d[selected].blocks.filter((b) => b.id !== id);
                });
                setSelectedBlock((s) => (s === id ? null : s));
              }}
                />
              </div>
            </div>
          </div>
        )}

        {/* ── Inspector ── */}
        {page && (
          <aside className="shrink-0 border-t border-line p-4 lg:w-[20rem] lg:overflow-y-auto lg:border-t-0 lg:border-l">
            {activeBlock ? (
              <div className="rounded-2xl border border-line bg-surface p-4">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-[0.9rem] font-semibold text-ink">
                    <Settings2 size={15} className="text-grove-300" aria-hidden />
                    {BLOCK_META[activeBlock.type].label}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedBlock(null)}
                    className="text-[0.78rem] font-medium text-ink-muted transition-colors hover:text-ink"
                  >
                    Done
                  </button>
                </div>
                <BlockSettings
                  block={activeBlock}
                  advanced={advanced}
                  onPatch={(partial) =>
                    mutate((d) => {
                      d[selected].blocks = d[selected].blocks.map((b) =>
                        b.id === activeBlock.id ? { ...b, ...partial } : b,
                      );
                    })
                  }
                />
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {/* Page settings */}
                <div className="rounded-2xl border border-line bg-surface p-4">
                  <p className="mb-3 flex items-center gap-2 text-[0.9rem] font-semibold text-ink">
                    <Settings2 size={15} className="text-grove-300" aria-hidden />
                    Page — {page.title || "Untitled"}
                  </p>
                  <div className="flex flex-col gap-3.5">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-[0.78rem] font-medium text-ink-muted">Title</span>
                      <input
                        value={page.title}
                        onChange={(e) => mutate((d) => void (d[selected].title = e.target.value))}
                        className={authFieldClass}
                        placeholder="About"
                      />
                    </label>
                    {selected !== 0 && (
                      <label className="flex flex-col gap-1.5">
                        <span className="text-[0.78rem] font-medium text-ink-muted">URL slug</span>
                        <input
                          value={page.slug}
                          onChange={(e) => {
                            const slug = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
                            mutate((d) => void (d[selected].slug = slug));
                          }}
                          className={authFieldClass}
                          placeholder="about"
                        />
                        {page.slug &&
                          (!PAGE_SLUG_REGEX.test(page.slug) ||
                            RESERVED_PAGE_SLUGS.has(page.slug) ||
                            pages.some((p, i) => i !== selected && p.slug === page.slug)) && (
                            <span className="text-[0.72rem] text-danger">
                              {pages.some((p, i) => i !== selected && p.slug === page.slug)
                                ? "Another page already uses this URL."
                                : "Lowercase letters, numbers, and dashes only."}
                            </span>
                          )}
                      </label>
                    )}
                    <label className="flex flex-col gap-1.5">
                      <span className="text-[0.78rem] font-medium text-ink-muted">
                        Search description <span className="text-ink-faint">(SEO)</span>
                      </span>
                      <input
                        value={page.seo ?? ""}
                        onChange={(e) => mutate((d) => void (d[selected].seo = e.target.value))}
                        maxLength={160}
                        className={authFieldClass}
                        placeholder="One crisp sentence for search engines."
                      />
                    </label>
                  </div>
                </div>

                {/* Palette */}
                <div className="rounded-2xl border border-line bg-surface p-4">
                  <p className="mb-2.5 text-[0.9rem] font-semibold text-ink">Add a block</p>
                  <div className="flex flex-col gap-2">
                    {(advanced ? [...BASIC_BLOCKS, "html" as const] : BASIC_BLOCKS).map((t) => {
                      const meta = BLOCK_META[t];
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            const nb = defaultBlock(t);
                            mutate((d) => void d[selected].blocks.push(nb));
                            setSelectedBlock(nb.id);
                          }}
                          className="flex flex-col gap-0.5 rounded-xl border border-dashed border-line-strong p-3 text-left transition-colors hover:border-grove-500 hover:bg-grove-800/10"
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
                  <p className="mt-3 text-[0.72rem] leading-relaxed text-ink-faint">
                    Click any block in the preview to edit it.
                  </p>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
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
  const field = (label: string, node: React.ReactNode) => (
    <label className="flex flex-col gap-1.5">
      <span className="text-[0.78rem] font-medium text-ink-muted">{label}</span>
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
        <div className="flex flex-col gap-3.5">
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
        <div className="flex flex-col gap-3.5">
          {field("Heading (optional)", (
            <input value={block.heading ?? ""} onChange={(e) => onPatch({ heading: e.target.value })} className={authFieldClass} placeholder="Find me" />
          ))}
          <p className="text-[0.74rem] text-ink-faint">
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
        <div className="flex flex-col gap-3.5">
          {field("Heading", (
            <input value={block.heading ?? ""} onChange={(e) => onPatch({ heading: e.target.value })} className={authFieldClass} placeholder="About" />
          ))}
          {field("Text", (
            <textarea rows={8} value={block.body ?? ""} onChange={(e) => onPatch({ body: e.target.value })} className={`${authFieldClass} resize-y`} placeholder="Write it like your own website — because it is." />
          ))}
        </div>
      );

    case "image":
      return (
        <div className="flex flex-col gap-3.5">
          {field("Image URL", (
            <input value={block.url ?? ""} onChange={(e) => onPatch({ url: e.target.value })} className={authFieldClass} placeholder="https://…" />
          ))}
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
        <div className="flex flex-col gap-3.5">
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
        <div className="flex flex-col gap-3.5">
          {field("Heading", (
            <input value={block.heading ?? ""} onChange={(e) => onPatch({ heading: e.target.value })} className={authFieldClass} placeholder="Work with me" />
          ))}
          {field("Button label", (
            <input value={block.label ?? ""} onChange={(e) => onPatch({ label: e.target.value })} className={authFieldClass} placeholder="Get in touch" />
          ))}
          {field("Button link", (
            <input value={block.url ?? ""} onChange={(e) => onPatch({ url: e.target.value })} className={authFieldClass} placeholder="https://discord.gg/… or /jobs" />
          ))}
          {field("Supporting line (optional)", (
            <input value={block.body ?? ""} onChange={(e) => onPatch({ body: e.target.value })} className={authFieldClass} />
          ))}
        </div>
      );

    case "html":
      return (
        <div className="flex flex-col gap-3">
          {!advanced && (
            <p className="text-[0.78rem] text-amber-300">
              This is an Advanced block — switch to Advanced mode to keep editing it.
            </p>
          )}
          {field("HTML", (
            <textarea
              rows={12}
              value={block.html ?? ""}
              onChange={(e) => onPatch({ html: e.target.value })}
              spellCheck={false}
              className={`${authFieldClass} resize-y font-mono text-[0.8rem]`}
              placeholder={'<div style="text-align:center">\n  <h2>Anything you want</h2>\n</div>'}
            />
          ))}
          <p className="text-[0.72rem] leading-relaxed text-ink-faint">
            Sanitized on render: structure, text, images, tables, and inline styles work; scripts,
            embeds, and forms are stripped.
          </p>
        </div>
      );

    default:
      return null;
  }
}
