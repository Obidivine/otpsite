const paystack = require('./providers/paystack.provider');
const flutterwave = require('./providers/flutterwave.provider');
const nowpayments = require('./providers/nowpayments.provider');

const PROVIDERS = { paystack, flutterwave, nowpayments };

function getEnabledProviders() {
  return Object.values(PROVIDERS).filter((p) => p.enabled);
}

function getProvidersForCurrency(currency) {
  const cur = String(currency || 'NGN').toUpperCase();
  return getEnabledProviders()
    .filter((p) => p.supportedCurrencies.includes(cur))
    .map((p) => ({ name: p.name, supportedCurrencies: p.supportedCurrencies }));
}

function getProvider(name) {
  const p = PROVIDERS[String(name || '').toLowerCase()];
  if (!p) {
    const err = new Error(`Unknown provider: ${name}`);
    err.statusCode = 400;
    throw err;
  }
  if (!p.enabled) {
    const err = new Error(`Provider ${name} is disabled`);
    err.statusCode = 400;
    throw err;
  }
  return p;
}

module.exports = { PROVIDERS, getEnabledProviders, getProvidersForCurrency, getProvider };