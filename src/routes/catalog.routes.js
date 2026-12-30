const express = require('express');
const router = express.Router();
const catalogService = require('../services/catalog.service');
const pricing = require('../services/pricing.service');
const authenticateToken = require('../middleware/auth.middleware');

router.get('/', authenticateToken, async (req, res) => {
  const { service } = req.query;
  if (!service) return res.status(400).json({ error: 'Query parameter "service" is required.' });

  try {
    const currency = await pricing.getUserCurrency(req.user.id);
    const items = await catalogService.getCatalogByService(service, currency);
    return res.status(200).json({
      service: service.toLowerCase(),
      currency,
      catalog: items,
    });
  } catch (error) {
    console.error('[CATALOG ERROR]:', error.message);
    return res.status(500).json({ error: 'Failed to fetch catalog.' });
  }
});

module.exports = router;