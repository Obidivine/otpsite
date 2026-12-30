const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth.middleware');
const { sendAdminAlert } = require('../services/telegram.service');
const pricing = require('../services/pricing.service');

router.get('/', authenticateToken, async (req, res) => {
  try {
    const currency = await pricing.getUserCurrency(req.user.id);
    const { rows } = await db.query(
      'SELECT * FROM public.social_logs WHERE is_available = TRUE ORDER BY price_cents ASC'
    );

    const logs = [];
    for (const log of rows) {
      const resolved = await pricing.getPrice(
        { price_cents: log.price_cents, prices: log.prices },
        currency
      );
      logs.push({
        ...log,
        price_cents: resolved.amountCents,
        prices: {
          NGN: parseInt(log.price_cents, 10),
          ...(log.prices || {}),
        },
        currency,
      });
    }

    return res.status(200).json({ success: true, logs, currency });
  } catch (err) {
    console.error('[SOCIAL LOGS FETCH ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch social logs.' });
  }
});

router.post('/buy', authenticateToken, async (req, res) => {
  const { logId, deliveryEmail, deliveryWhatsapp } = req.body;
  const userId = req.user.id;

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const logRes = await client.query(
      'SELECT * FROM public.social_logs WHERE id = $1 AND is_available = TRUE FOR UPDATE',
      [logId]
    );
    if (logRes.rows.length === 0) throw new Error('This log is no longer available.');

    const log = logRes.rows[0];

    const userRes = await client.query(
      'SELECT balance_cents, wallet_currency FROM public.users WHERE id = $1 FOR UPDATE',
      [userId]
    );
    if (userRes.rows.length === 0) throw new Error('User account not found.');

    const userBalance = parseInt(userRes.rows[0].balance_cents, 10);
    const userCurrency = (userRes.rows[0].wallet_currency || 'NGN').toUpperCase();

    const resolved = await pricing.getPrice(
      { price_cents: log.price_cents, prices: log.prices },
      userCurrency
    );
    const productPrice = resolved.amountCents;

    if (userBalance < productPrice) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: `Insufficient wallet balance. You have ${pricing.formatMinor(userBalance, userCurrency)} but need ${pricing.formatMinor(productPrice, userCurrency)}.`,
      });
    }

    await client.query(
      'UPDATE public.users SET balance_cents = balance_cents - $1 WHERE id = $2',
      [productPrice, userId]
    );

    await client.query(
      `INSERT INTO public.orders (user_id, item_id, delivery_email, delivery_whatsapp, currency)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, logId, deliveryEmail, deliveryWhatsapp || null, userCurrency]
    );

    if (log.stock_count > 0) {
      await client.query('UPDATE public.social_logs SET stock_count = stock_count - 1 WHERE id = $1', [logId]);
    }

    await client.query('COMMIT');

    const amountDisplay = pricing.formatMinor(productPrice, userCurrency);

    sendAdminAlert(
      `🛒 <b>NEW SOCIAL LOG ORDER!</b>\n\nItem: ${log.title}\nAmount: ${amountDisplay} (${userCurrency})\nEmail: ${deliveryEmail}\nWhatsApp: ${deliveryWhatsapp || 'None'}\n\nPlease deliver manually.`
    ).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Order placed! Check your email/WhatsApp shortly.',
      currency: userCurrency,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[SOCIAL BUY ERROR]:', err.message);
    return res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

module.exports = router;