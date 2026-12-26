// src/routes/admin.routes.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const authenticateAdmin = require('../middleware/adminAuth.middleware');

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
    // Small delay to discourage timing-based guessing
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

  return res.status(200).json({
    success: true,
    token,
    email: ADMIN_EMAIL,
  });
});

// All routes below require admin auth
router.use(authenticateAdmin);

// ==========================================
// GET /api/v1/admin/stats/overview
// ==========================================
router.get('/stats/overview', async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    // Revenue: purchases (negative amounts) today & 7d
    const todayRevRes = await db.query(
      `SELECT COALESCE(SUM(-amount_cents), 0) AS total
       FROM public.transactions
       WHERE type IN ('PURCHASE','BOOST_PURCHASE','GIFT_PURCHASE','HOLD')
         AND amount_cents < 0
         AND created_at >= $1`,
      [todayStart]
    );

    const weekRevRes = await db.query(
      `SELECT COALESCE(SUM(-amount_cents), 0) AS total
       FROM public.transactions
       WHERE type IN ('PURCHASE','BOOST_PURCHASE','GIFT_PURCHASE','HOLD')
         AND amount_cents < 0
         AND created_at >= $1`,
      [sevenDaysAgo]
    );

    const usersRes = await db.query('SELECT COUNT(*) AS c FROM public.users');
    const pendingGiftsRes = await db.query(
      `SELECT COUNT(*) AS c FROM public.gift_orders WHERE status = 'PENDING'`
    );
    const pendingBoostRes = await db.query(
      `SELECT COUNT(*) AS c FROM public.boost_orders WHERE status = 'PENDING'`
    );

    const totalOrdersRes = await db.query(
      `SELECT
        (SELECT COUNT(*) FROM public.gift_orders) +
        (SELECT COUNT(*) FROM public.boost_orders) +
        (SELECT COUNT(*) FROM public.orders) AS c`
    );

    return res.status(200).json({
      success: true,
      stats: {
        revenueTodayCents: parseInt(todayRevRes.rows[0].total, 10),
        revenue7dCents: parseInt(weekRevRes.rows[0].total, 10),
        totalUsers: parseInt(usersRes.rows[0].c, 10),
        pendingGifts: parseInt(pendingGiftsRes.rows[0].c, 10),
        pendingBoost: parseInt(pendingBoostRes.rows[0].c, 10),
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
// Unified list across gift_orders, boost_orders, orders
// Query: type=gift|boost|product, status=PENDING|...
// ==========================================
router.get('/orders', async (req, res) => {
  const { type, status, limit = 50 } = req.query;
  const lim = Math.min(parseInt(limit, 10) || 50, 200);

  try {
    const parts = [];

    if (!type || type === 'gift') {
      parts.push(`
        SELECT 'gift' AS kind, id, reference, user_id, gift_name AS item_name,
               total_cents AS amount_cents, status, created_at,
               tier, custom_image_url, custom_description, letter_text,
               recipient_name, recipient_phone, address_line1, address_line2,
               city, state_code, postal_code, country,
               NULL AS link
        FROM public.gift_orders
        ${status ? 'WHERE status = $1' : ''}
      `);
    }

    if (!type || type === 'boost') {
      parts.push(`
        SELECT 'boost' AS kind, id, ('BOOST-' || id) AS reference, user_id,
               (platform || ' ' || service_name) AS item_name,
               charge_cents AS amount_cents, status, created_at,
               NULL AS tier, NULL AS custom_image_url, NULL AS custom_description,
               NULL AS letter_text,
               NULL AS recipient_name, NULL AS recipient_phone,
               link AS address_line1, NULL AS address_line2,
               NULL AS city, NULL AS state_code, NULL AS postal_code, NULL AS country,
               link
        FROM public.boost_orders
        ${status ? 'WHERE status = $1' : ''}
      `);
    }

    if (!type || type === 'product') {
      parts.push(`
        SELECT 'product' AS kind, o.id, ('ORD-' || o.id) AS reference,
               o.user_id, p.name AS item_name,
               p.price_cents AS amount_cents, 'PENDING' AS status, o.created_at,
               NULL AS tier, NULL AS custom_image_url, NULL AS custom_description,
               NULL AS letter_text,
               NULL AS recipient_name, NULL AS recipient_phone,
               o.delivery_email AS address_line1, NULL AS address_line2,
               NULL AS city, NULL AS state_code, NULL AS postal_code, NULL AS country,
               NULL AS link
        FROM public.orders o
        JOIN public.products p ON p.id = o.item_id
      `);
    }

    if (parts.length === 0) {
      return res.status(200).json({ success: true, orders: [] });
    }

    const unionQuery = parts.join(' UNION ALL ');
    const orderBy = ` ORDER BY created_at DESC LIMIT ${lim}`;
    const params = status ? [status] : [];

    const { rows } = await db.query(unionQuery + orderBy, params);

    // Hydrate user emails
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
// Body: { status, provider_name, provider_order_id, provider_tracking_number, provider_tracking_url }
// Auto-decrements gift stock when status flips to IN_TRANSIT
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

    // Auto-decrement stock once when flipping into IN_TRANSIT (and not already there)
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

    // Audit log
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

module.exports = router;