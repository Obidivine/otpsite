// Template for a payment provider. Copy this file, rename, and implement.
module.exports = {
  name: 'template',
  enabled: false,
  supportedCurrencies: [],

  async initPayment({ userId, txRef, currency, amountMinor, userEmail }) {
    throw new Error('not implemented');
  },

  async handleWebhook(req) {
    // Return: { txRef, provider, providerRef, status, amountMinor, currency }
    throw new Error('not implemented');
  },

  async checkStatus(providerRef) {
    throw new Error('not implemented');
  },
};