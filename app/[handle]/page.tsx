import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStorefront } from "@/lib/data/storefront";
import { StorefrontSite } from "@/components/storefront/StorefrontSite";

// sanitize-html (custom HTML blocks) needs the Node runtime.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Only `@`-prefixed segments are storefronts; anything else is a real 404. */
function parseHandle(raw: string): string | null {
  const decoded = decodeURIComponent(raw);
  return decoded.startsWith("@") ? decoded.slice(1) : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const name = parseHandle(handle);
  if (!name) return {};
  const store = await getStorefront(name);
  if (!store) return {};
  const display = store.profile.name || store.handle;
  return {
    title: `${display} (@${store.handle})`,
    description:
      store.profile.storefront?.headline ||
      store.profile.bio ||
      `${display}'s storefront on MC Dev — Minecraft plugins, mods, models, and more.`,
  };
}

export default async function StorefrontPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const name = parseHandle(handle);
  if (!name) notFound();

  const store = await getStorefront(name);
  if (!store) notFound();

  return <StorefrontSite store={store} activeSlug="" />;
}
