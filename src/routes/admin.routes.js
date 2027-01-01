// src/routes/admin.routes.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const { createClient } = require('@supabase/supabase-js');
const db = require('../config/db');
const authenticateAdmin = require('../middleware/adminAuth.middleware');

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

// ==========================================
// POST /api/v1/admin/login
// ==========================================
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required.' });
  }

  const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
  const ADMIN_HASH = process.env.ADMIN_PASSWORD_HASH;

  if (!ADMIN_EMAIL || !ADMIN_HASH) {
    console.error('[ADMIN LOGIN] Admin credentials not configured.');
    return res.status(500).json({ error: 'Admin login not configured.' });
  }

  if (email.toLowerCase().trim() !== ADMIN_EMAIL.toLowerCase().trim()) {
    await new Promise((r) => setTimeout(r, 300));
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const ok = await bcrypt.compare(password, ADMIN_HASH);
  if (!ok) {
    await new Promise((r) => setTimeout(r, 300));
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const token = jwt.sign(
    { email: ADMIN_EMAIL, isAdmin: true },
    process.env.ADMIN_JWT_SECRET,
    { expiresIn: '12h' }
  );

  return res.status(200).json({ success: true, token, email: ADMIN_EMAIL });
});

router.use(authenticateAdmin);

// ==========================================
// POST /api/v1/admin/upload-image
// ==========================================
router.post('/upload-image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded.' });

    const ext = req.file.originalname.split('.').pop() || 'jpg';
    const fileName = `gift_${Date.now()}.${ext}`;

    const { data, error } = await supabase.storage
      .from('gift-uploads')
      .upload(fileName, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (error) {
      console.error('[ADMIN UPLOAD ERROR]:', error.message);
      return res.status(500).json({ error: 'Failed to upload image.' });
    }

    const { data: publicUrl } = supabase.storage
      .from('gift-uploads')
      .getPublicUrl(data.path);

    return res.status(200).json({ success: true, url: publicUrl.publicUrl });
  } catch (err) {
    console.error('[ADMIN UPLOAD EXCEPTION]:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

// (keep everything else below: /stats/overview, /orders, etc.)

// ==========================================
// GET /api/v1/admin/stats/overview
// ==========================================
router.get('/stats/overview', async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    // Per-currency revenue (today + 7d)
    const revByCurrencyRes = await db.query(
      `SELECT
         COALESCE(currency, 'NGN') AS currency,
         COALESCE(SUM(CASE WHEN created_at >= $1 THEN -amount_cents ELSE 0 END), 0) AS today,
         COALESCE(SUM(-amount_cents), 0) AS week
       FROM public.transactions
       WHERE type IN ('PURCHASE','BOOST_PURCHASE','GIFT_PURCHASE','HOLD')
         AND amount_cents < 0
         AND created_at >= $2
       GROUP BY COALESCE(currency, 'NGN')`,
      [todayStart, sevenDaysAgo]
    );

    const usersRes = await db.query('SELECT COUNT(*) AS c FROM public.users');
    const pendingGiftsRes = await db.query(
      `SELECT COUNT(*) AS c FROM public.gift_orders WHERE status = 'PENDING'`
    );
    const pendingBoostRes = await db.query(
      `SELECT COUNT(*) AS c FROM public.boost_orders WHERE status = 'PENDING'`
    );
    const activeSessionsRes = await db.query(
      `SELECT COUNT(*) AS c FROM public.sessions WHERE status = 'ACTIVE' AND expires_at > NOW()`
    );
    const totalOrdersRes = await db.query(
      `SELECT
        (SELECT COUNT(*) FROM public.gift_orders) +
        (SELECT COUNT(*) FROM public.boost_orders) +
        (SELECT COUNT(*) FROM public.orders) AS c`
    );

    // FX rates for combining to NGN
    const fxRes = await db.query(
      'SELECT currency, ngn_per_unit FROM public.fx_rates'
    );
    const rates = { NGN: 1 };
    fxRes.rows.forEach((r) => {
      rates[r.currency] = parseFloat(r.ngn_per_unit);
    });

    let revenueTodayCents = 0;
    let revenue7dCents = 0;
    const byCurrency = {};

    for (const row of revByCurrencyRes.rows) {
      const cur = row.currency;
      const today = parseInt(row.today, 10);
      const week = parseInt(row.week, 10);
      byCurrency[cur] = { todayCents: today, weekCents: week };

      const rate = rates[cur] || 1;
      revenueTodayCents += Math.round(today * rate);
      revenue7dCents += Math.round(week * rate);
    }

    return res.status(200).json({
      success: true,
      stats: {
        revenueTodayCents,
        revenue7dCents,
        revenueByCurrency: byCurrency,
        fxRates: rates,
        totalUsers: parseInt(usersRes.rows[0].c, 10),
        pendingGifts: parseInt(pendingGiftsRes.rows[0].c, 10),
        pendingBoost: parseInt(pendingBoostRes.rows[0].c, 10),
        activeSessions: parseInt(activeSessionsRes.rows[0].c, 10),
        totalOrders: parseInt(totalOrdersRes.rows[0].c, 10),
      },
    });
  } catch (err) {
    console.error('[ADMIN STATS ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch stats.' });
  }
});

// ==========================================
// GET /api/v1/admin/orders
// ==========================================
router.get('/orders', async (req, res) => {
  const { type, status, limit = 50 } = req.query;
  const lim = Math.min(parseInt(limit, 10) || 50, 200);

  try {
    const parts = [];
    const params = [];
    const hasStatus = status && status !== 'all';

        // GIFT
    if (!type || type === 'all' || type === 'gift') {
      let where = '';
      if (hasStatus) {
        params.push(status);
        where = `WHERE status = $${params.length}`;
      }
      parts.push(`
        SELECT
          'gift'::text        AS kind,
          id::text            AS id,
          reference::text     AS reference,
          user_id::text       AS user_id,
          gift_name::text     AS item_name,
          total_cents         AS amount_cents,
          status::text        AS status,
          created_at          AS created_at,
          tier::text          AS tier,
          custom_image_url::text   AS custom_image_url,
          custom_description::text AS custom_description,
          letter_text::text        AS letter_text,
          recipient_name::text     AS recipient_name,
          recipient_phone::text    AS recipient_phone,
          address_line1::text      AS address_line1,
          address_line2::text      AS address_line2,
          city::text               AS city,
          state_code::text         AS state_code,
          postal_code::text        AS postal_code,
          country::text            AS country,
          NULL::text               AS link,
          quantity                 AS quantity,
		  currency::text           AS currency
        FROM public.gift_orders
        ${where}
      `);
    }

    // BOOST
    if (!type || type === 'all' || type === 'boost') {
      let where = '';
      if (hasStatus) {
        params.push(status);
        where = `WHERE status = $${params.length}`;
      }
      parts.push(`
        SELECT
          'boost'::text                         AS kind,
          id::text                              AS id,
          ('BOOST-' || id)::text                AS reference,
          user_id::text                         AS user_id,
          (platform || ' ' || service_name)::text AS item_name,
          charge_cents                          AS amount_cents,
          status::text                          AS status,
          created_at                            AS created_at,
          NULL::text                            AS tier,
          NULL::text                            AS custom_image_url,
          NULL::text                            AS custom_description,
          NULL::text                            AS letter_text,
          NULL::text                            AS recipient_name,
          NULL::text                            AS recipient_phone,
          NULL::text                            AS address_line1,
          NULL::text                            AS address_line2,
          NULL::text                            AS city,
          NULL::text                            AS state_code,
          NULL::text                            AS postal_code,
          NULL::text                            AS country,
          link::text                            AS link,
          quantity                              AS quantity,
		  currency::text           AS currency
        FROM public.boost_orders
        ${where}
      `);
    }

    // PRODUCT
    if (!type || type === 'all' || type === 'product') {
      // orders table has no status column — only show when status is all/PENDING
      if (!hasStatus || status === 'PENDING') {
        parts.push(`
          SELECT
            'product'::text            AS kind,
            o.id::text                 AS id,
            ('ORD-' || o.id)::text     AS reference,
            o.user_id::text            AS user_id,
            p.name::text               AS item_name,
            p.price_cents              AS amount_cents,
            'PENDING'::text            AS status,
            o.created_at               AS created_at,
            NULL::text                 AS tier,
            NULL::text                 AS custom_image_url,
            NULL::text                 AS custom_description,
            NULL::text                 AS letter_text,
            NULL::text                 AS recipient_name,
            NULL::text                 AS recipient_phone,
            o.delivery_email::text     AS address_line1,
            NULL::text                 AS address_line2,
            NULL::text                 AS city,
            NULL::text                 AS state_code,
            NULL::text                 AS postal_code,
            NULL::text                 AS country,
            NULL::text                 AS link,
            1                          AS quantity,
			o.currency::text           AS currency
          FROM public.orders o
          JOIN public.products p ON p.id = o.item_id
        `);
      }
    }

    if (parts.length === 0) {
      return res.status(200).json({ success: true, orders: [] });
    }

    const unionQuery = parts.join(' UNION ALL ');
    const orderBy = ` ORDER BY created_at DESC LIMIT ${lim}`;

    const { rows } = await db.query(unionQuery + orderBy, params);

    const userIds = Array.from(new Set(rows.map((r) => r.user_id).filter(Boolean)));
    let emailMap = {};
    if (userIds.length > 0) {
      const userRes = await db.query(
        `SELECT id, email FROM public.users WHERE id = ANY($1::uuid[])`,
        [userIds]
      );
      emailMap = userRes.rows.reduce((acc, u) => {
        acc[u.id] = u.email;
        return acc;
      }, {});
    }

    const orders = rows.map((r) => ({
      ...r,
      amount_cents: parseInt(r.amount_cents, 10),
      quantity: parseInt(r.quantity, 10) || 1,
      user_email: emailMap[r.user_id] || null,
    }));

    return res.status(200).json({ success: true, orders });
  } catch (err) {
    console.error('[ADMIN ORDERS ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch orders.' });
  }
});


