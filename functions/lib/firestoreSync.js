const admin = require('firebase-admin');

/**
 * Mirrors mcdev-core.js's client-side sync convention: every per-user
 * list (cart/wishlist/library/orders/notifications/messages) lives at
 * users/{uid}/{subcollection}/data as a single doc with an `items` array
 * — NOT one Firestore doc per entry. Server-side writes here must use
 * the same shape so the client's pullFromFirestore()/getLocal() reads
 * keep working unchanged.
 */
async function appendToUserArray(db, uid, subcollection, newItems, dedupeKey) {
  const ref = db.collection('users').doc(uid).collection(subcollection).doc('data');
  const snap = await ref.get();
  const existing = (snap.exists && snap.data().items) || [];

  var merged;
  if (dedupeKey) {
    const existingKeys = new Set(existing.map((i) => i[dedupeKey]));
    merged = existing.concat(newItems.filter((i) => !existingKeys.has(i[dedupeKey])));
  } else {
    merged = existing.concat(newItems);
  }

  await ref.set({ items: merged, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
  return merged;
}

async function clearUserArray(db, uid, subcollection) {
  await db.collection('users').doc(uid).collection(subcollection).doc('data')
    .set({ items: [], updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
}

module.exports = { appendToUserArray, clearUserArray };
