// src/routes/auth.routes.js
const express = require('express');
const router = express.Router();
const userService = require('../services/user.service');
const db = require('../config/db');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { Resend } = require('resend'); // <-- Added Resend
const { authLimiter } = require('../middleware/ratelimit.middleware');
const authenticateToken = require('../middleware/auth.middleware');

// ==========================================
// RESEND EMAIL CLIENT (HTTP API — bypasses Render SMTP block)
// ==========================================
const resend = new Resend(process.env.RESEND_API_KEY);

// From address:
// - During testing: 'onboarding@resend.dev' (only sends to your own Resend account email)
// - After verifying otp360.store domain in Resend dashboard: 'OTP360 Support <noreply@otp360.store>'
const EMAIL_FROM = process.env.EMAIL_FROM || 'OTP360 Support <onboarding@resend.dev>';

// ==========================================
// POST /api/v1/auth/signup
// ==========================================
router.post('/signup', authLimiter, async (req, res) => {
    const { email, password, referralCode, phoneNumber, walletCurrency } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  try {
        const user = await userService.createUser(email, password, walletCurrency);

    // 1. Generate 6-digit code + 15-min expiry, store it BEFORE responding
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Math.floor(Date.now() / 1000) + 15 * 60;
    const tokenPayload = `${verificationCode}:${expiresAt}`;

    await db.query(
      'UPDATE public.users SET verification_token = $1, phone_number = $2 WHERE id = $3',
      [tokenPayload, phoneNumber || null, user.id]
    );

    // 2. Link referral (non-fatal)
    if (referralCode) {
      try {
        const referrerRes = await db.query(
          'SELECT id FROM public.users WHERE referral_code = $1',
          [referralCode.toUpperCase()]
        );
        if (referrerRes.rows.length > 0) {
          await db.query(
            'UPDATE public.users SET referred_by = $1 WHERE id = $2',
            [referrerRes.rows[0].id, user.id]
          );
        }
      } catch (refErr) {
        console.error('[REFERRAL LINKING ERROR]:', refErr.message);
      }
    }

    // 3. RESPOND FIRST — user gets confirmation immediately
    res.status(201).json({
      success: true,
      message: 'Account created. Please check your email for the 6-digit code.',
      email: user.email,
    });

    // 4. Send email AFTER responding (fire-and-forget)
    resend.emails
      .send({
        from: EMAIL_FROM,
        to: email,
        subject: 'OTP360 Verification Code',
        text: `Your OTP360 verification code is: ${verificationCode}\n\nThis code expires in 15 minutes.\n\nIf you didn't create an account, you can safely ignore this email.`,
      })
      .catch((emailErr) => {
        console.error('[VERIFICATION EMAIL ERROR]:', emailErr.message);
      });

  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json({ error: error.message });
  }
});

// ==========================================
// POST /api/v1/auth/verify-email
// ==========================================
router.post('/verify-email', async (req, res) => {
  const { email, code } = req.body;
  if (!email || !code) {
    return res.status(400).json({ error: 'Email and code are required.' });
  }

  try {
        const userRes = await db.query(
      'SELECT id, email, balance_cents, referral_code, wallet_currency, verification_token FROM public.users WHERE email = $1',
      [email.toLowerCase().trim()]
    );
    if (userRes.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or code.' });
    }

    const user = userRes.rows[0];
    const storedToken = user.verification_token;
    if (!storedToken) {
      return res.status(400).json({ error: 'No verification pending for this email.' });
    }

    const [storedCode, expiry] = storedToken.split(':');
    const currentTime = Math.floor(Date.now() / 1000);

    if (storedCode !== code) {
      return res.status(400).json({ error: 'Invalid verification code.' });
    }
    if (currentTime > parseInt(expiry)) {
      return res.status(400).json({
        error: 'Verification code has expired. Please request a new one.',
      });
    }

    await db.query(
      'UPDATE public.users SET is_verified = TRUE, verification_token = NULL WHERE id = $1',
      [user.id]
    );

    // ⬇️ Mint JWT so the user is logged in immediately after verifying
    const token = userService.generateJwt(user.id, user.email);

    return res.status(200).json({
      success: true,
      message: 'Email verified successfully!',
      token,
      user: {
        id: user.id,
        email: user.email,
        balance_cents: parseInt(user.balance_cents, 10),
        referralCode: user.referral_code,
        wallet_currency: user.wallet_currency || 'NGN',
      },
    });
  } catch (err) {
    console.error('[VERIFY EMAIL ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to verify email.' });
  }
});

