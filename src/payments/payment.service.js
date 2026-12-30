const db = require('../config/db');
const { sendAdminAlert } = require('../services/telegram.service');

function toInt(v) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : 0;
}

async function completeTopup({ txRef, provider, providerRef = null, status = 'SUCCESS', amountMinor, currency, notes = null }) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const r = await client.query(
      'SELECT * FROM public.payment_intents WHERE tx_ref = $1 FOR UPDATE',
      [txRef]
    );

    if (r.rows.length === 0) {
      await client.query('ROLLBACK');
      const e = new Error('intent not found');
      e.statusCode = 404;
      throw e;
    }

    const intent = r.rows[0];

    if (intent.status === 'SUCCESS') {
      await client.query('ROLLBACK');
      return { alreadyProcessed: true };
    }

    if (provider && intent.provider && provider !== intent.provider) {
      await client.query('ROLLBACK');
      const e = new Error('provider mismatch');
      e.statusCode = 400;
      throw e;
    }

    const intentCur = (intent.currency || 'NGN').toUpperCase();
    if (currency && currency.toUpperCase() !== intentCur) {
      await client.query('ROLLBACK');
      const e = new Error('currency mismatch');
      e.statusCode = 400;
      throw e;
    }

    if (status !== 'SUCCESS') {
      await client.query(
        'UPDATE public.payment_intents SET status = $1, provider_ref = COALESCE($2, provider_ref) WHERE tx_ref = $3',
        [status, providerRef, txRef]
      );
      await client.query('COMMIT');
      return { processed: false, status };
    }

    const expected = toInt(intent.amount_cents);
    const paid = toInt(amountMinor ?? intent.amount_original_cents ?? expected);

    if (paid + 0.01 < expected) {
      await client.query('ROLLBACK');
      const e = new Error('paid less than intent');
      e.statusCode = 400;
      throw e;
    }

    const userId = intent.user_id;

    await client.query(
      'UPDATE public.users SET balance_cents = balance_cents + $1 WHERE id = $2',
      [paid, userId]
    );

    await client.query(
      "UPDATE public.payment_intents SET status = 'SUCCESS', provider_ref = COALESCE($1, provider_ref) WHERE tx_ref = $2",
      [providerRef, txRef]
    );

    await client.query(
      `INSERT INTO public.transactions
         (user_id, amount_cents, type, reference, status, notes, currency, amount_original_cents, fx_rate_used)
       VALUES ($1, $2, 'DEPOSIT', $3, 'COMPLETED', $4, $5, $6, 1)`,
      [
        userId,
        paid,
        txRef,
        notes || `${provider} top-up`,
        intentCur,
        intent.amount_original_cents ?? paid
      ]
    );

    await client.query('COMMIT');

    sendAdminAlert(`NEW DEPOSIT\nUser: ${userId}\nAmount: ${paid} ${intentCur}\nProvider: ${provider}`)
      .catch(() => {});

    return { processed: true, userId, amountCredited: paid, currency: intentCur };
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch {}
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { completeTopup };