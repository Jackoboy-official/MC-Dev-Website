import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronRight, Lock, Pin } from "lucide-react";
import { forumCategory, getReplies, getThread } from "@/lib/data/forums";
import { Container } from "@/components/ui/Container";
import { ReplyForm, ModControls } from "@/components/forums/ForumForms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function when(ms?: number): string | null {
  if (!ms) return null;
  return new Date(ms).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const thread = await getThread(id);
  if (!thread) return {};
  return { title: `${thread.title} · Forums`, description: thread.body.slice(0, 150) };
}

export default async function ThreadPage({
  params,
}: {
  params: Promise<{ category: string; id: string }>;
}) {
  const { category, id } = await params;
  const cat = forumCategory(category);
  if (!cat) notFound();

  const thread = await getThread(id);
  if (!thread) notFound();
  // Canonical URL: the thread's own category wins.
  if (thread.category !== category) redirect(`/forums/${thread.category}/${id}`);

  const replies = await getReplies(id);

  return (
    <Container className="py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-[0.82rem] text-ink-muted">
        <Link href="/forums" className="transition-colors hover:text-ink">
          Forums
        </Link>
        <ChevronRight size={14} aria-hidden />
        <Link href={`/forums/${cat.slug}`} className="transition-colors hover:text-ink">
          {cat.name}
        </Link>
        <ChevronRight size={14} aria-hidden />
        <span className="truncate text-ink">{thread.title}</span>
      </nav>

      <div className="mx-auto max-w-3xl">
        {/* Original post */}
        <article className="rounded-3xl border border-line bg-surface-raised p-6 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            {thread.pinned && (
              <span className="inline-flex items-center gap-1 rounded-full border border-grove-700/60 bg-grove-800/40 px-2 py-0.5 font-mono text-[0.62rem] font-bold uppercase tracking-[0.08em] text-grove-200">
                <Pin size={10} aria-hidden /> Pinned
              </span>
            )}
            {thread.locked && (
              <span className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-surface px-2 py-0.5 font-mono text-[0.62rem] font-bold uppercase tracking-[0.08em] text-ink-muted">
                <Lock size={10} aria-hidden /> Locked
              </span>
            )}
          </div>
          <h1 className="mt-2 font-display text-[clamp(1.5rem,3vw,2.1rem)] font-extrabold leading-tight tracking-[-0.02em] text-ink">
            {thread.title}
          </h1>
          <p className="mt-2 text-[0.82rem] text-ink-muted">
            {thread.authorHandle ? (
              <Link href={`/@${thread.authorHandle}`} className="font-medium text-grove-300 hover:text-lime">
                {thread.authorName}
              </Link>
            ) : (
              thread.authorName
            )}
            {when(thread.createdAt) && <span className="text-ink-faint"> · {when(thread.createdAt)}</span>}
          </p>
          <p className="mt-5 whitespace-pre-line text-[0.98rem] leading-relaxed text-ink-muted">
            {thread.body}
          </p>
        </article>

        <div className="mt-4">
          <ModControls
            threadId={thread.id}
            locked={thread.locked}
            pinned={thread.pinned}
            category={thread.category}
          />
        </div>

        {/* Replies */}
        <section className="mt-8">
          <h2 className="mb-4 font-display text-lg font-bold text-ink">
            {replies.length} {replies.length === 1 ? "reply" : "replies"}
          </h2>
          {replies.length > 0 && (
            <ul className="flex flex-col gap-3">
              {replies.map((r) => (
                <li key={r.id} className="rounded-2xl border border-line bg-surface p-5">
                  <p className="text-[0.8rem] text-ink-muted">
                    {r.authorHandle ? (
                      <Link href={`/@${r.authorHandle}`} className="font-medium text-grove-300 hover:text-lime">
                        {r.authorName}
                      </Link>
                    ) : (
                      r.authorName
                    )}
                    {when(r.createdAt) && <span className="text-ink-faint"> · {when(r.createdAt)}</span>}
                  </p>
                  <p className="mt-2.5 whitespace-pre-line text-[0.95rem] leading-relaxed text-ink">
                    {r.body}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-6">
            {thread.locked ? (
              <p className="rounded-2xl border border-dashed border-line px-6 py-6 text-center text-[0.88rem] text-ink-faint">
                This thread is locked — no new replies.
              </p>
            ) : (
              <ReplyForm threadId={thread.id} />
            )}
          </div>
        </section>
      </div>
    </Container>
  );
}
