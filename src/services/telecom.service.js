// src/services/telecom.service.js
const smspoolProvider = require('./providers/smspool.provider');
const db = require('../config/db');

// ==========================================
// PROVIDER REGISTRY
// ==========================================
const providers = {
  smspool: smspoolProvider,
};

const DEFAULT_PROVIDER = 'smspool';

function getProvider(name) {
  const provider = providers[name];
  if (!provider) {
    throw new Error(`Unknown provider: ${name}`);
  }
  return provider;
}

// --- Polling-style (SMSPool) ---
async function buyNumber(countryCode, serviceId, providerName = DEFAULT_PROVIDER) {
  const { rows } = await db.query(
    'SELECT smspool_id FROM public.countries WHERE code = $1',
    [countryCode.toUpperCase()]
  );

  if (rows.length === 0 || !rows[0].smspool_id) {
    throw new Error(`Country ${countryCode} is missing an SMSPool ID in the database.`);
  }

  const smspoolCountryId = rows[0].smspool_id;

  return getProvider(providerName).buyNumber(smspoolCountryId, serviceId);
}

async function pollForOtp(providerOrderId, providerName = DEFAULT_PROVIDER) {
  return getProvider(providerName).pollForOtp(providerOrderId);
}

async function cancelOrder(providerOrderId, providerName = DEFAULT_PROVIDER) {
  return getProvider(providerName).cancelOrder(providerOrderId);
}

// --- LONG TERM RENTALS ---
async function buyRental(countryId, days, serviceId = 'whatsapp', providerName = DEFAULT_PROVIDER) {
  return getProvider(providerName).buyRental(countryId, days, serviceId);
}

async function pollRentalMessages(orderCode, providerName = DEFAULT_PROVIDER) {
  return getProvider(providerName).pollRentalMessages(orderCode);
}

module.exports = {
  buyNumber,
  pollForOtp,
  cancelOrder,
  buyRental,
  pollRentalMessages,
  getProvider,
  DEFAULT_PROVIDER,
};