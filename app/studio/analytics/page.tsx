"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { TrendingUp, Download, Loader2 } from "lucide-react";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useMyListings } from "@/lib/hooks/useMyListings";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatPrice } from "@/components/ui/PriceTag";

export default function StudioAnalyticsPage() {
  const { user } = useAuth();
  const { listings } = useMyListings();
  const [orders, setOrders] = useState<{ total?: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db(), "orders"), where("sellerId", "==", user.uid));
    return onSnapshot(
      q,
      (snap) => { setOrders(snap.docs.map((d) => d.data() as { total?: number })); setLoading(false); },
      () => setLoading(false),
    );
  }, [user]);

  const gross = orders.reduce((s, o) => s + (o.total ?? 0), 0);
  const avg = orders.length ? gross / orders.length : 0;
  const totalDownloads = listings.reduce((s, l) => s + (l.downloads ?? 0), 0);
  const top = [...listings].sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0)).slice(0, 5);

  const stats = [
    { label: "Gross revenue", value: formatPrice(gross) },
    { label: "Orders", value: String(orders.length) },
    { label: "Avg. order", value: formatPrice(avg) },
    { label: "Downloads", value: String(totalDownloads) },
  ];

  return (
    <div>
      <h1 className="font-display text-[clamp(1.7rem,3.5vw,2.3rem)] font-extrabold tracking-[-0.02em] text-ink">Analytics</h1>
      <p className="mt-2 text-[0.98rem] text-ink-muted">How your work is performing — real numbers only.</p>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 size={22} className="animate-spin text-ink-muted" aria-hidden /></div>
      ) : listings.length === 0 && orders.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={TrendingUp} title="Nothing to measure yet" body="Publish a listing and make your first sale — your numbers will show up here." action={{ label: "Create a listing", href: "/studio/listings/new" }} />
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-line bg-surface p-5">
                <p className="text-[0.8rem] text-ink-muted">{s.label}</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-ink">{s.value}</p>
              </div>
            ))}
          </div>

          <h2 className="mb-4 mt-10 font-display text-lg font-bold text-ink">Top listings</h2>
          {top.length === 0 ? (
            <p className="text-[0.9rem] text-ink-muted">No listings yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {top.map((l) => (
                <li key={`${l.collection}-${l.id}`} className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4">
                  <span className="min-w-0 truncate font-medium text-ink">{l.name}</span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-[0.85rem] text-ink-muted">
                    <Download size={14} aria-hidden />{l.downloads ?? 0}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
