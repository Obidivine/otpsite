const db = require('../config/db');
const pricing = require('./pricing.service');

class CatalogService {
  async getCatalogByService(serviceId, currency = 'NGN') {
    const query = `
      SELECT
        c.code AS country_code,
        c.name AS country_name,
        c.flag_emoji,
        c.smspool_id,
        p.price_cents,
        p.prices,
        p.stock_count,
        p.success_rate,
        p.is_available,
        COALESCE(p.priority, 0) AS priority
      FROM public.pricing p
      JOIN public.countries c ON p.country_code = c.code
      WHERE p.service_id = $1
        AND c.is_active = TRUE
        AND p.is_available = TRUE
        AND p.stock_count > 0
      ORDER BY COALESCE(p.priority, 0) DESC, p.price_cents ASC;
    `;
    const { rows } = await db.query(query, [serviceId.toLowerCase()]);

    const cur = String(currency || 'NGN').toUpperCase();
    const out = [];
    for (const row of rows) {
      const resolved = await pricing.getPrice(
        { price_cents: row.price_cents, prices: row.prices },
        cur
      );
      out.push({
        country_code: row.country_code,
        country_name: row.country_name,
        flag_emoji: row.flag_emoji,
        smspool_id: row.smspool_id,
        price_cents: resolved.amountCents,
        prices: {
          NGN: parseInt(row.price_cents, 10),
          ...(row.prices || {}),
        },
        currency: cur,
        stock_count: row.stock_count,
        success_rate: parseFloat(row.success_rate),
        is_available: row.is_available,
      });
    }
    return out;
  }

  async getPriceForService(countryCode, serviceId, currency = 'NGN') {
    const query = `
      SELECT price_cents, prices, is_available, stock_count
      FROM public.pricing
      WHERE country_code = $1 AND service_id = $2;
    `;
    const { rows } = await db.query(query, [
      countryCode.toUpperCase(),
      serviceId.toLowerCase()
    ]);

    if (rows.length === 0 || !rows[0].is_available || rows[0].stock_count <= 0) {
      return null;
    }

    const resolved = await pricing.getPrice(
      { price_cents: rows[0].price_cents, prices: rows[0].prices },
      currency
    );
    return resolved.amountCents;
  }
}

module.exports = new CatalogService();