// src/routes/session.routes.js
const express = require('express');
const router = express.Router();
const db = require('../config/db'); // <-- ADDED THIS IMPORT
const telecomService = require('../services/telecom.service');
const sessionStore = require('../store/sessionStore');
const billingService = require('../services/billing.service');
const catalogService = require('../services/catalog.service');
const authenticateToken = require('../middleware/auth.middleware');
const { rentLimiter } = require('../middleware/ratelimit.middleware');
const schedulerService = require('../services/scheduler.service');

// POST /api/v1/sessions/rent
router.post('/rent', authenticateToken, rentLimiter, async (req, res) => {
  const { country = 'US', service } = req.body;
  const userId = req.user.id;

  if (!service) return res.status(400).json({ error: 'service is required.' });

  let costCents;
  try {
    costCents = await catalogService.getPriceForService(country, service);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to look up pricing.' });
  }

  if (!costCents) {
    return res.status(404).json({ error: `No available inventory for ${service} in ${country}.` });
  }

  let holdData = null;
  try {
    holdData = await billingService.holdRentalFunds(userId, costCents);

    let sessionData;
    let purchased = null;

    try {
      purchased = await telecomService.buyNumber(country, service, 'smspool');

      sessionData = {
        id: `sess_${Date.now()}`,
        userId,
        service,
        costCents,
        provider: 'smspool',
        providerOrderId: purchased.orderId,
        subaccountSid: null,
        subaccountToken: null,
        numberSid: null,
        phoneNumber: purchased.phoneNumber,
        status: 'ACTIVE',
        expiresAt: Date.now() + 15 * 60 * 1000,
      };

      await sessionStore.createSession(sessionData);

      // --- REFERRAL PAYOUT LOGIC ---
      try {
        const userRes = await db.query('SELECT referred_by, has_claimed_referral FROM public.users WHERE id = $1', [userId]);
        const user = userRes.rows[0];

        if (user && user.referred_by && !user.has_claimed_referral) {
          await db.query('UPDATE public.users SET balance_cents = balance_cents + 100000 WHERE id = $1', [user.referred_by]);
          await db.query('UPDATE public.users SET has_claimed_referral = TRUE WHERE id = $1', [userId]);
          await db.query(
            `INSERT INTO public.transactions (user_id, amount_cents, type, reference, status, notes)
             VALUES ($1, 100000, 'DEPOSIT', 'ref_' || $2, 'COMPLETED', 'Referral Bonus (₦1,000)')`,
            [user.referred_by, userId]
          );
          console.log(`[REFERRAL SUCCESS] Credited ₦1,000 to user ${user.referred_by} for referring ${userId}`);
        }
      } catch (refErr) {
        console.error('[REFERRAL PAYOUT ERROR]:', refErr.message);
      }
      // --- END REFERRAL PAYOUT ---

      try {
        await schedulerService.scheduleSessionExpiry(sessionData.id, sessionData.phoneNumber);
      } catch (schedulerError) {
        console.error('[SCHEDULER FAILED]:', schedulerError.message);
      }

    } catch (provisioningError) {
      console.error('[PROVISIONING FAILED] Executing full compensation:', provisioningError.message);

      if (purchased?.orderId) {
        try { await telecomService.cancelOrder(purchased.orderId, 'smspool'); } catch (cancelErr) {}
      }

      await billingService.compensateFailedRental(userId, holdData.holdReference, costCents, provisioningError.message);

      return res.status(502).json({
        error: 'Failed to provision phone number. Your funds have been refunded.',
        details: provisioningError.message,
      });
    }

    return res.status(200).json({
      success: true,
      sessionId: sessionData.id,
      phoneNumber: sessionData.phoneNumber,
      service: sessionData.service,
      costCents: sessionData.costCents,
      expiresAt: sessionData.expiresAt,
    });

  } catch (error) {
    console.error('[RENTAL ROUTE ERROR]:', error.message);
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({ error: error.message });
  }
});

// GET /api/v1/sessions
router.get('/', authenticateToken, async (req, res) => {
  try {
    const sessions = await sessionStore.getUserSessions(req.user.id);
    return res.status(200).json({ success: true, sessions });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch sessions.' });
  }
});