// ==========================================
// PATCH /api/v1/admin/orders/gift/:id
// ==========================================
router.patch('/orders/gift/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const {
    status,
    provider_name,
    provider_order_id,
    provider_tracking_number,
    provider_tracking_url,
  } = req.body;

  const validStatuses = ['PENDING', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELED'];
  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const cur = await client.query(
      'SELECT * FROM public.gift_orders WHERE id = $1 FOR UPDATE',
      [id]
    );
    if (cur.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Gift order not found.' });
    }
    const order = cur.rows[0];
    const prevStatus = order.status;

    await client.query(
      `UPDATE public.gift_orders
       SET status = $1,
           provider_name = COALESCE($2, provider_name),
           provider_order_id = COALESCE($3, provider_order_id),
           provider_tracking_number = COALESCE($4, provider_tracking_number),
           provider_tracking_url = COALESCE($5, provider_tracking_url),
           activated_at = CASE WHEN $1 = 'IN_TRANSIT' AND activated_at IS NULL THEN NOW() ELSE activated_at END,
           delivered_at = CASE WHEN $1 = 'DELIVERED' AND delivered_at IS NULL THEN NOW() ELSE delivered_at END,
           updated_at = NOW()
       WHERE id = $6`,
      [status, provider_name || null, provider_order_id || null,
       provider_tracking_number || null, provider_tracking_url || null, id]
    );

    let stockDecremented = false;
    if (status === 'IN_TRANSIT' && prevStatus !== 'IN_TRANSIT' && prevStatus !== 'DELIVERED') {
      await client.query(
        `UPDATE public.gift_products
         SET stock_count = GREATEST(stock_count - $1, 0)
         WHERE id = $2`,
        [parseInt(order.quantity, 10), order.gift_id]
      );
      stockDecremented = true;
    }

    await client.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'order.status_update', 'gift_order', $2, $3)`,
      [req.admin.email, String(id), JSON.stringify({ prevStatus, status, stockDecremented })]
    );

    await client.query('COMMIT');
    return res.status(200).json({ success: true, stockDecremented });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[ADMIN GIFT UPDATE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to update order.' });
  } finally {
    client.release();
  }
});

// ==========================================
// PATCH /api/v1/admin/orders/boost/:id
// ==========================================
router.patch('/orders/boost/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { status } = req.body;

  const validStatuses = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELED', 'REFUNDED'];
  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }

  try {
    const cur = await db.query('SELECT status FROM public.boost_orders WHERE id = $1', [id]);
    if (cur.rows.length === 0) {
      return res.status(404).json({ error: 'Boost order not found.' });
    }
    const prevStatus = cur.rows[0].status;

    await db.query(
      `UPDATE public.boost_orders SET status = $1, updated_at = NOW() WHERE id = $2`,
      [status, id]
    );

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'order.status_update', 'boost_order', $2, $3)`,
      [req.admin.email, String(id), JSON.stringify({ prevStatus, status })]
    );

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[ADMIN BOOST UPDATE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to update boost order.' });
  }
});

