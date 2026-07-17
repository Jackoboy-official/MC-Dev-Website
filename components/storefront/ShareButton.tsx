"use client";

import { useState } from "react";
import { Share2, Check } from "lucide-react";

/** Copies the storefront URL to the clipboard (with native share on mobile). */
export function ShareButton({ handle }: { handle: string }) {
  const [copied, setCopied] = useState(false);

  async function onShare() {
    const url = `${window.location.origin}/@${handle}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `@${handle} on MC Dev`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* user dismissed the share sheet — nothing to do */
    }
  }

  return (
    <button
      type="button"
      onClick={onShare}
      className="inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2.5 text-[0.85rem] font-semibold text-ink transition-colors duration-200 ease-brand hover:border-[var(--sf-accent)]"
    >
      {copied ? <Check size={16} aria-hidden /> : <Share2 size={16} aria-hidden />}
      {copied ? "Link copied" : "Share"}
    </button>
  );
}
