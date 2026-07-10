const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const { stripeSecretKey, getStripe } = require('./lib/stripeClient');

const DEFAULT_ORIGIN = 'https://mc-dev-6f0f2.web.app';

/**
 * Creates (or reuses) a Stripe Express connected account for the calling
 * creator and returns a Stripe-hosted onboarding link URL. The client
 * redirects the browser to that URL; Stripe redirects back to
 * return_url/refresh_url on completion or if the link expired.
 *
 * stripeAccountId is stored on users/{uid} via the Admin SDK (bypasses
 * firestore.rules) — clients cannot write this field themselves.
 */
exports.createConnectAccountLink = onCall({ secrets: [stripeSecretKey] }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in to connect a payout account.');
  }

  const uid = request.auth.uid;
  const stripe = getStripe();
  const db = admin.firestore();
  const userRef = db.collection('users').doc(uid);
  const userSnap = await userRef.get();
  const userData = userSnap.data() || {};

  let accountId = userData.stripeAccountId;

  if (!accountId) {
    const account = await stripe.accounts.create({
      type: 'express',
      email: request.auth.token.email || undefined,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true }
      }
    });
    accountId = account.id;
    await userRef.set({ stripeAccountId: accountId }, { merge: true });
  }

  const origin = (request.rawRequest && request.rawRequest.headers.origin) || DEFAULT_ORIGIN;

  const accountLink = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: origin + '/dashboard/settings?stripe=refresh',
    return_url: origin + '/dashboard/settings?stripe=return',
    type: 'account_onboarding'
  });

  return { url: accountLink.url };
});
