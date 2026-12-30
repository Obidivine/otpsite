const crypto = require('crypto');

const API_BASE = 'https://api.nowpayments.io/v1';

function sortObject(obj) {
  if (Array.isArray(obj)) return obj.map(sortObject);
  if (obj && typeof obj === 'object') {
    return Object.keys(obj)
      .sort()
      .reduce((acc, key) => {
        acc[key] = sortObject(obj[key]);
        return acc;
      }, {});
  }
  return obj;
}

function verifyIpnSignature(body, signatureHeader, secret) {
  if (!signatureHeader) return false;
  const sorted = JSON.stringify(sortObject(body));
  const hmac = crypto.createHmac('sha512', secret).update(sorted).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(signatureHeader));
  } catch {
    return false;
  }
}

module.exports = {
  name: 'nowpayments',
  enabled: process.env.NOWPAYMENTS_ENABLED === 'true',
  supportedCurrencies: ['NGN', 'USD', 'EUR'],

  async initPayment({ userId, txRef, currency, amountMinor, userEmail }) {
    const priceAmount = amountMinor / 100;
    const payCurrency = currency.toLowerCase();

    const r = await fetch(`${API_BASE}/invoice`, {
      method: 'POST',
      headers: {
        'x-api-key': process.env.NOWPAYMENTS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        price_amount: priceAmount,
        price_currency: payCurrency,
        order_id: txRef,
        order_description: `OTP360 top-up ${currency} ${priceAmount}`,
        ipn_callback_url: `${process.env.SERVER_BASE_URL}/api/v1/payments/nowpayments/webhook`,
        success_url: `${process.env.FRONTEND_URL}/dashboard/wallet?status=success`,
        cancel_url: `${process.env.FRONTEND_URL}/dashboard/wallet?status=cancelled`,
      }),
    });

    const data = await r.json();
    if (!r.ok || !data.invoice_url) {
      const err = new Error(data.message || data.error || 'NOWPayments invoice init failed');
      err.statusCode = 502;
      throw err;
    }

    return {
      redirectUrl: data.invoice_url,
      providerRef: String(data.id || data.invoice_id || txRef),
    };
  },

  async handleWebhook(req) {
    const secret = process.env.NOWPAYMENTS_IPN_SECRET;
    const sig = req.headers['x-nowpayments-sig'];

    const valid = verifyIpnSignature(req.body, sig, secret);
    if (!valid) {
      const err = new Error('Invalid NOWPayments signature');
      err.statusCode = 401;
      throw err;
    }

    const body = req.body;
    const txRef = body.order_id;
    const paymentStatus = body.payment_status;

    if (!txRef) {
      // Some invoice webhooks may not include order_id — ignore safely
      return null;
    }

    let status = 'PENDING';
    if (['finished', 'confirmed'].includes(paymentStatus)) status = 'SUCCESS';
    else if (['failed', 'refunded', 'expired'].includes(paymentStatus)) status = 'FAILED';

    if (status === 'PENDING') {
      // Don't touch balance yet
      return null;
    }

    const amountMinor = Math.round(parseFloat(body.price_amount || '0') * 100);
    const currency = (body.price_currency || 'USD').toUpperCase();

    return {
      txRef,
      provider: 'nowpayments',
      providerRef: String(body.payment_id || body.invoice_id || txRef),
      status,
      amountMinor,
      currency,
    };
  },

  async checkStatus(providerRef) {
    const r = await fetch(`${API_BASE}/payment/${providerRef}`, {
      headers: { 'x-api-key': process.env.NOWPAYMENTS_API_KEY },
    });
    const data = await r.json();
    if (!r.ok || !data.payment_status) return null;

    let status = 'PENDING';
    if (['finished', 'confirmed'].includes(data.payment_status)) status = 'SUCCESS';
    else if (['failed', 'refunded', 'expired'].includes(data.payment_status)) status = 'FAILED';

    return {
      status,
      amountMinor: Math.round(parseFloat(data.price_amount || '0') * 100),
      currency: (data.price_currency || 'USD').toUpperCase(),
    };
  },
};