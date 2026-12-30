const fx = require('./fx.service');
const db = require('../config/db');

function explicit(prices, currency) {
  if (!prices || typeof prices !== 'object') return null;
  const v = prices[currency];
  if (v === undefined || v === null || v === '') return null;
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

async function getPrice(item, currency) {
  const cur = String(currency || 'NGN').toUpperCase();

  const ex = explicit(item.prices, cur);
  if (ex !== null) {
    return { amountCents: ex, currency: cur, source: 'explicit' };
  }

  const base = parseInt(item.price_cents, 10);
  if (!Number.isFinite(base)) throw new Error('item has no price_cents');

  if (cur === 'NGN') {
    return { amountCents: base, currency: 'NGN', source: 'ngn_base' };
  }

  const rate = await fx.getRate(cur);
  if (!rate || rate <= 0) {
    const err = new Error(`No FX rate for ${cur}`);
    err.statusCode = 400;
    throw err;
  }

  const foreignMinor = Math.round((base / 100 / rate) * 100);
  return { amountCents: foreignMinor, currency: cur, source: 'fx' };
}

async function getPriceForUser(item, user) {
  return getPrice(item, user?.wallet_currency || 'NGN');
}

async function getUserCurrency(userId) {
  const { rows } = await db.query(
    'SELECT wallet_currency FROM public.users WHERE id = $1',
    [userId]
  );
  return (rows[0]?.wallet_currency || 'NGN').toUpperCase();
}

function symbolFor(currency) {
  switch (String(currency || 'NGN').toUpperCase()) {
    case 'USD': return '$';
    case 'EUR': return '€';
    default: return '₦';
  }
}

function formatMinor(amountMinor, currency) {
  const sym = symbolFor(currency);
  const val = (parseInt(amountMinor, 10) / 100).toLocaleString(
    String(currency || 'NGN').toUpperCase() === 'NGN' ? 'en-NG' : 'en-US',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 }
  );
  return `${sym}${val}`;
}

module.exports = { getPrice, getPriceForUser, getUserCurrency, symbolFor, formatMinor };