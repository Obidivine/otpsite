// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./src/config/db');

const authRoutes = require('./src/routes/auth.routes');
const sessionRoutes = require('./src/routes/session.routes');
const catalogRoutes = require('./src/routes/catalog.routes');
const paymentRoutes = require('./src/routes/payment.routes');
const webhookRoutes = require('./src/routes/webhook.routes');
const publicRoutes = require('./src/routes/public.routes');
const supportRoutes = require('./src/routes/support.routes');
const productRoutes = require('./src/routes/product.routes');
const socialRoutes = require('./src/routes/social.routes');
const notificationRoutes = require('./src/routes/notification.routes');
const rentalRoutes = require('./src/routes/rental.routes');
const boostRoutes = require('./src/routes/boost.routes');
const giftRoutes = require('./src/routes/gift.routes');
const adminRoutes = require('./src/routes/admin.routes');
const settingsRoutes = require('./src/routes/settings.routes');
const paymentWebhookRouter = require('./src/payments/webhook.router');

const app = express();
app.set('trust proxy', 1);

// ==========================================
// CORS
// ==========================================
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'verif-hash', 'upstash-signature', 'ngrok-skip-browser-warning'],
  exposedHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset']
}));

// ==========================================
// BODY PARSERS
// ==========================================
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true }));

// ==========================================
// ROUTES
// ==========================================
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/sessions', sessionRoutes);
app.use('/api/v1/catalog', catalogRoutes);
app.use('/api/v1', paymentRoutes);
app.use('/api/v1/webhooks', webhookRoutes);
app.use('/api/v1/public', publicRoutes);
app.use('/api/v1/support', supportRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/social-logs', socialRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/rentals', rentalRoutes);
app.use('/api/v1/boost', boostRoutes);
app.use('/api/v1/gifts', giftRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/settings', settingsRoutes);
app.use('/api/v1/payments', paymentWebhookRouter);

// Healthcheck
app.get('/health', (req, res) => {
  return res.status(200).json({ status: 'OK' });
});

// ==========================================
// DB KEEPALIVE — keeps Supabase pooler warm
// ==========================================
setInterval(() => {
  db.query('SELECT 1').catch((e) => console.error('[DB KEEPALIVE]:', e.message));
}, 4 * 60 * 1000);

// ==========================================
// START
// ==========================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n==============================================`);
  console.log(`[Phase 2 - Chunk 5B Active] Server on port ${PORT}`);
  console.log(`==============================================\n`);
});