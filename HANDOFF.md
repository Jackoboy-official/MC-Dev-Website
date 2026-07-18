# MC Dev Store — Master Handoff

Everything about the ground-up rebuild, so a new session (or person) can pick up
cold. Last updated at the end of the Phase 5 session.

---

## 1. What this is

**MC Dev Store** (mcdev.store) — a **zero-fee marketplace** for the Minecraft
development ecosystem. Creators sell plugins, mods, 3D models, modpacks
("mixes"), and services, and keep **100% of every sale**. Buyers discover safe,
compatible work and hire verified developers. Revenue = optional subscriptions
($0/$9/$24), promotion credits, and a self-serve Ad Engine — **never a sale
commission**.

Pre-launch, with a LIVE waitlist at mcdev.store that must not break. Founding
creators lined up. **Never fabricate data** (no fake reviews/metrics/creators) —
design honest empty states.

Primary audience of the PUBLIC pages = **non-developer buyers** (server owners,
players) → the look must be unique/modern/minimalist/friendly, **not** a
developer/terminal/command-line aesthetic. Brand: dark `#101010`, Grove green
`#1A8049`, Lime `#8FC740`; fonts Bricolage Grotesque (display) / Hanken Grotesk
(body) / Space Mono (labels). Storefronts are the crown jewel — a creator's
"homebase / link-tree / everything."

---

## 2. Locked technical decisions

- **Stack:** Next.js 16 (App Router, Turbopack) + TypeScript + Tailwind v4, on
  top of the **existing Firebase backend** (Auth/Firestore/Storage/Cloud
  Functions) + Stripe. Reuse the data model, rules, and functions — don't
  rewrite them.
- **Hosting (target, not yet deployed):** Cloudflare (Next on Workers via
  OpenNext) + Cloudflare for SaaS for per-creator domains. Money/trust writes
  stay server-authoritative (Admin SDK); public SSR reads use edge-friendly
  Firestore REST.
- **Firebase project:** `mc-dev-6f0f2`. Web config (NOT secret) is baked into
  `lib/firebase/config.ts`.
- **Storefronts:** `/@handle` for everyone; subdomain + custom domain are paid
  perks (routing already handled in `proxy.ts`; provisioning UI not built).
- **Money:** 0% sale fee forever. On-site checkout (embedded Stripe, no
  redirect).

---

## 3. Repo & git

- **Location:** `C:\dev\mcdev-store` (moved here 2026-07-11 from a FAT32 USB at
  `E:\MC Dev Website v2` — NEVER build on the USB; it kills npm installs).
- **GitHub remote:** https://github.com/Jackoboy-official/MC-Dev-Website
- **Legacy static site** lives in `legacy/` (old HTML/CSS/JS — reference only).
- **Branch:** `rebuild/phases-0-3` (NOT pushed to GitHub yet).
- **Commits so far:**
  - `241edaa` — Initial commit (pre-rebuild)
  - `8804f7e` — Rebuild: Phases 0–3
  - `82506f7` — Phase 4 (Creator Studio) + Phase 5 billing core
  - `106bbdd` — Phase 5 storefront builder (section toggles) + posts + Pro badge
- Plan/strategy docs in repo: `PLAN.md` (approved plan), `PRODUCT.md` (voice).

---

## 4. Local setup (how to run it) — CONFIRMED WORKING

Prereqs installed this session: **Node 24**, **Stripe CLI** (via winget
`Stripe.StripeCli`), **Google Cloud SDK** (via winget `Google.CloudSDK`).

### 4a. Environment file — `C:\dev\mcdev-store\.env.local` (git-ignored)
```
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...          # from `stripe listen`
FIREBASE_SERVICE_ACCOUNT=                 # LEFT BLANK — we use gcloud ADC instead
STRIPE_PRICE_PRO=price_...                # create in Stripe to test subscriptions
STRIPE_PRICE_PROMAX=price_...
RESEND_API_KEY=re_...                     # optional (email receipts)
EMAIL_FROM="MC Dev <noreply@mcdev.store>" # optional
```

### 4b. Firebase Admin creds = gcloud ADC (NOT a service-account key)
The project's org policy `iam.disableServiceAccountKeyCreation` blocks
downloading a service-account key. So instead of `FIREBASE_SERVICE_ACCOUNT`, we
authenticate the Admin SDK via Application Default Credentials:
```
gcloud auth application-default login          # browser sign-in, project owner
gcloud auth application-default set-quota-project mc-dev-6f0f2
```
`lib/firebase/admin.ts` falls back to `applicationDefault()` when
`FIREBASE_SERVICE_ACCOUNT` is blank. **Caveat:** signed download URLs
(`getSignedUrl`) need a real SA key to sign, which ADC-user creds can't do — so
the library "Download" button won't work locally until a proper SA key or
signing setup exists. Everything else (checkout, webhook writes, price
derivation) works on ADC.

### 4c. Run
```
npm install
npm run dev                                          # http://localhost:3000
# in a second terminal, for webhooks:
stripe listen --forward-to localhost:3000/api/stripe/webhook
```
Health check: `GET http://localhost:3000/api/health` (dev-only) reports whether
each key is present + Stripe/Admin actually authenticate (`ready: true`). Test
card: `4242 4242 4242 4242`, any future expiry/CVC/ZIP.

