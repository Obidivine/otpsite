// src/services/user.service.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../config/db');

const SALT_ROUNDS = 10;

class UserService {
    async createUser(email, password, walletCurrency = 'NGN') {
    const existingUser = await this.findUserByEmail(email);
    if (existingUser) {
      const error = new Error('Email is already registered.');
      error.statusCode = 400;
      throw error;
    }

    const currency = ['NGN', 'USD', 'EUR'].includes(String(walletCurrency).toUpperCase())
      ? String(walletCurrency).toUpperCase()
      : 'NGN';

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const referralCode = crypto.randomBytes(3).toString('hex').toUpperCase();

    const query = `
      INSERT INTO public.users (email, password_hash, balance_cents, referral_code, wallet_currency)
      VALUES ($1, $2, 0, $3, $4)
      RETURNING id, email, balance_cents, referral_code, wallet_currency, created_at;
    `;
    const { rows } = await db.query(query, [
      email.toLowerCase().trim(),
      hashedPassword,
      referralCode,
      currency
    ]);

    const user = rows[0];
    return {
      id: user.id,
      email: user.email,
      balance_cents: parseInt(user.balance_cents, 10),
      referralCode: user.referral_code,
      wallet_currency: user.wallet_currency,
      created_at: user.created_at
    };
  }

  async authenticateUser(email, password) {
    const user = await this.findUserByEmail(email);
    if (!user) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      throw error;
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      throw error;
    }

    // ⬇️ THE MISSING GATE — blocks unverified accounts from logging in ⬇️
    if (!user.is_verified) {
      const error = new Error(
        'Please verify your email first. Check your inbox for the 6-digit code.'
      );
      error.statusCode = 403;
      error.needsVerification = true; // <-- frontend can redirect to /verify-email
      throw error;
    }

    const token = this.generateJwt(user.id, user.email);

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        balance_cents: parseInt(user.balance_cents, 10),
        referralCode: user.referral_code,
		wallet_currency: user.wallet_currency || 'NGN'
      }
    };
  }

  async findUserByEmail(email) {
    const query = `SELECT * FROM public.users WHERE email = $1;`;
    const { rows } = await db.query(query, [email.toLowerCase().trim()]);
    return rows[0] || null;
  }

  generateJwt(userId, email) {
    return jwt.sign(
      { id: userId, email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
  }
}

module.exports = new UserService();