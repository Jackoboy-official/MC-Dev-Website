import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Section header for marketing/marketplace surfaces. A display heading with an
 * optional description and a trailing action link — deliberately NOT a mono
 * eyebrow (that scaffold is used sparingly, not on every section).
 */
export function SectionHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-xl">
        <h2 className="font-display text-[clamp(1.5rem,3vw,2rem)] font-extrabold leading-tight tracking-[-0.02em] text-ink">
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-muted">{description}</p>
        )}
      </div>
      {action && (
        <Link
          href={action.href}
          className="group inline-flex items-center gap-1.5 whitespace-nowrap text-[0.88rem] font-semibold text-grove-300 transition-colors duration-200 ease-brand hover:text-lime"
        >
          {action.label}
          <ArrowRight
            size={15}
            className="transition-transform duration-200 ease-brand group-hover:translate-x-0.5"
            aria-hidden
          />
        </Link>
      )}
    </div>
  );
}
