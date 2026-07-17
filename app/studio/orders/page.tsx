"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { Receipt, Loader2 } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatPrice } from "@/components/ui/PriceTag";

interface SellerOrder {
  id: string;
  total?: number;
  status?: string;
  items?: { name?: string }[];
  createdAt?: { seconds: number };
}

export default function StudioOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db(), "orders"), where("sellerId", "==", user.uid));
    return onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SellerOrder, "id">) }));
        rows.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
        setOrders(rows);
        setLoading(false);
      },
      () => setLoading(false),
    );
  }, [user]);

  return (
    <div>
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">
        Orders
      </h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">Sales of your work, as they happen.</p>

      <div className="mt-8">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 size={22} className="animate-spin text-ink-muted" aria-hidden /></div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No sales yet"
            body="When someone buys your work, the order shows up here. Share your storefront to get going."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-line">
            <table className="w-full text-left text-[0.88rem]">
              <thead className="border-b border-line text-ink-muted">
                <tr>
                  <th className="p-4 font-medium">Item</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 text-right font-medium">You earned</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-line last:border-0">
                    <td className="p-4 font-medium text-ink">{o.items?.[0]?.name ?? "Item"}{(o.items?.length ?? 0) > 1 ? ` +${o.items!.length - 1}` : ""}</td>
                    <td className="p-4 capitalize text-ink-muted">{o.status ?? "confirmed"}</td>
                    <td className="p-4 text-right font-semibold text-lime">{formatPrice(o.total ?? 0)}</td>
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
