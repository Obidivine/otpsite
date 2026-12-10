// src/routes/public.routes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/v1/public/reviews
router.get('/reviews', async (req, res) => {
  try {
    // 1. Get the average rating and total count
    const statsRes = await db.query(
      'SELECT ROUND(AVG(rating), 1) as average_rating, COUNT(*) as total_reviews FROM public.reviews WHERE rating IS NOT NULL'
    );
    
    // 2. Get the latest 10 reviews with text feedback (if they left any)
    const reviewsRes = await db.query(`
      SELECT r.rating, r.feedback_text, r.created_at, u.email 
      FROM public.reviews r
      JOIN public.users u ON r.user_id = u.id
      WHERE r.rating IS NOT NULL
      ORDER BY r.created_at DESC
      LIMIT 10
    `);

    // 3. Mask the emails for privacy (e.g., obidivineuseh@gmail.com -> o***e@gmail.com)
    const maskedReviews = reviewsRes.rows.map(review => {
      const emailParts = review.email.split('@');
      const name = emailParts[0];
      const domain = emailParts[1];
      const maskedName = name.length > 2 
        ? `${name[0]}***${name[name.length - 1]}` 
        : `${name[0]}***`;
      
      return {
        rating: review.rating,
        feedback: review.feedback_text || 'Great service!',
        date: review.created_at,
        email: `${maskedName}@${domain}`
      };
    });

    const average = statsRes.rows[0].average_rating || "5.0";
    const total = parseInt(statsRes.rows[0].total_reviews, 10) || 0;

    return res.status(200).json({ 
      average_rating: average, 
      total_reviews: total,
      reviews: maskedReviews 
    });
  } catch (err) {
    console.error('[PUBLIC REVIEWS ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch reviews.' });
  }
});

module.exports = router;
