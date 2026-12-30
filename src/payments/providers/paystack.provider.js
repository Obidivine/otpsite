const crypto = require('crypto');
const db = require('../../config/db');

module.exports = {
  name: 'paystack',
  enabled: process.env.PAYSTACK_ENABLED !== 'false',
  supportedCurrencies: ['NGN'],

  async initPayment({ userId, txRef, currency, amountMinor, userEmail }) {
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: userEmail,
        amount: amountMinor,
        reference: txRef,
        callback_url: `${process.env.FRONTEND_URL}/dashboard/wallet?status=success`,
      }),
    });

    const data = await response.json();
    if (!data.status) throw new Error(data.message || 'Paystack init failed');

    return {
      redirectUrl: data.data.authorization_url,
      providerRef: txRef,
    };
  },

  async handleWebhook(req) {
    const hash = crypto
      .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
      .update(req.rawBody)
      .digest('hex');

    if (hash !== req.headers['x-paystack-signature']) {
      const err = new Error('Invalid Paystack signature');
      err.statusCode = 401;
      throw err;
    }

    const event = req.body;
    if (event.event !== 'charge.success') {
      return null;
    }

    const { reference, amount, currency, status } = event.data;
    return {
      txRef: reference,
      provider: 'paystack',
      providerRef: reference,
      status: status === 'success' ? 'SUCCESS' : 'FAILED',
      amountMinor: amount,
      currency: currency || 'NGN',
    };
  },

  async checkStatus(reference) {
    const r = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
    });
    const data = await r.json();
    if (!data.status || !data.data) return null;
    return {
      status: data.data.status === 'success' ? 'SUCCESS' : 'FAILED',
      amountMinor: data.data.amount,
      currency: data.data.currency || 'NGN',
    };
  },
};