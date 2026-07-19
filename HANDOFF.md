# MC Dev Store — Master Handoff

Everything needed to pick up this project cold. Written for whoever continues it
next (hi, Fable 5). Last updated 2026-07-18 (evening), after the project became
**feature-complete** and the **polish pass** landed.

## 0-bis. The 2026-07-18 polish pass (commits 6234e6d…5284d92, pushed)

- **Modpacks (mixes) retired** from all UI; new **Asset** listing type
  (worlds/schematics/setups, stored in `products`, type `asset`, `/browse/assets`).
- **Browse/search rebuilt Modrinth-style**: `FilterSidebar` (categories, price,
  mc-version/loader facets w/ counts, mobile disclosure), `ListingRow` rows,
  `BrowseToolbar` (search-within + sort + count), ad slot integrated; facets in
  `lib/data/listings.ts` (`computeFacets`, extended `applyBrowseParams`).
- **Two-step signup**: `SignupFlow` asks hire/buy vs sell first; `?intent=sell`
  deep link (all Start-selling CTAs); intent saved on the user doc.
- **Jobs board**: `/jobs` post → creator quotes → accept → escrow funding
  (`/hire/job/[id]`, checkout `type:"escrow"+jobId` re-derives price from the
  ACCEPTED application; webhook writes `escrow_orders` w/ `jobId`, flips post
  to `funded`). Collections: `job_posts` + `applications` subcoll. All
  reads/writes server-side (`lib/data/jobs.ts`, `/api/jobs`).
- **Storefront engine (the big one)**: multi-page mini-websites on
  `users.storefront.pages` (blocks: hero, listings grid/carousel, linktree,
  text, image, updates, CTA, sanitized custom HTML via `sanitize-html`).
  Routes `/@handle` + `/@handle/[page]` (Node runtime now), page tabs,
  per-page SEO, legacy section layout still renders when no pages saved.
  Plan caps **enforced server-side**: free 2 / pro 3 / promax 5 +
  `users.storefrontExtraPages` (webhook-only grant, $5 one-time checkout
  `type:"storefront_page"`). Watermark: forced on free, Pro+ opt-in via
  `storefront.showWatermark`. Builder at `/studio/storefront`
  (`StorefrontBuilder`: pages rail, allowance meter, embedded buy-page
  checkout, drag block editor, Basic/Advanced HTML modes); settings'
  old SectionBuilder replaced with a pointer.
- **Forums**: `/forums` (5 fixed categories in `lib/data/forums-shared.ts`),
  threads + replies (`forum_threads` + `replies` subcoll), `/api/forums`
  (create/reply + admin lock/pin/remove, audit-logged), inline SHIELD
  controls for admins.
- **Sitemap** now includes storefront handles (from `usernames`), `/jobs`,
  `/forums`, `/browse/assets`.
- **Data cleanup**: all 10 old test listings purged; stale ad campaign
  deleted; 6 fresh `_seed:true` dev listings exist (purge before launch).
  ⚠️ Legacy account quirk: owner uid `0v1il…` has `username:"_Jackoboy"` but
  its claim doc is `usernames/harry`; handle `jackoboy` belongs to uid
  `ChYhs…` (test pages data written there).
- **Rules re-released** to production (unchanged content, verified waitlist-safe).
- Build: green, ~104 routes. Everything pushed to `origin/rebuild/phases-0-3`.

---

## 0. TL;DR

- **MC Dev Store** (mcdev.store) — a **zero-fee marketplace** for the Minecraft
  development ecosystem. Creators sell plugins, mods, 3D models, modpacks
  ("mixes"), and services and **keep 100% of every sale**. Revenue = optional
  subscriptions, promotion credits, and a self-serve Ad Engine. **Never a sale
  commission.**
- **Status: feature-complete, pre-launch, NOT deployed.** The whole product
  surface from the plan is built and builds clean (96 routes, `tsc` + `next
  build` green). It has never been deployed to production; only the separate
  legacy **waitlist** at mcdev.store is live.