// GET /api/v1/sessions/:phoneNumber
router.get('/:phoneNumber', authenticateToken, async (req, res) => {
  try {
    const session = await sessionStore.getSessionByPhone(req.params.phoneNumber);

    if (!session) return res.status(404).json({ error: 'Session not found.' });
    if (String(session.userId) !== String(req.user.id)) return res.status(403).json({ error: 'Forbidden: You do not own this session.' });

    if (session.status === 'EXPIRED' || session.status === 'COMPLETED' || session.status === 'CANCELLED') {
      return res.status(200).json(session);
    }

    if (session.status === 'ACTIVE' && session.providerOrderId && !session.otp) {
      try {
        const pollResult = await telecomService.pollForOtp(session.providerOrderId, session.provider);
        if (pollResult?.code) {
          await sessionStore.saveOtpAndCompleteSession(session.phoneNumber, {
            sender: pollResult.sender,
            rawText: pollResult.rawText,
            code: pollResult.code,
          });
          session.status = 'COMPLETED';
          session.otp = { code: pollResult.code, sender: pollResult.sender, rawText: pollResult.rawText, receivedAt: pollResult.receivedAt };
          return res.status(200).json(session);
        }
      } catch (pollError) {}
    }

    if (Date.now() > session.expiresAt && session.status === 'ACTIVE') {
      await sessionStore.updateSessionStatus(session.phoneNumber, 'EXPIRED');
      if (session.providerOrderId) {
        try { await telecomService.cancelOrder(session.providerOrderId, session.provider); } catch (cancelErr) {}
      }
      try {
        await billingService.refundExpiredSession(session.id, req.user.id);
      } catch (refundErr) {}
      session.status = 'EXPIRED';
      return res.status(410).json({ error: 'Session has expired.', refundIssued: true });
    }

    return res.status(200).json(session);
  } catch (error) {
    return res.status(500).json({ error: 'Database query failed.' });
  }
});

// POST /api/v1/sessions/:phoneNumber/cancel
router.post('/:phoneNumber/cancel', authenticateToken, async (req, res) => {
  try {
    const session = await sessionStore.getSessionByPhone(req.params.phoneNumber);
    if (!session) return res.status(404).json({ error: 'Session not found.' });
    if (String(session.userId) !== String(req.user.id)) return res.status(403).json({ error: 'Forbidden.' });
    if (session.status !== 'ACTIVE') return res.status(400).json({ error: `Cannot cancel a session that is ${session.status}.` });

    const timeElapsed = Date.now() - session.createdAt;
    if (timeElapsed < 3 * 60 * 1000) return res.status(400).json({ error: 'You must wait 3 minutes before cancelling.' });

    if (session.providerOrderId) {
      try { await telecomService.cancelOrder(session.providerOrderId, session.provider); } 
      catch (cancelErr) { return res.status(502).json({ error: 'Failed to cancel with provider.' }); }
    }

    await sessionStore.updateSessionStatus(session.phoneNumber, 'CANCELLED');
    await billingService.refundExpiredSession(session.id, req.user.id);

    return res.status(200).json({ success: true, message: 'Session cancelled and refunded.' });

  } catch (error) {
    return res.status(500).json({ error: 'Failed to cancel session.' });
  }
});

// ==========================================
// POST /api/v1/sessions/:phoneNumber/resend (PROTECTED)
// =========================================

