// src/routes/auth.routes.js
const express = require('express');
const router = express.Router();
const userService = require('../services/user.service');
const db = require('../config/db');
const bcrypt = require('bcrypt');
const crypto = require('crypto'); 
const nodemailer = require('nodemailer');
const { authLimiter } = require('../middleware/ratelimit.middleware');
const authenticateToken = require('../middleware/auth.middleware');

// Setup transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// POST /api/v1/auth/signup
router.post('/signup', authLimiter, async (req, res) => {
  const { email, password, referralCode } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  try {
    const user = await userService.createUser(email, password);
    
    // 1. Generate Verification Token
    const token = crypto.randomBytes(32).toString('hex');
    await db.query('UPDATE public.users SET verification_token = $1 WHERE id = $2', [token, user.id]);
    
    // 2. Handle Referral Link
    if (referralCode) {
      try {
        const referrerRes = await db.query(
          'SELECT id FROM public.users WHERE referral_code = $1', 
          [referralCode.toUpperCase()]
        );
        if (referrerRes.rows.length > 0) {
          await db.query('UPDATE public.users SET referred_by = $1 WHERE id = $2', [referrerRes.rows[0].id, user.id]);
        }
      } catch (refErr) {
        console.error('[REFERRAL LINKING ERROR]:', refErr.message);
      }
    }

    // 3. Send Verification Email
    const verifyLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
    try {
      await transporter.sendMail({
        from: '"OTP360 Support" <otpreseller360@gmail.com>',
        to: email,
        subject: 'Please verify your OTP360 account',
        html: `
          <div style="font-family: Arial, sans-serif; background-color: #0f172a; color: #ffffff; padding: 40px 20px; text-align: center;">
            <div style="max-width: 500px; margin: 0 auto; background-color: #1e293b; padding: 30px; border-radius: 12px; border: 1px solid #334155;">
              <h2 style="color: #ffffff; margin-bottom: 20px;">Verify your email</h2>
              <p style="color: #94a3b8; font-size: 16px; line-height: 1.5;">Welcome to OTP360! Please click the button below to verify your email address and activate your account.</p>
              <a href="${verifyLink}" style="display: inline-block; background-color: #3b82f6; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold; margin-top: 20px;">
                Verify My Account
              </a>
              <p style="color: #64748b; font-size: 12px; margin-top: 30px;">If you didn't create an account, you can safely ignore this email.</p>
            </div>
          </div>
        `,
      });
    } catch (emailErr) {
      console.error('[VERIFICATION EMAIL ERROR]:', emailErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Account created. Please check your email to verify.',
      email: user.email
    });
  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json({ error: error.message });
  }
});

// POST /api/v1/auth/verify-email
router.post('/verify-email', async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: 'Token is required.' });

  try {
    const userRes = await db.query('SELECT id FROM public.users WHERE verification_token = $1', [token]);
    if (userRes.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired verification link.' });
    }
    await db.query('UPDATE public.users SET is_verified = TRUE, verification_token = NULL WHERE id = $1', [userRes.rows[0].id]);
    return res.status(200).json({ success: true, message: 'Email verified successfully!' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to verify email.' });
  }
});

// POST /api/v1/auth/login
router.post('/login', authLimiter, async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

  try {
    const result = await userService.authenticateUser(email, password);
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    const status = error.statusCode || 500;
    return res.status(status).json({ error: error.message });
  }
});

// POST /api/v1/auth/forgot-password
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
    
    await transporter.sendMail({
      from: '"OTP360 Support" <otpreseller360@gmail.com>',
      to: email,
      subject: 'Reset your OTP360 Password',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px; background-color: #ffffff;">
          <h2 style="color: #0f172a; margin-bottom: 20px;">Reset your OTP360 Password</h2>
          <p style="color: #475569; font-size: 16px; line-height: 1.5;">Hello,</p>
          <p style="color: #475569; font-size: 16px; line-height: 1.5;">We received a request to reset the password for your OTP360 account. Click the button below to choose a new password:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Reset My Password</a>
          </div>
          <p style="color: #475569; font-size: 14px; line-height: 1.5;">This link is valid for <strong>15 minutes</strong>.</p>
        </div>
      `,
    });
    return res.status(200).json({ success: true, message: 'Email sent.' });
  } catch (err) {
    console.error('[FORGOT PASSWORD ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to process request.' });
  }
});

// POST /api/v1/auth/reset-password
router.post('/reset-password', async (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) return res.status(400).json({ error: 'Token and new password are required.' });

  try {
    const resetRes = await db.query('SELECT user_id FROM public.password_resets WHERE token = $1 AND expires_at > NOW()', [token]);
    if (resetRes.rows.length === 0) return res.status(400).json({ error: 'Invalid or expired reset token.' });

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

// GET /api/v1/auth/referral-stats
router.get('/referral-stats', authenticateToken, async (req, res) => {
  try {
    // Count how many users were referred by this user AND have made a purchase
    // (has_claimed_referral = true means the referrer got the bonus)
    const { rows } = await db.query(
      `SELECT COUNT(*) as count 
       FROM public.users 
       WHERE referred_by = $1 AND has_claimed_referral = TRUE`, 
      [req.user.id]
    );
    
    const referralCount = parseInt(rows[0].count, 10);
    
    return res.status(200).json({ 
      success: true, 
      referralCount 
    });
  } catch (err) {
    console.error('[REFERRAL STATS ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch referral stats.' });
  }
});

module.exports = router;
