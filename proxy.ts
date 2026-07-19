import { NextResponse, type NextRequest } from "next/server";
import { edgeGetDoc } from "@/lib/firebase/edge";
import { verifyFirebaseIdToken, type VerifiedToken } from "@/lib/firebase/auth-edge";
import type { SiteConfig, UserDoc } from "@/lib/data/types";
import { isAdminUser } from "@/lib/data/types";

/**
 * Edge proxy (formerly the `middleware` convention) — the single choke point
 * the rebuild plan calls for, replacing the scattered client-side checks in the
 * legacy `mcdev-core.js`:
 *
 *   1. Host routing — `name.mcdev.store` and verified custom domains rewrite to
 *      the `/@handle` storefront; the apex serves the main app.
 *   2. Maintenance mode — `site_config/global.maintenanceMode` gates the site,
 *      with admins and status pages exempt.
 *   3. Auth / role / ban guards — gated route groups require a valid session;
 *      `/admin` requires the admin claim; banned/suspended users are diverted.
 *
 * Runs in the edge runtime: only edge-safe helpers (REST reads + `jose`), never
 * the Admin SDK.
 */

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "mcdev.store";
const SESSION_COOKIE = "__session";

/** Hosts that always mean "the main app", never a storefront. */
function isAppHost(hostname: string): boolean {
  return (
    hostname === ROOT_DOMAIN ||
    hostname === `www.${ROOT_DOMAIN}` ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".workers.dev") ||
    hostname.endsWith(".pages.dev")
  );
}

/** Paths that must never be treated as maintenance-gated or rewritten. */
function isStatusPath(pathname: string): boolean {
  return (
    pathname.startsWith("/maintenance") ||
    pathname.startsWith("/banned") ||
    pathname.startsWith("/suspended") ||
    pathname.startsWith("/appeal")
  );
}

// Short-lived in-memory caches (per edge isolate) so we don't read Firestore on
// every request. Correctness is eventual within the TTL — fine for a flag.
let _cfg: { value: SiteConfig | null; expires: number } | undefined;
async function getSiteConfig(): Promise<SiteConfig | null> {
  if (_cfg && _cfg.expires > Date.now()) return _cfg.value;
  const value = await edgeGetDoc<SiteConfig>("site_config/global").catch(() => null);
  _cfg = { value, expires: Date.now() + 30_000 };
  return value;
}

function redirect(req: NextRequest, path: string): NextResponse {
  const url = req.nextUrl.clone();
  url.pathname = path;
  url.search = "";
  return NextResponse.redirect(url);
}

function subdomainOf(hostname: string): string | null {
  if (!hostname.endsWith(`.${ROOT_DOMAIN}`)) return null;
  const sub = hostname.slice(0, -1 * (ROOT_DOMAIN.length + 1));
  if (!sub || sub === "www" || sub === "api") return null;
  return sub;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hostname = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();

  // ── 1. Host routing: storefront rewrite ─────────────────────────────────
  // A storefront host serves the same app under `/@handle`, transparently.
  if (!isAppHost(hostname) && !pathname.startsWith("/@") && !pathname.startsWith("/api")) {
    let handle: string | null = subdomainOf(hostname);
    if (!handle) {
      // Custom domain — resolve via the `domains/{host}` lookup.
      const domain = await edgeGetDoc<{ handle?: string; status?: string }>(
        `domains/${hostname}`,
      ).catch(() => null);
      if (domain?.status === "verified" && domain.handle) handle = domain.handle;
    }
    if (handle) {
      const url = req.nextUrl.clone();
      url.pathname = `/@${handle}${pathname === "/" ? "" : pathname}`;
      return NextResponse.rewrite(url);
    }
  }

  // ── 2. Resolve identity once (used by maintenance + guards) ─────────────
  const token: VerifiedToken | null = await verifyFirebaseIdToken(
    req.cookies.get(SESSION_COOKIE)?.value,
  );

  // ── 3. Maintenance mode ─────────────────────────────────────────────────
  // Exempt: status pages, the whole admin surface (pages AND APIs — the
  // toggle lives there), and the sign-in path so an admin can get in at all.
  // APIs are fully exempt: they enforce their own auth, and Stripe webhooks
  // must never be redirected to an HTML page.
  const maintenanceExempt =
    isStatusPath(pathname) ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/signin");
  if (!maintenanceExempt) {
    const cfg = await getSiteConfig();
    if (cfg?.maintenanceMode === true) {
      // Admins pass: custom claim OR role:'admin'/isAdmin on the user doc
      // (the owner account has no custom claim — ADC can't set one).
      let admin = token?.admin === true;
      if (!admin && token) {
        const user = await edgeGetDoc<UserDoc>(`users/${token.uid}`).catch(() => null);
        admin = Boolean(user && isAdminUser(user));
      }
      if (!admin) return redirect(req, "/maintenance");
    }
  }

  // ── 4. Auth / role / ban guards on gated route groups ───────────────────
  const gated =
    pathname.startsWith("/account") ||
    pathname.startsWith("/studio") ||
    pathname.startsWith("/admin");

  if (gated) {
    if (!token) {
      const url = req.nextUrl.clone();
      url.pathname = "/signin";
      url.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }

    // Fetch the live user doc once — it drives both the admin-role gate and the
    // ban/suspension check (skipped on status pages, which must stay reachable).
    const user = !isStatusPath(pathname)
      ? await edgeGetDoc<UserDoc>(`users/${token.uid}`).catch(() => null)
      : null;

    // `/admin` allows EITHER the Firebase `admin` custom claim OR a
    // `role: 'admin'` / `isAdmin` user doc — so an owner can moderate before
    // the custom claim is ever set (matches lib/auth/admin-server.ts).
    if (pathname.startsWith("/admin") && !token.admin && !(user && isAdminUser(user))) {
      return redirect(req, "/");
    }

    // The studio is for creators. Everyone else gets the (friendly) gate —
    // /become-creator explains the two checks and flips the flag server-side.
    if (
      pathname.startsWith("/studio") &&
      user?.isCreator !== true &&
      !token.admin &&
      !(user && isAdminUser(user))
    ) {
      return redirect(req, "/become-creator");
    }

    if (!isStatusPath(pathname)) {
      if (user?.banned === true) return redirect(req, "/banned");
      if (user?.suspended === true) {
        const exp = user.suspendExpiresAt;
        const expMs =
          exp instanceof Date ? exp.getTime() : typeof exp === "number" ? exp : 0;
        const active = !expMs || expMs > Date.now();
        if (active) return redirect(req, "/suspended");
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  // Run on everything except Next internals and static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)"],
};
