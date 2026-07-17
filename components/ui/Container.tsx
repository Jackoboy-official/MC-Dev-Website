import { cn } from "@/lib/utils/cn";

/** Centered max-width content column with the brand gutter. */
export function Container({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-[1120px] px-7", className)}>
      {children}
    </div>
  );
}
