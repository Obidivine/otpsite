const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth.middleware');
const { sendAdminAlert } = require('../services/telegram.service');
const pricing = require('../services/pricing.service');
const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);
const EMAIL_FROM = process.env.EMAIL_FROM || 'OTP360 Support <onboarding@resend.dev>';

router.get('/', authenticateToken, async (req, res) => {
  try {
    const { category } = req.query;
    const currency = await pricing.getUserCurrency(req.user.id);

    let query = 'SELECT * FROM public.products WHERE is_available = TRUE';
    let values = [];

    if (category) {
      query += ' AND category = $1';
      values.push(category);
    }

    query += ' ORDER BY price_cents ASC';
    const { rows } = await db.query(query, values);

    const products = [];
    for (const p of rows) {
      const resolved = await pricing.getPrice(
        { price_cents: p.price_cents, prices: p.prices },
        currency
      );
      products.push({
        ...p,
        price_cents: resolved.amountCents,
        prices: {
          NGN: parseInt(p.price_cents, 10),
          ...(p.prices || {}),
        },
        currency,
      });
    }

    return res.status(200).json({ success: true, products, currency });
  } catch (err) {
    console.error('[PRODUCTS FETCH ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch products.' });
  }
});

router.post('/buy', authenticateToken, async (req, res) => {
  const { productId, deliveryEmail, deliveryWhatsapp } = req.body;
  const userId = req.user.id;

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const productRes = await client.query(
      'SELECT * FROM public.products WHERE id = $1 AND is_available = TRUE FOR UPDATE',
      [productId]
    );
    if (productRes.rows.length === 0) throw new Error('Product is no longer available.');

    const product = productRes.rows[0];

    const userRes = await client.query(
      'SELECT balance_cents, email, wallet_currency FROM public.users WHERE id = $1 FOR UPDATE',
      [userId]
    );
    if (userRes.rows.length === 0) throw new Error('User account not found.');

    const balanceCents = parseInt(userRes.rows[0].balance_cents, 10);
    const userEmail = userRes.rows[0].email;
    const userCurrency = (userRes.rows[0].wallet_currency || 'NGN').toUpperCase();

    const resolved = await pricing.getPrice(
      { price_cents: product.price_cents, prices: product.prices },
      userCurrency
    );
    const priceCents = resolved.amountCents;

    if (balanceCents < priceCents) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Insufficient wallet balance.',
        debug: {
          required: pricing.formatMinor(priceCents, userCurrency),
          available: pricing.formatMinor(balanceCents, userCurrency),
        },
      });
    }

    await client.query(
      'UPDATE public.users SET balance_cents = balance_cents - $1 WHERE id = $2',
      [priceCents, userId]
    );

    const reference = `prod_${productId}_${userId}_${Date.now()}`;

    await client.query(
      `INSERT INTO public.transactions (user_id, amount_cents, type, reference, status, notes, currency)
       VALUES ($1, $2, 'PURCHASE', $3, 'COMPLETED', $4, $5)`,
      [userId, -priceCents, reference, `Purchase: ${product.name}`, userCurrency]
    );

    await client.query(
      `INSERT INTO public.orders (user_id, item_id, delivery_email, delivery_whatsapp, currency)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, productId, deliveryEmail, deliveryWhatsapp || null, userCurrency]
    );

    await client.query('COMMIT');

    const amountDisplay = pricing.formatMinor(priceCents, userCurrency);

    sendAdminAlert(
      `🛒 <b>NEW PRODUCT ORDER!</b>\n\nItem: ${product.name}\nAmount: ${amountDisplay} (${userCurrency})\nEmail: ${deliveryEmail}\nWhatsApp: ${deliveryWhatsapp || 'None'}\n\nPlease deliver manually.`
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
              <tr>
                <td style="padding:12px 16px; color:#94a3b8; width:150px;">Item</td>
                <td style="padding:12px 16px; color:#ffffff; font-weight:bold;">${product.name}</td>
              </tr>
              <tr>
                <td style="padding:12px 16px; color:#94a3b8;">Amount</td>
                <td style="padding:12px 16px; color:#22c55e; font-weight:bold;">${amountDisplay}</td>
              </tr>
              <tr>
                <td style="padding:12px 16px; color:#94a3b8;">Delivery to</td>
                <td style="padding:12px 16px; color:#ffffff;">Email: ${deliveryEmail}</td>
              </tr>
              <tr>
                <td style="padding:12px 16px; color:#94a3b8;">WhatsApp contact</td>
                <td style="padding:12px 16px; color:#ffffff;">${deliveryWhatsapp || 'Not provided'}</td>
              </tr>
            </table>

            <p style="font-size:13px; color:#94a3b8;">
              If you have any issues, reach out on WhatsApp:
              <a href="https://wa.me/2347040763069" style="color:#3b82f6;">+234 704 076 3069</a>
            </p>
            <p style="font-size:12px; color:#64748b; margin-top:24px;">— OTP360 Support</p>
          </div>
        `,
        text: `Your order has been received and shall be delivered to you in 5-15 mins.\n\nItem: ${product.name}\nAmount: ${amountDisplay}\nDelivery to:\nEmail: ${deliveryEmail}\nWhatsApp contact: ${deliveryWhatsapp || 'Not provided'}`,
      })
      .catch((emailErr) => {
        console.error('[ORDER RECEIVED EMAIL ERROR]:', emailErr.message);
      });

    return res.status(200).json({
      success: true,
      message: 'Order placed! Check your email/WhatsApp shortly.',
      currency: userCurrency,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[PRODUCT BUY ERROR]:', err.message);
    return res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

router.post('/custom-request', authenticateToken, async (req, res) => {
  const { type, platform, details, whatsappNumber } = req.body;
  const userId = req.user.id;

  if (!whatsappNumber) {
    return res.status(400).json({ error: 'WhatsApp number is required.' });
  }

  try {
    await db.query(
      `INSERT INTO public.custom_requests (user_id, type, platform, details, whatsapp_number)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, type, platform || null, details || null, whatsappNumber]
    );

    sendAdminAlert(
      `📩 <b>NEW CUSTOM REQUEST</b>\n\nType: ${type}\nPlatform: ${platform || 'N/A'}\nDetails: ${details || 'N/A'}\nWhatsApp: ${whatsappNumber}\n\nReach out to close the deal! 🚀`
    ).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Request received. An agent will contact you shortly.',
    });
  } catch (err) {
    console.error('[CUSTOM REQUEST ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to submit request.' });
  }
});

module.exports = router;