- **What's left is not features — it's shipping:** production deploy to
  Cloudflare (never tested on Workers), a real end-to-end paid-flow test pass, a
  security review, and pushing the branch to GitHub. Plus optional polish
  deepening and a few feature-depth items (§7).
- **Audience of PUBLIC pages = non-developer buyers** (server owners, players).
  Look must be unique/modern/minimalist/friendly — **never** a developer/terminal
  aesthetic. Brand: dark `#101010`, Grove green `#1A8049`, Lime `#8FC740`.
- **Never fabricate data** (no fake reviews/metrics/creators) — design honest
  empty states.

---

## 1. Repo & git

- **Location:** `C:\dev\mcdev-store` (moved 2026-07-11 from a FAT32 USB — NEVER
  build on the USB; it kills npm installs).
- **GitHub remote:** https://github.com/Jackoboy-official/MC-Dev-Website
- **Branch:** `rebuild/phases-0-3` — **NOT pushed to GitHub yet.** The only copy
  of all recent work is local. Pushing is a high-priority backup step.
- **Legacy static site** in `legacy/` (reference only; the SHIELD admin panel was
  rebuilt from `legacy/js/admin-core.js`).
- **Commit history (newest last):**
  - `241edaa` initial · `8804f7e` Phases 0–3 · `82506f7` Phase 4 + Phase 5
    billing · `106bbdd` Phase 5 storefront builder + posts
  - `8583261` finish Phase 5 section builder + design-sync + docs
  - `57d3792` SHIELD admin back-office
  - `4d27afc` verification / report+DMCA / emails / storage hardening
  - `4b20eb6` Ad Engine v1
  - `016dd8f` reviews / notifications / follows / messaging / escrow / booking /
    discounts / domains / team + Firestore rules
  - (+ an SEO/a11y polish commit if made after this doc — sitemap/robots/OG/skip-link)
- Plan/voice docs in repo: `PLAN.md`, `PRODUCT.md`. Design brief: `DESIGN_PROMPT.md`.

---

## 2. Stack & architecture

- **Next.js 16** (App Router, Turbopack) + TypeScript + **Tailwind v4** + React 19.
- **Backend: existing Firebase project `mc-dev-6f0f2`** — Auth, Firestore,
  Storage, (legacy Cloud Functions, mostly ported to Node routes) + **Stripe**
  (test mode). Web config (not secret) baked into `lib/firebase/config.ts`.
- **`lib/firebase/`:** `client.ts` (Web SDK), `admin.ts` (Admin SDK, `server-only`),
  `edge.ts` (Firestore REST reader for edge SSR), `auth-edge.ts` (ID-token verify
  via `jose`), `config.ts`.
- **Edge `proxy.ts`** (Next 16 renamed `middleware`→`proxy`): maintenance gate,
  subdomain/custom-domain → `/@handle` rewrite, auth/role/ban guards on
  `/account|/studio|/admin`. `/admin` accepts the `admin` custom claim **OR** a
  `role:'admin'`/`isAdmin` user doc (edge read).
- **Runtime split that matters:** money/trust writes are **server-authoritative**
  (Node routes, Admin SDK). Public SSR reads use **edge-friendly Firestore REST**
  (`edge.ts`). Admin pages/APIs are Node runtime (`export const runtime =
  "nodejs"`).
- **Hosting target (NOT deployed):** Cloudflare (Next on Workers via OpenNext) +
  Cloudflare for SaaS for per-creator domains. Config exists (`wrangler.jsonc`,
  `open-next.config.ts`, manual-only `deploy.yml`) but has **never run on Workers**.

---

## 3. Local setup & running

**Prereqs:** Node 24, Stripe CLI, Google Cloud SDK.

