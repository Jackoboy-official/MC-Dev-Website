import Link from "next/link";
import { adminDb } from "@/lib/firebase/admin";
import { adminToMillis } from "@/lib/data/admin-stats";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ReportsPanel, type ReportRow } from "@/components/admin/ReportsPanel";
import { cn } from "@/lib/utils/cn";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TABS = [
  { key: "reports", label: "Reports" },
  { key: "dmca", label: "DMCA" },
  { key: "messages", label: "Contact & appeals" },
] as const;

async function read(collection: string): Promise<ReportRow[]> {
  const snap = await adminDb()
    .collection(collection)
    .orderBy("createdAt", "desc")
    .limit(100)
    .get()
    .catch(() => null);
  return (snap?.docs ?? []).map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      status: (d.status as string) ?? "pending",
      createdAt: adminToMillis(d.createdAt),
      // Defensive field mapping — legacy docs vary; show whatever exists.
      title:
        (d.reason as string) ??
        (d.subject as string) ??
        (d.contentTitle as string) ??
        (d.type as string) ??
        "(no subject)",
      body:
        (d.details as string) ??
        (d.description as string) ??
        (d.message as string) ??
        (d.originalWork as string) ??
        "",
      from:
        (d.reporterName as string) ??
        (d.claimantName as string) ??
        (d.name as string) ??
        (d.email as string) ??
        (d.reporterId as string) ??
        "unknown",
      target: (d.targetId as string) ?? (d.contentUrl as string) ?? (d.productId as string) ?? "",
      adminNotes: (d.adminNotes as string) ?? "",
    };
  });
}

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const active = TABS.some((t) => t.key === tab) ? (tab as (typeof TABS)[number]["key"]) : "reports";

  const rows = await read(
    active === "reports" ? "reports" : active === "dmca" ? "dmca_requests" : "contact_messages",
  );

  return (
    <div>
      <PageHeader title="Reports & DMCA" description="User reports, takedown requests, and inbound messages.">
        <nav className="flex gap-1 rounded-xl border border-line bg-surface p-1">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`/admin/reports?tab=${t.key}`}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[0.8rem] font-semibold transition-colors",
                active === t.key ? "bg-grove-800/50 text-grove-100" : "text-ink-muted hover:text-ink",
              )}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </PageHeader>
      <Panel>
        <ReportsPanel rows={rows} kind={active} />
      </Panel>
    </div>
  );
}
