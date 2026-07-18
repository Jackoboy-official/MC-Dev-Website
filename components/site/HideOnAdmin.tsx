"use client";

import { usePathname } from "next/navigation";

/**
 * Hides the public site chrome (nav/footer) inside the admin panel — `/admin`
 * is a distinct back-office shell with its own sidebar, not a site page.
 */
export function HideOnAdmin({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return <>{children}</>;
}
