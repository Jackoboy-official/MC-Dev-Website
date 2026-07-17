import { cn } from "@/lib/utils/cn";

/** Formats a USD price; 0/absent renders as "Free". */
export function formatPrice(price: number): string {
  if (!price || price <= 0) return "Free";
  return Number.isInteger(price) ? `$${price}` : `$${price.toFixed(2)}`;
}

export function PriceTag({
  price,
  className,
  size = "md",
}: {
  price: number;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const free = !price || price <= 0;
  const sizes = {
    sm: "text-[0.82rem]",
    md: "text-[0.95rem]",
    lg: "text-xl",
  };
  return (
    <span
      className={cn(
        "font-display font-bold tabular-nums",
        sizes[size],
        free ? "text-lime" : "text-ink",
        className,
      )}
    >
      {formatPrice(price)}
    </span>
  );
}
