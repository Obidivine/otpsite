// src/routes/notification.routes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth.middleware');

// GET /api/v1/notifications
router.get('/', authenticateToken, async (req, res) => {
  const userId = req.user.id;

  try {
    const { rows: notifications } = await db.query(
      `SELECT * FROM public.notifications
       WHERE is_active = TRUE
         AND (
           audience = 'ALL'
           OR (audience = 'SELECTED' AND $1 = ANY(COALESCE(target_user_ids, ARRAY[]::uuid[])))
         )
       ORDER BY created_at DESC
       LIMIT 10`,
      [userId]
    );

    const { rows: reads } = await db.query(
      'SELECT notification_id FROM public.notification_reads WHERE user_id = $1',
      [userId]
    );

    const readIds = reads.map((r) => r.notification_id);

    const formattedNotifications = notifications.map((n) => ({
      ...n,
      isNew: !readIds.includes(n.id),
    }));

    const unreadCount = formattedNotifications.filter((n) => n.isNew).length;

    return res.status(200).json({
      success: true,
      notifications: formattedNotifications,
      unreadCount,
    });
  } catch (err) {
    console.error('[NOTIFICATIONS ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
});

// POST /api/v1/notifications/:id/read
router.post('/:id/read', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const notificationId = req.params.id;

  try {
    await db.query(
      `INSERT INTO public.notification_reads (user_id, notification_id)
       VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [userId, notificationId]
    );
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to mark as read.' });
  }
});

module.exports = router;