// ==========================================
// GET /api/v1/admin/sessions — OTP sessions
// ==========================================
router.get('/sessions', async (req, res) => {
  const { status, q, sort = 'newest', limit = 100 } = req.query;
  const lim = Math.min(parseInt(limit, 10) || 100, 200);

  try {
    const params = [];
    const conditions = [];

    if (status && status !== 'all') {
      params.push(status);
      conditions.push(`s.status = $${params.length}`);
    }
    if (q) {
      params.push(`%${q.toLowerCase()}%`);
      conditions.push(`(LOWER(COALESCE(u.email,'')) LIKE $${params.length} OR LOWER(s.phone_number) LIKE $${params.length} OR LOWER(s.service) LIKE $${params.length})`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderMap = { newest: 's.created_at DESC', oldest: 's.created_at ASC' };
    const orderBy = orderMap[sort] || orderMap.newest;

    const { rows } = await db.query(
      `SELECT s.id, s.user_id, u.email AS user_email,
              s.service, s.phone_number, s.status, s.cost_cents,
              COALESCE(s.currency, 'NGN') AS currency,
              s.expires_at, s.refunded_at, s.created_at
       FROM public.sessions s
       LEFT JOIN public.users u ON u.id = s.user_id
       ${where}
       ORDER BY ${orderBy}
       LIMIT ${lim}`,
      params
    );

    const sessions = rows.map((s) => ({
      ...s,
      cost_cents: parseInt(s.cost_cents, 10),
      currency: (s.currency || 'NGN').toUpperCase(),
    }));

    return res.status(200).json({ success: true, sessions });
  } catch (err) {
    console.error('[ADMIN SESSIONS ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch sessions.' });
  }
});

// ==========================================
// GET /api/v1/admin/transactions — full ledger
// ==========================================
router.get('/transactions', async (req, res) => {
  const { type, email, limit = 100 } = req.query;
  const lim = Math.min(parseInt(limit, 10) || 100, 300);

  try {
    const params = [];
    const conditions = [];

    if (type && type !== 'all') {
      params.push(type);
      conditions.push(`t.type = $${params.length}`);
    }
    if (email) {
      params.push(`%${email.toLowerCase()}%`);
      conditions.push(`LOWER(u.email) LIKE $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await db.query(
      `SELECT t.id, t.user_id, u.email AS user_email,
              t.amount_cents, t.type, t.reference, t.status,
              t.notes, t.created_at
       FROM public.transactions t
       LEFT JOIN public.users u ON u.id = t.user_id
       ${where}
       ORDER BY t.created_at DESC
       LIMIT ${lim}`,
      params
    );

    const transactions = rows.map((t) => ({
      ...t,
      amount_cents: parseInt(t.amount_cents, 10),
    }));

    return res.status(200).json({ success: true, transactions });
  } catch (err) {
    console.error('[ADMIN TRANSACTIONS ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch transactions.' });
  }
});

// ==========================================
// GET /api/v1/admin/audit-log
// ==========================================
router.get('/audit-log', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT id, admin_email, action, target_type, target_id, details, created_at
       FROM public.admin_audit_log
       ORDER BY created_at DESC
       LIMIT 100`
    );
    return res.status(200).json({ success: true, logs: rows });
  } catch (err) {
    console.error('[ADMIN AUDIT ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch audit log.' });
  }
});

// ==========================================
// ADMIN — GIFT CATALOG MANAGEMENT
// ==========================================

// GET /api/v1/admin/gift-products
router.get('/gift-products', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT * FROM public.gift_products ORDER BY id ASC`
    );
    const gifts = rows.map((g) => ({
      ...g,
      price_cents: parseInt(g.price_cents, 10),
      stock_count: parseInt(g.stock_count, 10),
      non_us_surcharge_cents: parseInt(g.non_us_surcharge_cents, 10),
      tracking_delay_days: parseInt(g.tracking_delay_days, 10),
      prices: g.prices || {},
    }));
    return res.status(200).json({ success: true, gifts });
  } catch (err) {
    console.error('[ADMIN GIFT LIST ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch gifts.' });
  }
});

// POST /api/v1/admin/gift-products
router.post('/gift-products', async (req, res) => {
  const {
    name,
    description,
    image_url,
    price_cents,
    prices,
    stock_count,
    tier,
    allows_letter,
    requires_upload,
    requires_description,
    custom_only_qty_one,
    non_us_surcharge_cents,
    tracking_delay_days,
  } = req.body;

  if (!name || !image_url || !price_cents || !tier) {
    return res.status(400).json({ error: 'name, image_url, price_cents, tier are required.' });
  }
  const validTiers = ['same_day', '2_3_days', 'worldwide_8_10_days'];
  if (!validTiers.includes(tier)) {
    return res.status(400).json({ error: 'Invalid tier.' });
  }

  try {
    const basePrice = parseInt(price_cents, 10);
    const cleanPrices = buildPricesPayload(prices, basePrice);

    const { rows } = await db.query(
      `INSERT INTO public.gift_products
        (name, description, image_url, price_cents, prices, stock_count, tier,
         allows_letter, requires_upload, requires_description,
         custom_only_qty_one, non_us_surcharge_cents, tracking_delay_days)
       VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [
        name,
        description || null,
        image_url,
        basePrice,
        JSON.stringify(cleanPrices),
        parseInt(stock_count, 10) || 0,
        tier,
        !!allows_letter,
        !!requires_upload,
        !!requires_description,
        !!custom_only_qty_one,
        parseInt(non_us_surcharge_cents, 10) || 0,
        parseInt(tracking_delay_days, 10) || 0,
      ]
    );

    const created = rows[0];

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'gift_product.create', 'gift_product', $2, $3)`,
      [req.admin.email, String(created.id), JSON.stringify({ name, price_cents: basePrice, prices: cleanPrices, tier })]
    );

    return res.status(201).json({ success: true, gift: created });
  } catch (err) {
    console.error('[ADMIN GIFT CREATE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to create gift.' });
  }
});

// PATCH /api/v1/admin/gift-products/:id
router.patch('/gift-products/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const {
    name,
    description,
    image_url,
    price_cents,
    prices,
    stock_count,
    tier,
    is_available,
    allows_letter,
    requires_upload,
    requires_description,
    custom_only_qty_one,
    non_us_surcharge_cents,
    tracking_delay_days,
  } = req.body;

  try {
    const cur = await db.query('SELECT * FROM public.gift_products WHERE id = $1', [id]);
    if (cur.rows.length === 0) {
      return res.status(404).json({ error: 'Gift not found.' });
    }

    const existing = cur.rows[0];
    const nextPrice =
      price_cents != null ? parseInt(price_cents, 10) : parseInt(existing.price_cents, 10);

    const nextPrices =
      prices != null
        ? buildPricesPayload(prices, nextPrice)
        : existing.prices || { NGN: nextPrice };

    const { rows } = await db.query(
      `UPDATE public.gift_products SET
         name = COALESCE($1, name),
         description = COALESCE($2, description),
         image_url = COALESCE($3, image_url),
         price_cents = COALESCE($4, price_cents),
         prices = $5::jsonb,
         stock_count = COALESCE($6, stock_count),
         tier = COALESCE($7, tier),
         is_available = COALESCE($8, is_available),
         allows_letter = COALESCE($9, allows_letter),
         requires_upload = COALESCE($10, requires_upload),
         requires_description = COALESCE($11, requires_description),
         custom_only_qty_one = COALESCE($12, custom_only_qty_one),
         non_us_surcharge_cents = COALESCE($13, non_us_surcharge_cents),
         tracking_delay_days = COALESCE($14, tracking_delay_days)
       WHERE id = $15
       RETURNING *`,
      [
        name ?? null,
        description ?? null,
        image_url ?? null,
        price_cents != null ? parseInt(price_cents, 10) : null,
        JSON.stringify(nextPrices),
        stock_count != null ? parseInt(stock_count, 10) : null,
        tier ?? null,
        is_available != null ? !!is_available : null,
        allows_letter != null ? !!allows_letter : null,
        requires_upload != null ? !!requires_upload : null,
        requires_description != null ? !!requires_description : null,
        custom_only_qty_one != null ? !!custom_only_qty_one : null,
        non_us_surcharge_cents != null ? parseInt(non_us_surcharge_cents, 10) : null,
        tracking_delay_days != null ? parseInt(tracking_delay_days, 10) : null,
        id,
      ]
    );

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'gift_product.update', 'gift_product', $2, $3)`,
      [req.admin.email, String(id), JSON.stringify(req.body)]
    );

    return res.status(200).json({ success: true, gift: rows[0] });
  } catch (err) {
    console.error('[ADMIN GIFT UPDATE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to update gift.' });
  }
});

// DELETE /api/v1/admin/gift-products/:id
router.delete('/gift-products/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  try {
    const cur = await db.query('SELECT id FROM public.gift_products WHERE id = $1', [id]);
    if (cur.rows.length === 0) {
      return res.status(404).json({ error: 'Gift not found.' });
    }

    await db.query('DELETE FROM public.gift_products WHERE id = $1', [id]);

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'gift_product.delete', 'gift_product', $2, $3)`,
      [req.admin.email, String(id), JSON.stringify({})]
    );

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[ADMIN GIFT DELETE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to delete gift.' });
  }
});

// =========================================
// ADMIN — BOOST SERVICES MANAGEMENT
// ==========================================

// GET /api/v1/admin/boost-services
router.get('/boost-services', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM public.boost_services ORDER BY platform ASC, service_name ASC, id ASC'
    );
    const services = rows.map((s) => ({
      ...s,
      rate_per_1000_cents: parseInt(s.rate_per_1000_cents, 10),
      min_qty: parseInt(s.min_qty, 10),
      max_qty: parseInt(s.max_qty, 10),
      prices: s.prices || {},
    }));
    return res.status(200).json({ success: true, services });
  } catch (err) {
    console.error('[ADMIN BOOST LIST ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch boost services.' });
  }
});

// POST /api/v1/admin/boost-services
router.post('/boost-services', async (req, res) => {
  const {
    platform,
    service_name,
    rate_per_1000_cents,
    prices,
    min_qty,
    max_qty,
    is_active,
  } = req.body;

  if (!platform || !service_name || !rate_per_1000_cents || !min_qty || !max_qty) {
    return res.status(400).json({
      error: 'platform, service_name, rate_per_1000_cents, min_qty, max_qty are required.',
    });
  }

  try {
    const cleanPrices = buildPricesPayload(prices, parseInt(rate_per_1000_cents, 10));

    const { rows } = await db.query(
      `INSERT INTO public.boost_services
         (platform, service_name, rate_per_1000_cents, prices, min_qty, max_qty, is_active)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)
       RETURNING *`,
      [
        platform,
        service_name,
        parseInt(rate_per_1000_cents, 10),
        JSON.stringify(cleanPrices),
        parseInt(min_qty, 10),
        parseInt(max_qty, 10),
        is_active !== false,
      ]
    );

    const created = rows[0];

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'boost_service.create', 'boost_service', $2, $3)`,
      [
        req.admin.email,
        String(created.id),
        JSON.stringify({ platform, service_name, rate_per_1000_cents, prices: cleanPrices }),
      ]
    );

    return res.status(201).json({ success: true, service: created });
  } catch (err) {
    console.error('[ADMIN BOOST CREATE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to create boost service.' });
  }
});

