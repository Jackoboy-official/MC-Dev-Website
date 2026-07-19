import type { Metadata } from "next";
import Link from "next/link";
import { MessagesSquare, Plus, ChevronRight } from "lucide-react";
import { FORUM_CATEGORIES, getRecentThreads } from "@/lib/data/forums";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { ThreadRow } from "@/components/forums/ThreadRow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Forums",
  description:
    "The MC Dev community — help, showcases, development talk, and marketplace discussion for Minecraft creators and server owners.",
};

export default async function ForumsPage() {
  const recent = await getRecentThreads(10);

  return (
    <Container className="py-10 md:py-14">
      <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-[clamp(2rem,4vw,2.8rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink">
            Forums
          </h1>
          <p className="mt-3 text-[1.02rem] leading-relaxed text-ink-muted">
            Ask, show off, argue about loaders — the community side of MC Dev.
          </p>
        </div>
        <Button href="/forums/new" size="md" className="shrink-0 rounded-full">
          <Plus size={16} aria-hidden />
          New thread
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        {/* Categories */}
        <section className="flex flex-col gap-3">
          {FORUM_CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              href={`/forums/${c.slug}`}
              className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 transition-all duration-200 ease-brand hover:-translate-y-0.5 hover:border-grove-500 hover:bg-grove-800/10"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-grove-700/60 bg-grove-800/40 text-grove-200 transition-colors group-hover:text-lime">
                <MessagesSquare size={19} strokeWidth={1.75} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-display text-[1.05rem] font-semibold text-ink">{c.name}</span>
                <span className="mt-0.5 block text-[0.85rem] text-ink-muted">{c.blurb}</span>
              </span>
              <ChevronRight
                size={17}
                className="shrink-0 text-ink-faint transition-transform duration-200 ease-brand group-hover:translate-x-0.5 group-hover:text-ink"
                aria-hidden
              />
            </Link>
          ))}
        </section>

        {/* Recent activity */}
        <aside>
          <h2 className="mb-4 font-display text-lg font-bold text-ink">Latest activity</h2>
          {recent.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line px-6 py-10 text-center text-[0.85rem] text-ink-faint">
              No threads yet — the first post starts the whole community. Make it yours.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {recent.map((t) => (
                <ThreadRow key={t.id} thread={t} />
              ))}
            </div>
          )}
        </aside>
      </div>
    </Container>
  );
}
