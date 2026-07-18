import { adminDb } from "@/lib/firebase/admin";
import { adminToMillis } from "@/lib/data/admin-stats";
import { PageHeader, Panel, Table, Td, StatusChip, fmtMoney, fmtDate } from "@/components/admin/ui";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const snap = await adminDb()
    .collection("orders")
    .orderBy("createdAt", "desc")
    .limit(200)
    .get()
    .catch(() => null);

  const orders = (snap?.docs ?? []).map((doc) => {
    const d = doc.data();
    const items = Array.isArray(d.items) ? d.items : [];
    return {
      key: doc.id,
      id: (d.id as string) ?? doc.id,
      buyerId: d.buyerId as string | undefined,
      sellerId: d.sellerId as string | undefined,
      itemNames: items
        .map((i: Record<string, unknown>) => (i.name as string) ?? (i.title as string) ?? "")
        .filter(Boolean) as string[],
      total: typeof d.total === "number" ? d.total : 0,
      status: (d.status as string) ?? "confirmed",
      createdAt: adminToMillis(d.createdAt),
    };
  });

  const gross = orders.reduce((a, o) => a + o.total, 0);

  return (
    <div>
      <PageHeader
        title="Orders"
        description={
          orders.length
            ? `Last ${orders.length} orders · ${fmtMoney(gross)} gross (creators keep 100%).`
            : "Every order lands here as buyers purchase."
        }
      />
      <Panel>
        {orders.length === 0 ? (
          <p className="py-6 text-center text-[0.82rem] text-ink-faint">No orders yet.</p>
        ) : (
          <Table head={["Order", "Items", "Buyer", "Seller", "Total", "Status", "Date"]}>
            {orders.map((o) => (
              <tr key={o.key}>
                <Td className="font-mono text-[0.72rem] text-ink-muted">{o.id.slice(0, 10)}</Td>
                <Td className="max-w-[16rem]">
                  <span className="line-clamp-1">{o.itemNames.join(", ") || "—"}</span>
                </Td>
                <Td className="max-w-[8rem] truncate font-mono text-[0.72rem] text-ink-muted">
                  {o.buyerId ?? "—"}
                </Td>
                <Td className="max-w-[8rem] truncate font-mono text-[0.72rem] text-ink-muted">
                  {o.sellerId ?? "—"}
                </Td>
                <Td className="tabular-nums">{fmtMoney(o.total)}</Td>
                <Td><StatusChip status={o.status} /></Td>
                <Td className="whitespace-nowrap text-ink-muted">{fmtDate(o.createdAt)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  );
}
