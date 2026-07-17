import { Globe, Mail, Link2 } from "lucide-react";

/**
 * Social/link platform registry for the storefront link-tree. lucide dropped
 * brand icons, so recognizable platform glyphs are hand-rolled inline SVGs
 * (currentColor, 24px viewBox). `brand` tints the icon; unknown keys fall back
 * to a generic link.
 */
export interface Platform {
  key: string;
  label: string;
  brand: string;
  glyph: React.ReactNode;
}

const svg = (path: string) => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" aria-hidden>
    <path d={path} />
  </svg>
);

export const PLATFORMS: Record<string, Platform> = {
  website: { key: "website", label: "Website", brand: "#8FC740", glyph: <Globe size={20} aria-hidden /> },
  email: { key: "email", label: "Email", brand: "#9b998f", glyph: <Mail size={20} aria-hidden /> },
  discord: {
    key: "discord",
    label: "Discord",
    brand: "#5865F2",
    glyph: svg(
      "M20.32 4.37A19.8 19.8 0 0 0 15.4 2.9a13.7 13.7 0 0 0-.68 1.4 18.3 18.3 0 0 0-5.44 0A12.6 12.6 0 0 0 8.6 2.9a19.7 19.7 0 0 0-4.93 1.47C.53 9.05-.32 13.58.1 18.06a19.9 19.9 0 0 0 6.03 3.05c.49-.66.92-1.36 1.29-2.1-.7-.26-1.37-.59-2.01-.98.17-.12.34-.25.5-.38a14.2 14.2 0 0 0 12.19 0c.16.13.33.26.5.38-.64.39-1.31.72-2.01.98.37.74.8 1.44 1.29 2.1a19.8 19.8 0 0 0 6.03-3.05c.5-5.18-.85-9.67-3.6-13.69ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42s.95-2.42 2.16-2.42 2.18 1.1 2.16 2.42c0 1.34-.98 2.42-2.16 2.42Zm7.96 0c-1.18 0-2.16-1.08-2.16-2.42s.95-2.42 2.16-2.42 2.18 1.1 2.16 2.42c0 1.34-.97 2.42-2.16 2.42Z",
    ),
  },
  youtube: {
    key: "youtube",
    label: "YouTube",
    brand: "#FF0000",
    glyph: svg(
      "M23.5 6.2a3 3 0 0 0-2.11-2.11C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.39.54A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.11 2.11c1.89.54 9.39.54 9.39.54s7.5 0 9.39-.54a3 3 0 0 0 2.11-2.11A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z",
    ),
  },
  twitter: {
    key: "twitter",
    label: "X",
    brand: "#e7e7e7",
    glyph: svg(
      "M18.9 1.15h3.68l-8.05 9.2L24 22.85h-7.41l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.6l5.24 6.93 6.06-6.93Zm-1.3 19.5h2.04L6.49 3.24H4.3l13.3 17.4Z",
    ),
  },
  github: {
    key: "github",
    label: "GitHub",
    brand: "#e7e7e7",
    glyph: svg(
      "M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.3-5.26-1.28-5.26-5.7 0-1.26.45-2.29 1.2-3.1-.12-.3-.52-1.47.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.5 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.05.75.81 1.2 1.84 1.2 3.1 0 4.43-2.7 5.4-5.27 5.69.41.36.78 1.07.78 2.16v3.2c0 .31.2.67.8.56A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z",
    ),
  },
  tiktok: {
    key: "tiktok",
    label: "TikTok",
    brand: "#e7e7e7",
    glyph: svg(
      "M16.6 5.82a4.28 4.28 0 0 1-1.06-2.82h-3.2v12.9a2.6 2.6 0 0 1-2.6 2.5 2.6 2.6 0 0 1 0-5.2c.27 0 .53.04.78.12v-3.3a5.9 5.9 0 0 0-.78-.05 5.85 5.85 0 1 0 5.85 5.85V9.4a7.3 7.3 0 0 0 4.27 1.37V7.57a4.28 4.28 0 0 1-3.26-1.75Z",
    ),
  },
  instagram: {
    key: "instagram",
    label: "Instagram",
    brand: "#E1306C",
    glyph: svg(
      "M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16ZM12 0C8.74 0 8.33.01 7.05.07c-1.28.06-2.15.26-2.91.56-.79.3-1.46.72-2.13 1.38C1.35 2.68.93 3.35.63 4.14.33 4.9.13 5.77.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.28.26 2.15.56 2.91.3.79.72 1.46 1.38 2.13.67.66 1.34 1.08 2.13 1.38.76.3 1.63.5 2.91.56C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c1.28-.06 2.15-.26 2.91-.56a5.7 5.7 0 0 0 2.13-1.38 5.7 5.7 0 0 0 1.38-2.13c.3-.76.5-1.63.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.28-.26-2.15-.56-2.91a5.7 5.7 0 0 0-1.38-2.13A5.7 5.7 0 0 0 19.86.63c-.76-.3-1.63-.5-2.91-.56C15.67.01 15.26 0 12 0Zm0 5.84A6.16 6.16 0 1 0 18.16 12 6.16 6.16 0 0 0 12 5.84ZM12 16a4 4 0 1 1 4-4 4 4 0 0 1-4 4Zm6.4-10.85a1.44 1.44 0 1 0 1.44 1.44 1.44 1.44 0 0 0-1.44-1.44Z",
    ),
  },
  twitch: {
    key: "twitch",
    label: "Twitch",
    brand: "#9146FF",
    glyph: svg(
      "M4.3 0 1 3.3v13.4h4.5V20l3.3-3.3h2.7L20 8V0H4.3Zm14.2 7.3-2.7 2.7h-2.7l-2.3 2.3v-2.3H6.5V1.8h12v5.5ZM15 3.6h-1.8v4.5H15V3.6Zm-4.9 0H8.3v4.5H10V3.6Z",
    ),
  },
};

/** Ordered list of the platforms present in a links map, plus custom links. */
export function resolveLinks(links: Record<string, string>): {
  platform: Platform;
  href: string;
}[] {
  const order = [
    "website",
    "discord",
    "youtube",
    "twitter",
    "github",
    "tiktok",
    "instagram",
    "twitch",
    "email",
  ];
  const out: { platform: Platform; href: string }[] = [];
  for (const key of order) {
    const raw = links[key];
    if (!raw) continue;
    const href = key === "email" && !raw.startsWith("mailto:") ? `mailto:${raw}` : raw;
    out.push({ platform: PLATFORMS[key], href });
  }
  // Any other non-empty keys become generic custom links.
  for (const [key, raw] of Object.entries(links)) {
    if (order.includes(key) || !raw) continue;
    out.push({
      platform: { key, label: key, brand: "#8FC740", glyph: <Link2 size={20} aria-hidden /> },
      href: raw,
    });
  }
  return out;
}
