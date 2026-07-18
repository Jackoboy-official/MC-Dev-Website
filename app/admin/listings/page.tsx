import Link from "next/link";
import { getAllListingsAdmin } from "@/lib/data/moderation";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ListingsTable } from "@/components/admin/ListingsTable";
import { cn } from "@/lib/utils/cn";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FILTERS = [
  { key: "", label: "All" },
  { key: "active", label: "Live" },
  { key: "pending_review", label: "In review" },
  { key: "rejected", label: "Rejected" },
] as const;

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const filter = FILTERS.some((f) => f.key === status) ? (status ?? "") : "";
  const listings = await getAllListingsAdmin(filter || undefined);

  return (
    <div>
      <PageHeader title="Listings" description="Every listing across all four collections.">
        <nav className="flex gap-1 rounded-xl border border-line bg-surface p-1">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={f.key ? `/admin/listings?status=${f.key}` : "/admin/listings"}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[0.8rem] font-semibold transition-colors",
                filter === f.key
                  ? "bg-grove-800/50 text-grove-100"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              {f.label}
            </Link>
          ))}
        </nav>
      </PageHeader>
      <Panel>
        <ListingsTable rows={listings} />
      </Panel>
    </div>
  );
}
