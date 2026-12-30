const express = require('express');
const router = express.Router();
const multer = require('multer');
const { createClient } = require('@supabase/supabase-js');
const db = require('../config/db');
const authenticateToken = require('../middleware/auth.middleware');
const { sendAdminAlert } = require('../services/telegram.service');
const pricing = require('../services/pricing.service');
const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);
const EMAIL_FROM = process.env.EMAIL_FROM || 'OTP360 Support <onboarding@resend.dev>';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/jpg'].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG or PNG images are allowed.'));
    }
  },
});

const NON_US_SURCHARGE_CENTS = 1500000;

router.post('/upload', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded.' });

    const ext = req.file.originalname.split('.').pop() || 'jpg';
    const fileName = `gift_${req.user.id}_${Date.now()}.${ext}`;

    const { data, error } = await supabase.storage
      .from('gift-uploads')
      .upload(fileName, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (error) {
      console.error('[GIFT UPLOAD ERROR]:', error.message);
      return res.status(500).json({ error: 'Failed to upload image.' });
    }

    const { data: publicUrlData } = supabase.storage
      .from('gift-uploads')
      .getPublicUrl(data.path);

    return res.status(200).json({ success: true, url: publicUrlData.publicUrl });
  } catch (err) {
    console.error('[GIFT UPLOAD EXCEPTION]:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

router.get('/', authenticateToken, async (req, res) => {
  try {
    const currency = await pricing.getUserCurrency(req.user.id);

    const { rows } = await db.query(
      `SELECT id, name, description, image_url, price_cents, prices, stock_count,
              tier, allows_letter, requires_upload, requires_description,
              custom_only_qty_one, non_us_surcharge_cents, tracking_delay_days
       FROM public.gift_products
       WHERE is_available = TRUE
       ORDER BY price_cents ASC`
    );

    const gifts = [];
    for (const g of rows) {
      const resolvedPrice = await pricing.getPrice(
        { price_cents: g.price_cents, prices: g.prices },
        currency
      );
      const resolvedSurcharge = await pricing.getPrice(
        { price_cents: g.non_us_surcharge_cents || NON_US_SURCHARGE_CENTS, prices: null },
        currency
      );

      gifts.push({
        ...g,
        price_cents: resolvedPrice.amountCents,
        prices: {
          NGN: parseInt(g.price_cents, 10),
          ...(g.prices || {}),
        },
        non_us_surcharge_cents: resolvedSurcharge.amountCents,
        stock_count: parseInt(g.stock_count, 10),
        tracking_delay_days: parseInt(g.tracking_delay_days, 10),
        currency,
      });
    }

    return res.status(200).json({ success: true, gifts, currency });
  } catch (err) {
    console.error('[GIFTS FETCH ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch gifts.' });
  }
});

router.get('/zones', authenticateToken, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT l.country_code, l.state_code, l.state_name, l.zone_code,
              z.label AS zone_label, z.base_fee_cents, z.min_days, z.max_days
       FROM public.delivery_zone_locations l
       JOIN public.delivery_zones z ON z.code = l.zone_code
       WHERE l.is_active = TRUE AND z.is_active = TRUE
       ORDER BY l.country_code ASC, l.state_name ASC`
    );

    const locations = rows.map((l) => ({
      ...l,
      base_fee_cents: parseInt(l.base_fee_cents, 10),
      min_days: parseInt(l.min_days, 10),
      max_days: parseInt(l.max_days, 10),
    }));

    return res.status(200).json({ success: true, locations });
  } catch (err) {
    console.error('[GIFT ZONES ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch delivery zones.' });
  }
});

router.post('/orders', authenticateToken, async (req, res) => {
  const {
    giftId, quantity,
    recipientName, recipientPhone,
    addressLine1, addressLine2,
    city, stateCode, postalCode, country,
    customImageUrl, customDescription, letterText,
  } = req.body;

  const userId = req.user.id;
  let qty = parseInt(quantity, 10) || 1;

  if (!giftId || !addressLine1 || !city || !stateCode || !postalCode || !country) {
    return res.status(400).json({ error: 'Missing required delivery fields.' });
  }
  if (qty < 1 || qty > 5) {
    return res.status(400).json({ error: 'Quantity must be between 1 and 5.' });
  }

  if (letterText) {
    const words = letterText.trim().split(/\s+/).filter(Boolean);
    if (words.length > 100) {
      return res.status(400).json({ error: 'Letter must be 100 words or less.' });
    }
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const giftRes = await client.query(
      'SELECT * FROM public.gift_products WHERE id = $1 AND is_available = TRUE FOR UPDATE',
      [giftId]
    );
    if (giftRes.rows.length === 0) throw new Error('Gift is no longer available.');
    const gift = giftRes.rows[0];
    const stockCount = parseInt(gift.stock_count, 10);
    if (stockCount <= 0) throw new Error('Gift is out of stock.');

    if (gift.custom_only_qty_one && qty > 1) qty = 1;

    if (gift.requires_upload && !customImageUrl) {
      throw new Error('This gift requires an image upload.');
    }
    if (gift.requires_description && !customDescription && !customImageUrl) {
      throw new Error('Please provide a description or upload an image.');
    }
    if (letterText && !gift.allows_letter) {
      throw new Error('This delivery tier does not support a letter.');
    }

    const userRes = await client.query(
      'SELECT balance_cents, email, wallet_currency FROM public.users WHERE id = $1 FOR UPDATE',
      [userId]
    );
    if (userRes.rows.length === 0) throw new Error('User account not found.');
    const balanceCents = parseInt(userRes.rows[0].balance_cents, 10);
    const userEmail = userRes.rows[0].email;
    const userCurrency = (userRes.rows[0].wallet_currency || 'NGN').toUpperCase();

    const resolvedGiftPrice = await pricing.getPrice(
      { price_cents: gift.price_cents, prices: gift.prices },
      userCurrency
    );
    const giftPrice = resolvedGiftPrice.amountCents;

    let surcharge = 0;
    if (gift.tier === '2_3_days' && country.toUpperCase() !== 'US') {
      const baseSurcharge = parseInt(gift.non_us_surcharge_cents, 10) || NON_US_SURCHARGE_CENTS;
      const resolvedSurcharge = await pricing.getPrice(
        { price_cents: baseSurcharge, prices: null },
        userCurrency
      );
      surcharge = resolvedSurcharge.amountCents;
    }

    const totalCents = giftPrice * qty + surcharge;

    if (balanceCents < totalCents) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Insufficient wallet balance.',
        debug: {
          required: pricing.formatMinor(totalCents, userCurrency),
          available: pricing.formatMinor(balanceCents, userCurrency),
        },
      });
    }

    await client.query(
      'UPDATE public.users SET balance_cents = balance_cents - $1 WHERE id = $2',
      [totalCents, userId]
    );

    const year = new Date().getFullYear();
    const seqRes = await client.query(
      `INSERT INTO public.gift_reference_seq (year, last_seq)
       VALUES ($1, 1)
       ON CONFLICT (year) DO UPDATE SET last_seq = public.gift_reference_seq.last_seq + 1
       RETURNING last_seq`,
      [year]
    );
    const seq = seqRes.rows[0].last_seq;
    const reference = `GFT-${year}-${String(seq).padStart(6, '0')}`;

    const orderRes = await client.query(
      `INSERT INTO public.gift_orders
       (reference, user_id, gift_id, gift_name, gift_image_url, gift_price_cents,
        delivery_zone_code, delivery_fee_cents, total_cents, quantity,
        recipient_name, recipient_phone, address_line1, address_line2,
        city, state_code, postal_code, country, delivery_note, status,
        tier, surcharge_cents, custom_image_url, custom_description, letter_text, currency)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,'PENDING',$20,$21,$22,$23,$24,$25)
       RETURNING id`,
      [
        reference, userId, giftId, gift.name, gift.image_url, giftPrice,
        'FLAT', surcharge, totalCents, qty,
        recipientName || null, recipientPhone || null,
        addressLine1, addressLine2 || null,
        city, stateCode, postalCode, country,
        null,
        gift.tier, surcharge, customImageUrl || null,
        customDescription || null, letterText || null, userCurrency,
      ]
    );

    const txRef = `gift_${orderRes.rows[0].id}_${userId}_${Date.now()}`;
    await client.query(
      `INSERT INTO public.transactions (user_id, amount_cents, type, reference, status, notes, currency)
       VALUES ($1, $2, 'GIFT_PURCHASE', $3, 'COMPLETED', $4, $5)`,
      [userId, -totalCents, txRef, `Gift order ${reference}: ${gift.name} × ${qty}`, userCurrency]
    );

    await client.query('COMMIT');

    const totalDisplay = pricing.formatMinor(totalCents, userCurrency);
    const giftDisplay = pricing.formatMinor(giftPrice, userCurrency);
    const surchargeDisplay = pricing.formatMinor(surcharge, userCurrency);

    const tierLabel =
      gift.tier === 'same_day' ? 'Same Day' :
      gift.tier === '2_3_days' ? '2–3 Days' :
      'Worldwide (8–10 Days)';

    sendAdminAlert(
      `🎁 <b>NEW GIFT ORDER</b>\n\nRef: <b>${reference}</b>\nTier: ${tierLabel}\nGift: ${gift.name} × ${qty}\nGift: ${giftDisplay}${surcharge > 0 ? ` + Surcharge: ${surchargeDisplay}` : ''} | Total: ${totalDisplay} (${userCurrency})\n\nRecipient: ${recipientName || '—'} (${recipientPhone || 'No phone'})\nAddress: ${addressLine1}${addressLine2 ? ', ' + addressLine2 : ''}, ${city}, ${stateCode} ${postalCode}, ${country}\nUser: ${userEmail}\n${customImageUrl ? `📷 Image: ${customImageUrl}\n` : ''}${customDescription ? `📝 Custom: ${customDescription}\n` : ''}${letterText ? `💌 Letter: ${letterText}\n` : ''}\nProcess delivery & update DB when shipped.`
    ).catch(() => {});

    resend.emails
      .send({
        from: EMAIL_FROM,
        to: userEmail,
        subject: `Your gift order ${reference} has been received`,
        html: `
          <div style="font-family:Arial,sans-serif;background:#0f172a;color:#e2e8f0;padding:32px;border-radius:12px;">
            <h2 style="color:#3b82f6;margin-top:0;">Your gift order has been received 🎁</h2>
            <p>Thank you! Our agent is processing your gift and it will be on the way shortly.</p>
            <table style="width:100%;border-collapse:collapse;margin:20px 0;background:#1e293b;border-radius:8px;">
              <tr><td style="padding:12px 16px;color:#94a3b8;width:160px;">Reference</td><td style="padding:12px 16px;color:#ffffff;font-weight:bold;">${reference}</td></tr>
              <tr><td style="padding:12px 16px;color:#94a3b8;">Tier</td><td style="padding:12px 16px;color:#ffffff;">${tierLabel}</td></tr>
              <tr><td style="padding:12px 16px;color:#94a3b8;">Gift</td><td style="padding:12px 16px;color:#ffffff;">${gift.name} × ${qty}</td></tr>
              <tr><td style="padding:12px 16px;color:#94a3b8;">Gift cost</td><td style="padding:12px 16px;color:#ffffff;">${giftDisplay}</td></tr>
              ${surcharge > 0 ? `<tr><td style="padding:12px 16px;color:#94a3b8;">Non-US surcharge</td><td style="padding:12px 16px;color:#ffffff;">${surchargeDisplay}</td></tr>` : ''}
              <tr><td style="padding:12px 16px;color:#94a3b8;">Total</td><td style="padding:12px 16px;color:#22c55e;font-weight:bold;">${totalDisplay}</td></tr>
              <tr><td style="padding:12px 16px;color:#94a3b8;">Deliver to</td><td style="padding:12px 16px;color:#ffffff;">${recipientName || '—'} · ${recipientPhone || 'No phone'}<br>${addressLine1}${addressLine2 ? ', ' + addressLine2 : ''}, ${city}, ${stateCode} ${postalCode}, ${country}</td></tr>
            </table>
            <p style="font-size:13px;color:#94a3b8;">Track your order from your dashboard: <a href="https://www.otp360.store/dashboard/gifts" style="color:#3b82f6;">View My Gifts</a></p>
            <p style="font-size:13px;color:#94a3b8;">Questions? WhatsApp: <a href="https://wa.me/2347040763069" style="color:#3b82f6;">+234 704 076 3069</a></p>
            <p style="font-size:12px;color:#64748b;margin-top:24px;">— OTP360 Support</p>
          </div>
        `,
        text: `Your gift order ${reference} has been received.\nGift: ${gift.name} × ${qty}\nTotal: ${totalDisplay}\nTrack: https://www.otp360.store/dashboard/gifts`,
      })
      .catch((emailErr) => console.error('[GIFT ORDER EMAIL ERROR]:', emailErr.message));

    return res.status(200).json({
      success: true,
      reference,
      orderId: orderRes.rows[0].id,
      currency: userCurrency,
      message: 'Gift order placed! Check your email.',
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[GIFT ORDER ERROR]:', err.message);
    return res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

router.get('/orders', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  try {
    const { rows } = await db.query(
      `SELECT id, reference, gift_name, gift_image_url, quantity, total_cents, status,
              city, state_code, country, created_at, tier, currency
       FROM public.gift_orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );

    const orders = rows.map((o) => ({
      ...o,
      quantity: parseInt(o.quantity, 10),
      total_cents: parseInt(o.total_cents, 10),
      currency: o.currency || 'NGN',
    }));

    return res.status(200).json({ success: true, orders });
  } catch (err) {
    console.error('[GIFT ORDERS LIST ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch gift orders.' });
  }
});

router.get('/orders/:reference', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const reference = req.params.reference;

  try {
    const { rows } = await db.query(
      `SELECT id, reference, gift_name, gift_image_url, quantity,
              delivery_fee_cents, total_cents, status, tier, surcharge_cents,
              custom_image_url, custom_description, letter_text,
              recipient_name, recipient_phone, address_line1, address_line2,
              city, state_code, postal_code, country,
              created_at, activated_at, delivered_at, currency
       FROM public.gift_orders
       WHERE reference = $1 AND user_id = $2`,
      [reference, userId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const o = rows[0];
    return res.status(200).json({
      success: true,
      order: {
        ...o,
        quantity: parseInt(o.quantity, 10),
        delivery_fee_cents: parseInt(o.delivery_fee_cents, 10),
        total_cents: parseInt(o.total_cents, 10),
        surcharge_cents: parseInt(o.surcharge_cents, 10),
        currency: o.currency || 'NGN',
      },
    });
  } catch (err) {
    console.error('[GIFT ORDER DETAIL ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch order.' });
  }
});

module.exports = router;