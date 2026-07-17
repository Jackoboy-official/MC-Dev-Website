"use client";

import Link from "next/link";
import Image from "next/image";
import { ShoppingCart, X, Lock } from "lucide-react";
import { useCart } from "@/lib/cart/CartProvider";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PriceTag, formatPrice } from "@/components/ui/PriceTag";

export default function CartPage() {
  const { items, subtotal, remove } = useCart();

  if (items.length === 0) {
    return (
      <Container className="py-14">
        <h1 className="mb-8 font-display text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold tracking-[-0.02em] text-ink">
          Your cart
        </h1>
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          body="Find a plugin, mod, model, or modpack you love and it'll land here, ready to check out."
          action={{ label: "Browse the marketplace", href: "/browse" }}
        />
      </Container>
    );
  }

  const seller = items.find((i) => i.creatorName)?.creatorName;

  return (
    <Container className="py-10 md:py-14">
      <h1 className="mb-8 font-display text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold tracking-[-0.02em] text-ink">
        Your cart
      </h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <ul className="flex flex-col gap-3">
          {items.map((i) => (
            <li key={i.id} className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4">
              <span className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-raised">
                {i.image && (
                  <Image src={i.image} alt="" fill unoptimized sizes="96px" className="object-cover" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <Link href={`/l/${i.type}/${i.id}`} className="block truncate font-display text-[1rem] font-semibold text-ink hover:text-grove-200">
                  {i.name}
                </Link>
                {i.creatorName && <p className="truncate text-[0.8rem] text-ink-muted">by {i.creatorName}</p>}
              </div>
              <PriceTag price={i.price} />
              <button
                type="button"
                onClick={() => remove(i.id)}
                aria-label={`Remove ${i.name}`}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-faint transition-colors hover:bg-surface-hover hover:text-ink"
              >
                <X size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-line bg-surface-raised p-5">
            <div className="flex items-center justify-between">
              <span className="text-[0.9rem] text-ink-muted">Subtotal</span>
              <span className="font-display text-lg font-bold text-ink">{formatPrice(subtotal)}</span>
            </div>
            {seller && (
              <p className="mt-2 text-[0.78rem] text-ink-faint">
                From {seller} — checkout is per creator.
              </p>
            )}
            <Button href="/checkout" size="lg" className="mt-5 w-full rounded-full">
              Proceed to checkout
            </Button>
            <p className="mt-3 inline-flex w-full items-center justify-center gap-1.5 text-[0.76rem] text-ink-faint">
              <Lock size={12} aria-hidden />
              Secure checkout · 0% platform fee
            </p>
          </div>
        </aside>
      </div>
    </Container>
  );
}
