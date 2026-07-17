"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShoppingCart, Check, Loader2, Download } from "lucide-react";
import { useCart, type CartItem } from "@/lib/cart/CartProvider";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Button } from "@/components/ui/Button";

export function AddToCartButton({ item }: { item: CartItem }) {
  const router = useRouter();
  const { user } = useAuth();
  const { add, has, clear, sellers } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const free = !item.price || item.price <= 0;
  const inCart = has(item.id);

  /** Add, replacing the cart first if it belongs to a different creator. */
  function addSingleSeller() {
    if (item.creatorId && sellers.length > 0 && !sellers.includes(item.creatorId)) {
      const ok = window.confirm(
        "Your cart has items from another creator, and checkout is one creator at a time. Replace your cart with this item?",
      );
      if (!ok) return false;
      clear();
    }
    add(item);
    return true;
  }

  async function getFree() {
    if (!user) {
      router.push(`/signin?next=${encodeURIComponent(`/l/${item.type}/${item.id}`)}`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/claim-free", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: item.id, type: item.type }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      router.push("/account/library");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't add this item.");
      setBusy(false);
    }
  }

  if (free) {
    return (
      <div>
        <Button onClick={getFree} size="lg" className="w-full rounded-full" disabled={busy}>
          {busy ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <><Download size={17} aria-hidden /> Get it free</>}
        </Button>
        {error && <p className="mt-2 text-center text-[0.82rem] text-danger">{error}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      <Button
        onClick={() => {
          if (addSingleSeller()) router.push("/checkout");
        }}
        size="lg"
        className="w-full rounded-full"
      >
        Buy now
      </Button>
      {inCart ? (
        <Link
          href="/cart"
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-grove-500 px-6 py-3 text-[0.9rem] font-semibold text-grove-200"
        >
          <Check size={16} aria-hidden />
          In cart — view
        </Link>
      ) : (
        <Button onClick={() => addSingleSeller()} variant="outline" size="lg" className="w-full rounded-full">
          <ShoppingCart size={16} aria-hidden />
          Add to cart
        </Button>
      )}
    </div>
  );
}
