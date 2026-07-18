import * as React from "react";
type Props = { href?: string | { pathname?: string } } & React.AnchorHTMLAttributes<HTMLAnchorElement>;
export default function Link({ href, children, ...rest }: Props) {
  const h = typeof href === "string" ? href : (href?.pathname ?? "#");
  return <a href={h} {...rest}>{children}</a>;
}
