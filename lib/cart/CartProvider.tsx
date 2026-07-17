"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export interface CartItem {
  id: string;
  type: string; // plugin | mod | model | mix | service
  name: string;
  price: number;
  image?: string;
  creatorId?: string;
  creatorName?: string;
}

interface CartState {
  items: CartItem[];
  count: number;
  subtotal: number;
  sellers: string[];
  add: (item: CartItem) => void;
  remove: (id: string) => void;
  clear: () => void;
  has: (id: string) => boolean;
}

const CartContext = createContext<CartState | null>(null);
const STORAGE_KEY = "mcdev_cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage after mount (avoids SSR mismatch).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      /* ignore malformed cart */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage full / unavailable — cart still works in memory */
    }
  }, [items, hydrated]);

  const value = useMemo<CartState>(() => {
    const subtotal = items.reduce((sum, i) => sum + (i.price || 0), 0);
    const sellers = [...new Set(items.map((i) => i.creatorId).filter(Boolean) as string[])];
    return {
      items,
      count: items.length,
      subtotal,
      sellers,
      add: (item) =>
        setItems((prev) => (prev.some((i) => i.id === item.id) ? prev : [...prev, item])),
      remove: (id) => setItems((prev) => prev.filter((i) => i.id !== id)),
      clear: () => setItems([]),
      has: (id) => items.some((i) => i.id === id),
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartState {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
