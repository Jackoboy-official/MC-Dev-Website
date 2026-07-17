import { type LucideIcon } from "lucide-react";
import { Button } from "./Button";

/**
 * Honest empty / first-run state. Pre-launch these are everywhere by design —
 * an invitation, not an apology, and never fake data.
 */
export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: { label: string; href: string };
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-3xl border border-dashed border-line px-6 py-16 text-center ${className ?? ""}`}
    >
      <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-grove-700/60 bg-grove-800/40 text-grove-300">
        <Icon size={24} strokeWidth={1.75} aria-hidden />
      </span>
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-2 max-w-sm text-[0.92rem] leading-relaxed text-ink-muted">{body}</p>
      {action && (
        <Button href={action.href} variant="outline" size="md" className="mt-6 rounded-full">
          {action.label}
        </Button>
      )}
    </div>
  );
}
