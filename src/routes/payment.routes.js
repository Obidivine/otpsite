const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth.middleware');
const registry = require('../payments/registry');
const pricing = require('../services/pricing.service');
const { sendAdminAlert } = require('../services/telegram.service');

// GET /api/v1/wallet/payment-methods?currency=USD
router.get('/wallet/payment-methods', authenticateToken, async (req, res) => {
  try {
    const currency = (req.query.currency || 'NGN').toString().toUpperCase();
    const providers = registry.getProvidersForCurrency(currency);
    return res.status(200).json({ success: true, currency, providers });
  } catch (err) {
    console.error('[PAYMENT METHODS ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch payment methods.' });
  }
});

// POST /api/v1/wallet/topup/init  { provider, amountMinor }
router.post('/wallet/topup/init', authenticateToken, async (req, res) => {
  const { provider: providerName, amountMinor } = req.body;
  const userId = req.user.id;

  const amount = parseInt(amountMinor, 10);
  if (!amount || amount <= 0) {
    return res.status(400).json({ error: 'Valid amountMinor is required.' });
  }

  try {
    const userRes = await db.query(
      'SELECT email, wallet_currency FROM public.users WHERE id = $1',
      [userId]
    );
    if (userRes.rows.length === 0) return res.status(404).json({ error: 'User not found.' });

    const userEmail = userRes.rows[0].email;
    const currency = (userRes.rows[0].wallet_currency || 'NGN').toUpperCase();

    let provider;
    try {
      provider = registry.getProvider(providerName);
    } catch (e) {
      return res.status(e.statusCode || 400).json({ error: e.message });
    }

    if (!provider.supportedCurrencies.includes(currency)) {
      return res.status(400).json({
        error: `${provider.name} does not support ${currency}.`,
      });
    }

    const txRef = `${provider.name}_${userId}_${Date.now()}`;

    await db.query(
      `INSERT INTO public.payment_intents
         (user_id, tx_ref, amount_cents, status, provider, currency, amount_original_cents)
       VALUES ($1, $2, $3, 'PENDING', $4, $5, $6)`,
      [userId, txRef, amount, provider.name, currency, amount]
    );

    const result = await provider.initPayment({
      userId,
      txRef,
      currency,
      amountMinor: amount,
      userEmail,
    });

    if (result.providerRef) {
      await db.query(
        'UPDATE public.payment_intents SET provider_ref = $1 WHERE tx_ref = $2',
        [result.providerRef, txRef]
      );
    }

    return res.status(200).json({
      success: true,
      txRef,
      provider: provider.name,
      currency,
      redirectUrl: result.redirectUrl,
    });
  } catch (err) {
    console.error('[TOPUP INIT ERROR]:', err.message);
    const status = err.statusCode || 500;
    return res.status(status).json({ error: err.message || 'Failed to initialize top-up.' });
  }
});

// POST /api/v1/wallet/topup/recheck  { txRef } — manual status fallback
router.post('/wallet/topup/recheck', authenticateToken, async (req, res) => {
  const { txRef } = req.body;
  if (!txRef) return res.status(400).json({ error: 'txRef is required.' });

  try {
    const intentRes = await db.query(
      'SELECT * FROM public.payment_intents WHERE tx_ref = $1 AND user_id = $2',
      [txRef, req.user.id]
    );
    if (intentRes.rows.length === 0) return res.status(404).json({ error: 'Intent not found.' });

    const intent = intentRes.rows[0];
    if (intent.status === 'SUCCESS') {
      return res.status(200).json({ success: true, alreadyProcessed: true });
    }

    const provider = registry.getProvider(intent.provider);
    const providerRef = intent.provider_ref || txRef;
    const status = await provider.checkStatus(providerRef);
    if (!status) return res.status(502).json({ error: 'Could not check status with provider.' });

    if (status.status === 'SUCCESS') {
      const { completeTopup } = require('../payments/payment.service');
      await completeTopup({
        txRef,
        provider: intent.provider,
        providerRef,
        status: 'SUCCESS',
        amountMinor: status.amountMinor,
        currency: status.currency,
      });
      return res.status(200).json({ success: true, credited: true });
    }

    return res.status(200).json({ success: true, credited: false, status: status.status });
  } catch (err) {
    console.error('[TOPUP RECHECK ERROR]:', err.message);
    return res.status(500).json({ error: err.message || 'Failed to recheck top-up.' });
  }
});