// PATCH /api/v1/admin/boost-services/:id
router.patch('/boost-services/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const {
    platform,
    service_name,
    rate_per_1000_cents,
    prices,
    min_qty,
    max_qty,
    is_active,
  } = req.body;

  try {
    const cur = await db.query('SELECT * FROM public.boost_services WHERE id = $1', [id]);
    if (cur.rows.length === 0) {
      return res.status(404).json({ error: 'Boost service not found.' });
    }

    const existing = cur.rows[0];
    const nextRate =
      rate_per_1000_cents != null
        ? parseInt(rate_per_1000_cents, 10)
        : parseInt(existing.rate_per_1000_cents, 10);

    // If prices provided, rebuild cleanly; if not, keep existing
    const nextPrices =
      prices != null
        ? buildPricesPayload(prices, nextRate)
        : existing.prices || { NGN: nextRate };

    const { rows } = await db.query(
      `UPDATE public.boost_services SET
         platform = COALESCE($1, platform),
         service_name = COALESCE($2, service_name),
         rate_per_1000_cents = COALESCE($3, rate_per_1000_cents),
         prices = $4::jsonb,
         min_qty = COALESCE($5, min_qty),
         max_qty = COALESCE($6, max_qty),
         is_active = COALESCE($7, is_active)
       WHERE id = $8
       RETURNING *`,
      [
        platform ?? null,
        service_name ?? null,
        rate_per_1000_cents != null ? parseInt(rate_per_1000_cents, 10) : null,
        JSON.stringify(nextPrices),
        min_qty != null ? parseInt(min_qty, 10) : null,
        max_qty != null ? parseInt(max_qty, 10) : null,
        is_active != null ? !!is_active : null,
        id,
      ]
    );

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'boost_service.update', 'boost_service', $2, $3)`,
      [req.admin.email, String(id), JSON.stringify(req.body)]
    );

    return res.status(200).json({ success: true, service: rows[0] });
  } catch (err) {
    console.error('[ADMIN BOOST UPDATE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to update boost service.' });
  }
});

// DELETE /api/v1/admin/boost-services/:id  (hard delete)
router.delete('/boost-services/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  try {
    const cur = await db.query('SELECT id, platform, service_name FROM public.boost_services WHERE id = $1', [id]);
    if (cur.rows.length === 0) {
      return res.status(404).json({ error: 'Boost service not found.' });
    }

    await db.query('DELETE FROM public.boost_services WHERE id = $1', [id]);

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'boost_service.delete', 'boost_service', $2, $3)`,
      [req.admin.email, String(id), JSON.stringify(cur.rows[0])]
    );

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[ADMIN BOOST DELETE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to delete boost service.' });
  }
});



// ==========================================
// ADMIN — USERS & MANUAL WALLET ADJUSTMENT
// ==========================================

// GET /api/v1/admin/users
// Query: ?q=&currency=&verified=all|true|false&sort=newest|oldest|email_asc|email_desc&limit=
router.get('/users', async (req, res) => {
  const { q, currency, verified, sort = 'newest', limit = 50 } = req.query;
  const lim = Math.min(parseInt(limit, 10) || 50, 200);

  try {
    const params = [];
    const conditions = [];

    if (q) {
      params.push(`%${q.toLowerCase()}%`);
      conditions.push(`LOWER(email) LIKE $${params.length}`);
    }
    if (currency && currency !== 'all') {
      params.push(currency.toUpperCase());
      conditions.push(`wallet_currency = $${params.length}`);
    }
    if (verified === 'true') {
      conditions.push(`is_verified = TRUE`);
    } else if (verified === 'false') {
      conditions.push(`is_verified = FALSE`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const orderMap = {
      newest: 'created_at DESC',
      oldest: 'created_at ASC',
      email_asc: 'LOWER(email) ASC',
      email_desc: 'LOWER(email) DESC',
    };
    const orderBy = orderMap[sort] || orderMap.newest;

    const { rows } = await db.query(
      `SELECT id, email, phone_number, balance_cents, wallet_currency,
              is_verified, status, created_at
       FROM public.users
       ${where}
       ORDER BY ${orderBy}
       LIMIT ${lim}`,
      params
    );

    const users = rows.map((u) => ({
      ...u,
      balance_cents: parseInt(u.balance_cents, 10),
      wallet_currency: (u.wallet_currency || 'NGN').toUpperCase(),
    }));

    return res.status(200).json({ success: true, users });
  } catch (err) {
    console.error('[ADMIN USERS LIST ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch users.' });
  }
});

// GET /api/v1/admin/users/:id
router.get('/users/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const userRes = await db.query(
      `SELECT id, email, phone_number, balance_cents, wallet_currency,
              is_verified, status, created_at
       FROM public.users WHERE id = $1`,
      [id]
    );
    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const u = userRes.rows[0];
    const txRes = await db.query(
      `SELECT id, amount_cents, type, reference, status, notes, currency, created_at
       FROM public.transactions
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [id]
    );

    return res.status(200).json({
      success: true,
      user: {
        ...u,
        balance_cents: parseInt(u.balance_cents, 10),
        wallet_currency: (u.wallet_currency || 'NGN').toUpperCase(),
      },
      transactions: txRes.rows.map((t) => ({
        ...t,
        amount_cents: parseInt(t.amount_cents, 10),
      })),
    });
  } catch (err) {
    console.error('[ADMIN USER DETAIL ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch user.' });
  }
});

// PATCH /api/v1/admin/users/:id/verify — toggle is_verified
// Body: { is_verified: true | false }
router.patch('/users/:id/verify', async (req, res) => {
  const { id } = req.params;
  const { is_verified } = req.body;

  if (typeof is_verified !== 'boolean') {
    return res.status(400).json({ error: 'is_verified (boolean) is required.' });
  }

  try {
    const cur = await db.query('SELECT id, email, is_verified FROM public.users WHERE id = $1', [id]);
    if (cur.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    await db.query('UPDATE public.users SET is_verified = $1 WHERE id = $2', [is_verified, id]);

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, $2, 'user', $3, $4)`,
      [
        req.admin.email,
        is_verified ? 'user.verify' : 'user.unverify',
        id,
        JSON.stringify({ previous: cur.rows[0].is_verified, new: is_verified }),
      ]
    );

    return res.status(200).json({
      success: true,
      is_verified,
      message: is_verified ? 'User verified.' : 'User unverified.',
    });
  } catch (err) {
    console.error('[ADMIN USER VERIFY ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to update verification.' });
  }
});

