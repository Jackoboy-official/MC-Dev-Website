import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessagesSquare, Plus, ChevronRight } from "lucide-react";
import { forumCategory, getThreadsByCategory } from "@/lib/data/forums";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ThreadRow } from "@/components/forums/ThreadRow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const cat = forumCategory(category);
  if (!cat) return {};
  return { title: `${cat.name} · Forums`, description: cat.blurb };
}

export default async function ForumCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const cat = forumCategory(category);
  if (!cat) notFound();

  const threads = await getThreadsByCategory(category);

  return (
    <Container className="py-10 md:py-14">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-[0.82rem] text-ink-muted">
        <Link href="/forums" className="transition-colors hover:text-ink">
          Forums
        </Link>
        <ChevronRight size={14} aria-hidden />
        <span className="text-ink">{cat.name}</span>
      </nav>

      <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-[clamp(1.8rem,3.5vw,2.5rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink">
            {cat.name}
          </h1>
          <p className="mt-2 text-[0.98rem] leading-relaxed text-ink-muted">{cat.blurb}</p>
        </div>
        <Button href={`/forums/new?category=${cat.slug}`} size="md" className="shrink-0 rounded-full">
          <Plus size={16} aria-hidden />
          New thread
        </Button>
      </header>

      {threads.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="No threads here yet"
          body="Every forum starts empty. Post the first thread and set the tone."
          action={{ label: "Start a thread", href: `/forums/new?category=${cat.slug}` }}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {threads.map((t) => (
            <ThreadRow key={t.id} thread={t} />
          ))}
        </div>
      )}
    </Container>
  );
}
