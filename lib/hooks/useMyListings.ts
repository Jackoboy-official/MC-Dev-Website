"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/AuthProvider";
import type { ListingType } from "@/lib/data/listings";

export interface MyListing {
  id: string;
  collection: string;
  type: ListingType;
  name: string;
  price: number;
  status: string;
  images: string[];
  downloads?: number;
  createdAt?: number;
}

const SOURCES: { collection: string; fallback: ListingType }[] = [
  { collection: "products", fallback: "plugin" },
  { collection: "models", fallback: "model" },
  { collection: "services", fallback: "service" },
];

function ms(v: unknown): number | undefined {
  if (v && typeof v === "object" && "seconds" in v) return (v as { seconds: number }).seconds * 1000;
  return typeof v === "number" ? v : undefined;
}

/** Live subscription to the current creator's listings across all collections. */
export function useMyListings() {
  const { user, loading: authLoading } = useAuth();
  const [listings, setListings] = useState<MyListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setListings([]);
      setLoading(false);
      return;
    }
    const byCollection: Record<string, MyListing[]> = {};
    const unsubs = SOURCES.map((s) =>
      onSnapshot(
        query(collection(db(), s.collection), where("creatorId", "==", user.uid)),
        (snap) => {
          byCollection[s.collection] = snap.docs.map((d) => {
            const data = d.data();
            const t =
              s.collection === "products"
                ? data.type === "mod" || data.type === "asset"
                  ? data.type
                  : "plugin"
                : s.fallback;
            return {
              id: d.id,
              collection: s.collection,
              type: t as ListingType,
              name: data.title || data.name || "Untitled",
              price: typeof data.price === "number" ? data.price : 0,
              status: data.status || "pending_review",
              images: data.images || (data.thumbnail ? [data.thumbnail] : []),
              downloads: data.downloads,
              createdAt: ms(data.createdAt),
            };
          });
          const merged = Object.values(byCollection).flat().sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
          setListings(merged);
          setLoading(false);
        },
        () => setLoading(false),
      ),
    );
    return () => unsubs.forEach((u) => u());
  }, [user, authLoading]);

  return { listings, loading };
}
