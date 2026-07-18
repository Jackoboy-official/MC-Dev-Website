import Link from "next/link";
import { Search, ArrowRight, ShieldCheck, ScanLine, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ListingGrid } from "@/components/marketplace/ListingGrid";
import { PromotedSlot } from "@/components/marketplace/PromotedSlot";
import { getFeaturedListings } from "@/lib/data/listings";
import { CATEGORIES } from "@/lib/data/categories";

export default async function HomePage() {
  const featured = await getFeaturedListings(8);

  return (
    <>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-40 -top-52 h-[600px] w-[600px] rounded-full opacity-70"
          style={{
            background: "radial-gradient(circle, rgba(26,128,73,0.10) 0%, transparent 70%)",
          }}
        />
        <Container className="relative py-20 md:py-28">
          <div className="max-w-2xl">
            <Badge className="mb-6 text-grove-300">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-lime" />
              Zero-fee marketplace
            </Badge>
            <h1 className="font-display text-[clamp(2.8rem,6vw,4.5rem)] font-extrabold leading-[1.05] tracking-[-0.03em]">
              Build it. Sell it.
              <br />
              <span className="text-lime">Keep it.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-muted">
              The marketplace for Minecraft plugins, mods, models, and assets — and the developers
              who make them. Buy safe, compatible work, or sell your own with{" "}
              <strong className="font-semibold text-ink">zero platform fees, forever.</strong>
            </p>

            {/* Buyer search — serve people who came to find something */}
            <form action="/search" className="mt-8 max-w-lg">
              <div className="flex items-center gap-2 rounded-full border border-line-strong bg-surface-raised/80 py-2 pl-4 pr-2 backdrop-blur-sm focus-within:border-grove-500">
                <Search size={18} className="shrink-0 text-ink-muted" aria-hidden />
                <input
                  name="q"
                  type="search"
                  placeholder="Search plugins, mods, creators…"
                  aria-label="Search the marketplace"
                  className="h-9 flex-1 bg-transparent text-[0.95rem] text-ink outline-none placeholder:text-ink-faint"
                />
                <Button type="submit" size="sm" className="rounded-full">
                  Search
                </Button>
              </div>
            </form>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button href="/signup?intent=sell" size="lg">
                Start selling
              </Button>
              <Button href="/browse" variant="outline" size="lg">
                Browse the marketplace
              </Button>
            </div>
          </div>
        </Container>
      </section>

      {/* ── Category bento ── */}
      <Container className="py-6">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {CATEGORIES.map((cat, i) => {
            const Icon = cat.icon;
            const wide = i === 0; // feature the first tile
            return (
              <Link
                key={cat.slug}
                href={cat.href}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-line bg-surface p-5 transition-all duration-200 ease-brand hover:-translate-y-0.5 hover:border-grove-500 ${
                  wide ? "col-span-2 md:row-span-2 md:min-h-[13rem]" : "min-h-[9rem]"
                }`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-grove-700/60 bg-grove-800/40 text-grove-200 transition-colors duration-200 ease-brand group-hover:text-lime">
                  <Icon size={21} strokeWidth={1.75} aria-hidden />
                </span>
                <div className="mt-6">
                  <h3 className="flex items-center gap-1.5 font-display text-[1.05rem] font-semibold text-ink">
                    {cat.name}
                    <ArrowRight
                      size={15}
                      className="-translate-x-1 opacity-0 transition-all duration-200 ease-brand group-hover:translate-x-0 group-hover:opacity-100"
                      aria-hidden
                    />
                  </h3>
                  <p className="mt-1 text-[0.85rem] text-ink-muted">{cat.blurb}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </Container>

      {/* ── Featured listings ── */}
      <Container className="py-14">
        <div className="mb-7">
          <SectionHeading
            title="Fresh on the marketplace"
            description="Real listings from founding creators. No placeholders, no fakes — when it's here, it's real."
            action={{ label: "Browse all", href: "/browse" }}
          />
        </div>
        <div className="mb-6 empty:mb-0">
          <PromotedSlot placement="home" />
        </div>
        <ListingGrid
          listings={featured}
          empty={{
            title: "The first listings are coming",
            body: "MC Dev is brand new and filling up with founding creators. Be one of the first to publish — and keep every cent.",
            action: { label: "Start selling", href: "/signup?intent=sell" },
          }}
        />
      </Container>

      {/* ── Zero-fee proof band ── */}
      <Container className="py-6">
        <div className="rounded-[--radius-xl] bg-grove-800 p-8 md:p-12">
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:gap-12">
            <h2 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold leading-tight text-white">
              0% fees. <span className="text-lime">For real.</span>
            </h2>
            <p className="max-w-md text-[0.98rem] leading-relaxed text-grove-100/80">
              We earn from optional subscriptions, promotion credits, and our in-house ad engine —
              never from your sales. Your revenue is yours. All of it, always.
            </p>
          </div>
        </div>
      </Container>

      {/* ── Trust ── */}
      <Container className="py-14">
        <div className="mb-8 max-w-xl">
          <h2 className="font-display text-[clamp(1.6rem,3.5vw,2.3rem)] font-extrabold leading-tight tracking-[-0.02em] text-ink">
            Safe to buy. Safe to hire.
          </h2>
          <p className="mt-3 text-[0.98rem] leading-relaxed text-ink-muted">
            Trust here is earned and shown — never claimed with fake badges or invented numbers.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: "Earned verification",
              body: "Three tiers — Trusted, Proven, Expert — earned through real track record. Never bought.",
            },
            {
              icon: ScanLine,
              title: "Malware scanning",
              body: "Uploads are scanned and surfaced as concrete, checkable signals on every listing.",
            },
            {
              icon: Lock,
              title: "Escrow for hires",
              body: "Custom work is milestone-based — funds release only when you approve the result.",
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="rounded-3xl border border-line bg-surface p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-grove-700/60 bg-grove-800/40 text-grove-300">
                  <Icon size={20} strokeWidth={1.75} aria-hidden />
                </span>
                <h3 className="mt-5 font-display text-[1.05rem] font-semibold text-ink">
                  {f.title}
                </h3>
                <p className="mt-2 text-[0.9rem] leading-relaxed text-ink-muted">{f.body}</p>
              </div>
            );
          })}
        </div>
      </Container>

      {/* ── Creator CTA ── */}
      <Container className="py-14">
        <div className="flex flex-col items-center gap-6 rounded-[--radius-xl] border border-line bg-surface-raised px-6 py-14 text-center">
          <h2 className="max-w-2xl font-display text-[clamp(1.9rem,4vw,2.8rem)] font-extrabold leading-[1.1] tracking-[-0.02em] text-ink">
            Your storefront. Your rules. <span className="text-lime">Your money.</span>
          </h2>
          <p className="max-w-lg text-[1rem] leading-relaxed text-ink-muted">
            Set up a free storefront in minutes, list your work, and keep 100% of every sale.
            Upgrade only when you&apos;re ready to scale.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button href="/signup?intent=sell" size="lg">
              Start selling free
            </Button>
            <Button href="/pricing" variant="outline" size="lg">
              See pricing
            </Button>
          </div>
        </div>
      </Container>
    </>
  );
}
