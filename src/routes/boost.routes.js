const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth.middleware');
const { sendAdminAlert } = require('../services/telegram.service');
const pricing = require('../services/pricing.service');
const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);
const EMAIL_FROM = process.env.EMAIL_FROM || 'OTP360 Support <onboarding@resend.dev>';

router.get('/services', authenticateToken, async (req, res) => {
  try {
    const currency = await pricing.getUserCurrency(req.user.id);

    const { rows } = await db.query(
      `SELECT id, platform, service_name, rate_per_1000_cents, prices, min_qty, max_qty
       FROM public.boost_services
       WHERE is_active = TRUE
       ORDER BY platform ASC, service_name ASC`
    );

    const services = [];
    for (const s of rows) {
      const resolved = await pricing.getPrice(
        { price_cents: s.rate_per_1000_cents, prices: s.prices },
        currency
      );
      services.push({
        id: s.id,
        platform: s.platform,
        service_name: s.service_name,
        rate_per_1000_cents: resolved.amountCents,
        rates: {
          NGN: parseInt(s.rate_per_1000_cents, 10),
          ...(s.prices || {}),
        },
        currency,
        min_qty: s.min_qty,
        max_qty: s.max_qty,
      });
    }

    return res.status(200).json({ success: true, services, currency });
  } catch (err) {
    console.error('[BOOST SERVICES ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch boost services.' });
  }
});

router.post('/orders', authenticateToken, async (req, res) => {
  const { serviceId, link, quantity } = req.body;
  const userId = req.user.id;

  if (!serviceId || !link || !quantity) {
    return res.status(400).json({ error: 'Service, link, and quantity are required.' });
  }

  const qty = parseInt(quantity, 10);
  if (isNaN(qty) || qty <= 0) {
    return res.status(400).json({ error: 'Quantity must be a positive number.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const serviceRes = await client.query(
      'SELECT * FROM public.boost_services WHERE id = $1 AND is_active = TRUE FOR UPDATE',
      [serviceId]
    );
    if (serviceRes.rows.length === 0) throw new Error('Service is no longer available.');

    const service = serviceRes.rows[0];

    if (qty < service.min_qty || qty > service.max_qty) {
      throw new Error(`Quantity must be between ${service.min_qty} and ${service.max_qty}.`);
    }

    const userRes = await client.query(
      'SELECT balance_cents, email, wallet_currency FROM public.users WHERE id = $1 FOR UPDATE',
      [userId]
    );
    if (userRes.rows.length === 0) throw new Error('User account not found.');

    const balanceCents = parseInt(userRes.rows[0].balance_cents, 10);
    const userEmail = userRes.rows[0].email;
    const userCurrency = (userRes.rows[0].wallet_currency || 'NGN').toUpperCase();

    const resolved = await pricing.getPrice(
      { price_cents: service.rate_per_1000_cents, prices: service.prices },
      userCurrency
    );
    const rateCents = resolved.amountCents;

    const chargeCents = Math.ceil((qty / 1000) * rateCents);

    if (balanceCents < chargeCents) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Insufficient wallet balance.',
        debug: {
          required: pricing.formatMinor(chargeCents, userCurrency),
          available: pricing.formatMinor(balanceCents, userCurrency),
        },
      });
    }

    await client.query(
      'UPDATE public.users SET balance_cents = balance_cents - $1 WHERE id = $2',
      [chargeCents, userId]
    );

    const reference = `boost_${serviceId}_${userId}_${Date.now()}`;

    await client.query(
      `INSERT INTO public.transactions (user_id, amount_cents, type, reference, status, notes, currency)
       VALUES ($1, $2, 'BOOST_PURCHASE', $3, 'COMPLETED', $4, $5)`,
      [userId, -chargeCents, reference, `Boost: ${service.platform} - ${service.service_name} (${qty})`, userCurrency]
    );

    const orderRes = await client.query(
      `INSERT INTO public.boost_orders
       (user_id, service_id, platform, service_name, rate_per_1000_cents, link, quantity, charge_cents, status, currency)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'PENDING', $9)
       RETURNING id`,
      [userId, serviceId, service.platform, service.service_name, rateCents, link, qty, chargeCents, userCurrency]
    );

    await client.query('COMMIT');

    const amountDisplay = pricing.formatMinor(chargeCents, userCurrency);

    sendAdminAlert(
      `🚀 <b>NEW BOOST ORDER!</b>\n\nPlatform: ${service.platform}\nService: ${service.service_name}\nLink: ${link}\nQuantity: ${qty.toLocaleString()}\nAmount: ${amountDisplay} (${userCurrency})\nUser: ${userEmail}\nOrder ID: #${orderRes.rows[0].id}\n\nFulfill manually.`
    ).catch(() => {});

    resend.emails
      .send({
        from: EMAIL_FROM,
        to: userEmail,
        subject: 'Your order has been received',
        html: `
          <div style="font-family: Arial, sans-serif; background:#0f172a; color:#e2e8f0; padding:32px; border-radius:12px;">
            <h2 style="color:#3b82f6; margin-top:0;">Your order has been received</h2>
            <p>Your order has been received and shall be delivered to you in <strong>5–15 mins</strong>.</p>
            <table style="width:100%; border-collapse:collapse; margin:20px 0; background:#1e293b; border-radius:8px;">
              <tr><td style="padding:12px 16px; color:#94a3b8; width:150px;">Item</td><td style="padding:12px 16px; color:#ffffff; font-weight:bold;">${service.platform} ${service.service_name} — ${qty.toLocaleString()}</td></tr>
              <tr><td style="padding:12px 16px; color:#94a3b8;">Target Link</td><td style="padding:12px 16px; color:#ffffff; word-break:break-all;">${link}</td></tr>
              <tr><td style="padding:12px 16px; color:#94a3b8;">Amount</td><td style="padding:12px 16px; color:#22c55e; font-weight:bold;">${amountDisplay}</td></tr>
            </table>
            <p style="font-size:13px; color:#94a3b8;">If you have any issues, reach out on WhatsApp: <a href="https://wa.me/2347040763069" style="color:#3b82f6;">+234 704 076 3069</a></p>
            <p style="font-size:12px; color:#64748b; margin-top:24px;">— OTP360 Support</p>
          </div>
        `,
        text: `Your order has been received and shall be delivered to you in 5-15 mins.\n\nItem: ${service.platform} ${service.service_name} — ${qty}\nTarget Link: ${link}\nAmount: ${amountDisplay}`,
      })
      .catch((emailErr) => {
        console.error('[BOOST EMAIL ERROR]:', emailErr.message);
      });

    return res.status(200).json({
      success: true,
      message: 'Order placed! Check your email shortly.',
      orderId: orderRes.rows[0].id,
      currency: userCurrency,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[BOOST BUY ERROR]:', err.message);
    return res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

router.get('/orders', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  try {
    const { rows } = await db.query(
      `SELECT id, platform, service_name, link, quantity, charge_cents, status, created_at, currency
       FROM public.boost_orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );

    const orders = rows.map((o) => ({
      ...o,
      charge_cents: parseInt(o.charge_cents, 10),
      currency: o.currency || 'NGN',
    }));

    return res.status(200).json({ success: true, orders });
  } catch (err) {
    console.error('[BOOST ORDERS ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch boost orders.' });
  }
});

module.exports = router;