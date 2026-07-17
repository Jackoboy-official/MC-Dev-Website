"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";

export interface LibraryItem {
  id: string;
  name: string;
  type: string;
  creator?: string;
  price?: number;
  purchasedDate?: string;
  href?: string;
  listingId?: string;
}

/**
 * Live subscription to the buyer's library (`users/{uid}/library/data.items`) —
 * the canonical, deduped list of everything they own, written by the webhook /
 * free-claim route. Empty until a purchase exists.
 */
export function useLibrary() {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    return onSnapshot(
      doc(db(), "users", user.uid, "library", "data"),
      (snap) => {
        setItems(snap.exists() ? ((snap.data().items as LibraryItem[]) ?? []) : []);
        setLoading(false);
      },
      () => {
        setItems([]);
        setLoading(false);
      },
    );
  }, [user, authLoading]);

  return { items, loading };
}
