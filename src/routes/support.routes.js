// src/routes/support.routes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth.middleware');

router.post('/submit', authenticateToken, async (req, res) => {
  const { feedbackText, type } = req.body;
  const userId = req.user.id;

  if (!feedbackText) {
    return res.status(400).json({ error: 'Feedback text is required.' });
  }

  try {
    // We save it to the reviews table with a NULL rating, 
    // and format the text to show the type at the beginning.
    await db.query(
      'INSERT INTO public.reviews (user_id, feedback_text, rating) VALUES ($1, $2, NULL)',
      [userId, `[${type.toUpperCase()}] ${feedbackText}`]
    );
    
    return res.status(200).json({ success: true, message: 'Feedback received!' });
  } catch (err) {
    console.error('[SUPPORT ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to submit feedback.' });
  }
});

module.exports = router;