### `.env.local` (git-ignored) — `C:\dev\mcdev-store\.env.local`
```
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...        # from `stripe listen`
FIREBASE_SERVICE_ACCOUNT=              # LEFT BLANK — we use gcloud ADC (see below)
STRIPE_PRICE_PRO=price_...             # create in Stripe to test subscriptions
STRIPE_PRICE_PROMAX=price_...
RESEND_API_KEY=re_...                  # optional (all emails no-op without it)
EMAIL_FROM="MC Dev <noreply@mcdev.store>"
NEXT_PUBLIC_SITE_URL=https://mcdev.store   # used by sitemap/robots
```

### Firebase Admin creds = **gcloud ADC**, not a service-account key
Org policy `iam.disableServiceAccountKeyCreation` blocks SA keys, so the Admin
SDK falls back to Application Default Credentials when `FIREBASE_SERVICE_ACCOUNT`
is blank:
```
gcloud auth application-default login
gcloud auth application-default set-quota-project mc-dev-6f0f2
```
⚠️ **The ADC reauth proof (`rapt`) expires often** (~1h for sensitive ops). When
Admin-SDK calls start failing with `invalid_grant / invalid_rapt`, re-run
`gcloud auth application-default login`. **Caveat:** signed download URLs
(`getSignedUrl`) need a real SA key, which ADC-user creds can't sign — so the
library "Download" button won't work locally. Everything else works on ADC.

### Run
```
npm install
npm run dev                                          # http://localhost:3000
stripe listen --forward-to localhost:3000/api/stripe/webhook   # 2nd terminal
```
Health check: `GET /api/health` (dev-only) reports each key + whether
Stripe/Admin authenticate. Test card `4242 4242 4242 4242`.

### Deploying rules
`firebase deploy --only firestore:rules,storage`. **The `firebase` CLI login is
separate from ADC** and also expires (`firebase login --reauth`). Rules changes
are frequent — always redeploy after editing `firestore.rules`/`storage.rules`.

---

## 4. Complete feature map

Everything below is BUILT and builds clean. Grouped by area; file pointers given.

### Public marketplace (Phase 1)
Landing (`app/page.tsx`), browse + `/browse/[category]` + `/search`, listing
detail `/l/[type]/[id]`, pricing, news, legal/status pages. Unified reader
`lib/data/listings.ts` over `products`/`models`/`mixes`/`services` (public reads
only `status==='active'`). Floating-capsule nav (`components/site/Nav.tsx`).

### Auth & accounts (Phase 2)
Client signs in (Web SDK) → POSTs ID token to `app/api/session` → jose-verifies →
httpOnly `__session` cookie the proxy reads. `lib/auth/AuthProvider.tsx`
(`useAuth`, live profile via `onSnapshot`). Auth pages, buyer account (`/account`
overview/library/orders/settings/billing/credits/notifications/messages/hires).

### Storefronts (Phases 2 + 5) — the crown jewel
`app/[handle]/page.tsx` (`/@handle`). Banner + avatar + link-tree + listings +
updates + about + "Work with me" CTA + per-creator accent. **Storefront builder**
(`components/storefront/SectionBuilder.tsx`): drag-to-reorder + show/hide sections
(`users.storefront.sectionOrder`, `lib/storefront/sections.ts`), edited in
`/account/settings`. `TierBadge` + `FollowButton` in the header.

### Money core (Phase 3)
On-site **embedded Stripe checkout** (no redirect). `app/api/checkout` (server
price re-derivation, single-seller, Connect `transfer_data`, **0% fee**, credits +
listings + **discount codes** + **escrow funding**), `app/api/stripe/webhook`
(idempotent via `stripe_events/{id}`; writes orders/library/credits/counters,
subscriptions, escrow orders, notifications), `app/api/claim-free`,
`app/api/connect` (Express payout onboarding), `app/api/download` (ownership-gated
signed URL). Cart in `lib/cart/CartProvider.tsx`, `/cart` `/checkout`.

### Creator Studio (Phase 4)
`/studio` (gated, `StudioShell`): Dashboard, Listings (wizard + content scanner
`lib/content/scanImage.ts`), Orders, Quotes, Posts, **Promote**, **Calendar**,
**Discounts**, **Domain & team**, **Jobs**, Analytics, Earnings. Listings publish
at `status:'pending_review'`.

