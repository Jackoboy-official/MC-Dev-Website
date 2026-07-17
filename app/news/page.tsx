import type { Metadata } from "next";
import Link from "next/link";
import { Newspaper } from "lucide-react";
import { getNews } from "@/lib/data/news";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = {
  title: "News",
  description: "Product updates, announcements, and stories from MC Dev Store.",
};

function formatDate(ms?: number): string {
  if (!ms) return "";
  return new Date(ms).toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric" });
}

export default async function NewsPage() {
  const articles = await getNews();

  return (
    <Container className="py-12 md:py-16">
      <header className="mb-10 max-w-2xl">
        <h1 className="font-display text-[clamp(2.2rem,4.5vw,3.2rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink">
          News
        </h1>
        <p className="mt-4 text-[1.05rem] leading-relaxed text-ink-muted">
          Product updates, announcements, and stories from the platform and its creators.
        </p>
      </header>

      {articles.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title="No news yet"
          body="We're just getting started. Announcements and product updates will land here as MC Dev grows."
          action={{ label: "Browse the marketplace", href: "/browse" }}
        />
      ) : (
        <div className="flex flex-col divide-y divide-line">
          {articles.map((a) => (
            <Link
              key={a.id}
              href={`/news/${a.slug}`}
              className="group flex flex-col gap-2 py-6 transition-colors first:pt-0"
            >
              <div className="flex items-center gap-3 text-[0.78rem] text-ink-faint">
                {a.publishedAt && <time>{formatDate(a.publishedAt)}</time>}
                {a.author && <span>· {a.author}</span>}
              </div>
              <h2 className="font-display text-[1.4rem] font-bold leading-tight text-ink transition-colors duration-200 ease-brand group-hover:text-grove-200">
                {a.title}
              </h2>
              {a.excerpt && (
                <p className="max-w-2xl text-[0.95rem] leading-relaxed text-ink-muted">
                  {a.excerpt}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </Container>
  );
}
