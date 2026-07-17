import { ArrowUpRight } from "lucide-react";
import { resolveLinks } from "./socialIcons";

/**
 * The link-tree — a creator's links as big, tappable, branded rows. This is the
 * "send clients here instead of Discord" surface: prominent and beautiful.
 */
export function LinkTree({ links }: { links: Record<string, string> }) {
  const resolved = resolveLinks(links);
  if (resolved.length === 0) return null;

  return (
    <div className="mx-auto flex w-full max-w-[34rem] flex-col gap-3">
      {resolved.map(({ platform, href }) => (
        <a
          key={platform.key + href}
          href={href}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="group flex items-center gap-3.5 rounded-2xl border border-line bg-surface px-4 py-3.5 transition-all duration-200 ease-brand hover:-translate-y-0.5 hover:border-[var(--sf-accent)] hover:bg-surface-raised"
        >
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-hover"
            style={{ color: platform.brand }}
          >
            {platform.glyph}
          </span>
          <span className="flex-1 font-display text-[0.98rem] font-semibold text-ink">
            {platform.label}
          </span>
          <ArrowUpRight
            size={17}
            className="shrink-0 text-ink-faint transition-all duration-200 ease-brand group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
            aria-hidden
          />
        </a>
      ))}
    </div>
  );
}