// DELETE /api/v1/admin/users/:id — hard delete
router.delete('/users/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const cur = await db.query('SELECT id, email FROM public.users WHERE id = $1', [id]);
    if (cur.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    await db.query('DELETE FROM public.users WHERE id = $1', [id]);

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'user.delete', 'user', $2, $3)`,
      [req.admin.email, id, JSON.stringify({ email: cur.rows[0].email })]
    );

    return res.status(200).json({ success: true, message: 'User deleted.' });
  } catch (err) {
    console.error('[ADMIN USER DELETE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to delete user.' });
  }
});


// POST /api/v1/admin/users/:id/credit
// Body: { amountCents, type: 'CREDIT' | 'DEBIT', reason }
router.post('/users/:id/credit', async (req, res) => {
  const { id } = req.params;
  const { amountCents, type = 'CREDIT', reason } = req.body;

  const amount = parseInt(amountCents, 10);
  if (!amount || amount <= 0) {
    return res.status(400).json({ error: 'Valid positive amountCents is required.' });
  }
  if (!['CREDIT', 'DEBIT'].includes(type)) {
    return res.status(400).json({ error: 'type must be CREDIT or DEBIT.' });
  }
  if (!reason || !reason.trim()) {
    return res.status(400).json({ error: 'A reason/note is required for manual adjustments.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const userRes = await client.query(
      'SELECT id, email, balance_cents, wallet_currency FROM public.users WHERE id = $1 FOR UPDATE',
      [id]
    );
    if (userRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'User not found.' });
    }

    const user = userRes.rows[0];
    const currentBalance = parseInt(user.balance_cents, 10);
    const currency = (user.wallet_currency || 'NGN').toUpperCase();

    if (type === 'DEBIT' && currentBalance < amount) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: `Cannot debit: user only has ${currentBalance} minor units.`,
      });
    }

    const delta = type === 'CREDIT' ? amount : -amount;

    await client.query(
      'UPDATE public.users SET balance_cents = balance_cents + $1 WHERE id = $2',
      [delta, id]
    );

    const reference = `admin_${type.toLowerCase()}_${id}_${Date.now()}`;
    const txType = type === 'CREDIT' ? 'ADMIN_CREDIT' : 'ADMIN_DEBIT';

    await client.query(
      `INSERT INTO public.transactions
         (user_id, amount_cents, type, reference, status, notes, currency)
       VALUES ($1, $2, $3, $4, 'COMPLETED', $5, $6)`,
      [id, delta, txType, reference, `Admin ${type}: ${reason.trim()}`, currency]
    );

    await client.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, $2, 'user_wallet', $3, $4)`,
      [
        req.admin.email,
        type === 'CREDIT' ? 'user.manual_credit' : 'user.manual_debit',
        id,
        JSON.stringify({
          amountCents: amount,
          currency,
          reason: reason.trim(),
          previousBalance: currentBalance,
          newBalance: currentBalance + delta,
          reference,
        }),
      ]
    );

    await client.query('COMMIT');

    return res.status(200).json({
      success: true,
      newBalanceCents: currentBalance + delta,
      currency,
      reference,
      message: type === 'CREDIT' ? 'Wallet credited.' : 'Wallet debited.',
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[ADMIN CREDIT ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to adjust wallet.' });
  } finally {
    client.release();
  }
});

// ==========================================
// ADMIN — PRODUCTS MANAGEMENT (VPN + RENTALS)
// ==========================================

// GET /api/v1/admin/products
router.get('/products', async (req, res) => {
  const { category, q } = req.query;
  try {
    const params = [];
    const conditions = [];

    if (category && category !== 'all') {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }
    if (q) {
      params.push(`%${q.toLowerCase()}%`);
      conditions.push(`(LOWER(name) LIKE $${params.length} OR LOWER(COALESCE(brand,'')) LIKE $${params.length})`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await db.query(
      `SELECT * FROM public.products ${where} ORDER BY category ASC, price_cents ASC, id ASC`,
      params
    );

    const products = rows.map((p) => ({
      ...p,
      price_cents: parseInt(p.price_cents, 10),
      prices: p.prices || {},
    }));

    return res.status(200).json({ success: true, products });
  } catch (err) {
    console.error('[ADMIN PRODUCTS LIST ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch products.' });
  }
});

// POST /api/v1/admin/products
router.post('/products', async (req, res) => {
  const {
    category,
    name,
    description,
    brand,
    duration,
    price_cents,
    prices,
    is_available,
  } = req.body;

  if (!category || !name || !price_cents) {
    return res.status(400).json({ error: 'category, name, price_cents are required.' });
  }
  if (!['VPN', 'rentals'].includes(category)) {
    return res.status(400).json({ error: 'category must be VPN or rentals.' });
  }

  try {
    const basePrice = parseInt(price_cents, 10);
    const cleanPrices = buildPricesPayload(prices, basePrice);

    const { rows } = await db.query(
      `INSERT INTO public.products
         (category, name, description, brand, duration, price_cents, prices, is_available)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
       RETURNING *`,
      [
        category,
        name,
        description || null,
        brand || null,
        duration || null,
        basePrice,
        JSON.stringify(cleanPrices),
        is_available !== false,
      ]
    );

    const created = rows[0];

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'product.create', 'product', $2, $3)`,
      [
        req.admin.email,
        created.id,
        JSON.stringify({ category, name, price_cents: basePrice, prices: cleanPrices }),
      ]
    );

    return res.status(201).json({ success: true, product: created });
  } catch (err) {
    console.error('[ADMIN PRODUCT CREATE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to create product.' });
  }
});

// PATCH /api/v1/admin/products/:id
router.patch('/products/:id', async (req, res) => {
  const { id } = req.params;
  const {
    category,
    name,
    description,
    brand,
    duration,
    price_cents,
    prices,
    is_available,
  } = req.body;

  try {
    const cur = await db.query('SELECT * FROM public.products WHERE id = $1', [id]);
    if (cur.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const existing = cur.rows[0];
    const nextPrice =
      price_cents != null ? parseInt(price_cents, 10) : parseInt(existing.price_cents, 10);

    const nextPrices =
      prices != null
        ? buildPricesPayload(prices, nextPrice)
        : existing.prices || { NGN: nextPrice };

    const { rows } = await db.query(
      `UPDATE public.products SET
         category = COALESCE($1, category),
         name = COALESCE($2, name),
         description = COALESCE($3, description),
         brand = COALESCE($4, brand),
         duration = COALESCE($5, duration),
         price_cents = COALESCE($6, price_cents),
         prices = $7::jsonb,
         is_available = COALESCE($8, is_available)
       WHERE id = $9
       RETURNING *`,
      [
        category ?? null,
        name ?? null,
        description ?? null,
        brand ?? null,
        duration ?? null,
        price_cents != null ? parseInt(price_cents, 10) : null,
        JSON.stringify(nextPrices),
        is_available != null ? !!is_available : null,
        id,
      ]
    );

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'product.update', 'product', $2, $3)`,
      [req.admin.email, id, JSON.stringify(req.body)]
    );

    return res.status(200).json({ success: true, product: rows[0] });
  } catch (err) {
    console.error('[ADMIN PRODUCT UPDATE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to update product.' });
  }
});