// ==========================================
// POST /api/v1/auth/resend-verification
// ==========================================
router.post('/resend-verification', authLimiter, async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required.' });

  try {
    const userRes = await db.query(
      'SELECT id, is_verified FROM public.users WHERE email = $1',
      [email.toLowerCase().trim()]
    );
    if (userRes.rows.length === 0) {
      return res.status(200).json({ success: true, message: 'If that email exists, a code has been sent.' });
    }
    if (userRes.rows[0].is_verified) {
      return res.status(400).json({ error: 'Email is already verified.' });
    }

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Math.floor(Date.now() / 1000) + 15 * 60;
    const tokenPayload = `${verificationCode}:${expiresAt}`;

    await db.query(
      'UPDATE public.users SET verification_token = $1 WHERE id = $2',
      [tokenPayload, userRes.rows[0].id]
    );

    res.status(200).json({ success: true, message: 'Verification code sent.' });

    resend.emails
      .send({
        from: EMAIL_FROM,
        to: email,
        subject: 'Your new OTP360 Verification Code',
        text: `Here is your new OTP360 verification code: ${verificationCode}\n\nThis code expires in 15 minutes.`,
      })
      .catch((emailErr) => {
        console.error('[RESEND EMAIL ERROR]:', emailErr.message);
      });

  } catch (err) {
    console.error('[RESEND VERIFICATION ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to resend verification code.' });
  }
});

// ==========================================
// POST /api/v1/auth/login
// ==========================================
router.post('/login', authLimiter, async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const result = await userService.authenticateUser(email, password);
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json({
      error: error.message,
      needsVerification: error.needsVerification || false,
    });
  }
});

// ==========================================
// POST /api/v1/auth/forgot-password
// ==========================================
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  try {
    const userRes = await db.query('SELECT id FROM public.users WHERE email = $1', [email]);
    if (userRes.rows.length === 0) {
      return res.status(200).json({ success: true, message: 'If that email exists, a reset link has been sent.' });
    }

    const userId = userRes.rows[0].id;
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await db.query('DELETE FROM public.password_resets WHERE user_id = $1', [userId]);
    await db.query(
      'INSERT INTO public.password_resets (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [userId, token, expiresAt]
    );

    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

    res.status(200).json({ success: true, message: 'Email sent.' });

    resend.emails
      .send({
        from: EMAIL_FROM,
        to: email,
        subject: 'Reset your OTP360 Password',
        text: `Click this link to reset your OTP360 password: ${resetLink}\n\nThis link is valid for 15 minutes.`,
      })
      .catch((emailErr) => {
        console.error('[FORGOT PASSWORD EMAIL ERROR]:', emailErr.message);
      });

  } catch (err) {
    console.error('[FORGOT PASSWORD ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to process request.' });
  }
});

// ==========================================
// POST /api/v1/auth/reset-password
// ==========================================
router.post('/reset-password', async (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) {
    return res.status(400).json({ error: 'Token and new password are required.' });
  }

  try {
    const resetRes = await db.query(
      'SELECT user_id FROM public.password_resets WHERE token = $1 AND expires_at > NOW()',
      [token]
    );
    if (resetRes.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired reset token.' });
    }

    const userId = resetRes.rows[0].user_id;
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE public.users SET password_hash = $1 WHERE id = $2', [hashedPassword, userId]);
    await db.query('DELETE FROM public.password_resets WHERE token = $1', [token]);

    return res.status(200).json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    console.error('[RESET PASSWORD ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to reset password.' });
  }
});

// ==========================================
// GET /api/v1/auth/referral-stats
// ==========================================
router.get('/referral-stats', authenticateToken, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT COUNT(*) as count
       FROM public.users
       WHERE referred_by = $1 AND has_claimed_referral = TRUE`,
      [req.user.id]
    );

    const referralCount = parseInt(rows[0].count, 10);
    return res.status(200).json({ success: true, referralCount });
  } catch (err) {
    console.error('[REFERRAL STATS ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch referral stats.' });
  }
});

module.exports = router;