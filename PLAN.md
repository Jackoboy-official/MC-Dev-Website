# MC Dev Store — Rebuild Plan

> Status: **DRAFT FOR APPROVAL**. No application code is written until this is signed off.
> Companion doc: [PRODUCT.md](PRODUCT.md) (strategy, voice, principles).

---

## 1. Decisions locked

| Decision | Choice | Why |
|---|---|---|
| Framework | **Next.js 15 (App Router) + TypeScript** | Only option that does SSR/SEO marketing **and** an app-grade storefront builder + dashboards in one codebase. |
| Styling | **Tailwind CSS v4 + CSS-variable design tokens** | Fast, consistent, encodes the existing Grove/Lime/Stone system; no drift. |
| Backend | **Keep Firebase** (Auth, Firestore, Storage, Cloud Functions) | Working, paid-for, rules + Stripe functions already built. Reuse, don't rewrite. |
| Payments | **Stripe Connect** (payouts) + **Checkout** (one-off) + **Billing** (subscriptions, new) | Server-authoritative money, already partly built. |
| Storefront URLs | `/@name` for everyone; **subdomain + custom domain = paid** | Clear upgrade incentive; middleware maps domains → storefront. |
| Revenue | **0% sale fee forever**; earn from subscriptions + promotion credits + ads | The brand promise stays intact. |
| Quality bar | Public marketplace **and** app surfaces held equally high | No weak surface. |
| Voice | Developer-native baseline, bold hero moments | Confirmed. |
| Content honesty | **Zero fabricated data** — real empty states, real founding creators at launch | Pre-launch reality. |
| Hosting | **Cloudflare** — Next.js on Workers (OpenNext adapter) + **Cloudflare for SaaS** for per-creator custom domains | Best-in-class custom-hostname support for the domain perk; privileged writes stay in Cloud Functions, so edge-runtime limits don't bite. |
| Ads | **Self-serve house Ad Engine** — creators build campaigns, pay with promotion credits | On-brand, trackerless, and a usage-scaling revenue stream on top of subscriptions. |
| Subscription prices | **$0 / $9 / $24** (Free / Pro / Pro Max) | Confirmed. |
| DNS | `mcdev.store` owned, DNS controllable | Confirmed — enables subdomains + custom domains. |

### Remaining sub-decisions (small, not blocking)
1. **Registrar/DNS location** — confirm `mcdev.store` is on (or can move to) **Cloudflare DNS** so Cloudflare for SaaS handles custom hostnames.
2. **Transactional email provider** — Resend / Postmark / etc. (needed at Phase 3/4 for receipts + notifications).
3. **Edge-hosting fallback** — if we hit a hard Workers limitation, the Next app can run on a Node host *behind* Cloudflare with zero user-facing change. Noted as insurance, not the plan.

---

## 2. Architecture

```
apps/web (Next.js App Router)
├── app/
│   ├── (marketing)/        # SSG/ISR: home, pricing, about, legal, news
│   ├── (shop)/             # ISR/SSR: browse, search, listing pages
│   ├── (account)/          # auth-gated buyer dashboard
│   ├── (creator)/          # auth-gated creator studio + storefront builder
│   ├── (admin)/            # role-gated SHIELD admin
│   ├── @[handle]/          # public creator storefront (SSR/ISR)
│   ├── api/                # route handlers (webhooks, OG images, download tokens)
│   └── middleware.ts       # domain/subdomain → storefront rewrite; auth/role/ban guards
├── lib/
│   ├── firebase/           # client + admin SDK init, typed converters
│   ├── stripe/             # server clients, price catalog
│   ├── data/               # typed repositories (products, storefronts, subs, …)
│   └── design/             # tokens, cn(), motion primitives
├── components/             # design-system + feature components
functions/                  # existing Firebase Cloud Functions (ported + extended)
```