// DELETE /api/v1/admin/products/:id
router.delete('/products/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const cur = await db.query('SELECT id, name FROM public.products WHERE id = $1', [id]);
    if (cur.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    await db.query('DELETE FROM public.products WHERE id = $1', [id]);

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'product.delete', 'product', $2, $3)`,
      [req.admin.email, id, JSON.stringify(cur.rows[0])]
    );

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[ADMIN PRODUCT DELETE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to delete product.' });
  }
});

// ==========================================
// ADMIN — SOCIAL LOGS MANAGEMENT
// ==========================================

// GET /api/v1/admin/social-logs
router.get('/social-logs', async (req, res) => {
  const { platform, q } = req.query;
  try {
    const params = [];
    const conditions = [];

    if (platform && platform !== 'all') {
      params.push(platform);
      conditions.push(`platform = $${params.length}`);
    }
    if (q) {
      params.push(`%${q.toLowerCase()}%`);
      conditions.push(`LOWER(title) LIKE $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await db.query(
      `SELECT * FROM public.social_logs ${where} ORDER BY price_cents ASC, id ASC`,
      params
    );

    const logs = rows.map((l) => ({
      ...l,
      price_cents: parseInt(l.price_cents, 10),
      stock_count: parseInt(l.stock_count, 10),
      prices: l.prices || {},
    }));

    return res.status(200).json({ success: true, logs });
  } catch (err) {
    console.error('[ADMIN SOCIAL LOGS LIST ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch social logs.' });
  }
});

// POST /api/v1/admin/social-logs
router.post('/social-logs', async (req, res) => {
  const { platform, title, price_cents, prices, stock_count, is_available } = req.body;

  if (!platform || !title || !price_cents) {
    return res.status(400).json({ error: 'platform, title, price_cents are required.' });
  }

  try {
    const basePrice = parseInt(price_cents, 10);
    const cleanPrices = buildPricesPayload(prices, basePrice);

    const { rows } = await db.query(
      `INSERT INTO public.social_logs
         (platform, title, price_cents, prices, stock_count, is_available)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6)
       RETURNING *`,
      [
        platform,
        title,
        basePrice,
        JSON.stringify(cleanPrices),
        parseInt(stock_count, 10) || 0,
        is_available !== false,
      ]
    );

    const created = rows[0];

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'social_log.create', 'social_log', $2, $3)`,
      [req.admin.email, created.id, JSON.stringify({ platform, title, price_cents: basePrice, prices: cleanPrices })]
    );

    return res.status(201).json({ success: true, log: created });
  } catch (err) {
    console.error('[ADMIN SOCIAL LOG CREATE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to create social log.' });
  }
});

// PATCH /api/v1/admin/social-logs/:id
router.patch('/social-logs/:id', async (req, res) => {
  const { id } = req.params;
  const { platform, title, price_cents, prices, stock_count, is_available } = req.body;

  try {
    const cur = await db.query('SELECT * FROM public.social_logs WHERE id = $1', [id]);
    if (cur.rows.length === 0) {
      return res.status(404).json({ error: 'Social log not found.' });
    }

    const existing = cur.rows[0];
    const nextPrice =
      price_cents != null ? parseInt(price_cents, 10) : parseInt(existing.price_cents, 10);

    const nextPrices =
      prices != null
        ? buildPricesPayload(prices, nextPrice)
        : existing.prices || { NGN: nextPrice };

    const { rows } = await db.query(
      `UPDATE public.social_logs SET
         platform = COALESCE($1, platform),
         title = COALESCE($2, title),
         price_cents = COALESCE($3, price_cents),
         prices = $4::jsonb,
         stock_count = COALESCE($5, stock_count),
         is_available = COALESCE($6, is_available)
       WHERE id = $7
       RETURNING *`,
      [
        platform ?? null,
        title ?? null,
        price_cents != null ? parseInt(price_cents, 10) : null,
        JSON.stringify(nextPrices),
        stock_count != null ? parseInt(stock_count, 10) : null,
        is_available != null ? !!is_available : null,
        id,
      ]
    );

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'social_log.update', 'social_log', $2, $3)`,
      [req.admin.email, id, JSON.stringify(req.body)]
    );

    return res.status(200).json({ success: true, log: rows[0] });
  } catch (err) {
    console.error('[ADMIN SOCIAL LOG UPDATE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to update social log.' });
  }
});

// DELETE /api/v1/admin/social-logs/:id
router.delete('/social-logs/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const cur = await db.query('SELECT id, title FROM public.social_logs WHERE id = $1', [id]);
    if (cur.rows.length === 0) {
      return res.status(404).json({ error: 'Social log not found.' });
    }

    await db.query('DELETE FROM public.social_logs WHERE id = $1', [id]);

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'social_log.delete', 'social_log', $2, $3)`,
      [req.admin.email, id, JSON.stringify(cur.rows[0])]
    );

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[ADMIN SOCIAL LOG DELETE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to delete social log.' });
  }
});

// ==========================================
// ADMIN — SERVICES MANAGEMENT
// ==========================================

// GET /api/v1/admin/services
router.get('/services', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, name, icon_url FROM public.services ORDER BY id ASC'
    );
    return res.status(200).json({ success: true, services: rows });
  } catch (err) {
    console.error('[ADMIN SERVICES LIST ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch services.' });
  }
});

// POST /api/v1/admin/services
router.post('/services', async (req, res) => {
  const { id, name, icon_url } = req.body;
  if (!id || !name) return res.status(400).json({ error: 'id and name are required.' });

  try {
    const { rows } = await db.query(
      `INSERT INTO public.services (id, name, icon_url)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [id.toLowerCase().trim(), name, icon_url || null]
    );

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'service.create', 'service', $2, $3)`,
      [req.admin.email, rows[0].id, JSON.stringify({ name })]
    );

    return res.status(201).json({ success: true, service: rows[0] });
  } catch (err) {
    console.error('[ADMIN SERVICE CREATE ERROR]:', err.message);
    if (err.code === '23505') return res.status(400).json({ error: 'Service ID already exists.' });
    return res.status(500).json({ error: 'Failed to create service.' });
  }
});

// PATCH /api/v1/admin/services/:id
router.patch('/services/:id', async (req, res) => {
  const { id } = req.params;
  const { name, icon_url } = req.body;
  try {
    const cur = await db.query('SELECT * FROM public.services WHERE id = $1', [id]);
    if (cur.rows.length === 0) return res.status(404).json({ error: 'Service not found.' });

    const { rows } = await db.query(
      `UPDATE public.services SET
         name = COALESCE($1, name),
         icon_url = COALESCE($2, icon_url)
       WHERE id = $3
       RETURNING *`,
      [name ?? null, icon_url ?? null, id]
    );

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'service.update', 'service', $2, $3)`,
      [req.admin.email, id, JSON.stringify(req.body)]
    );

    return res.status(200).json({ success: true, service: rows[0] });
  } catch (err) {
    console.error('[ADMIN SERVICE UPDATE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to update service.' });
  }
});

