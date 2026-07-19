"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ChevronDown, Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";
import { CATEGORIES, BROWSE_SHORTCUTS } from "@/lib/data/categories";
import { BrowseMenu } from "./nav/BrowseMenu";
import { SearchOverlay } from "./nav/SearchOverlay";
import { useAuth } from "@/lib/auth/AuthProvider";
import { AccountMenu } from "./nav/AccountMenu";
import { NotificationBell } from "./nav/NotificationBell";
import { CartButton } from "./nav/CartButton";

const LINKS = [
  { href: "/browse/services", label: "Hire" },
  { href: "/jobs", label: "Jobs" },
  { href: "/forums", label: "Forums" },
  { href: "/pricing", label: "Pricing" },
  { href: "/news", label: "News" },
];

export function Nav() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const browseRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Subtle elevation once the page moves under the floating bar.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close everything on route change.
  useEffect(() => {
    setBrowseOpen(false);
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // "/" opens search from anywhere (unless typing); Escape closes Browse.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing =
        el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
      if (e.key === "/" && !typing && !searchOpen) {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") setBrowseOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [searchOpen]);

  const openBrowse = () => {
    clearTimeout(closeTimer.current);
    setBrowseOpen(true);
  };
  const scheduleCloseBrowse = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setBrowseOpen(false), 140);
  };

  const isActive = (href: string) => pathname.startsWith(href);

  return (
    <>
      <header className="pointer-events-none sticky top-0 z-40 px-4 pt-3 sm:pt-4">
        <div className="pointer-events-auto mx-auto w-full max-w-[1180px]">
          <div
            className={cn(
              "flex items-center gap-1.5 rounded-full border border-line bg-surface-raised/80 p-1.5 pl-3 backdrop-blur-xl transition-shadow duration-300 ease-brand",
              scrolled && "shadow-[0_10px_40px_-12px_rgba(0,0,0,0.7)]",
            )}
          >
            <Logo className="mr-1 shrink-0" />

            {/* ── Desktop cluster ── */}
            <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
              <div
                ref={browseRef}
                className="relative"
                onMouseEnter={openBrowse}
                onMouseLeave={scheduleCloseBrowse}
              >
                <button
                  type="button"
                  aria-expanded={browseOpen}
                  aria-haspopup="true"
                  onClick={() => setBrowseOpen((v) => !v)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[0.88rem] font-medium transition-colors duration-200 ease-brand",
                    browseOpen ? "bg-surface-hover text-ink" : "text-ink-muted hover:text-ink",
                  )}
                >
                  Browse
                  <ChevronDown
                    size={15}
                    className={cn(
                      "transition-transform duration-300 ease-brand",
                      browseOpen && "rotate-180",
                    )}
                    aria-hidden
                  />
                </button>

                <div
                  className={cn(
                    "absolute left-0 top-[calc(100%+0.6rem)] origin-top transition-all duration-200 ease-brand",
                    browseOpen
                      ? "visible translate-y-0 opacity-100"
                      : "invisible -translate-y-1 opacity-0",
                  )}
                >
                  <BrowseMenu onNavigate={() => setBrowseOpen(false)} />
                </div>
              </div>

              {LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "rounded-full px-3.5 py-2 text-[0.88rem] font-medium transition-colors duration-200 ease-brand",
                    isActive(l.href) ? "text-ink" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {l.label}
                </Link>
              ))}
            </nav>

            {/* ── Search trigger (desktop) ── */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="ml-auto hidden items-center gap-2 rounded-full border border-line bg-surface/60 py-2 pl-3 pr-2 text-[0.85rem] text-ink-faint transition-colors duration-200 ease-brand hover:border-line-strong hover:text-ink-muted lg:flex"
              aria-label="Search the marketplace"
            >
              <Search size={16} aria-hidden />
              <span className="pr-6">Search</span>
              <kbd className="rounded-md border border-line px-1.5 py-0.5 font-mono text-[0.7rem] text-ink-faint">
                /
              </kbd>
            </button>

            {/* ── Actions ── */}
            <div className="ml-auto flex items-center gap-1.5 lg:ml-1">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search"
                className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition-colors duration-200 ease-brand hover:bg-surface-hover hover:text-ink lg:hidden"
              >
                <Search size={19} aria-hidden />
              </button>

              <CartButton />

              {user ? (
                <>
                  <NotificationBell />
                  <AccountMenu />
                </>
              ) : (
                <>
                  <Link
                    href="/signin"
                    className="hidden rounded-full px-3.5 py-2 text-[0.88rem] font-medium text-ink-muted transition-colors duration-200 ease-brand hover:text-ink sm:block"
                  >
                    Sign in
                  </Link>
                  <Button href="/signup?intent=sell" size="sm" className="hidden rounded-full sm:inline-flex">
                    Start selling
                  </Button>
                </>
              )}

              <button
                type="button"
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((v) => !v)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors duration-200 ease-brand hover:bg-surface-hover lg:hidden"
              >
                {mobileOpen ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
              </button>
            </div>
          </div>

          {/* ── Mobile sheet ── */}
          <div
            className={cn(
              "pointer-events-auto mt-2 overflow-hidden rounded-3xl border border-line bg-surface-raised/95 backdrop-blur-xl transition-[max-height,opacity] duration-300 ease-brand lg:hidden",
              mobileOpen ? "max-h-[32rem] opacity-100" : "max-h-0 border-transparent opacity-0",
            )}
          >
            <div className="p-3">
              <div className="grid grid-cols-1 gap-1">
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <Link
                      key={cat.slug}
                      href={cat.href}
                      className="flex items-center gap-3 rounded-2xl p-2.5 transition-colors duration-200 ease-brand hover:bg-surface-hover"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-grove-700/60 bg-grove-800/50 text-grove-200">
                        <Icon size={17} strokeWidth={1.75} aria-hidden />
                      </span>
                      <span>
                        <span className="block text-[0.92rem] font-semibold text-ink">
                          {cat.name}
                        </span>
                        <span className="block text-[0.78rem] text-ink-muted">{cat.blurb}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-2 flex flex-wrap gap-2 border-t border-line px-1 pt-3">
                {[...LINKS, ...BROWSE_SHORTCUTS.map((s) => ({ href: s.href, label: s.label }))].map(
                  (l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      className="rounded-full border border-line px-3 py-1.5 text-[0.82rem] text-ink-muted transition-colors duration-200 ease-brand hover:text-ink"
                    >
                      {l.label}
                    </Link>
                  ),
                )}
              </div>

              <div className="mt-3 flex items-center gap-2">
                {user ? (
                  <>
                    <Button href="/account" variant="outline" size="md" className="flex-1 rounded-full">
                      Your account
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="md"
                      className="rounded-full"
                      onClick={() => {
                        setMobileOpen(false);
                        signOut();
                      }}
                    >
                      Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button href="/signin" variant="outline" size="md" className="flex-1 rounded-full">
                      Sign in
                    </Button>
                    <Button href="/signup?intent=sell" size="md" className="flex-1 rounded-full">
                      Start selling
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
