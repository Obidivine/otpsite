module.exports = {
  name: 'flutterwave',
  enabled: process.env.FLUTTERWAVE_ENABLED === 'true',
  supportedCurrencies: ['NGN', 'USD', 'EUR'],

  async initPayment({ userId, txRef, currency, amountMinor, userEmail }) {
    const amountMajor = amountMinor / 100;
    const r = await fetch('https://api.flutterwave.com/v3/payments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tx_ref: txRef,
        amount: amountMajor,
        currency,
        redirect_url: `${process.env.FRONTEND_URL}/dashboard/wallet?status=success`,
        customer: { email: userEmail },
        customizations: {
          title: 'OTP360 Top-Up',
          description: `Wallet top-up of ${currency} ${amountMajor.toLocaleString()}`,
        },
      }),
    });

    const data = await r.json();
    if (data.status !== 'success' || !data.data?.link) {
      throw new Error(data.message || 'Flutterwave init failed');
    }

    return { redirectUrl: data.data.link, providerRef: txRef };
  },

  async handleWebhook(req) {
    const signature = req.headers['verif-hash'];
    if (!signature || signature !== process.env.FLW_SECRET_HASH) {
      const err = new Error('Invalid Flutterwave signature');
      err.statusCode = 401;
      throw err;
    }

    const event = req.body;
    if (event.event !== 'charge.completed' || event.data.status !== 'successful') {
      return null;
    }

    const { tx_ref, amount, currency } = event.data;
    return {
      txRef: tx_ref,
      provider: 'flutterwave',
      providerRef: String(event.data.id || tx_ref),
      status: 'SUCCESS',
      amountMinor: Math.round(parseFloat(amount) * 100),
      currency: currency || 'NGN',
    };
  },

  async checkStatus(txRef) {
    const r = await fetch(
      `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`,
      { headers: { Authorization: `Bearer ${process.env.FLW_SECRET_KEY}` } }
    );
    const data = await r.json();
    if (data.status !== 'success' || !data.data) return null;
    return {
      status: data.data.status === 'successful' ? 'SUCCESS' : 'FAILED',
      amountMinor: Math.round(parseFloat(data.data.amount) * 100),
      currency: data.data.currency || 'NGN',
    };
  },
};