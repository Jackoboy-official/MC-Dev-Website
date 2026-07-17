import Link from "next/link";
import { Logo } from "@/components/site/Logo";

/**
 * Centered shell for auth screens — logo, title, subtitle, and a bordered
 * panel. Kept calm and focused: one job per screen.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[80vh] w-full max-w-md flex-col justify-center px-6 py-12">
      <div className="mb-8 flex justify-center">
        <Logo />
      </div>
      <div className="rounded-3xl border border-line bg-surface-raised p-7 sm:p-8">
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-ink">
          {title}
        </h1>
        {subtitle && <p className="mt-2 text-[0.92rem] leading-relaxed text-ink-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
      {footer && (
        <p className="mt-6 text-center text-[0.88rem] text-ink-muted">{footer}</p>
      )}
    </div>
  );
}

/** Shared field styling for auth inputs. */
export const authFieldClass =
  "w-full rounded-xl border border-line bg-surface px-4 py-3 text-[0.95rem] text-ink outline-none transition-colors duration-200 ease-brand placeholder:text-ink-faint focus-visible:border-grove-500";

export function AuthField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[0.82rem] font-medium text-ink-muted">{label}</span>
      {children}
      {hint}
    </label>
  );
}

export function AuthDivider() {
  return (
    <div className="my-5 flex items-center gap-3">
      <span className="h-px flex-1 bg-line" />
      <span className="text-[0.75rem] text-ink-faint">or</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export { Link };
