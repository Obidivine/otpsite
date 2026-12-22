// src/routes/product.routes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth.middleware');
const { sendAdminAlert } = require('../services/telegram.service');

// GET /api/v1/products
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { category } = req.query;
    let query = 'SELECT * FROM public.products WHERE is_available = TRUE';
    let values = [];

    if (category) {
      query += ' AND category = $1';
      values.push(category);
    }

    query += ' ORDER BY price_cents ASC';
    const { rows } = await db.query(query, values);

    return res.status(200).json({ success: true, products: rows });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch products.' });
  }
});

// POST /api/v1/products/buy
router.post('/buy', authenticateToken, async (req, res) => {
  const { productId, deliveryEmail, deliveryWhatsapp } = req.body;
  const userId = req.user.id;

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const productRes = await client.query(
      'SELECT * FROM public.products WHERE id = $1 AND is_available = TRUE FOR UPDATE',
      [productId]
    );
    if (productRes.rows.length === 0) throw new Error('Product is no longer available.');

    const product = productRes.rows[0];
    // FIX 1: pg returns BIGINT as string — force both sides to numbers
    const priceCents = parseInt(product.price_cents, 10);

    const userRes = await client.query(
      'SELECT balance_cents FROM public.users WHERE id = $1 FOR UPDATE',
      [userId]
    );
    if (userRes.rows.length === 0) throw new Error('User account not found.');

    const balanceCents = parseInt(userRes.rows[0].balance_cents, 10);

    if (balanceCents < priceCents) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Insufficient wallet balance.',
        debug: {
          required_ngn: (priceCents / 100).toLocaleString(),
          available_ngn: (balanceCents / 100).toLocaleString(),
        },
      });
    }

    await client.query(
      'UPDATE public.users SET balance_cents = balance_cents - $1 WHERE id = $2',
      [priceCents, userId]
    );

    // FIX 2: unique reference per purchase
    const reference = `prod_${productId}_${userId}_${Date.now()}`;

    await client.query(
      `INSERT INTO public.transactions (user_id, amount_cents, type, reference, status, notes)
       VALUES ($1, $2, 'PURCHASE', $3, 'COMPLETED', $4)`,
      [userId, -priceCents, reference, `Purchase: ${product.name}`]
    );

    await client.query(
      `INSERT INTO public.orders (user_id, item_id, delivery_email, delivery_whatsapp)
       VALUES ($1, $2, $3, $4)`,
      [userId, productId, deliveryEmail, deliveryWhatsapp || null]
    );

    await client.query('COMMIT');

    sendAdminAlert(
      `🛒 <b>NEW PRODUCT ORDER!</b>\n\nItem: ${product.name}\nAmount: ₦${(priceCents / 100).toLocaleString()}\nEmail: ${deliveryEmail}\nWhatsApp: ${deliveryWhatsapp || 'None'}\n\nPlease deliver manually.`
    );

    return res.status(200).json({
      success: true,
      message: 'Order placed! Check your email/WhatsApp shortly.',
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[PRODUCT BUY ERROR]:', err.message);
    return res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

// POST /api/v1/products/custom-request
router.post('/custom-request', authenticateToken, async (req, res) => {
  const { type, platform, details, whatsappNumber } = req.body;
  const userId = req.user.id;

  if (!whatsappNumber) {
    return res.status(400).json({ error: 'WhatsApp number is required.' });
  }

  try {
    await db.query(
      `INSERT INTO public.custom_requests (user_id, type, platform, details, whatsapp_number)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, type, platform || null, details || null, whatsappNumber]
    );

    sendAdminAlert(
      `📩 <b>NEW CUSTOM REQUEST</b>\n\nType: ${type}\nPlatform: ${platform || 'N/A'}\nDetails: ${details || 'N/A'}\nWhatsApp: ${whatsappNumber}\n\nReach out to close the deal! 🚀`
    );

    return res.status(200).json({
      success: true,
      message: 'Request received. An agent will contact you shortly.',
    });
  } catch (err) {
    console.error('[CUSTOM REQUEST ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to submit request.' });
  }
});

module.exports = router;