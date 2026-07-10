const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const { stripeSecretKey, stripeWebhookSecret, getStripe } = require('./lib/stripeClient');
const { appendToUserArray, clearUserArray } = require('./lib/firestoreSync');

/**
 * Single source of truth for order/library/credits/payout-status writes
 * once Stripe is live — the client-side checkout()/credits.purchase()
 * no longer write these directly (see js/mcdev-core.js). All writes here
 * use the Admin SDK, which bypasses firestore.rules entirely.
 */
exports.stripeWebhookHandler = onRequest(
  { secrets: [stripeSecretKey, stripeWebhookSecret] },
  async (req, res) => {
    const stripe = getStripe();
    let event;

    try {
      const signature = req.headers['stripe-signature'];
      event = stripe.webhooks.constructEvent(req.rawBody, signature, stripeWebhookSecret.value());
    } catch (err) {
      console.error('[stripeWebhookHandler] signature verification failed:', err.message);
      res.status(400).send('Webhook Error: ' + err.message);
      return;
    }

    const db = admin.firestore();

    try {
      if (event.type === 'checkout.session.completed') {
        await handleCheckoutCompleted(db, event.data.object);
      } else if (event.type === 'account.updated') {
        await handleAccountUpdated(db, event.data.object);
      }
      res.status(200).send('ok');
    } catch (err) {
      console.error('[stripeWebhookHandler] handler error:', err);
      res.status(500).send('Internal error');
    }
  }
);

async function handleCheckoutCompleted(db, session) {
  const metadata = session.metadata || {};
  const uid = metadata.uid;
  if (!uid) return;

  if (metadata.type === 'credits') {
    const creditAmount = parseInt(metadata.creditAmount, 10) || 0;
    await db.collection('users').doc(uid).set({
      promotionCredits: admin.firestore.FieldValue.increment(creditAmount)
    }, { merge: true });

    await db.collection('credit_transactions').add({
      userId: uid,
      type: 'purchase',
      amount: creditAmount,
      stripeSessionId: session.id,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    return;
  }

  if (metadata.type === 'listing') {
    const items = JSON.parse(metadata.items || '[]'); // [{collection, id}]
    const sellerId = metadata.sellerId;
    const orderId = 'MC-' + Date.now().toString(36).toUpperCase();
    const total = (session.amount_total || 0) / 100;
    const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

    // Re-fetch names for the order/library record (metadata only carries id+collection)
    const libItems = [];
    for (const item of items) {
      const docSnap = await db.collection(item.collection).doc(item.id).get();
      const d = docSnap.exists ? docSnap.data() : {};
      libItems.push({
        id: item.id,
        name: d.title || d.name || 'Untitled',
        type: item.collection === 'products' ? 'plugin' : item.collection.slice(0, -1),
        creator: d.creatorName || '',
        price: d.price || 0,
        purchasedDate: dateStr,
        href: '/browse/' + (item.collection === 'products' ? 'product' : item.collection.slice(0, -1)) + '?id=' + item.id
      });
    }

    const orderRecord = { id: orderId, items: libItems, total: total, date: dateStr, status: 'confirmed' };

    // Buyer's local order-history / library cache (users/{uid}/orders|library/data)
    await appendToUserArray(db, uid, 'orders', [orderRecord]);
    await appendToUserArray(db, uid, 'library', libItems, 'id');
    await clearUserArray(db, uid, 'cart');

    await appendToUserArray(db, uid, 'notifications', [{
      text: 'Order confirmed! Your purchase is ready.',
      icon: '🛒',
      color: '#1A8049',
      time: new Date().toLocaleString(),
      type: 'order',
      unread: true,
      refId: 'order-' + orderId
    }]);

    // Global orders collection (seller dashboards, matches firestore.rules)
    await db.collection('orders').add({
      id: orderId,
      buyerId: uid,
      sellerId: sellerId,
      items: libItems,
      total: total,
      date: dateStr,
      status: 'confirmed',
      stripeSessionId: session.id,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Increment per-item counters (downloads for products/mixes/models, completedOrders for services)
    const batch = db.batch();
    for (const item of items) {
      const itemRef = db.collection(item.collection).doc(item.id);
      const counterField = item.collection === 'services' ? 'completedOrders' : 'downloads';
      batch.update(itemRef, { [counterField]: admin.firestore.FieldValue.increment(1) });
    }
    await batch.commit();
  }
}

async function handleAccountUpdated(db, account) {
  const usersSnap = await db.collection('users').where('stripeAccountId', '==', account.id).limit(1).get();
  if (usersSnap.empty) return;

  await usersSnap.docs[0].ref.set({
    payoutsEnabled: !!(account.payouts_enabled && account.charges_enabled)
  }, { merge: true });
}