### Subscriptions (Phase 5)
`lib/stripe/plans.ts` (tier↔env Price ID), `app/api/billing/checkout` (embedded
subscription), `app/api/billing/portal`, webhook `customer.subscription.*` →
`users.subscription`. `/account/billing`.

### SHIELD admin panel (Phase 6) — `app/admin/`, gated, its own shell
`components/admin/AdminShell.tsx` (sidebar; site chrome hidden via
`components/site/HideOnAdmin.tsx`). Pages: **Dashboard** (KPIs + 30-day
revenue/orders SVG charts w/ hover + recent orders + `admin_logs` activity feed —
`lib/data/admin-stats.ts`), **Moderation**, **Users** (ban/suspend/roles/tiers),
**Listings** (approve/reject/unpublish/feature), **Orders**, **Ad campaigns**,
**Reports & DMCA**, **Verification**, **Escrow** (disputes), **Settings**
(maintenance). APIs under `app/api/admin/*`, all `getAdminToken`-gated
(`lib/auth/admin-server.ts`) and audit-logged to `admin_logs`. Sidebar badges show
pending counts. Chart palette dataviz-validated (`#2e955a`/`#3d7dd9`/`#b87d19` on
`#171716`).

### Trust & safety (Phase 6)
**Verification tiers** Trusted/Proven/Expert (`users.verification.tier`,
admin-granted, earned-never-bought; `TierBadge` on storefront + listing).
**Public report** (`components/marketplace/ReportButton.tsx` → `reports`) +
**DMCA** form (`/dmca` → `dmca_requests`). Apply flow at `/verification` →
`verification_requests`. **Emails** (`lib/email/send.ts`: `moderationDecisionHtml`,
`verificationGrantedHtml`, `emailForUid`) — no-op without `RESEND_API_KEY`.

### Ad Engine v1 (Phase 6) — flat-rate, credit-funded
`lib/data/ads-shared.ts` (client-safe constants/types) + `lib/data/ads.ts`
(server-only reads). Placements browse/search/home @ 5/8/15 credits/day.
`/studio/promote` (CampaignBuilder + CampaignList w/ impressions/clicks/CTR +
pause/resume) → `app/api/ads/campaign` (atomic credit deduct in a txn, no
overdraft, `credit_transactions` type `ad_spend`) → `/admin/ads` moderation →
`app/api/admin/ads` approve (active + startAt/endAt) or **reject → full credit
refund**. Serving: `app/api/ads/serve?placement` (picks random active in-window
campaign, +1 impression) → `PromotedSlot` client component on browse/search/home;
`app/api/ads/click` redirect (+1 click). v1 is **flat-rate, not real-time CPC**.

### The social & commerce batch (Phase 6)
- **Reviews** — `components/marketplace/ReviewForm.tsx` + `app/api/reviews`
  (ownership-verified via library, one review per buyer per listing, recomputes
  listing `rating`/`reviewCount`).
- **Notifications** — `lib/data/notifications.ts` `createNotification()`;
  `NotificationBell` in nav + `/account/notifications`; live per-user reads.
- **Follows** — `lib/data/follows.ts`, `FollowButton` on storefront, `app/api/follow`;
  followers get a notification on new approved listings.
- **Messaging** — `lib/data/messages.ts`, `conversations`+`messages`,
  `/account/messages` inbox + thread, "Message" from storefront.
- **Escrow** — `lib/data/escrow.ts`; fund via `/api/checkout` type=escrow (held,
  no transfer) → webhook creates `escrow_orders`; `app/api/escrow`
  deliver/approve(release via Connect transfer)/dispute + admin resolve;
  `/hire/[id]` funding, `/account/hires` (buyer), `/studio/jobs` (creator),
  `/admin/escrow` (disputes). v1 single-payment (no multi-milestone).
