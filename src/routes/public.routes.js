// src/routes/public.routes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET /api/v1/public/reviews
router.get('/reviews', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT ROUND(AVG(rating), 1) as average_rating, COUNT(*) as total_reviews FROM public.reviews'
    );
    
    // Default to 5.0 if there are no reviews yet
    const average = rows[0].average_rating || "5.0";
    const total = rows[0].total_reviews || 0;
    
    return res.status(200).json({ average_rating: average, total_reviews: total });
  } catch (err) {
    console.error('[PUBLIC REVIEWS ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to fetch reviews.' });
  }
});

module.exports = router;
