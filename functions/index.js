const admin = require('firebase-admin');
admin.initializeApp();

exports.createConnectAccountLink = require('./connect').createConnectAccountLink;
exports.createCheckoutSession = require('./checkout').createCheckoutSession;
exports.stripeWebhookHandler = require('./webhook').stripeWebhookHandler;
exports.promoteListing = require('./promote').promoteListing;
