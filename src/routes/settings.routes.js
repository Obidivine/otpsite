const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth.middleware');
const bcrypt = require('bcrypt');

const VALID_CURRENCIES = ['NGN', 'USD', 'EUR'];

router.get('/', authenticateToken, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, email, balance_cents, wallet_currency, phone_number FROM public.users WHERE id = $1',
      [req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    const u = rows[0];
    return res.status(200).json({
      success: true,
      user: {
        id: u.id,
        email: u.email,
        balance_cents: parseInt(u.balance_cents, 10),
        wallet_currency: u.wallet_currency || 'NGN',
        phone_number: u.phone_number,
      },
    });
  } catch (err) {
    console.error('[SETTINGS GET ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to load settings.' });
  }
});

router.post('/currency', authenticateToken, async (req, res) => {
  const { currency } = req.body;
  const userId = req.user.id;

  const target = String(currency || '').toUpperCase();
  if (!VALID_CURRENCIES.includes(target)) {
    return res.status(400).json({ error: 'Currency must be NGN, USD, or EUR.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const userRes = await client.query(
      'SELECT balance_cents, wallet_currency FROM public.users WHERE id = $1 FOR UPDATE',
      [userId]
    );
    if (userRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'User not found.' });
    }

    const current = userRes.rows[0].wallet_currency || 'NGN';
    if (current === target) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `You are already on ${target}.` });
    }

    const s = await client.query(
      "SELECT 1 FROM public.sessions WHERE user_id = $1 AND status = 'ACTIVE' AND expires_at > NOW() LIMIT 1",
      [userId]
    );
    if (s.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Finish or expire your active OTP session before switching currency.' });
    }

    const g = await client.query(
      "SELECT 1 FROM public.gift_orders WHERE user_id = $1 AND status <> 'DELIVERED' LIMIT 1",
      [userId]
    );
    if (g.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'You have pending gift orders. Wait for delivery before switching currency.' });
    }

    const b = await client.query(
      "SELECT 1 FROM public.boost_orders WHERE user_id = $1 AND status <> 'COMPLETED' LIMIT 1",
      [userId]
    );
    if (b.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'You have pending boost orders. Wait for completion before switching currency.' });
    }

    const p = await client.query(
      "SELECT 1 FROM public.payment_intents WHERE user_id = $1 AND status = 'PENDING' LIMIT 1",
      [userId]
    );
    if (p.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'You have a pending payment. Complete or abandon it before switching currency.' });
    }

    const oldBalance = parseInt(userRes.rows[0].balance_cents, 10);
    const wiped = oldBalance > 0;

    await client.query(
      'UPDATE public.users SET balance_cents = 0, wallet_currency = $1 WHERE id = $2',
      [target, userId]
    );

    await client.query('COMMIT');

    return res.status(200).json({
      success: true,
      wallet_currency: target,
      balance_wiped: wiped,
      message: wiped
        ? `Currency switched to ${target}. Previous balance was cleared.`
        : `Currency switched to ${target}.`,
    });
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch {}
    console.error('[SWITCH CURRENCY ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to switch currency.' });
  } finally {
    client.release();
  }
});

router.post('/password', authenticateToken, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Both current and new password are required.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }

  try {
    const { rows } = await db.query(
      'SELECT password_hash FROM public.users WHERE id = $1',
      [req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });

    const ok = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!ok) return res.status(400).json({ error: 'Current password is incorrect.' });

    const hash = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE public.users SET password_hash = $1 WHERE id = $2', [hash, req.user.id]);

    return res.status(200).json({ success: true, message: 'Password updated.' });
  } catch (err) {
    console.error('[CHANGE PASSWORD ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to update password.' });
  }
});

module.exports = router;