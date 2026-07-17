"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useCart } from "@/lib/cart/CartProvider";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/components/ui/PriceTag";

function Return() {
  const params = useSearchParams();
  const sessionId = params.get("session_id");
  const { clear } = useCart();
  const [state, setState] = useState<"loading" | "complete" | "open" | "error">("loading");
  const [total, setTotal] = useState(0);

  useEffect(() => {
    if (!sessionId) {
      setState("error");
      return;
    }
    fetch(`/api/checkout/session?session_id=${sessionId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "complete") {
          setTotal(d.total ?? 0);
          setState("complete");
          clear(); // purchase captured; the webhook owns the library write
        } else {
          setState("open");
        }
      })
      .catch(() => setState("error"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  return (
    <Container className="flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      {state === "loading" && <Loader2 size={28} className="animate-spin text-ink-muted" aria-hidden />}

      {state === "complete" && (
        <>
          <CheckCircle2 size={44} className="text-lime" aria-hidden />
          <h1 className="mt-5 font-display text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold tracking-[-0.02em] text-ink">
            Thank you — you&apos;re all set
          </h1>
          <p className="mt-3 max-w-md text-[1rem] text-ink-muted">
            Your order{total > 0 ? ` of ${formatPrice(total)}` : ""} is confirmed. Your files and
            licenses are in your library.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button href="/account/library" size="lg">Go to your library</Button>
            <Button href="/browse" variant="outline" size="lg">Keep browsing</Button>
          </div>
        </>
      )}

      {state === "open" && (
        <>
          <Loader2 size={40} className="animate-spin text-grove-300" aria-hidden />
          <h1 className="mt-5 font-display text-2xl font-extrabold text-ink">Finishing up…</h1>
          <p className="mt-3 max-w-md text-[0.95rem] text-ink-muted">
            Your payment is still processing. This can take a moment — your library updates
            automatically once it clears.
          </p>
          <Button href="/account/library" size="md" className="mt-8">Check your library</Button>
        </>
      )}

      {state === "error" && (
        <>
          <XCircle size={40} className="text-danger" aria-hidden />
          <h1 className="mt-5 font-display text-2xl font-extrabold text-ink">Something went wrong</h1>
          <p className="mt-3 max-w-md text-[0.95rem] text-ink-muted">
            We couldn&apos;t confirm this order. If you were charged, it&apos;ll still appear in your
            orders — otherwise try again.
          </p>
          <Button href="/cart" size="md" className="mt-8">Return to cart</Button>
        </>
      )}
    </Container>
  );
}

export default function CheckoutReturnPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center"><Loader2 size={22} className="animate-spin text-ink-muted" /></div>}>
      <Return />
    </Suspense>
  );
}