### 4d. Firestore rules — DEPLOY NEEDED
`firestore.rules` gained a `posts` collection rule this session. Deploy it or
storefront Posts won't save:
```
firebase deploy --only firestore:rules
```

---

## 5. What's built, by phase

### Phase 0 — Foundation ✅
Design tokens (`app/globals.css`), core UI (`components/ui/*`, `components/site/*`),
Firebase wiring (`lib/firebase/`: `client.ts` Web SDK, `admin.ts` Admin SDK,
`edge.ts` Firestore REST reader for edge SSR, `auth-edge.ts` ID-token verify via
`jose`, `config.ts`). Edge **`proxy.ts`** (Next 16 renamed `middleware`→`proxy`):
maintenance gate, subdomain/custom-domain→`/@handle` rewrite, auth/role/ban
guards on `/account|/studio|/admin`. CI (`.github/workflows/ci.yml`), OpenNext
Cloudflare deploy config (`wrangler.jsonc`, `open-next.config.ts`,
`deploy.yml` — MANUAL only, protects the live waitlist).

### Phase 1 — Public marketplace ✅
Landing (`app/page.tsx`), browse + `/browse/[category]` + `/search`, listing
detail `/l/[type]/[id]`, pricing, news (`/news` + `[slug]`), legal
(terms/privacy/dmca/about/verification/contact/appeal), status pages
(maintenance/banned/suspended/404). Real Firestore reads via
`lib/data/listings.ts` (unified over `products`/`models`/`mixes`/`services`,
only `status==='active'`), honest empty states.

### Phase 2 — Auth, accounts, storefronts ✅
Session model: client signs in (Firebase Web SDK) → POSTs ID token to
`app/api/session` → jose-verifies → sets httpOnly `__session` cookie the proxy
reads (no Admin SDK on edge). `lib/auth/AuthProvider.tsx` (`useAuth`), auth pages
(`/signin /signup /forgot-password /reset-password /verify-email /onboarding`,
email + Google, username→`usernames` reservation). Buyer account
(`/account` overview/library/orders/settings/billing/credits). Public storefront
`app/[handle]/page.tsx` (resolves `usernames`→`users`→listings) with the
link-tree, banner, accent theming, hand-rolled brand glyphs
(`components/storefront/socialIcons.tsx` — lucide dropped brand icons).

### Phase 3 — Money core ✅ (credits verified live in test mode)
On-site **Embedded Checkout** (ported legacy Cloud Function logic to Node
routes): `app/api/checkout` (server price re-derivation, single-seller, Connect
`transfer_data`, **0% fee**, credits + listings), `app/api/stripe/webhook`
(idempotent via `stripe_events/{id}`; writes orders/library/credits/counters,
`account.updated`→payoutsEnabled, subscriptions), `app/api/checkout/session`,
`app/api/claim-free` ($0 items), `app/api/connect` (Stripe Express payout
onboarding), `app/api/download` (ownership-gated signed URL). Cart
(`lib/cart/CartProvider.tsx`, localStorage), `/cart`, `/checkout`,
`/checkout/return`, nav cart badge, Resend receipts (`lib/email/send.ts`,
no-ops without key).

### Phase 4 — Creator Studio ✅
`/studio` (gated) with `StudioShell`: Dashboard, Listings, Orders, Quotes,
Posts, Analytics, Earnings. Listing wizard (`components/studio/ListingForm.tsx`)
= create/edit any type + image/file upload to Storage + **content scanner**
(`lib/content/scanImage.ts`, magic-byte image validation; archive/.jar scan is a
follow-up), writes `status: pending_review`. Quotes
(`/studio/quotes` inbox + `RequestQuoteButton` on services), Posts
(`/studio/posts`, rendered on storefront), Analytics (`/studio/analytics`,
real numbers).

### Phase 5 — Subscriptions + storefront builder ✅ (billing + builder-lite)
Billing: `lib/stripe/plans.ts` (tier↔env Price ID), `app/api/billing/checkout`
(on-site embedded subscription checkout, one Stripe customer per user),
`app/api/billing/portal` (self-serve), webhook `customer.subscription.*` →
`users/{uid}.subscription`, `/account/billing` rewritten (upgrade + manage).
Builder: `users.storefront` **section-visibility toggles** (Links/Listings/
Updates/About) edited in `/account/settings`, applied on `/@handle`; "Powered by
MC Dev" badge hidden on paid tiers.

---

## 6. Data model notes (Firestore)

- `users/{uid}`: `username`/`usernameLower`, `name`/`displayName`, `avatar`,
  `bio`/`extendedBio`, `links` (map), `storefront` (map: accent/banner/headline/
  location/cta*/hide* flags), `role`/`isAdmin`, `isCreator`, `banned`/`suspended`
  (+reasons/`suspendExpiresAt`), `subscription` {tier,status,...},
  `stripeAccountId`/`payoutsEnabled`, `stripeCustomerId`, `promotionCredits`.
  Sub-docs: `users/{uid}/library/data.items`, `.../orders/data`, `.../cart/data`.
