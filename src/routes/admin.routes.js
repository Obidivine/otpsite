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
// GET /api/v1/admin/stats/overview
// ==========================================
router.get('/stats/overview', async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const todayRevRes = await db.query(
      `SELECT COALESCE(SUM(-amount_cents), 0) AS total
       FROM public.transactions
       WHERE type IN ('PURCHASE','BOOST_PURCHASE','GIFT_PURCHASE','HOLD')
         AND amount_cents < 0 AND created_at >= $1`,
      [todayStart]
    );

    const weekRevRes = await db.query(
      `SELECT COALESCE(SUM(-amount_cents), 0) AS total
       FROM public.transactions
       WHERE type IN ('PURCHASE','BOOST_PURCHASE','GIFT_PURCHASE','HOLD')
         AND amount_cents < 0 AND created_at >= $1`,
      [sevenDaysAgo]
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

    return res.status(200).json({
      success: true,
      stats: {
        revenueTodayCents: parseInt(todayRevRes.rows[0].total, 10),
        revenue7dCents: parseInt(weekRevRes.rows[0].total, 10),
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

    if (!type || type === 'all' || type === 'gift') {
      if (hasStatus) params.push(status);
      const p = hasStatus ? `$${params.length}` : null;

      parts.push(`
        SELECT
          CAST('gift' AS TEXT) AS kind,
          id,
          CAST(reference AS TEXT) AS reference,
          user_id,
          CAST(gift_name AS TEXT) AS item_name,
          total_cents AS amount_cents,
          CAST(status AS TEXT) AS status,
          created_at,
          CAST(tier AS TEXT) AS tier,
          CAST(custom_image_url AS TEXT) AS custom_image_url,
          CAST(custom_description AS TEXT) AS custom_description,
          CAST(letter_text AS TEXT) AS letter_text,
          CAST(recipient_name AS TEXT) AS recipient_name,
          CAST(recipient_phone AS TEXT) AS recipient_phone,
          CAST(address_line1 AS TEXT) AS address_line1,
          CAST(address_line2 AS TEXT) AS address_line2,
          CAST(city AS TEXT) AS city,
          CAST(state_code AS TEXT) AS state_code,
          CAST(postal_code AS TEXT) AS postal_code,
          CAST(country AS TEXT) AS country,
          CAST(NULL AS TEXT) AS link,
          quantity
        FROM public.gift_orders
        ${p ? `WHERE status = ${p}` : ''}
      `);
    }

    if (!type || type === 'all' || type === 'boost') {
      if (hasStatus) params.push(status);
      const p = hasStatus ? `$${params.length}` : null;

      parts.push(`
        SELECT
          CAST('boost' AS TEXT) AS kind,
          id,
          CAST('BOOST-' || id AS TEXT) AS reference,
          user_id,
          CAST(platform || ' ' || service_name AS TEXT) AS item_name,
          charge_cents AS amount_cents,
          CAST(status AS TEXT) AS status,
          created_at,
          CAST(NULL AS TEXT) AS tier,
          CAST(NULL AS TEXT) AS custom_image_url,
          CAST(NULL AS TEXT) AS custom_description,
          CAST(NULL AS TEXT) AS letter_text,
          CAST(NULL AS TEXT) AS recipient_name,
          CAST(NULL AS TEXT) AS recipient_phone,
          CAST(link AS TEXT) AS address_line1,
          CAST(NULL AS TEXT) AS address_line2,
          CAST(NULL AS TEXT) AS city,
          CAST(NULL AS TEXT) AS state_code,
          CAST(NULL AS TEXT) AS postal_code,
          CAST(NULL AS TEXT) AS country,
          CAST(link AS TEXT) AS link,
          quantity
        FROM public.boost_orders
        ${p ? `WHERE status = ${p}` : ''}
      `);
    }

    if (!type || type === 'all' || type === 'product') {
      // Product orders table has no status column — always PENDING.
      // Only include them if status filter is "all" or "PENDING".
      if (!hasStatus || status === 'PENDING') {
        parts.push(`
          SELECT
            CAST('product' AS TEXT) AS kind,
            o.id,
            CAST('ORD-' || o.id AS TEXT) AS reference,
            o.user_id,
            CAST(p.name AS TEXT) AS item_name,
            p.price_cents AS amount_cents,
            CAST('PENDING' AS TEXT) AS status,
            o.created_at,
            CAST(NULL AS TEXT) AS tier,
            CAST(NULL AS TEXT) AS custom_image_url,
            CAST(NULL AS TEXT) AS custom_description,
            CAST(NULL AS TEXT) AS letter_text,
            CAST(NULL AS TEXT) AS recipient_name,
            CAST(NULL AS TEXT) AS recipient_phone,
            CAST(o.delivery_email AS TEXT) AS address_line1,
            CAST(NULL AS TEXT) AS address_line2,
            CAST(NULL AS TEXT) AS city,
            CAST(NULL AS TEXT) AS state_code,
            CAST(NULL AS TEXT) AS postal_code,
            CAST(NULL AS TEXT) AS country,
            CAST(NULL AS TEXT) AS link,
            1 AS quantity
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
  const { status, limit = 100 } = req.query;
  const lim = Math.min(parseInt(limit, 10) || 100, 200);

  try {
    const params = [];
    let where = '';
    if (status && status !== 'all') {
      params.push(status);
      where = `WHERE s.status = $1`;
    }

    const { rows } = await db.query(
      `SELECT s.id, s.user_id, u.email AS user_email,
              s.service, s.phone_number, s.status, s.cost_cents,
              s.expires_at, s.refunded_at, s.created_at
       FROM public.sessions s
       LEFT JOIN public.users u ON u.id = s.user_id
       ${where}
       ORDER BY s.created_at DESC
       LIMIT ${lim}`,
      params
    );

    const sessions = rows.map((s) => ({
      ...s,
      cost_cents: parseInt(s.cost_cents, 10),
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

module.exports = router;