import { edgeRunQuery, edgeGetDoc, type WithId } from "@/lib/firebase/edge";

export interface NewsArticle {
  id: string;
  slug: string;
  title: string;
  excerpt?: string;
  body?: string;
  author?: string;
  coverImage?: string;
  publishedAt?: number;
}

interface RawNews {
  slug?: string;
  title?: string;
  excerpt?: string;
  summary?: string;
  body?: string;
  content?: string;
  author?: string;
  coverImage?: string;
  image?: string;
  status?: string;
  published?: boolean;
  publishedAt?: Date | number;
  createdAt?: Date | number;
}

function ms(v: Date | number | undefined): number | undefined {
  if (v == null) return undefined;
  return v instanceof Date ? v.getTime() : v;
}

function normalize(raw: WithId<RawNews>): NewsArticle {
  return {
    id: raw.id,
    slug: raw.slug ?? raw.id,
    title: raw.title ?? "Untitled",
    excerpt: raw.excerpt ?? raw.summary,
    body: raw.body ?? raw.content,
    author: raw.author,
    coverImage: raw.coverImage ?? raw.image,
    publishedAt: ms(raw.publishedAt ?? raw.createdAt),
  };
}

function isPublished(raw: RawNews): boolean {
  // Treat explicitly-published, or absence of an unpublished flag, as live.
  if (raw.published === false) return false;
  if (raw.status && raw.status !== "published" && raw.status !== "active") return false;
  return true;
}

/** Published news, newest first. Empty pre-launch — honest, no filler posts. */
export async function getNews(limit = 30): Promise<NewsArticle[]> {
  const rows = await edgeRunQuery<RawNews>("news_articles", { limit });
  return rows
    .filter(isPublished)
    .map(normalize)
    .sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0));
}

/** A single published article by slug (falls back to doc id), or null. */
export async function getArticle(slug: string): Promise<NewsArticle | null> {
  const bySlug = await edgeRunQuery<RawNews>("news_articles", {
    where: [{ field: "slug", op: "EQUAL", value: slug }],
    limit: 1,
  });
  if (bySlug[0] && isPublished(bySlug[0])) return normalize(bySlug[0]);

  const byId = await edgeGetDoc<RawNews>(`news_articles/${slug}`);
  if (byId && isPublished(byId)) return normalize({ id: slug, ...byId });
  return null;
}
