"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Library,
  Receipt,
  Settings,
  CreditCard,
  Store,
  LogOut,
  Loader2,
  MessageSquare,
  Bell,
  Handshake,
} from "lucide-react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/utils/cn";

const NAV = [
  { href: "/account", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/account/library", label: "Library", icon: Library },
  { href: "/account/hires", label: "Hires", icon: Handshake },
  { href: "/account/messages", label: "Messages", icon: MessageSquare },
  { href: "/account/notifications", label: "Notifications", icon: Bell },
  { href: "/account/orders", label: "Orders", icon: Receipt },
  { href: "/account/credits", label: "Credits", icon: CreditCard },
  { href: "/account/billing", label: "Billing", icon: CreditCard },
  { href: "/account/settings", label: "Settings", icon: Settings },
];

export function AccountShell({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, signOut } = useAuth();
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

  const handle = profile?.username;

  return (
    <Container className="py-8 md:py-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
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
          </nav>

          <div className="mt-4 hidden flex-col gap-1 border-t border-line pt-4 lg:flex">
            {handle && (
              <Link
                href={`/@${handle}`}
                className="inline-flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[0.88rem] font-medium text-ink-muted transition-colors hover:text-ink"
              >
                <Store size={17} strokeWidth={1.75} aria-hidden />
                Your storefront
              </Link>
            )}
            <button
              type="button"
              onClick={() => signOut()}
              className="inline-flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[0.88rem] font-medium text-ink-muted transition-colors hover:text-ink"
            >
              <LogOut size={17} strokeWidth={1.75} aria-hidden />
              Sign out
            </button>
          </div>
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </Container>
  );
}
