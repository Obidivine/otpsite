const express = require('express');
const router = express.Router();
const { getProvider } = require('./registry');
const { completeTopup } = require('./payment.service');

router.post('/:provider/webhook', async (req, res) => {
  const providerName = req.params.provider;

  try {
    const provider = getProvider(providerName);
    const result = await provider.handleWebhook(req);

    if (!result) {
      return res.status(200).json({ status: 'ignored' });
    }

    await completeTopup({
      txRef: result.txRef,
      provider: result.provider,
      providerRef: result.providerRef,
      status: result.status,
      amountMinor: result.amountMinor,
      currency: result.currency,
    });

    return res.status(200).json({ status: 'ok' });
  } catch (err) {
    console.error(`[WEBHOOK ${providerName.toUpperCase()} ERROR]:`, err.message);
    const status = err.statusCode || 500;
    return res.status(status).json({ error: err.message });
  }
});

module.exports = router;