import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CATEGORIES, BROWSE_SHORTCUTS } from "@/lib/data/categories";

/**
 * The visual category world revealed from the nav's "Browse" trigger. Big,
 * plain-language tiles so a non-developer instantly understands what's for
 * sale. Positioned by the parent; this renders only the panel's content.
 */
export function BrowseMenu({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="w-[min(92vw,42rem)] rounded-[1.75rem] border border-line bg-surface-raised p-3 shadow-2xl shadow-black/40">
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <Link
              key={cat.slug}
              href={cat.href}
              onClick={onNavigate}
              className="group flex items-center gap-3.5 rounded-2xl p-3 transition-colors duration-200 ease-brand hover:bg-surface-hover"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-grove-700/60 bg-grove-800/50 text-grove-200 transition-colors duration-200 ease-brand group-hover:border-grove-500 group-hover:text-lime">
                <Icon size={20} strokeWidth={1.75} aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 font-display text-[0.98rem] font-semibold text-ink">
                  {cat.name}
                  <ArrowRight
                    size={14}
                    className="-translate-x-1 opacity-0 transition-all duration-200 ease-brand group-hover:translate-x-0 group-hover:opacity-100"
                    aria-hidden
                  />
                </span>
                <span className="block truncate text-[0.82rem] text-ink-muted">
                  {cat.blurb}
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-line px-3 pt-3">
        <span className="font-mono text-[0.62rem] font-bold uppercase tracking-[0.1em] text-ink-faint">
          Quick
        </span>
        {BROWSE_SHORTCUTS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            onClick={onNavigate}
            className="rounded-full border border-line px-3 py-1 text-[0.8rem] text-ink-muted transition-colors duration-200 ease-brand hover:border-line-strong hover:text-ink"
          >
            {s.label}
          </Link>
        ))}
        <Link
          href="/browse"
          onClick={onNavigate}
          className="ml-auto inline-flex items-center gap-1 text-[0.82rem] font-semibold text-grove-300 transition-colors duration-200 ease-brand hover:text-lime"
        >
          Browse everything
          <ArrowRight size={14} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
