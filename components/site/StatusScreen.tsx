import { type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";

/** Centered full-height screen for terminal/status states (404, maintenance, bans). */
export function StatusScreen({
  icon: Icon,
  code,
  title,
  body,
  actions,
}: {
  icon: LucideIcon;
  code?: string;
  title: string;
  body: string;
  actions?: { label: string; href: string; variant?: "primary" | "outline" }[];
}) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-20 text-center">
      <span className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-grove-700/60 bg-grove-800/40 text-grove-300">
        <Icon size={28} strokeWidth={1.5} aria-hidden />
      </span>
      {code && (
        <span className="mb-3 font-mono text-[0.7rem] font-bold uppercase tracking-[0.15em] text-ink-faint">
          {code}
        </span>
      )}
      <h1 className="max-w-lg font-display text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold leading-tight tracking-[-0.02em] text-ink">
        {title}
      </h1>
      <p className="mt-4 max-w-md text-[1rem] leading-relaxed text-ink-muted">{body}</p>
      {actions && actions.length > 0 && (
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {actions.map((a) => (
            <Button key={a.href} href={a.href} variant={a.variant ?? "primary"} size="lg">
              {a.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
