const Stripe = require('stripe');
const { defineSecret } = require('firebase-functions/params');

// Set via: firebase functions:secrets:set STRIPE_SECRET_KEY
const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');
// Set via: firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
// (only obtainable after the webhook endpoint is deployed once and
// registered in the Stripe Dashboard — see functions/README.md)
const stripeWebhookSecret = defineSecret('STRIPE_WEBHOOK_SECRET');

function getStripe() {
  return new Stripe(stripeSecretKey.value(), { apiVersion: '2024-06-20' });
}

module.exports = { stripeSecretKey, stripeWebhookSecret, getStripe };