// DELETE /api/v1/admin/services/:id  (hard delete — be careful, pricing references service_id)
router.delete('/services/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const cur = await db.query('SELECT id FROM public.services WHERE id = $1', [id]);
    if (cur.rows.length === 0) return res.status(404).json({ error: 'Service not found.' });

    const usedRes = await db.query('SELECT COUNT(*) AS c FROM public.pricing WHERE service_id = $1', [id]);
    if (parseInt(usedRes.rows[0].c, 10) > 0) {
      return res.status(400).json({ error: 'Cannot delete service — it is used by existing pricing rows.' });
    }

    await db.query('DELETE FROM public.services WHERE id = $1', [id]);
    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'service.delete', 'service', $2, $3)`,
      [req.admin.email, id, JSON.stringify({})]
    );

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[ADMIN SERVICE DELETE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to delete service.' });
  }
});

// ==========================================
// ADMIN — COUNTRIES MANAGEMENT
// ==========================================

// GET /api/v1/admin/countries
router.get('/countries', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM public.countries ORDER BY name ASC'
    );
    return res.status(200).json({ success: true, countries: rows });
  } catch (err) {
    console.error('[ADMIN COUNTRIES LIST ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch countries.' });
  }
});

// POST /api/v1/admin/countries
router.post('/countries', async (req, res) => {
  const { code, name, flag_emoji, smspool_id, is_active } = req.body;
  if (!code || !name) return res.status(400).json({ error: 'code and name are required.' });

  try {
    const { rows } = await db.query(
      `INSERT INTO public.countries (code, name, flag_emoji, smspool_id, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        code.toUpperCase().trim(),
        name,
        flag_emoji || '🌍',
        smspool_id || null,
        is_active !== false,
      ]
    );

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'country.create', 'country', $2, $3)`,
      [req.admin.email, rows[0].code, JSON.stringify({ name })]
    );

    return res.status(201).json({ success: true, country: rows[0] });
  } catch (err) {
    console.error('[ADMIN COUNTRY CREATE ERROR]:', err.message);
    if (err.code === '23505') return res.status(400).json({ error: 'Country code already exists.' });
    return res.status(500).json({ error: 'Failed to create country.' });
  }
});

// PATCH /api/v1/admin/countries/:code
router.patch('/countries/:code', async (req, res) => {
  const code = req.params.code.toUpperCase();
  const { name, flag_emoji, smspool_id, is_active } = req.body;
  try {
    const cur = await db.query('SELECT * FROM public.countries WHERE code = $1', [code]);
    if (cur.rows.length === 0) return res.status(404).json({ error: 'Country not found.' });

    const { rows } = await db.query(
      `UPDATE public.countries SET
         name = COALESCE($1, name),
         flag_emoji = COALESCE($2, flag_emoji),
         smspool_id = COALESCE($3, smspool_id),
         is_active = COALESCE($4, is_active)
       WHERE code = $5
       RETURNING *`,
      [
        name ?? null,
        flag_emoji ?? null,
        smspool_id ?? null,
        is_active != null ? !!is_active : null,
        code,
      ]
    );

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'country.update', 'country', $2, $3)`,
      [req.admin.email, code, JSON.stringify(req.body)]
    );

    return res.status(200).json({ success: true, country: rows[0] });
  } catch (err) {
    console.error('[ADMIN COUNTRY UPDATE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to update country.' });
  }
});

// ==========================================
// ADMIN — PRICING MANAGEMENT (OTP catalog)
// ==========================================

// GET /api/v1/admin/pricing?service=&country=
router.get('/pricing', async (req, res) => {
  const { service, country } = req.query;
  try {
    const params = [];
    const conditions = [];

    if (service && service !== 'all') {
      params.push(service.toLowerCase());
      conditions.push(`p.service_id = $${params.length}`);
    }
    if (country && country !== 'all') {
      params.push(country.toUpperCase());
      conditions.push(`p.country_code = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await db.query(
      `SELECT p.id, p.country_code, c.name AS country_name, c.flag_emoji,
              p.service_id, s.name AS service_name,
              p.price_cents, p.prices, p.stock_count, p.success_rate,
              p.is_available, COALESCE(p.priority, 0) AS priority
       FROM public.pricing p
       LEFT JOIN public.countries c ON c.code = p.country_code
       LEFT JOIN public.services s ON s.id = p.service_id
       ${where}
       ORDER BY p.service_id ASC, COALESCE(p.priority, 0) DESC, p.price_cents ASC`,
      params
    );

    const pricing = rows.map((r) => ({
      ...r,
      price_cents: parseInt(r.price_cents, 10),
      stock_count: parseInt(r.stock_count, 10),
      success_rate: parseFloat(r.success_rate),
      priority: parseInt(r.priority, 10),
      prices: r.prices || {},
    }));

    return res.status(200).json({ success: true, pricing });
  } catch (err) {
    console.error('[ADMIN PRICING LIST ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch pricing.' });
  }
});

// POST /api/v1/admin/pricing
router.post('/pricing', async (req, res) => {
  const {
    country_code,
    service_id,
    price_cents,
    prices,
    stock_count,
    success_rate,
    priority,
    is_available,
  } = req.body;

  if (!country_code || !service_id || !price_cents) {
    return res.status(400).json({ error: 'country_code, service_id, price_cents are required.' });
  }

  try {
    const basePrice = parseInt(price_cents, 10);
    const cleanPrices = buildPricesPayload(prices, basePrice);

    const { rows } = await db.query(
      `INSERT INTO public.pricing
         (country_code, service_id, price_cents, prices, stock_count, success_rate, priority, is_available)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8)
       RETURNING *`,
      [
        country_code.toUpperCase(),
        service_id.toLowerCase(),
        basePrice,
        JSON.stringify(cleanPrices),
        parseInt(stock_count, 10) || 0,
        parseFloat(success_rate) || 95,
        parseInt(priority, 10) || 0,
        is_available !== false,
      ]
    );

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'pricing.create', 'pricing', $2, $3)`,
      [req.admin.email, rows[0].id, JSON.stringify({ country_code, service_id, price_cents: basePrice, prices: cleanPrices })]
    );

    return res.status(201).json({ success: true, pricing: rows[0] });
  } catch (err) {
    console.error('[ADMIN PRICING CREATE ERROR]:', err.message);
    if (err.code === '23505') return res.status(400).json({ error: 'Pricing for this country + service already exists.' });
    return res.status(500).json({ error: 'Failed to create pricing.' });
  }
});

// PATCH /api/v1/admin/pricing/:id
router.patch('/pricing/:id', async (req, res) => {
  const { id } = req.params;
  const { price_cents, prices, stock_count, success_rate, priority, is_available } = req.body;

  try {
    const cur = await db.query('SELECT * FROM public.pricing WHERE id = $1', [id]);
    if (cur.rows.length === 0) return res.status(404).json({ error: 'Pricing row not found.' });

    const existing = cur.rows[0];
    const nextPrice =
      price_cents != null ? parseInt(price_cents, 10) : parseInt(existing.price_cents, 10);

    const nextPrices =
      prices != null
        ? buildPricesPayload(prices, nextPrice)
        : existing.prices || { NGN: nextPrice };

    const { rows } = await db.query(
      `UPDATE public.pricing SET
         price_cents = COALESCE($1, price_cents),
         prices = $2::jsonb,
         stock_count = COALESCE($3, stock_count),
         success_rate = COALESCE($4, success_rate),
         priority = COALESCE($5, priority),
         is_available = COALESCE($6, is_available)
       WHERE id = $7
       RETURNING *`,
      [
        price_cents != null ? parseInt(price_cents, 10) : null,
        JSON.stringify(nextPrices),
        stock_count != null ? parseInt(stock_count, 10) : null,
        success_rate != null ? parseFloat(success_rate) : null,
        priority != null ? parseInt(priority, 10) : null,
        is_available != null ? !!is_available : null,
        id,
      ]
    );

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'pricing.update', 'pricing', $2, $3)`,
      [req.admin.email, id, JSON.stringify(req.body)]
    );

    return res.status(200).json({ success: true, pricing: rows[0] });
  } catch (err) {
    console.error('[ADMIN PRICING UPDATE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to update pricing.' });
  }
});

// DELETE /api/v1/admin/pricing/:id  (hard delete)
router.delete('/pricing/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const cur = await db.query('SELECT * FROM public.pricing WHERE id = $1', [id]);
    if (cur.rows.length === 0) return res.status(404).json({ error: 'Pricing row not found.' });

    await db.query('DELETE FROM public.pricing WHERE id = $1', [id]);

    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'pricing.delete', 'pricing', $2, $3)`,
      [req.admin.email, id, JSON.stringify(cur.rows[0])]
    );

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[ADMIN PRICING DELETE ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to delete pricing.' });
  }
});

// ==========================================
// ADMIN — ANNOUNCEMENTS (In-app + Email)
// ==========================================

