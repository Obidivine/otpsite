// src/routes/rental.routes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth.middleware');
const telecomService = require('../services/telecom.service');

// GET /api/v1/rentals
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM public.rentals WHERE user_id = $1 AND expires_at > NOW() ORDER BY created_at DESC',
      [req.user.id]
    );
    return res.status(200).json({ success: true, rentals: rows });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch rentals.' });
  }
});

// POST /api/v1/rentals/buy
router.post('/buy', authenticateToken, async (req, res) => {
  const { countryId, days, priceCents, countryName, service = 'whatsapp' } = req.body;
  const userId = req.user.id;

  // Force numeric values to prevent string comparison bugs
  const price = parseInt(priceCents, 10);
  const rentalDays = parseInt(days, 10);

  if (!price || price <= 0) {
    return res.status(400).json({ error: 'Invalid rental price.' });
  }

  if (!rentalDays || rentalDays <= 0) {
    return res.status(400).json({ error: 'Invalid rental duration.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const userRes = await client.query(
      'SELECT balance_cents FROM public.users WHERE id = $1 FOR UPDATE',
      [userId]
    );

    const balance = parseInt(userRes.rows[0].balance_cents, 10);

    if (balance < price) {
      throw new Error(
        `Insufficient balance. You have ₦${(balance / 100).toLocaleString()} but need ₦${(price / 100).toLocaleString()}.`
      );
    }

    await client.query(
      'UPDATE public.users SET balance_cents = balance_cents - $1 WHERE id = $2',
      [price, userId]
    );

    await client.query(
      `INSERT INTO public.transactions (user_id, amount_cents, type, reference, status, notes)
       VALUES ($1, $2, 'PURCHASE', 'rent_' || $3, 'COMPLETED', $4)`,
      [userId, -price, Date.now(), `Rental: ${countryName} - ${rentalDays} Days`]
    );

    const providerResult = await telecomService.buyRental(countryId, rentalDays, service, 'smspool');

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + rentalDays);

    const rentalRes = await client.query(
      `INSERT INTO public.rentals (user_id, order_code, phone_number, plan_name, days, price_paid_cents, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [userId, providerResult.orderCode, providerResult.phoneNumber, countryName, rentalDays, price, expiresAt]
    );

    await client.query('COMMIT');
    return res.status(200).json({ success: true, rental: rentalRes.rows[0] });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[RENTAL BUY ERROR]:', err.message);
    return res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

// POST /api/v1/rentals/:orderCode/check-sms
router.post('/:orderCode/check-sms', authenticateToken, async (req, res) => {
  try {
    const { orderCode } = req.params;
    
    const rentalRes = await db.query(
      'SELECT id FROM public.rentals WHERE order_code = $1 AND user_id = $2',
      [orderCode, req.user.id]
    );

    if (rentalRes.rows.length === 0) {
      return res.status(403).json({ error: 'Forbidden.' });
    }

    const smsResult = await telecomService.pollRentalMessages(orderCode);
    
    if (smsResult) {
      return res.status(200).json({ success: true, sms: smsResult });
    } else {
      return res.status(200).json({ success: true, sms: null, message: 'No new messages yet.' });
    }
  } catch (err) {
    return res.status(500).json({ error: 'Failed to check SMS.' });
  }
});

module.exports = router;
