import Link from "next/link";
import { cn } from "@/lib/utils/cn";

type Variant = "primary" | "outline" | "ghost" | "white";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold rounded-[--radius-md] " +
  "transition-[background,border-color,transform,box-shadow] duration-200 ease-brand " +
  "cursor-pointer whitespace-nowrap select-none active:translate-y-px " +
  "disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-offset-2";

const variants: Record<Variant, string> = {
  primary: "bg-grove-500 text-white hover:bg-grove-400 hover:-translate-y-px",
  outline:
    "bg-transparent text-ink border border-line-strong hover:border-grove-500 hover:text-grove-300",
  ghost: "bg-transparent text-ink-muted hover:text-ink hover:bg-surface-hover",
  white: "bg-white text-grove-800 font-bold hover:bg-grove-50 hover:-translate-y-px",
};

const sizes: Record<Size, string> = {
  sm: "text-[0.82rem] px-4 py-2",
  md: "text-[0.88rem] px-[22px] py-[11px]",
  lg: "text-[0.95rem] px-[30px] py-[14px] rounded-[--radius-lg]",
};

type CommonProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
};

type ButtonAsButton = CommonProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type ButtonAsLink = CommonProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string };

export function Button(props: ButtonAsButton | ButtonAsLink) {
  const { variant = "primary", size = "md", className, children } = props;
  const classes = cn(base, variants[variant], sizes[size], className);

  if ("href" in props && props.href !== undefined) {
    const { href, variant: _v, size: _s, className: _c, children: _ch, ...rest } = props;
    return (
      <Link href={href} className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  const { variant: _v, size: _s, className: _c, children: _ch, href: _h, ...rest } =
    props as ButtonAsButton;
  return (
    <button className={classes} {...rest}>
      {children}
    </button>
  );
}
