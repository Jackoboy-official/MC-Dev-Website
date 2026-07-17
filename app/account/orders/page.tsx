"use client";

import { Receipt, Loader2 } from "lucide-react";
import { useMyOrders } from "@/lib/hooks/useMyOrders";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatPrice } from "@/components/ui/PriceTag";

function orderDate(c: { seconds: number } | number | undefined): string {
  if (!c) return "";
  const ms = typeof c === "number" ? c : (c.seconds ?? 0) * 1000;
  return new Date(ms).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" });
}

export default function OrdersPage() {
  const { orders, loading } = useMyOrders();

  return (
    <div>
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Orders
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">Your purchase history and receipts.</p>

      <div className="mt-8">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={22} className="animate-spin text-ink-muted" aria-hidden />
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No orders yet"
            body="When you buy something, your order and receipt appear here."
            action={{ label: "Browse the marketplace", href: "/browse" }}
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-line">
            <table className="w-full text-left text-[0.88rem]">
              <thead className="border-b border-line text-ink-muted">
                <tr>
                  <th className="p-4 font-medium">Item</th>
                  <th className="p-4 font-medium">Date</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-line last:border-0">
                    <td className="p-4 font-medium text-ink">
                      {o.productName || o.itemName || o.name || "Item"}
                    </td>
                    <td className="p-4 text-ink-muted">{orderDate(o.createdAt)}</td>
                    <td className="p-4 capitalize text-ink-muted">{o.status ?? "—"}</td>
                    <td className="p-4 text-right text-ink">
                      {formatPrice(o.total ?? o.amount ?? 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