- Listings: `products` (plugins+mods, discriminated by `type`), `models`,
  `mixes`, `services`. Public read; create requires `creatorId==uid` +
  `status=='pending_review'`. Fields: name/title, price, images[], downloadUrl/
  fileUrl, creatorId/creatorName, rating, reviewCount, downloads, mcVersion,
  loader, category, status.
- `usernames/{lower}` → `{uid}`. `orders` (buyerId/sellerId/items/total/status).
  `reviews` (productId link). `news_articles`. `posts` (creatorId/text). `quotes`
  (clientId/creatorId/status). `credit_transactions`, `promoted_listings`,
  `stripe_events` (webhook idempotency). `site_config/global.maintenanceMode`.
- **Rules constraint:** user-doc CREATE only allows `role:'user'`/
  `isCreator:false`; UPDATE `onlyAffects([name,email,avatar,bio,extendedBio,
  links,storefront,skills,availability,...])` — NOT `username`/`isCreator`. So
  handles are immutable post-claim; "becoming a creator" isn't a self-serve flip
  (anyone can list, though).

---

## 7. Key gotchas (don't re-learn these)

- **Stripe SDK v22** uses new ui_mode names: embedded = **`ui_mode:
  'embedded_page'`** (not `'embedded'`). `apiVersion` omitted to avoid literal
  drift. Server client uses `Stripe.createFetchHttpClient()`.
- **lucide-react** (this build) exports **no brand icons** (Github/Twitter/
  YouTube/Instagram/etc.) — storefront uses hand-rolled inline SVGs.
- **Firebase Admin = gcloud ADC**, not a key (org policy blocks keys). See 4b.
- **Signed downloads** need a real SA key to sign — not working on ADC-only.
- **Posts** need `firebase deploy --only firestore:rules` before they save.
- **Windows line endings**: git shows LF→CRLF warnings — harmless.
- The in-session screenshot tool was flaky; verification was done via
  build + curl + DOM reads.

---

## 8. NOT done / deferred

- **Phase 5 leftovers:** true drag-to-**reorder** sections, subdomain/custom
  domain **provisioning UI** (routing works in `proxy.ts`; no UI/DNS flow),
  discount codes, follower/subscriber toolkit, advanced analytics.
- **Phase 6 — NOT STARTED (the biggest phase):** admin/SHIELD panel,
  verification workflow, DMCA intake, reports/moderation queue, the self-serve
  **Ad Engine** (campaign + creative builders + moderation + advertiser
  analytics), services **escrow**, i18n-readiness, a11y/SEO/perf + `impeccable`
  polish pass.
- **Cross-cutting:** production **deploy to Cloudflare** (never done; config
  ready, untested on Workers), **security hardening** (Storage files are
  public-readable — tighten so signed URLs are the only path; Firestore rules
  for new collections `storefronts`/`domains`/`follows`/`discount_codes`/
  `licenses`; tighten `orders` create), verification/notification **emails**
  (only order receipt wired), **real testing** of paid purchases /
  subscriptions / listing publish / downloads (only credits verified live).

---

## 9. Phase 6 plan — start here next

**LAUNCH-BLOCKER FIRST → admin moderation.** Published listings sit at
`status:'pending_review'` with no way to approve them, so buyers currently see an
empty marketplace. Build:
1. `/admin` + `/admin/moderation` (queue of pending listings across the 4
   collections) with approve/reject.
2. An admin-only Node route (`/api/admin/moderate`) that verifies the caller is
   admin (Admin SDK: `token.admin` claim OR `users/{uid}.role==='admin'/
   isAdmin`) and flips `status`.
3. **Admin access gotcha:** `proxy.ts` gates `/admin` on the `admin` custom
   claim ONLY. Either set that claim on the owner account (a one-off Admin SDK
   script / Cloud Function) OR extend the proxy's `/admin` check to also allow
   `users/{uid}.role==='admin'` via an edge read.

Then: verification tiers (Trusted/Proven/Expert — earned, never purchasable),
DMCA/reports admin views, then the big items (Ad Engine, escrow, security
hardening, polish, deploy).

---

## 10. User's setup TODO (to unblock full testing)

1. `firebase deploy --only firestore:rules` (enables Posts).
2. In Stripe (test mode): create **Pro** ($9/mo) + **Pro Max** ($24/mo)
   recurring products/prices → put the `price_...` ids in `.env.local`
   (`STRIPE_PRICE_PRO`, `STRIPE_PRICE_PROMAX`) to test subscriptions.
3. Grant your account admin (custom claim or `role:'admin'`) so `/admin` works
   once Phase 6 lands.
4. Finish Stripe **Connect** payout setup at `/studio/earnings` (needs the
   platform profile completed in the Stripe dashboard) to test paid listing
   purchases end-to-end.

---

## 11. Memory

Persistent notes live in the Claude memory files (`mcdev-rebuild.md`,
`mcdev-brand-system.md`, `mcdev-design-directive.md`). A new chat in this repo
will load them automatically. This `HANDOFF.md` is the human-readable superset.
