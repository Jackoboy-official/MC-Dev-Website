import Link from "next/link";
import { getDashboardStats } from "@/lib/data/admin-stats";
import { PageHeader, Panel, StatCard, Table, Td, StatusChip, fmtMoney, fmtDate } from "@/components/admin/ui";
import { TimeSeriesChart } from "@/components/admin/charts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const s = await getDashboardStats();

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="What's happening across the marketplace right now."
      />

      {/* ── KPI row ── */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Revenue (all time)" value={fmtMoney(s.revenueTotal)} sub={`${fmtMoney(s.revenue30d)} last 30 days`} />
        <StatCard label="Orders" value={s.ordersTotal.toLocaleString()} sub={`${s.orders30d} last 30 days`} />
        <StatCard label="Users" value={s.usersTotal.toLocaleString()} sub={`+${s.newUsers7d} this week`} />
        <StatCard label="Creators" value={s.creatorsTotal.toLocaleString()} />
        <StatCard label="Live listings" value={s.listingsActive.toLocaleString()} sub={`${s.listingsRejected} rejected`} />
        <StatCard
          label="Awaiting review"
          value={s.listingsPending.toLocaleString()}
          sub={s.listingsPending > 0 ? "Needs your attention" : "Queue clear"}
          tone={s.listingsPending > 0 ? "attention" : "default"}
        />
      </div>

      {/* ── Trends: two small multiples, one measure each (never dual-axis) ── */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Revenue — last 30 days">
          <TimeSeriesChart
            points={s.byDay.map((d) => ({ day: d.day, value: d.revenue }))}
            unit="money"
            emptyLabel="No sales in the last 30 days yet."
          />
        </Panel>
        <Panel title="Orders — last 30 days">
          <TimeSeriesChart
            points={s.byDay.map((d) => ({ day: d.day, value: d.orders }))}
            emptyLabel="No orders in the last 30 days yet."
          />
        </Panel>
      </div>

      {/* ── Recent orders + activity feed ── */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          title="Recent orders"
          action={
            <Link href="/admin/orders" className="text-[0.8rem] font-semibold text-grove-300 hover:text-lime">
              View all →
            </Link>
          }
        >
          {s.recentOrders.length === 0 ? (
            <p className="py-4 text-center text-[0.82rem] text-ink-faint">
              No orders yet — they'll appear here as buyers purchase.
            </p>
          ) : (
            <Table head={["Items", "Total", "Status", "Date"]}>
              {s.recentOrders.map((o) => (
                <tr key={o.id}>
                  <Td className="max-w-[16rem]">
                    <span className="line-clamp-1">{o.itemNames.join(", ") || o.id}</span>
                  </Td>
                  <Td className="tabular-nums">{fmtMoney(o.total)}</Td>
                  <Td><StatusChip status={o.status} /></Td>
                  <Td className="whitespace-nowrap text-ink-muted">{fmtDate(o.createdAt)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>

        <Panel title="Admin activity">
          {s.activity.length === 0 ? (
            <p className="py-4 text-center text-[0.82rem] text-ink-faint">
              No admin actions logged yet. Moderation, bans, and settings changes land here.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {s.activity.map((a) => (
                <li key={a.id} className="border-b border-line/60 pb-3 last:border-0 last:pb-0">
                  <p className="text-[0.83rem] leading-snug text-ink">{a.message ?? a.action}</p>
                  <p className="mt-0.5 font-mono text-[0.62rem] uppercase tracking-[0.08em] text-ink-faint">
                    {a.adminName ?? "Admin"} · {a.timestamp ? fmtDate(a.timestamp) : "—"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
