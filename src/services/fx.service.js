const db = require('../config/db');

const cache = new Map();
const TTL = 5 * 60 * 1000;

async function getRate(currency) {
  const cur = String(currency || '').toUpperCase();
  if (!cur) throw new Error('currency required');
  if (cur === 'NGN') return 1;

  const hit = cache.get(cur);
  if (hit && Date.now() - hit.at < TTL) return hit.rate;

  const { rows } = await db.query(
    'SELECT ngn_per_unit FROM public.fx_rates WHERE currency = $1',
    [cur]
  );

  if (rows.length === 0) {
    if (cur === 'USD' && process.env.USD_NGN_RATE) {
      const r = parseFloat(process.env.USD_NGN_RATE);
      cache.set(cur, { rate: r, at: Date.now() });
      return r;
    }
    const err = new Error(`No FX rate for ${cur}`);
    err.statusCode = 400;
    throw err;
  }

  const rate = parseFloat(rows[0].ngn_per_unit);
  cache.set(cur, { rate, at: Date.now() });
  return rate;
}

async function getAllRates() {
  const { rows } = await db.query(
    'SELECT currency, ngn_per_unit, updated_at FROM public.fx_rates ORDER BY currency'
  );
  return rows.map(r => ({
    currency: r.currency,
    ngnPerUnit: parseFloat(r.ngn_per_unit),
    updatedAt: r.updated_at
  }));
}

module.exports = { getRate, getAllRates };