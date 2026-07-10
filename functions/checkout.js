const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const { stripeSecretKey, getStripe } = require('./lib/stripeClient');

const DEFAULT_ORIGIN = 'https://mc-dev-6f0f2.web.app';

// Cart items only carry a `type` string (see MCDev.cart.add() call sites in
// browse.js) — map it to the Firestore collection that actually owns the
// listing and its authoritative price.
const TYPE_TO_COLLECTION = {
  plugin: 'products',
  service: 'services',
  mix: 'mixes',
  model: 'models'
};

// Cents per promotion credit — server-authoritative, the client never
// dictates price.
const CENTS_PER_CREDIT = 100;

/**
 * Creates a Stripe Checkout Session. Two modes, discriminated by
 * request.data.type:
 *  - 'credits': buying promotion credits — no Connect transfer, money
 *    goes straight to the MC Dev Stripe account.
 *  - 'listing': buying products/services/mixes/models from ONE creator
 *    (v1 MVP restricts checkout to a single seller per session — see
 *    the implementation plan for why. Mixed-seller carts are rejected
 *    with a clear error so the client can prompt the user to split
 *    checkout).
 *
 * Every price is re-derived from Firestore server-side — client-supplied
 * prices are never trusted.
 */
exports.createCheckoutSession = onCall({ secrets: [stripeSecretKey] }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in to check out.');
  }

  const uid = request.auth.uid;
  const stripe = getStripe();
  const db = admin.firestore();
  const origin = (request.rawRequest && request.rawRequest.headers.origin) || DEFAULT_ORIGIN;
  const data = request.data || {};

  if (data.type === 'credits') {
    return createCreditsSession(stripe, uid, request, origin, data);
  }
  return createListingSession(stripe, db, uid, request, origin, data);
});

async function createCreditsSession(stripe, uid, request, origin, data) {
  const creditAmount = parseInt(data.creditAmount, 10);
  if (!creditAmount || creditAmount <= 0) {
    throw new HttpsError('invalid-argument', 'Invalid credit amount.');
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    customer_email: request.auth.token.email || undefined,
    line_items: [{
      price_data: {
        currency: 'usd',
        product_data: { name: creditAmount + ' Promotion Credits' },
        unit_amount: CENTS_PER_CREDIT
      },
      quantity: creditAmount
    }],
    metadata: {
      type: 'credits',
      uid: uid,
      creditAmount: String(creditAmount)
    },
    success_url: origin + '/dashboard/confirmation?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: origin + '/dashboard/cart'
  });

  return { url: session.url };
}

async function createListingSession(stripe, db, uid, request, origin, data) {
  const cartItems = Array.isArray(data.items) ? data.items : [];
  if (!cartItems.length) {
    throw new HttpsError('invalid-argument', 'Cart is empty.');
  }

  const resolved = [];
  let sellerId = null;

  for (const cartItem of cartItems) {
    const collection = TYPE_TO_COLLECTION[cartItem.type];
    if (!collection) {
      throw new HttpsError('invalid-argument', 'Unknown item type: ' + cartItem.type);
    }

    const docSnap = await db.collection(collection).doc(cartItem.id).get();
    if (!docSnap.exists) {
      throw new HttpsError('not-found', 'Item not found: ' + cartItem.id);
    }
    const itemData = docSnap.data();

    if (sellerId === null) {
      sellerId = itemData.creatorId;
    } else if (sellerId !== itemData.creatorId) {
      throw new HttpsError(
        'failed-precondition',
        'Please check out items from one creator at a time — your cart has items from multiple sellers.'
      );
    }

    resolved.push({
      collection: collection,
      id: cartItem.id,
      name: itemData.title || itemData.name || 'Untitled',
      priceCents: Math.round((itemData.price || 0) * 100)
    });
  }

  const sellerSnap = await db.collection('users').doc(sellerId).get();
  const sellerData = sellerSnap.data() || {};
  if (!sellerData.stripeAccountId || !sellerData.payoutsEnabled) {
    throw new HttpsError(
      'failed-precondition',
      'This creator has not finished setting up payouts yet — please try again later.'
    );
  }

  const lineItems = resolved.map((item) => ({
    price_data: {
      currency: 'usd',
      product_data: { name: item.name },
      unit_amount: item.priceCents
    },
    quantity: 1
  }));

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    customer_email: request.auth.token.email || undefined,
    line_items: lineItems,
    payment_intent_data: {
      transfer_data: { destination: sellerData.stripeAccountId }
      // application_fee_amount intentionally omitted — 0% platform fee,
      // creators keep 100% of the sale price minus Stripe's own
      // processing cut, per MC Dev's brand promise.
    },
    metadata: {
      type: 'listing',
      uid: uid,
      sellerId: sellerId,
      items: JSON.stringify(resolved.map((item) => ({ collection: item.collection, id: item.id })))
    },
    success_url: origin + '/dashboard/confirmation?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: origin + '/dashboard/cart'
  });

  return { url: session.url };
}
