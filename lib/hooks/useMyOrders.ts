"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";

export interface Order {
  id: string;
  productName?: string;
  itemName?: string;
  name?: string;
  total?: number;
  amount?: number;
  status?: string;
  type?: string;
  listingId?: string;
  productId?: string;
  createdAt?: { seconds: number } | number;
}

function millis(o: Order): number {
  const c = o.createdAt;
  if (!c) return 0;
  if (typeof c === "number") return c;
  return (c.seconds ?? 0) * 1000;
}

/**
 * Live subscription to the current buyer's orders. Single-field query (no
 * composite index needed); sorted newest-first client-side. Empty until a real
 * purchase exists — no placeholder rows.
 */
export function useMyOrders() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setOrders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const q = query(collection(db(), "orders"), where("buyerId", "==", user.uid));
    return onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, "id">) }));
        rows.sort((a, b) => millis(b) - millis(a));
        setOrders(rows);
        setLoading(false);
      },
      () => {
        setOrders([]);
        setLoading(false);
      },
    );
  }, [user, authLoading]);

  return { orders, loading };
}
