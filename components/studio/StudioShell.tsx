"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Package, Receipt, Wallet, Store, Loader2, TrendingUp, MailQuestion, MessagesSquare, Megaphone, Handshake, Tag, CalendarDays, Globe } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/utils/cn";

const NAV = [
  { href: "/studio", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/studio/storefront", label: "Storefront", icon: Store },
  { href: "/studio/listings", label: "Listings", icon: Package },
  { href: "/studio/orders", label: "Orders", icon: Receipt },
  { href: "/studio/jobs", label: "Jobs", icon: Handshake },
  { href: "/studio/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/studio/quotes", label: "Quotes", icon: MailQuestion },
  { href: "/studio/posts", label: "Posts", icon: MessagesSquare },
  { href: "/studio/discounts", label: "Discounts", icon: Tag },
  { href: "/studio/promote", label: "Promote", icon: Megaphone },
  { href: "/studio/analytics", label: "Analytics", icon: TrendingUp },
  { href: "/studio/domains", label: "Domain & team", icon: Globe },
  { href: "/studio/earnings", label: "Earnings", icon: Wallet },
];

export function StudioShell({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace(`/signin?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, router, pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 size={22} className="animate-spin text-ink-muted" aria-hidden />
      </div>
    );
  }

  // The storefront builder is a full-viewport editor — it takes the whole
  // screen (auth guard above still applies), no studio chrome around it.
  if (pathname.startsWith("/studio/storefront")) {
    return <>{children}</>;
  }

  return (
    <Container className="py-8 md:py-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 px-3.5 font-mono text-[0.66rem] font-bold uppercase tracking-[0.12em] text-ink-faint">
            Creator studio
          </p>
          <nav className="flex gap-1 overflow-x-auto lg:flex-col [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[0.88rem] font-medium transition-colors duration-200 ease-brand",
                    active ? "bg-surface-hover text-ink" : "text-ink-muted hover:text-ink",
                  )}
                >
                  <Icon size={17} strokeWidth={1.75} className={active ? "text-lime" : ""} aria-hidden />
                  {item.label}
                </Link>
              );
            })}
            {profile?.username && (
              <Link
                href={`/@${profile.username}`}
                className="mt-2 inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[0.88rem] font-medium text-ink-muted transition-colors hover:text-ink lg:border-t lg:border-line lg:pt-4"
              >
                <Store size={17} strokeWidth={1.75} aria-hidden />
                Your storefront
              </Link>
            )}
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </Container>
  );
}
