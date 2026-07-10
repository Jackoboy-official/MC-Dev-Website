# MC Dev — Stripe Cloud Functions

Three functions:

- `createConnectAccountLink` (callable) — creates/reuses a Stripe Express
  connected account for the calling creator, returns a Stripe-hosted
  onboarding URL.
- `createCheckoutSession` (callable) — creates a Stripe Checkout Session
  for either a promotion-credits purchase or a single-seller cart of
  products/services/mixes/models. Prices are always re-derived from
  Firestore server-side.
- `stripeWebhookHandler` (HTTPS) — verifies the Stripe webhook signature
  and, on `checkout.session.completed`, writes the real order/library/
  credits records (and clears the cart); on `account.updated`, syncs
  `payoutsEnabled` onto the creator's user doc.

## One-time setup (manual — cannot be automated)

1. **Create a Stripe account** at https://stripe.com if you don't have one
   yet. Test mode is fine to start.
2. **Enable Stripe Connect**: Stripe Dashboard → Connect → Get started →
   choose **Express** accounts.
3. **Grab your test-mode API keys**: Dashboard → Developers → API keys.
   You need the **secret key** (starts `sk_test_...`). The publishable key
   is not needed server-side (Checkout Sessions redirect to a
   Stripe-hosted page, so no Stripe.js is required client-side for this
   design).
4. **Install dependencies**:
   ```
   cd functions
   npm install
   ```
5. **Set the secret key**:
   ```
   firebase functions:secrets:set STRIPE_SECRET_KEY
   ```
   (paste your `sk_test_...` key when prompted)
6. **Deploy**:
   ```
   firebase deploy --only functions
   ```
7. **Register the webhook** (only possible after step 6, since Stripe
   needs the live URL): copy the deployed URL for `stripeWebhookHandler`
   from the deploy output, then in Stripe Dashboard → Developers →
   Webhooks → Add endpoint, paste it, and select these events:
   - `checkout.session.completed`
   - `account.updated`

   Stripe will show you a **signing secret** (`whsec_...`) — set it:
   ```
   firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
   ```
8. **Redeploy** so the running function picks up the webhook secret:
   ```
   firebase deploy --only functions
   ```

## Testing before going live

Install the [Stripe CLI](https://stripe.com/docs/stripe-cli), then:

```
stripe listen --forward-to https://<region>-mc-dev-6f0f2.cloudfunctions.net/stripeWebhookHandler
```

Use test card `4242 4242 4242 4242` (any future expiry, any CVC) for a
successful payment, or `4000 0000 0000 0002` to simulate a decline.

## Known v1 limitations (see the implementation plan for rationale)

- **Single-seller carts only.** `createCheckoutSession` rejects a cart
  containing items from more than one creator — the client must group
  cart items by seller before calling checkout (not yet built into the
  cart UI).
- **0% platform fee.** No `application_fee_amount` is charged on listing
  sales — creators receive 100% of the sale price minus Stripe's own
  processing fee. MC Dev currently only earns revenue from promotion
  credit purchases (which have no Connect transfer at all).
