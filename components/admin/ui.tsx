import { cn } from "@/lib/utils/cn";

/** Shared admin-panel primitives — denser than the public site, same tokens. */

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[1.55rem] font-extrabold tracking-[-0.02em] text-ink">
          {title}
        </h1>
        {description && <p className="mt-1 text-[0.9rem] text-ink-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}

export function Panel({
  title,
  action,
  className,
  children,
}: {
  title?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-2xl border border-line bg-surface", className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          {title && <h2 className="font-display text-[0.95rem] font-bold text-ink">{title}</h2>}
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

/**
 * KPI stat tile — value + label (+ optional secondary line). A stat tile, not a
 * chart: the number is the point.
 */
export function StatCard({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string | number;
  sub?: string;
  tone?: "default" | "attention";
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-surface p-4",
        tone === "attention" ? "border-grove-700/70" : "border-line",
      )}
    >
      <p className="font-mono text-[0.62rem] font-bold uppercase tracking-[0.1em] text-ink-faint">
        {label}
      </p>
      <p className="mt-1.5 font-display text-[1.7rem] font-extrabold leading-none tracking-[-0.02em] text-ink tabular-nums">
        {value}
      </p>
      {sub && <p className="mt-1.5 text-[0.76rem] text-ink-muted">{sub}</p>}
    </div>
  );
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            {head.map((h) => (
              <th
                key={h}
                className="border-b border-line px-3 py-2 font-mono text-[0.62rem] font-bold uppercase tracking-[0.1em] text-ink-faint first:pl-1 last:pr-1"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-[0.85rem] text-ink">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({
  className,
  children,
  ...rest
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn("border-b border-line/60 px-3 py-2.5 align-middle first:pl-1 last:pr-1", className)}
      {...rest}
    >
      {children}
    </td>
  );
}

const STATUS_STYLES: Record<string, string> = {
  active: "border-grove-400/50 bg-grove-500/15 text-grove-200",
  confirmed: "border-grove-400/50 bg-grove-500/15 text-grove-200",
  resolved: "border-grove-400/50 bg-grove-500/15 text-grove-200",
  validated: "border-grove-400/50 bg-grove-500/15 text-grove-200",
  pending_review: "border-warning/50 bg-warning/10 text-warning",
  pending: "border-warning/50 bg-warning/10 text-warning",
  investigating: "border-info/50 bg-info/10 text-info",
  "counter-filed": "border-info/50 bg-info/10 text-info",
  rejected: "border-danger/50 bg-danger/10 text-danger",
  banned: "border-danger/50 bg-danger/10 text-danger",
  suspended: "border-warning/50 bg-warning/10 text-warning",
  dismissed: "border-line-strong bg-surface-hover text-ink-muted",
};

/** Status chip — color + written label, never color alone. */
export function StatusChip({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? "border-line-strong bg-surface-hover text-ink-muted";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[0.62rem] font-bold uppercase tracking-[0.06em]",
        style,
      )}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function fmtMoney(n: number): string {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n % 1 ? 2 : 0 });
}

export function fmtDate(ms?: number): string {
  if (!ms) return "—";
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
