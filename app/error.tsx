"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";

/**
 * Global error boundary — whatever breaks server-side, visitors get a calm,
 * branded recovery screen instead of a crash. Errors still log for us.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[error-boundary]", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-[0.72rem] font-bold uppercase tracking-[0.12em] text-ink-faint">
        Something broke
      </p>
      <h1 className="mt-3 font-display text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold tracking-[-0.02em] text-ink">
        That didn&apos;t load right
      </h1>
      <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-ink-muted">
        Our side, not yours. Try again — if it keeps happening, we&apos;re probably already on it.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-full bg-grove-500 px-6 py-2.5 text-[0.9rem] font-bold text-white transition-colors hover:bg-grove-400"
        >
          <RefreshCw size={15} aria-hidden />
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex items-center rounded-full border border-line-strong px-6 py-2.5 text-[0.9rem] font-bold text-ink transition-colors hover:border-grove-500"
        >
          Go home
        </Link>
      </div>
      {error.digest && (
        <p className="mt-6 font-mono text-[0.68rem] text-ink-faint">ref {error.digest}</p>
      )}
    </div>
  );
}
