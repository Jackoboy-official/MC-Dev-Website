import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStorefront } from "@/lib/data/storefront";
import { StorefrontSite, storefrontPages } from "@/components/storefront/StorefrontSite";

// sanitize-html (custom HTML blocks) needs the Node runtime.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseHandle(raw: string): string | null {
  const decoded = decodeURIComponent(raw);
  return decoded.startsWith("@") ? decoded.slice(1) : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string; page: string }>;
}): Promise<Metadata> {
  const { handle, page } = await params;
  const name = parseHandle(handle);
  if (!name) return {};
  const store = await getStorefront(name);
  if (!store) return {};
  const found = storefrontPages(store)?.find((p) => p.slug === page.toLowerCase());
  if (!found) return {};
  const display = store.profile.name || store.handle;
  return {
    title: `${found.title} · ${display} (@${store.handle})`,
    description:
      found.seo ||
      store.profile.storefront?.headline ||
      `${found.title} — ${display} on MC Dev.`,
  };
}

export default async function StorefrontSubPage({
  params,
}: {
  params: Promise<{ handle: string; page: string }>;
}) {
  const { handle, page } = await params;
  const name = parseHandle(handle);
  if (!name) notFound();

  const store = await getStorefront(name);
  if (!store) notFound();

  const slug = page.toLowerCase();
  const found = storefrontPages(store)?.find((p) => p.slug === slug);
  if (!found) notFound();

  return <StorefrontSite store={store} activeSlug={slug} />;
}