- **Rendering strategy**: marketing = static/ISR; storefronts + listings = ISR with on-demand revalidation when a creator publishes (fast + SEO + fresh). Dashboards = client/SSR with auth.
- **Data access**: live app surfaces read via the Firebase Web SDK (client). Public SSR/ISR pages read via **edge-compatible Firestore** (Firestore Lite SDK / REST) so they run on Cloudflare Workers with no Admin-SDK dependency. **Every write that touches money or trust runs in a Firebase Cloud Function** (full Node + Admin SDK) — never on the edge, never on the client. Server-side ID-token verification on the edge uses `jose` against Google's public keys (or a session-cookie Function).
- **Middleware / edge routing** resolves: custom hostname (via Cloudflare for SaaS) → creator; `name.mcdev.store` → creator; and enforces auth, email-verification, role, and ban/suspend redirects centrally (replacing the scattered client checks in today's `mcdev-core.js`).
- **Type-safe data model**: one `types/` package; Firestore converters so every read/write is typed.

---

## 3. Design system (port + evolve, don't restart)

Identity is preserved (your committed brand colors win). Evolutions are additive.

- **Color** — keep Grove (primary `#1A8049`), Lime accent (`#8FC740`), Stone neutrals, dark base `#101010`. Re-express as **OKLCH tokens** for perceptually even ramps and reliable contrast. Add semantic roles: `--surface`, `--surface-raised`, `--ink`, `--ink-muted`, `--line`, `--brand`, `--accent`, plus status (success/warn/danger/info) tuned to the dark base. **Light mode for storefronts** (creators can offer a light theme) built as a token flip.
- **Type** — keep Bricolage Grotesque (display) / Hanken Grotesk (body) / Space Mono (labels & numerics). Fix the register's overuse of the mono uppercase eyebrow (currently on every section — an AI tell); keep it as a *deliberate* system element, not a per-section reflex.
- **Motion** — exponential ease-out (already in `--ease`), reduced-motion alternatives everywhere, purposeful reveals (not one uniform fade on every block). Library (`motion`) only where hand-rolled CSS falls short (builder drag, storefront transitions).
- **Components** — a real library: Button, Input/Field, Select, Dialog (native `<dialog>`/popover to avoid clipping), Tabs, Toast, Card (used sparingly — not the lazy default), Badge/TierBadge, Avatar, PriceTag, ListingCard, StatTile, Table, EmptyState, FileDropzone, Stepper/Wizard, Menu, Tooltip, Skeleton.
- **DESIGN.md** — generated via `/impeccable document` once tokens land, so future work stays on-brand.

---

## 4. Full route map (information architecture)

**Public / marketing** — `/` (landing), `/pricing`, `/about`, `/news` + `/news/[slug]`, `/contact`, `/compare`, legal (`/terms`, `/privacy`, `/dmca`, `/license-templates`), status pages (`/maintenance`, `/banned`, `/suspended`, `/appeal`, `/404`).

**Discovery / shop** — `/browse` (all), `/browse/plugins`, `/browse/mods`, `/browse/models`, `/browse/mixes`, `/browse/services`, `/search`, listing detail `/l/[type]/[id]` (plugin/mod/model/mix/service), category & tag pages.

**Creator storefront (public)** — `/@[handle]` (home), `/@[handle]/[listing]`, `/@[handle]/about`, `/@[handle]/reviews`, `/@[handle]/posts`, plus `name.mcdev.store` and custom domain (paid) resolving to the same.

**Auth** — `/signin`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email`, `/onboarding` (role + storefront claim).

**Buyer account** — `/account` (overview), `/account/library` (+ downloads/licenses), `/account/orders` + `/account/orders/[id]`, `/account/wishlist`, `/account/messages`, `/account/notifications`, `/account/settings`, `/account/billing` (their own subscription).

**Creator studio** — `/studio` (dashboard), `/studio/listings` (+ create/edit wizards per type), `/studio/orders`, `/studio/earnings` (+ Connect payouts), `/studio/analytics`, `/studio/storefront` (**the builder**), `/studio/promote` (credits), `/studio/subscription`, `/studio/quotes`, `/studio/calendar`, `/studio/posts`, `/studio/team` (Pro Max), `/studio/settings`.

**Admin (SHIELD)** — `/admin` overview, `/admin/users`, `/admin/listings` (moderation queue), `/admin/reports`, `/admin/verification`, `/admin/dmca`, `/admin/news`, `/admin/announcements`, `/admin/settings` (maintenance/flags), `/admin/logs`.

---

## 5. Data model (Firestore — reuse + additions)

**Reused** (from current app): `users`, `usernames`, `products`, `services`, `mixes`, `models`, `reviews`, `orders`, `quotes`, `appointments`, `promoted_listings`, `credit_transactions`, `notifications`, `conversations/*`, `reports`, `verification_requests`, `dmca_requests`, `creator_applications`, `support_tickets`, `news_articles`, `site_config`, `contact_messages`, `waitlist`.

**New / extended**
- `users.subscription` — `{ tier: 'free'|'pro'|'promax', status, stripeSubscriptionId, currentPeriodEnd, seats }`.
- `storefronts/{uid}` — full builder config: theme (preset + token overrides, light/dark), sections (ordered blocks: hero, featured, grid, about, posts, custom HTML for Pro Max), layout, custom accent, fonts, badge on/off, SEO meta, published vs draft.
- `domains/{domain}` — `{ uid, type: 'subdomain'|'custom', status: 'pending'|'verified', verifiedAt }` for middleware lookup.
- `follows/{buyerId_creatorId}` — subscriber/follower system (Pro subscriber toolkit).
- `discount_codes/{id}` — creator sales/coupons (Pro).
- `analytics_events` (or aggregate docs) — storefront/listing views, sources, conversions (privacy-safe, no third-party trackers).
- **Ad Engine**: `ad_campaigns/{id}` (advertiserId, subject listing/storefront, placements[], targeting, budget in credits, schedule, status, moderation state); `ad_creatives/{id}` (headline/image/CTA, review status); `ad_placements` index (what renders where, quality-floored, suppressed for Pro+); `ad_events` (impressions/clicks, aggregated for advertiser analytics). Spend debits credits via the atomic Cloud Function.
- `licenses/{id}` — issued license records per purchase (license-protected downloads).

**Migration**: same Firestore project, so existing docs keep working; new fields are additive with safe defaults. A one-time backfill sets `subscription.tier='free'` and seeds `storefronts` from existing profile fields.

---

## 6. Feature specs by domain

### 6.1 Discovery & marketplace
Home discovery, category browse, faceted search (type, MC version/loader compatibility, price, rating, tags), sorting (relevant/new/top). Listing detail pages per type with gallery, compatibility ("Scanned · Paper 1.21"), changelog, reviews, license terms, related items, add-to-cart / buy / wishlist, and a creator mini-card. **Honest states**: empty categories and zero-review listings look intentional, never faked.

### 6.2 Creator storefronts + the Storefront Builder ★
The standalone-site experience. Public storefront renders the creator's `storefronts` config server-side (SSR/ISR) with their theme, so it genuinely feels like *their* site.
- **Free**: pick from curated themes, set accent color, avatar, banner, bio, social links, featured listings, light/dark; lives at `/@name`; carries a small "Made with MC Dev" badge + house ads.
- **Pro**: full drag-to-arrange **builder** (add/reorder/configure sections), custom fonts, richer hero, remove badge, ad-free, **subdomain**, discount codes, follower/subscriber toolkit, branded receipts.
- **Pro Max**: **custom domain**, custom CSS / near-white-label, team seats, API. 
Builder is a real app: live preview, draft vs publish, revert, mobile preview. Everything is usable and good on Free — the *depth* is the upgrade.

### 6.3 Subscriptions ★ (money-critical — see §7 + §8)
Stripe Billing. Upgrade/downgrade/cancel with proration; webhook-driven tier changes; feature gating read from `users.subscription.tier` (server-enforced, not just UI). Grace handling on payment failure. Self-serve billing portal.

### 6.4 Checkout, credits, escrow, payouts ★ (money-critical)
- **Cart + Checkout**: single-seller Stripe Checkout (already built); prices re-derived server-side; orders/library written by webhook only. Extend toward multi-seller (split into per-seller sessions) as a fast-follow.
- **Promotion credits**: buy via Checkout; spend via the `promoteListing` function (atomic). Already built — port intact.
- **Services escrow**: milestone-based hold/release for custom-work orders (buyer approves → funds release). New Connect flow with clear buyer/creator states.
- **Payouts**: Connect Express onboarding (built); earnings dashboard with balance, pending, paid, and payout status synced by webhook.

### 6.5 Buyer experience
Library with license-protected, tokenized downloads (signed, time-limited URLs via a route handler — not public Storage links); order history + receipts; wishlist; purchase updates/changelogs from followed creators; reviews after purchase.

### 6.6 Creator tools
Dashboard (real KPIs, honest zeros pre-sales); listing CRUD wizards per type with the **content scanner** (magic-byte image validation now; archive/.jar scanning as a hardening follow-up); orders & fulfillment; earnings/payouts; analytics (Free basic, Pro advanced); quotes; calendar/booking; community posts; team (Pro Max).

### 6.7 Trust & safety
Three-tier verification (Trusted / Proven / Expert) — earned, never bought; moderation queue (`pending_review` → `active`); reports; DMCA intake + workflow; bans/suspensions with appeals; malware/content scanning surfaced as concrete badges. **Centralized in middleware + Cloud Functions**, fixing today's scattered client-side checks.

### 6.8 Messaging & notifications
Buyer↔creator conversations (Firestore, real-time), notification center, email notifications for orders/messages/payouts (transactional email provider — sub-decision).

### 6.9 News/blog
Admin-authored `news_articles`, SSG/ISR, SEO'd.

### 6.10 Ad Engine (revenue) ★
A self-serve, in-house ad platform — creators build and run their own campaigns; no third-party ad networks or trackers.
- **Campaign builder**: pick the subject (a listing or the whole storefront), choose **placements** (discovery feed, category pages, search results, home spotlight, other creators' Free storefronts), set **targeting** (category, MC version/loader), set a **budget in promotion credits**, and a schedule.
- **Creative builder**: headline, image, CTA — every creative passes **admin moderation** before it can run (trust/safety: no misleading ads).
- **Pricing & spend**: credits-per-placement/day to start (deterministic, extends today's `promoteListing` function); can evolve to a CPM/CPC auction later. All spend debits credits atomically in a Cloud Function — money stays server-authoritative. Credits are bought with real money via Stripe Checkout, so the Ad Engine is a genuine, usage-scaling revenue line.
- **Trust guardrails**: every ad labeled **"Promoted"**; a **quality floor** (rating/scan/verification thresholds) so low-quality listings can't buy top slots; organic ranking stays relevance-first.
- **Ad-free perk**: Pro and Pro Max buyers and storefronts never see others' ads.
- **Advertiser analytics**: impressions, clicks, click-through and conversion, spend pacing, and remaining budget.

### 6.11 Admin (SHIELD)
Full re-implementation of users/listings/reports/verification/DMCA/news/announcements/maintenance/flags/audit-log with role-gated access via middleware + rules.

---

## 7. Subscription tier matrix (designed around "only scaling people need it")

Free is a complete business, not a trial. Paid unlocks **scale, brand, and automation**.

| Capability | Free ($0) | Pro (~$9/mo) | Pro Max (~$24/mo) |
|---|---|---|---|
| Platform sale fee | **0%** | 0% | 0% |
| Listings (all types) | Unlimited | Unlimited | Unlimited |
| Storefront URL | `/@name` | + `name.mcdev.store` | + **custom domain** |
| Storefront customization | Themes, accent, banner, bio, featured | **Full builder**, custom fonts, sections | **Custom CSS / near-white-label** |
| "Made with MC Dev" badge | Shown | Removable | Removed |
| Ads on your storefront | House ads | **Ad-free** | Ad-free |
| Analytics | Basic (30-day views/sales) | **Advanced** (sources, conversion, revenue, geo) | Advanced + export/API |
| Promotion credits | Buy à la carte | Monthly included allotment | Larger allotment |
| Discount codes / sales | — | ✓ | ✓ |
| Subscriber/follower toolkit | — | ✓ | ✓ |
| Team seats | — | — | ✓ |
| API access | — | — | ✓ |
| Support | Community | Priority | Priority + |

Guardrails: search ranking is **relevance/quality first**; promotion is always labeled and never silently outranks better results — protects the buyer trust the whole brand rests on.

---

## 8. Money surfaces must-work-perfectly checklist

- Every price re-derived **server-side** from Firestore; client prices never trusted (already the pattern — preserved).
- All money/credit/subscription/payout writes happen **only** in Cloud Functions via Admin SDK; Firestore rules forbid client writes to `subscription`, `promotionCredits`, `promoted_listings`, order/library records.
- **Webhook idempotency**: dedupe on Stripe event id; safe retries; every handler idempotent.
- **Subscription lifecycle**: created/updated/canceled/past_due all handled; tier flips on `customer.subscription.*`; downgrade revokes gated features cleanly (e.g. custom domain parked, not deleted).
- **Refunds/chargebacks**: revoke library access + notify; recorded in ledger.
- **Tax**: Stripe Tax evaluated for subscriptions.
- **Reconciliation**: `credit_transactions` and order records form an auditable ledger.
- Signed, expiring **download tokens** so purchased files can't be shared via raw URLs.

---

## 9. Security fixes carried in from the current code review

- **Storage rules**: today any authed user can write to *any* `products/{id}` or `services/{id}` path. Rebuild ties uploads to the listing's `creatorId`.
- **`orders` create rule** is currently open (`if isAuthenticated()`); rebuild routes order creation exclusively through the webhook/Admin SDK and tightens the rule.
- **Maintenance-mode listener** currently never unsubscribes; middleware replaces it cleanly.
- Port all existing rules, then harden per above; add rules for the new collections (`storefronts`, `domains`, `follows`, `discount_codes`, `licenses`).

---

## 10. Cross-cutting: SEO, performance, a11y

- SEO: SSR/ISR public pages, per-page metadata, OG image route handlers, sitemap, schema.org (Organization/WebSite/Product/Offer/Review — real data only).
- Performance: image optimization (`next/image`), route-level code splitting, font strategy (preload, `font-display: swap`), Core Web Vitals budget.
- Accessibility: WCAG 2.1 AA, keyboard paths, focus-visible, reduced-motion, verified contrast, non-color status signals (per PRODUCT.md).

---

## 11. Phased delivery

Each phase ends with something real, deployed, and tested. Nothing ships with placeholder data.

- **Phase 0 — Foundation**: Next.js app scaffold, design tokens + core component library, Firebase client/admin wiring, middleware (auth/role/ban/domain), CI + deploy target. *Exit: a themed, navigable shell deployed.*
- **Phase 1 — Public marketplace**: landing (bold hero), pricing, browse/search, listing detail pages, news, legal. Real-data reads, honest empty states. *Exit: buyers can discover.*
- **Phase 2 — Auth, accounts & storefronts (read)**: signup/onboarding, buyer account/library, public creator storefront rendering from config. *Exit: `/@name` storefronts live.*
- **Phase 3 — Money core**: cart, Stripe Checkout, credits, Connect payouts, webhook-driven orders/library, signed downloads. *Exit: a real purchase works end-to-end.*
- **Phase 4 — Creator studio**: dashboard, listing wizards + scanner, orders, earnings, basic analytics, quotes/calendar/posts. *Exit: a creator can run their business.*
- **Phase 5 — Subscriptions + storefront builder**: Stripe Billing, tier gating, the full drag builder, subdomain, custom domain, ad-free, discount codes, advanced analytics, follower toolkit. *Exit: the scaling story is real.*
- **Phase 6 — Trust, admin, Ad Engine, escrow, polish**: SHIELD admin, verification, DMCA, reports, the self-serve **Ad Engine** (campaign + creative builders, moderation, advertiser analytics), services escrow, i18n-readiness, `/impeccable audit` + `polish` pass across every surface. *Exit: launch-ready.*

---

## 12. Risks & honest caveats

- **Scope**: this is a multi-week, multi-session build. The phase plan makes it shippable incrementally rather than one giant drop.
- **Hosting/domains**: custom domains + wildcard subdomains need DNS control and a hosting choice (§1 sub-decision 1). This gates Phase 5's domain perks, not earlier phases.
- **Stripe test → live**: subscriptions and escrow need Stripe configuration and webhook secrets; we build/test in test mode first.
- **Email**: transactional email needs a provider (Resend/Postmark/etc.) — a small sub-decision at Phase 3/4.
- **Data migration**: additive and low-risk since we stay on the same Firestore project.

---

## 13. What I need from you to start

All major decisions are now locked (§1). Remaining, non-blocking:
1. Confirm `mcdev.store` is on (or can move to) **Cloudflare DNS**.
2. Transactional email provider (can decide at Phase 3).

**On your "approved — go", I start Phase 0** (Next.js scaffold + design tokens + component library + Firebase/Cloudflare wiring + middleware) and check in at every phase boundary.
