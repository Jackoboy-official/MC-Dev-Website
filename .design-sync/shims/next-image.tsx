import * as React from "react";
export default function Image({ src, alt = "", ...rest }: any) {
  const s = typeof src === "string" ? src : (src?.src ?? "");
  return <img src={s} alt={alt} {...rest} />;
}
