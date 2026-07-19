/** Client-safe forums constants/types. */

export interface ForumCategory {
  slug: string;
  name: string;
  blurb: string;
}

export const FORUM_CATEGORIES: ForumCategory[] = [
  { slug: "help", name: "Help & support", blurb: "Stuck on a plugin, mod, or server? Ask here." },
  { slug: "showcase", name: "Showcase", blurb: "Show off what you've built — builds, plugins, models, servers." },
  { slug: "development", name: "Development", blurb: "The craft: code, tooling, APIs, and how things get made." },
  { slug: "marketplace", name: "Marketplace talk", blurb: "Selling, pricing, commissions, and running your storefront." },
  { slug: "off-topic", name: "Off-topic", blurb: "Everything else — within the rules." },
];

export function forumCategory(slug: string): ForumCategory | undefined {
  return FORUM_CATEGORIES.find((c) => c.slug === slug);
}

export interface ForumThread {
  id: string;
  title: string;
  body: string;
  category: string;
  authorId: string;
  authorName: string;
  authorHandle?: string;
  replyCount: number;
  locked: boolean;
  pinned: boolean;
  createdAt?: number;
  lastReplyAt?: number;
}

export interface ForumReply {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle?: string;
  body: string;
  createdAt?: number;
}
