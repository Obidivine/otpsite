// src/routes/social.routes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth.middleware');
const { sendAdminAlert } = require('../services/telegram.service');

// GET /api/v1/social-logs
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM public.social_logs WHERE is_available = TRUE ORDER BY price_cents ASC');
    return res.status(200).json({ success: true, logs: rows });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch social logs.' });
  }
});

// POST /api/v1/social-logs/buy
router.post('/buy', authenticateToken, async (req, res) => {
  const { logId, deliveryEmail, deliveryWhatsapp } = req.body;
  const userId = req.user.id;

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const logRes = await client.query('SELECT * FROM public.social_logs WHERE id = $1 AND is_available = TRUE FOR UPDATE', [logId]);
    if (logRes.rows.length === 0) throw new Error('This log is no longer available.');
    
    const log = logRes.rows[0];

    const userRes = await client.query('SELECT balance_cents FROM public.users WHERE id = $1 FOR UPDATE', [userId]);
const userBalance = parseInt(userRes.rows[0].balance_cents, 10);
const productPrice = parseInt(log.price_cents, 10);

console.log(`[DEBUG] User Balance: ${userBalance} | Product Price: ${productPrice}`);

if (userBalance < productPrice) {
  throw new Error(`Insufficient wallet balance. You have ₦${(userBalance/100).toFixed(2)} but need ₦${(productPrice/100).toFixed(2)}.`);
}

    await client.query('UPDATE public.users SET balance_cents = balance_cents - $1 WHERE id = $2', [log.price_cents, userId]);
    
    await client.query(
      `INSERT INTO public.transactions (user_id, amount_cents, type, reference, status, notes)
       VALUES ($1, $2, 'PURCHASE', 'soc_' || $3, 'COMPLETED', $4)`,
      [userId, -log.price_cents, logId, `Purchase: ${log.title}`]
    );

    // Decrease stock
    if (log.stock_count > 0) {
        await client.query('UPDATE public.social_logs SET stock_count = stock_count - 1 WHERE id = $1', [logId]);
    }

    await client.query(
      `INSERT INTO public.orders (user_id, product_id, delivery_email, delivery_whatsapp) 
       VALUES ($1, $2, $3, $4)`,
      [userId, logId, deliveryEmail, deliveryWhatsapp]
    );

    await client.query('COMMIT');

    // Telegram Alert
    sendAdminAlert(`🛒 <b>NEW SOCIAL LOG ORDER!</b>\n\nItem: ${log.title}\nAmount: ₦${(log.price_cents/100).toLocaleString()}\nEmail: ${deliveryEmail}\nWhatsApp: ${deliveryWhatsapp || 'None'}\n\nPlease deliver manually.`);

    return res.status(200).json({ success: true, message: 'Order placed! Check your email/WhatsApp shortly.' });

  } catch (err) {
    await client.query('ROLLBACK');
    return res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

module.exports = router;
