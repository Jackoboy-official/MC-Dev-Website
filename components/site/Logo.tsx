import Link from "next/link";
import { cn } from "@/lib/utils/cn";

/** MC Dev wordmark: the ">" prompt + a blinking underscore cursor. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="MC Dev Store — home"
      className={cn(
        "inline-flex items-center gap-2.5 font-display text-[1.15rem] tracking-[-0.01em] text-ink",
        className,
      )}
    >
      <svg width="26" height="26" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path
          d="M8 13L17 20L8 27"
          stroke="var(--color-grove-500)"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="20"
          y1="28"
          x2="32"
          y2="28"
          stroke="var(--color-grove-500)"
          strokeWidth="4.5"
          strokeLinecap="round"
          className="logo-cursor"
        />
      </svg>
      <span>
        MC <strong className="font-extrabold">Dev</strong>
      </span>
    </Link>
  );
}
