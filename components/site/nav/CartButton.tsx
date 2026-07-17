"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/lib/cart/CartProvider";

/** Nav cart icon with a live item count. */
export function CartButton() {
  const { count } = useCart();
  return (
    <Link
      href="/cart"
      aria-label={count > 0 ? `Cart, ${count} item${count === 1 ? "" : "s"}` : "Cart"}
      className="relative flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition-colors duration-200 ease-brand hover:bg-surface-hover hover:text-ink"
    >
      <ShoppingCart size={19} aria-hidden />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-grove-500 px-1 font-mono text-[0.6rem] font-bold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