router.post('/:phoneNumber/resend', authenticateToken, async (req, res) => {
  try {
    const session = await sessionStore.getSessionByPhone(req.params.phoneNumber);

    if (!session) return res.status(404).json({ error: 'Session not found.' });
    if (String(session.userId) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    
    if (session.status === 'ACTIVE') {
       return res.status(400).json({ error: 'This number is currently active.' });
    }

    // 1. The 48-Hour Rule
    const hoursSinceCreation = (Date.now() - session.createdAt) / (1000 * 60 * 60);
    if (hoursSinceCreation > 48) {
      return res.status(400).json({ error: 'This number is too old to reactivate. Please rent a new one.' });
    }

    // 2. DYNAMIC CHARGE: Use the exact amount they paid for the original session
    const reactivationFee = session.costCents; 
    
    const userRes = await db.query('SELECT balance_cents FROM public.users WHERE id = $1', [req.user.id]);
    if (userRes.rows[0].balance_cents < reactivationFee) {
       return res.status(400).json({ error: `Insufficient balance. You need ₦${(reactivationFee/100).toLocaleString()} to reactivate.` });
    }

    // 3. Deduct the fee
    await db.query('UPDATE public.users SET balance_cents = balance_cents - $1 WHERE id = $2', [reactivationFee, req.user.id]);
    
    // 4. Tell SMSPool to reactivate
    try {
      await telecomService.getProvider('smspool').reactivateOrder(session.providerOrderId);
    } catch (smsPoolErr) {
      // Refund if SMSPool fails
      await db.query('UPDATE public.users SET balance_cents = balance_cents + $1 WHERE id = $2', [reactivationFee, req.user.id]);
      return res.status(502).json({ error: 'SMSPool could not reactivate this number. Your funds have been refunded.' });
    }

    // 5. Log the transaction
    await db.query(
      `INSERT INTO public.transactions (user_id, amount_cents, type, reference, status, notes)
       VALUES ($1, $2, 'CHARGE', 'resend_' || $3, 'COMPLETED', 'Number Reactivation Fee')`,
      [req.user.id, -reactivationFee, session.id]
    );

    // 6. Make the session ACTIVE for 15 more minutes
    const newExpiresAt = Date.now() + 15 * 60 * 1000;
    await db.query(
      `UPDATE public.sessions SET status = 'ACTIVE', expires_at = to_timestamp($1 / 1000.0) WHERE id = $2`,
      [newExpiresAt, session.id]
    );

    return res.status(200).json({ 
      success: true, 
      message: 'Number reactivated! Check the session page for your new OTP.',
      phoneNumber: session.phoneNumber
    });

  } catch (error) {
    console.error('[RESEND ROUTE ERROR]:', error.message);
    return res.status(500).json({ error: 'Failed to reactivate number.' });
  }
});


// ==========================================
// POST /api/v1/sessions/:phoneNumber/rate
// ==========================================
router.post('/:phoneNumber/rate', authenticateToken, async (req, res) => {
  const { rating } = req.body;
  const userId = req.user.id;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
  }

  try {
    const session = await sessionStore.getSessionByPhone(req.params.phoneNumber);
    if (!session) return res.status(404).json({ error: 'Session not found.' });
    if (String(session.userId) !== String(userId)) return res.status(403).json({ error: 'Forbidden.' });

    // Check if they already rated this session
    const existing = await db.query('SELECT id FROM public.reviews WHERE session_id = $1', [session.id]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'You have already rated this session.' });
    }

    await db.query(
      'INSERT INTO public.reviews (user_id, session_id, rating) VALUES ($1, $2, $3)',
      [userId, session.id, rating]
    );

    return res.status(200).json({ success: true, message: 'Thank you for your feedback!' });
  } catch (err) {
    console.error('[RATING ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to submit rating.' });
  }
});

// POST /api/v1/sessions/:phoneNumber/rate
router.post('/:phoneNumber/rate', authenticateToken, async (req, res) => {
  const { rating } = req.body;
  const userId = req.user.id;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
  }

  try {
    const session = await sessionStore.getSessionByPhone(req.params.phoneNumber);
    if (!session) return res.status(404).json({ error: 'Session not found.' });
    if (String(session.userId) !== String(userId)) return res.status(403).json({ error: 'Forbidden.' });

    // Check if they already rated this session
    const existing = await db.query('SELECT id FROM public.reviews WHERE session_id = $1', [session.id]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'You have already rated this session.' });
    }

    await db.query(
      'INSERT INTO public.reviews (user_id, session_id, rating) VALUES ($1, $2, $3)',
      [userId, session.id, rating]
    );

    return res.status(200).json({ success: true, message: 'Thank you for your feedback!' });
  } catch (err) {
    console.error('[RATING ERROR]:', err.message);
    return res.status(500).json({ error: 'Failed to submit rating.' });
  }
});

module.exports = router;