// Helper: resolve recipients for FILTERED scope
async function resolveFilteredRecipients(filters = {}) {
  const { q, verified, currency } = filters;
  const params = [];
  const conditions = [];

  if (q) {
    params.push(`%${q.toLowerCase()}%`);
    conditions.push(`LOWER(email) LIKE $${params.length}`);
  }
  if (currency && currency !== 'all') {
    params.push(currency.toUpperCase());
    conditions.push(`wallet_currency = $${params.length}`);
  }
  if (verified === 'true') conditions.push('is_verified = TRUE');
  else if (verified === 'false') conditions.push('is_verified = FALSE');

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await db.query(
    `SELECT id, email FROM public.users ${where} ORDER BY created_at DESC`,
    params
  );
  return rows;
}

// Helper: throttled Resend send (1 email per second)
async function sendEmailsThrottled(recipients, subject, body) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let sent = 0;
  const failed = [];

  const html = renderEmailHtml(subject, body);

  for (const u of recipients) {
    if (!u.email) continue;
    try {
      const res = await resend.emails.send({
        from: EMAIL_FROM,
        to: u.email,
        subject,
        html,
        text: body,
      });
      if (res?.error) {
        failed.push({ email: u.email, error: res.error.message || 'send failed' });
      } else {
        sent++;
      }
    } catch (err) {
      failed.push({ email: u.email, error: err.message });
    }
    // 1 email per second throttle
    await sleep(1000);
  }

  return { sent, failed };
}

function renderEmailHtml(subject, body) {
  const safe = String(body || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>');

  return `
    <div style="font-family: Arial, sans-serif; background:#0f172a; color:#e2e8f0; padding:32px; border-radius:12px; max-width:640px; margin:0 auto;">
      <div style="background:#1e293b; border:1px solid #334155; border-radius:12px; padding:24px;">
        <h2 style="color:#3b82f6; margin-top:0; font-size:20px;">${subject}</h2>
        <div style="color:#e2e8f0; font-size:15px; line-height:1.6;">${safe}</div>
      </div>
      <p style="font-size:12px; color:#64748b; margin-top:24px; text-align:center;">— OTP360 Support</p>
    </div>
  `;
}

// GET /api/v1/admin/notification-recipients
// Query: q, verified, currency, sort
router.get('/notification-recipients', async (req, res) => {
  const { q, verified, currency, sort = 'newest' } = req.query;

  try {
    const params = [];
    const conditions = [];

    if (q) {
      params.push(`%${q.toLowerCase()}%`);
      conditions.push(`LOWER(email) LIKE $${params.length}`);
    }
    if (currency && currency !== 'all') {
      params.push(currency.toUpperCase());
      conditions.push(`wallet_currency = $${params.length}`);
    }
    if (verified === 'true') conditions.push('is_verified = TRUE');
    else if (verified === 'false') conditions.push('is_verified = FALSE');

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderMap = {
      newest: 'created_at DESC',
      oldest: 'created_at ASC',
      email_asc: 'LOWER(email) ASC',
      email_desc: 'LOWER(email) DESC',
    };
    const orderBy = orderMap[sort] || orderMap.newest;

    const { rows } = await db.query(
      `SELECT id, email, wallet_currency, is_verified, created_at
       FROM public.users ${where}
       ORDER BY ${orderBy}`,
      params
    );

    const users = rows.map((u) => ({
      ...u,
      wallet_currency: (u.wallet_currency || 'NGN').toUpperCase(),
    }));

    return res.status(200).json({ success: true, users, total: users.length });
  } catch (err) {
    console.error('[ADMIN RECIPIENTS LIST ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch recipients.' });
  }
});

// POST /api/v1/admin/announcements/send
// Body: { scope: 'ALL'|'FILTERED'|'SELECTED', filters, userIds, inApp, email }
router.post('/announcements/send', async (req, res) => {
  const { scope, filters, userIds, inApp, email } = req.body;

  if (!['ALL', 'FILTERED', 'SELECTED'].includes(scope)) {
    return res.status(400).json({ error: 'scope must be ALL, FILTERED, or SELECTED.' });
  }
  if (!inApp && !email) {
    return res.status(400).json({ error: 'Provide in-app, email, or both.' });
  }
  if (inApp && (!inApp.title || !inApp.message)) {
    return res.status(400).json({ error: 'In-app requires title and message.' });
  }
  if (email && (!email.subject || !email.body)) {
    return res.status(400).json({ error: 'Email requires subject and body.' });
  }

  try {
    let recipients = [];
    if (scope === 'ALL') {
      const { rows } = await db.query(
        'SELECT id, email FROM public.users ORDER BY created_at DESC'
      );
      recipients = rows;
    } else if (scope === 'FILTERED') {
      recipients = await resolveFilteredRecipients(filters || {});
    } else if (scope === 'SELECTED') {
      if (!Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({ error: 'No users selected.' });
      }
      const { rows } = await db.query(
        'SELECT id, email FROM public.users WHERE id = ANY($1::uuid[])',
        [userIds]
      );
      recipients = rows;
    }

    if (recipients.length === 0) {
      return res.status(400).json({ error: 'No recipients matched.' });
    }

    const result = {
      totalRecipients: recipients.length,
      inAppCreated: false,
      emailSent: 0,
      emailFailed: 0,
      errors: [],
    };

    // 1. Create in-app notification
    if (inApp) {
      const targetIds =
        scope === 'ALL'
          ? null
          : recipients.map((r) => r.id);
      const audience = scope === 'ALL' ? 'ALL' : 'SELECTED';

      await db.query(
        `INSERT INTO public.notifications (title, message, link, is_active, audience, target_user_ids)
         VALUES ($1, $2, $3, TRUE, $4, $5::uuid[])`,
        [
          inApp.title,
          inApp.message,
          inApp.link || null,
          audience,
          targetIds,
        ]
      );
      result.inAppCreated = true;
    }

    // 2. Send emails (throttled 1/sec)
    if (email) {
      const r = await sendEmailsThrottled(recipients, email.subject, email.body);
      result.emailSent = r.sent;
      result.emailFailed = r.failed.length;
      result.errors = r.failed;
    }

    // 3. Audit log
    await db.query(
      `INSERT INTO public.admin_audit_log (admin_email, action, target_type, target_id, details)
       VALUES ($1, 'announcement.send', 'announcement', $2, $3)`,
      [
        req.admin.email,
        scope,
        JSON.stringify({
          scope,
          totalRecipients: recipients.length,
          inApp: !!inApp,
          email: !!email,
          emailSubject: email?.subject || null,
          inAppTitle: inApp?.title || null,
          snippet: (inApp?.message || email?.body || '').slice(0, 120),
        }),
      ]
    );

    return res.status(200).json({ success: true, result });
  } catch (err) {
    console.error('[ANNOUNCEMENT SEND ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to send announcement.' });
  }
});

// Helper: normalize prices payload to { NGN, USD?, EUR? } (minor units)
function buildPricesPayload(prices, ngnCents) {
  const out = { NGN: ngnCents };
  if (prices && typeof prices === 'object') {
    if (prices.USD != null && prices.USD !== '') {
      const v = parseInt(prices.USD, 10);
      if (Number.isFinite(v) && v >= 0) out.USD = v;
    }
    if (prices.EUR != null && prices.EUR !== '') {
      const v = parseInt(prices.EUR, 10);
      if (Number.isFinite(v) && v >= 0) out.EUR = v;
    }
  }
  return out;
}

const { Resend } = require('resend');
const resend = new Resend(process.env.RESEND_API_KEY);
const EMAIL_FROM = process.env.EMAIL_FROM || 'OTP360 Support <noreply@otp360.store>';

module.exports = router;