- **Booking** — `lib/data/booking.ts`, `AvailabilityManager` (creator) +
  `BookingWidget` (client), `appointments` collection.
- **Discount codes** — `lib/data/discounts.ts`, `DiscountManager`, applied at
  checkout with server-side re-validation.
- **Domains & team** — `lib/data/perks.ts`, `DomainTeamManager`: subdomain shows
  free, custom domain + team seats gated to Pro/Pro Max; `app/api/domains`
  (real DNS TXT verify), `app/api/team`.

### SEO / a11y (polish)
`app/robots.ts`, `app/sitemap.ts` (static pages + all active listings),
`app/opengraph-image.tsx` (branded 1200×630), skip-link + `<main id="main">` in
`app/layout.tsx`.

---

## 5. Data model (Firestore)

- **`users/{uid}`** — profile, `role`/`isAdmin`, `isCreator`, `banned`/`suspended`,
  `subscription`{tier,status}, `storefront`{accent,banner,headline,cta*,hide*,
  sectionOrder}, `verification`{tier}, `stripeAccountId`/`payoutsEnabled`,
  `stripeCustomerId`, `promotionCredits`, `calendarSlots`. Sub-docs:
  `users/{uid}/library/data.items`, `.../orders/data`, `.../cart/data`.
- **Listings:** `products` (plugins+mods via `type`), `models`, `mixes`,
  `services`. Statuses `pending_review`→`active`/`rejected`. `featured` drives the
  landing rail.
- **`usernames/{lower}`**→`{uid}`.
- **Commerce/trust:** `orders`, `reviews`, `credit_transactions` (types
  `purchase`/`ad_spend`/`ad_refund`), `promoted_listings` (legacy), `ad_campaigns`,
  `escrow_orders`, `discount_codes`, `appointments`, `quotes`.
- **Social:** `follows`, `conversations`+`conversations/{id}/messages`,
  `notifications`, `posts`.
- **Trust queues:** `reports`, `dmca_requests`, `verification_requests`,
  `contact_messages`, `creator_applications`.
- **Admin/config:** `admin_logs` (audit trail), `site_config/global`
  (`maintenanceMode`), `domains/{host}` (custom-domain routing), `stripe_events`
  (webhook idempotency), `news_articles`, `waitlist`.
- **Rules constraints:** handles immutable post-claim; user-doc CREATE forces
  `role:'user'`/`isCreator:false`; `users.verification`/`role`/`banned` are
  admin-writable only. Paid Storage files (`products/{id}/files/**`) are
  `read:if false` (signed-URL-only). Full rules in `firestore.rules` /
  `storage.rules`.

---

## 6. Key patterns & gotchas (don't re-learn these)

- **server-only vs client split.** A `lib/data/*.ts` that imports `adminDb` /
  `"server-only"` **cannot** be imported by a `"use client"` component — the build
  breaks. Pattern: pure constants/types/helpers go in a `*-shared.ts` (no
  server-only); server reads go in the main file which re-exports the shared one
  (`export * from "./x-shared"`). See `ads.ts` / `ads-shared.ts`. **Client
  components import from `*-shared`.**
- **Server→client boundary.** Never pass a **function** prop from a server
  component to a client one ("Functions cannot be passed…"). Pass a serializable
  discriminator instead (e.g. the chart takes `unit="money"|"number"`, not a
  `format` fn).
- **ADC `invalid_rapt`** — expires often; re-run `gcloud auth
  application-default login`. Affects the dev server's Admin-SDK calls too.
- **Firebase CLI auth ≠ ADC** — deploying rules needs `firebase login --reauth`
  separately.
- **Admin Auth API unreachable via ADC** — `setCustomUserClaims`/`getUserByEmail`
  fail with `auth/internal-error`. That's why `/admin` accepts `role:'admin'`
  from the user doc (set via Firestore, not a custom claim). The owner account
  (`fourrouxjackson08@gmail.com`, uid `0v1ilq3OdmSSf5GveRwaaZfOicE2`) has
  `role:'admin'`.