// GET /api/v1/wallet/balance
router.get('/wallet/balance', authenticateToken, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT balance_cents, wallet_currency FROM public.users WHERE id = $1;',
      [req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });

    return res.status(200).json({
      success: true,
      balanceCents: parseInt(rows[0].balance_cents, 10),
      currency: (rows[0].wallet_currency || 'NGN').toUpperCase(),
    });
  } catch (err) {
    console.error('[BALANCE DB ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch balance.' });
  }
});

// GET /api/v1/wallet/transactions
router.get('/wallet/transactions', authenticateToken, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT amount_cents, type, reference, status, notes, created_at, currency, amount_original_cents
       FROM public.transactions
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50;`,
      [req.user.id]
    );
    return res.status(200).json({ success: true, transactions: rows });
  } catch (err) {
    console.error('[TRANSACTIONS ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch transactions.' });
  }
});

// POST /api/v1/wallet/withdraw (unchanged behavior — NGN manual withdrawals)
router.post('/wallet/withdraw', authenticateToken, async (req, res) => {
  const { amountCents, bankName, accountNumber, accountName } = req.body;
  const userId = req.user.id;

  if (amountCents < 500000) {
    return res.status(400).json({ error: 'Minimum withdrawal amount is ₦5,000.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const userRes = await client.query(
      'SELECT balance_cents, wallet_currency FROM public.users WHERE id = $1 FOR UPDATE',
      [userId]
    );
    if (parseInt(userRes.rows[0].balance_cents, 10) < amountCents) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Insufficient balance.' });
    }

    await client.query(
      'UPDATE public.users SET balance_cents = balance_cents - $1 WHERE id = $2',
      [amountCents, userId]
    );

    const currency = (userRes.rows[0].wallet_currency || 'NGN').toUpperCase();

    await client.query(
      `INSERT INTO public.transactions (user_id, amount_cents, type, reference, status, notes, currency)
       VALUES ($1, $2, 'WITHDRAWAL', 'wd_' || EXTRACT(EPOCH FROM NOW()), 'PENDING', 'Bank Withdrawal Request', $3)`,
      [userId, -amountCents, currency]
    );

    await client.query(
      `INSERT INTO public.withdrawals (user_id, amount_cents, bank_name, account_number, account_name, status)
       VALUES ($1, $2, $3, $4, $5, 'PENDING')`,
      [userId, amountCents, bankName, accountNumber, accountName]
    );

    await client.query('COMMIT');

    sendAdminAlert(
      `💸 <b>NEW WITHDRAWAL REQUEST</b>\n\nAmount: ₦${(amountCents / 100).toLocaleString()}\nBank: ${bankName}\nAcct No: ${accountNumber}\nAcct Name: ${accountName}\n\nGo to Supabase to process.`
    ).catch(() => {});

    return res.status(200).json({ success: true, message: 'Withdrawal request submitted.' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[WITHDRAWAL ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to process withdrawal.' });
  } finally {
    client.release();
  }
});

// --- SECRET BROADCAST ROUTE (unchanged) ---
router.post('/admin/send-broadcast', async (req, res) => {
  const { password, subject, body } = req.body;

  if (password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized. Wrong password.' });
  }

  try {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    const { rows } = await db.query('SELECT email FROM public.users');
    if (rows.length === 0) return res.status(404).json({ error: 'No users found.' });

    res.status(200).json({ success: true, message: `Broadcast started to ${rows.length} users.` });

    (async () => {
      let successCount = 0;
      for (const user of rows) {
        try {
          await transporter.sendMail({
            from: '"OTP360 Team" <otpreseller360@gmail.com>',
            to: user.email,
            subject,
            html: `
              <div style="font-family: Arial, sans-serif; background-color: #0f172a; color: #ffffff; padding: 40px 20px; text-align: center;">
                <div style="max-width: 500px; margin: 0 auto; background-color: #1e293b; padding: 30px; border-radius: 12px; border: 1px solid #334155;">
                  ${body}
                  <p style="color: #64748b; font-size: 12px; margin-top: 30px;">
                    Need help? <a href="https://wa.me/2347040763069" style="color: #3b82f6;">Chat with us on WhatsApp</a>.
                  </p>
                </div>
              </div>
            `,
          });
          successCount++;
          await new Promise(r => setTimeout(r, 1000));
        } catch (err) {
          console.error(`Failed to send to ${user.email}:`, err.message);
        }
      }
      console.log(`[BROADCAST FINISHED] Sent to ${successCount} users.`);
    })();

  } catch (err) {
    console.error('[BROADCAST ERROR]:', err.message);
    if (!res.headersSent) return res.status(500).json({ error: 'Failed to start broadcast.' });
  }
});

module.exports = router;