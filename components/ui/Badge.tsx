import { cn } from "@/lib/utils/cn";

/** Small mono label pill — used for tags, statuses, eyebrows (used deliberately, not on every section). */
export function Badge({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1",
        "font-mono text-[0.66rem] font-bold uppercase tracking-[0.08em] text-ink-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}

export type Tier = "trusted" | "proven" | "expert";

const tierStyles: Record<Tier, { label: string; className: string }> = {
  trusted: {
    label: "Trusted",
    className: "border-grove-200/40 bg-grove-100/10 text-grove-200",
  },
  proven: {
    label: "Proven",
    className: "border-grove-400/50 bg-grove-500/15 text-grove-100",
  },
  expert: {
    label: "Expert",
    className: "border-grove-700 bg-grove-800 text-lime",
  },
};

/**
 * Verification tier badge. Color is never the sole signal — every tier
 * carries an icon (star) and its written name.
 */
export function TierBadge({ tier, className }: { tier: Tier; className?: string }) {
  const t = tierStyles[tier];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5",
        "font-mono text-[0.62rem] font-bold uppercase tracking-[0.06em]",
        t.className,
        className,
      )}
    >
      <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
      {t.label}
    </span>
  );
}
