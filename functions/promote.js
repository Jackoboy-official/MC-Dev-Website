const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

/**
 * Spends the caller's promotionCredits to feature a listing. Runs as a
 * transaction so balance checks and the debit can't race. Firestore rules
 * no longer let a client write promotionCredits or promoted_listings
 * directly (see firestore.rules) — this callable is the only legitimate
 * path, mirroring how createCheckoutSession is the only legitimate path
 * to grant credits in the first place.
 */
exports.promoteListing = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in.');
  }

  const uid = request.auth.uid;
  const data = request.data || {};
  const product = data.product;
  const days = parseInt(data.days, 10);

  if (!product || !product.id || !days || days <= 0) {
    throw new HttpsError('invalid-argument', 'Invalid promotion request.');
  }

  const db = admin.firestore();
  const userRef = db.collection('users').doc(uid);

  return db.runTransaction(async (tx) => {
    const userSnap = await tx.get(userRef);
    const balance = (userSnap.exists && userSnap.data().promotionCredits) || 0;
    if (balance < days) {
      throw new HttpsError('failed-precondition', 'Not enough promotion credits.');
    }

    const now = new Date();
    const end = new Date(now.getTime() + days * 86400000);

    tx.update(userRef, { promotionCredits: admin.firestore.FieldValue.increment(-days) });

    const promoRef = db.collection('promoted_listings').doc();
    tx.set(promoRef, {
      productId: product.id,
      productName: product.name || '',
      creatorId: uid,
      creatorName: product.creatorName || '',
      thumbnail: product.thumbnail || product.image || '',
      price: product.price || 0,
      category: product.category || '',
      rating: product.rating || 0,
      downloads: product.downloads || 0,
      startDate: admin.firestore.Timestamp.fromDate(now),
      endDate: admin.firestore.Timestamp.fromDate(end),
      creditsSpent: days,
      status: 'active'
    });

    return { id: promoRef.id };
  });
});
