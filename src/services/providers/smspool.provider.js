// src/services/providers/smspool.provider.js
const ProviderInterface = require('./provider.interface');

const API_KEY = process.env.SMSPOOL_API_KEY;
const BASE_URL = process.env.SMSPOOL_BASE_URL || 'https://api.smspool.net';

// Our internal service names mapped to SMSPool's numeric service IDs
const SERVICE_MAP = {
  // Existing
  whatsapp: 1012,
  telegram: 907,
  instagram: 457,
  tiktok: 924,
  signal: 829,
  facebook: 329,
  snapchat: 846,
  linkedin: 523,
  google: 395,
  googlevoice: 396,
  "1688": 1,

  // NEW ADDITIONS
  tinder: 926,
  paypal: 711,
  twitter: 948,
  bumble: 142,
  grindr: 403,      
  nextdoor: 634,
  "id.me": 439,
  pubgmobile: 749,
  spotify: 861,     
  youtube: 1227,    
  onlyfans: 1296,
  kimiai: 1518,
  capitalone: 1525,
  vercel: 1553, 
  reddit: 1554, 
  textfree: 1873,
  ebay: 305,
  doordash: 280,    
  distrokid: 275,
  bump: 143,
  bet9ja: 77,       
  apple: 48,
  amazon: 39,
};

class SMSPoolProvider extends ProviderInterface {
  constructor() {
    super();
    this.apiKey = API_KEY;
    this.baseUrl = BASE_URL;
  }

  /**
   * Helper: POST form-encoded request to SMSPool
   */
  async _post(path, params = {}) {
    const body = new URLSearchParams({
      key: this.apiKey, // <-- The key is added here automatically
      ...params,
    });

    const response = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    if (!response.ok) {
      throw new Error(`SMSPool HTTP ${response.status}: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Buy a number for OTP.
   */
  async buyNumber(countryId, serviceId) {
    const service = SERVICE_MAP[serviceId?.toLowerCase()];

    if (!service) {
      throw new Error(`Unsupported service for SMSPool: ${serviceId}`);
    }

    const result = await this._post('/purchase/sms', {
      country: countryId, 
      service,
    });

    if (!result.success || !result.order_id) {
      const msg = result.errors?.[0]?.message || result.message || 'Unknown error';
      throw new Error(`SMSPool purchase failed: ${msg}`);
    }

    return {
      orderId: String(result.order_id),
      phoneNumber: result.number,
      costCents: Math.round(parseFloat(result.cost) * 100), 
      expiresAt: Date.now() + 15 * 60 * 1000,
    };
  }

  /**
   * Poll for SMS on a given order.
   */
  async pollForOtp(providerOrderId) {
    const result = await this._post('/sms/check', {
      orderid: providerOrderId,
    });

    if (result.status === 3 && result.sms) {
      return {
        code: result.code || this._extractCode(result.sms),
        sender: result.sender || 'unknown',
        rawText: result.sms,
        receivedAt: new Date().toISOString(),
      };
    }

    if (result.status === 6) {
      return { expired: true };
    }

    return null; 
  }

  /**
   * Cancel an order (auto-refund).
   */
  async cancelOrder(providerOrderId) {
    const result = await this._post('/sms/cancel', {
      orderid: providerOrderId,
    });

    return result.success === true;
  }

  /**
   * Fallback: extract 4-8 digit code from raw SMS text
   */
  _extractCode(text) {
    if (!text) return null;
    const match = text.match(/\b\d{4,8}\b/);
    return match ? match[0] : null;
  }
  
  // --- LONG TERM RENTALS ---
  
      async buyRental(countryId, days) {
    const result = await this._post('/purchase/rental', {
      id: countryId,
      days: days,
    });

    if (!result.success || !result.order_code) {
      throw new Error(result.message || 'Failed to purchase rental.');
    }

    return {
      orderCode: result.order_code,
      phoneNumber: result.number,
    };
  }

    async pollRentalMessages(orderCode) {
    const result = await this._post('/rental/retrieve_messages', {
      order_id: orderCode,
    });

    if (Array.isArray(result) && result.length > 0) {
      const latest = result[result.length - 1];
      return {
        sender: latest.sender || 'Unknown',
        code: latest.sms || 'No code found',
        fullText: latest.full_sms || latest.sms,
        receivedAt: latest.date || new Date().toISOString(),
      };
    }
    return null;
  }

  // ==========================================
  // TWILIO-STYLE METHODS (not supported — throw)
  // ==========================================
  async createSubaccount() {
    throw new Error('SMSPool does not support subaccounts. Use buyNumber() instead.');
  }
  async provisionPhoneNumber() {
    throw new Error('SMSPool uses buyNumber(), not provisionPhoneNumber().');
  }
  async releasePhoneNumber() {
    throw new Error('SMSPool uses cancelOrder(), not releasePhoneNumber().');
  }
}

module.exports = new SMSPoolProvider();