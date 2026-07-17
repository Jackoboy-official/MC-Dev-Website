import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getArticle } from "@/lib/data/news";
import { Prose } from "@/components/site/Prose";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) return {};
  return { title: article.title, description: article.excerpt };
}

function formatDate(ms?: number): string {
  if (!ms) return "";
  return new Date(ms).toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric" });
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();

  return (
    <Prose>
      <Link
        href="/news"
        className="mb-8 inline-flex items-center gap-1.5 text-[0.85rem] text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={15} aria-hidden />
        All news
      </Link>

      <div className="mb-3 flex items-center gap-3 text-[0.8rem] text-ink-faint">
        {article.publishedAt && <time>{formatDate(article.publishedAt)}</time>}
        {article.author && <span>· {article.author}</span>}
      </div>
      <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-ink">
        {article.title}
      </h1>

      {article.body ? (
        <div className="mt-8 flex flex-col gap-4 whitespace-pre-line text-[1.02rem] leading-relaxed text-ink-muted">
          {article.body}
        </div>
      ) : (
        article.excerpt && (
          <p className="mt-8 text-[1.02rem] leading-relaxed text-ink-muted">{article.excerpt}</p>
        )
      )}
    </Prose>
  );
}
