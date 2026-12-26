// src/routes/gift.routes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const { createClient } = require('@supabase/supabase-js');
const db = require('../config/db');
const authenticateToken = require('../middleware/auth.middleware');
const { sendAdminAlert } = require('../services/telegram.service');
const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);
const EMAIL_FROM = process.env.EMAIL_FROM || 'OTP360 Support <onboarding@resend.dev>';

// Supabase client for storage uploads (Service Role — bypasses RLS)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Multer memory storage — 10 MB limit, images only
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

const NON_US_SURCHARGE_CENTS = 1500000; // ₦15,000 in kobo/cents

// ==========================================
// POST /api/v1/gifts/upload — upload custom image
// ==========================================
router.post('/upload', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded.' });
    }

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

    return res.status(200).json({
      success: true,
      url: publicUrlData.publicUrl,
    });
  } catch (err) {
    console.error('[GIFT UPLOAD EXCEPTION]:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// GET /api/v1/gifts — catalog
// ==========================================
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT id, name, description, image_url, price_cents, stock_count,
              tier, allows_letter, requires_upload, requires_description,
              custom_only_qty_one, non_us_surcharge_cents, tracking_delay_days
       FROM public.gift_products
       WHERE is_available = TRUE
       ORDER BY price_cents ASC`
    );

    const gifts = rows.map((g) => ({
      ...g,
      price_cents: parseInt(g.price_cents, 10),
      stock_count: parseInt(g.stock_count, 10),
      non_us_surcharge_cents: parseInt(g.non_us_surcharge_cents, 10),
      tracking_delay_days: parseInt(g.tracking_delay_days, 10),
    }));

    return res.status(200).json({ success: true, gifts });
  } catch (err) {
    console.error('[GIFTS FETCH ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch gifts.' });
  }
});

// ==========================================
// GET /api/v1/gifts/zones — kept for legacy/address dropdown
// ==========================================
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

// ==========================================
// POST /api/v1/gifts/orders — place order
// ==========================================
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

  // Word count validation for letter
  if (letterText) {
    const words = letterText.trim().split(/\s+/).filter(Boolean);
    if (words.length > 100) {
      return res.status(400).json({ error: 'Letter must be 100 words or less.' });
    }
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Gift row + stock check
    const giftRes = await client.query(
      'SELECT * FROM public.gift_products WHERE id = $1 AND is_available = TRUE FOR UPDATE',
      [giftId]
    );
    if (giftRes.rows.length === 0) throw new Error('Gift is no longer available.');
    const gift = giftRes.rows[0];
    const giftPrice = parseInt(gift.price_cents, 10);
    const stockCount = parseInt(gift.stock_count, 10);
    if (stockCount <= 0) throw new Error('Gift is out of stock.');

    // Custom-only qty lock
    if (gift.custom_only_qty_one && qty > 1) {
      qty = 1;
    }

    // Tier validations
    if (gift.requires_upload && !customImageUrl) {
      throw new Error('This gift requires an image upload.');
    }
    if (gift.requires_description && !customDescription && !customImageUrl) {
      throw new Error('Please provide a description or upload an image.');
    }
    if (letterText && !gift.allows_letter) {
      throw new Error('This delivery tier does not support a letter.');
    }

    // Surcharge: non-US country + 2_3_days tier
    let surcharge = 0;
    if (gift.tier === '2_3_days' && country.toUpperCase() !== 'US') {
      surcharge = parseInt(gift.non_us_surcharge_cents, 10) || NON_US_SURCHARGE_CENTS;
    }

    const totalCents = giftPrice * qty + surcharge;

    // 2. Wallet check + deduct
    const userRes = await client.query(
      'SELECT balance_cents, email FROM public.users WHERE id = $1 FOR UPDATE',
      [userId]
    );
    if (userRes.rows.length === 0) throw new Error('User account not found.');
    const balanceCents = parseInt(userRes.rows[0].balance_cents, 10);
    const userEmail = userRes.rows[0].email;

    if (balanceCents < totalCents) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Insufficient wallet balance.',
        debug: {
          required_ngn: (totalCents / 100).toLocaleString(),
          available_ngn: (balanceCents / 100).toLocaleString(),
        },
      });
    }

    await client.query(
      'UPDATE public.users SET balance_cents = balance_cents - $1 WHERE id = $2',
      [totalCents, userId]
    );

    // 3. Generate per-year reference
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

    // 4. Insert order
    const orderRes = await client.query(
      `INSERT INTO public.gift_orders
       (reference, user_id, gift_id, gift_name, gift_image_url, gift_price_cents,
        delivery_zone_code, delivery_fee_cents, total_cents, quantity,
        recipient_name, recipient_phone, address_line1, address_line2,
        city, state_code, postal_code, country, delivery_note, status,
        tier, surcharge_cents, custom_image_url, custom_description, letter_text)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,'PENDING',$20,$21,$22,$23,$24)
       RETURNING id`,
      [
        reference, userId, giftId, gift.name, gift.image_url, giftPrice,
        'FLAT', surcharge, totalCents, qty,
        recipientName || null, recipientPhone || null,
        addressLine1, addressLine2 || null,
        city, stateCode, postalCode, country,
        null,
        gift.tier, surcharge, customImageUrl || null,
        customDescription || null, letterText || null,
      ]
    );

    // 5. Transaction row
    const txRef = `gift_${orderRes.rows[0].id}_${userId}_${Date.now()}`;
    await client.query(
      `INSERT INTO public.transactions (user_id, amount_cents, type, reference, status, notes)
       VALUES ($1, $2, 'GIFT_PURCHASE', $3, 'COMPLETED', $4)`,
      [userId, -totalCents, txRef, `Gift order ${reference}: ${gift.name} × ${qty}`]
    );

    await client.query('COMMIT');

    // ---- After commit: Telegram + Email ----
    const totalNgn = (totalCents / 100).toLocaleString();
    const giftNgn = (giftPrice / 100).toLocaleString();
    const surchargeNgn = (surcharge / 100).toLocaleString();

    const tierLabel =
      gift.tier === 'same_day' ? 'Same Day' :
      gift.tier === '2_3_days' ? '2–3 Days' :
      'Worldwide (8–10 Days)';

    sendAdminAlert(
      `🎁 <b>NEW GIFT ORDER</b>\n\nRef: <b>${reference}</b>\nTier: ${tierLabel}\nGift: ${gift.name} × ${qty}\nGift: ₦${giftNgn}${surcharge > 0 ? ` + Surcharge: ₦${surchargeNgn}` : ''} | Total: ₦${totalNgn}\n\nRecipient: ${recipientName || '—'} (${recipientPhone || 'No phone'})\nAddress: ${addressLine1}${addressLine2 ? ', ' + addressLine2 : ''}, ${city}, ${stateCode} ${postalCode}, ${country}\nUser: ${userEmail}\n${customImageUrl ? `📷 Image: ${customImageUrl}\n` : ''}${customDescription ? `📝 Custom: ${customDescription}\n` : ''}${letterText ? `💌 Letter: ${letterText}\n` : ''}\nProcess delivery & update DB when shipped.`
    );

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
              <tr><td style="padding:12px 16px;color:#94a3b8;">Gift cost</td><td style="padding:12px 16px;color:#ffffff;">₦${giftNgn}</td></tr>
              ${surcharge > 0 ? `<tr><td style="padding:12px 16px;color:#94a3b8;">Non-US surcharge</td><td style="padding:12px 16px;color:#ffffff;">₦${surchargeNgn}</td></tr>` : ''}
              <tr><td style="padding:12px 16px;color:#94a3b8;">Total</td><td style="padding:12px 16px;color:#22c55e;font-weight:bold;">₦${totalNgn}</td></tr>
              <tr><td style="padding:12px 16px;color:#94a3b8;">Deliver to</td><td style="padding:12px 16px;color:#ffffff;">${recipientName || '—'} · ${recipientPhone || 'No phone'}<br>${addressLine1}${addressLine2 ? ', ' + addressLine2 : ''}, ${city}, ${stateCode} ${postalCode}, ${country}</td></tr>
            </table>

            <p style="font-size:13px;color:#94a3b8;">Track your order from your dashboard: <a href="https://www.otp360.store/dashboard/gifts" style="color:#3b82f6;">View My Gifts</a></p>
            <p style="font-size:13px;color:#94a3b8;">Questions? WhatsApp: <a href="https://wa.me/2347040763069" style="color:#3b82f6;">+234 704 076 3069</a></p>
            <p style="font-size:12px;color:#64748b;margin-top:24px;">— OTP360 Support</p>
          </div>
        `,
        text: `Your gift order ${reference} has been received.\nGift: ${gift.name} × ${qty}\nTotal: ₦${totalNgn}\nTrack: https://www.otp360.store/dashboard/gifts`,
      })
      .catch((emailErr) => console.error('[GIFT ORDER EMAIL ERROR]:', emailErr.message));

    return res.status(200).json({
      success: true,
      reference,
      orderId: orderRes.rows[0].id,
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

// ==========================================
// GET /api/v1/gifts/orders — active orders list
// ==========================================
router.get('/orders', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  try {
    const { rows } = await db.query(
      `SELECT id, reference, gift_name, gift_image_url, quantity, total_cents, status,
              city, state_code, country, created_at, tier
       FROM public.gift_orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );

    const orders = rows.map((o) => ({
      ...o,
      quantity: parseInt(o.quantity, 10),
      total_cents: parseInt(o.total_cents, 10),
    }));

    return res.status(200).json({ success: true, orders });
  } catch (err) {
    console.error('[GIFT ORDERS LIST ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch gift orders.' });
  }
});

// ==========================================
// GET /api/v1/gifts/orders/:reference — tracking
// ==========================================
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
              created_at, activated_at, delivered_at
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
      },
    });
  } catch (err) {
    console.error('[GIFT ORDER DETAIL ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch order.' });
  }
});

module.exports = router;