- **Stripe SDK v22** — embedded checkout is `ui_mode:'embedded_page'` (not
  `'embedded'`); server client uses `Stripe.createFetchHttpClient()`.
- **lucide-react (this build) ships NO brand icons** — storefront social glyphs
  are hand-rolled SVGs in `components/storefront/socialIcons.tsx`.
- **Windows LF→CRLF** git warnings are harmless.
- **Screenshot tool is flaky** in the agent env — verify via build + curl + DOM
  reads instead.
- **Never build on the USB** (`E:\`, FAT32).

---

## 7. What's NOT done — the honest remaining work

**None of this is features — the product is feature-complete. This is shipping.**

1. ~~**Push to GitHub.**~~ DONE 2026-07-18 — branch is on origin and current.
2. **Production deploy to Cloudflare.** OpenNext/Workers config exists, **never
   tested on Workers.** Biggest unknown in the project (edge runtime, Admin SDK on
   Workers, the proxy). The live waitlist must not break during cutover.
3. **Real end-to-end test pass.** Only the **credits** purchase was ever verified
   *live*. Paid listing purchases, subscriptions, escrow release (needs real
   Connect), and downloads (need a real SA key to sign URLs) are **build-verified
   only**. Run them for real.
4. **Security review** over rules + money paths.
5. ~~**Deploy the latest rules**~~ DONE 2026-07-18 — released to production;
   the polish-pass collections (`job_posts`, `forum_threads`) are server-only
   (Admin SDK) and need no client rules.

**Optional feature-depth** (real, not blocking): multi-milestone escrow,
real-time CPC/CPM ad bidding, expired-campaign auto-complete (currently filtered
at serve time, never marked `completed`), buyer order/sale notifications,
delegated team sign-in, a deeper `/impeccable` polish pass across all 96 routes
(only SEO/a11y infra + a slop scan were done — the codebase was already clean).

---

## 8. Testing & seed data

`/api/health` confirms keys. Test card `4242 4242 4242 4242`. Most social/service
flows want two accounts (the agent can't create sign-in-able accounts — Auth admin
is ADC-blocked). A **seed script pattern** was used to create a fake creator
(`@novastudios`) + listings/service/ads/discount/escrow/queue content, all tagged
`_seed:true` with `seed_*` ids, buyer = the owner account. To reseed or purge,
write a short `firebase-admin` script filtering `where("_seed","==",true)` (needs
fresh ADC). **Before any real launch, purge all `_seed` data** so nothing fake
ships.

---

## 9. Design system

- **Tokens** in `app/globals.css` (`@theme`, Tailwind v4): `--color-bg #101010`,
  Grove ramp (`grove-500 #1a8049`), `--color-lime #8fc740`, ink ramp
  (`ink #edede7` / `ink-muted` / `ink-faint`), surfaces, `--color-line`, radius
  8/10/14/18, `--ease-brand cubic-bezier(0.16,1,0.3,1)`.
- **Fonts:** Bricolage Grotesque (display), Hanken Grotesk (body), Space Mono
  (mono/metadata only — never a terminal costume).
- **Primitives:** `components/ui/*` (Button, Badge, TierBadge, Container,
  SectionHeading, PriceTag, EmptyState). Admin primitives in `components/admin/ui.tsx`.
- **Rules:** dark-first; buyer-friendly not developer-terminal; lime is a signal
  not decoration; honest empty states; no fabricated data. Full brief in
  `DESIGN_PROMPT.md` and `.claude/skills/impeccable` (`PRODUCT.md` = register
  `brand`, web). Component library synced to claude.ai/design (`.design-sync/`).

---

## 10. Continuity

Persistent notes live in Claude's memory (auto-loaded each session in this repo):
project overview, hard rules, stack, repo/git state, local setup, progress,
data model, gotchas, next steps, storefront vision, design language. This
`HANDOFF.md` is the human-readable superset. Keep both current.
