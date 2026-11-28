// src/middleware/auth.middleware.js
const jwt = require('jsonwebtoken');
const db = require('../config/db'); // Make sure this is imported

module.exports = async function (req, res, next) { // <--- Make sure 'async' is here
  const authHeader = req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token, authorization denied.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if user still exists in the database
    const { rows } = await db.query('SELECT id FROM public.users WHERE id = $1', [decoded.id]);
    
    if (rows.length === 0) {
      return res.status(401).json({ error: 'User no longer exists.' });
    }

    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token is not valid.' });
  }
};