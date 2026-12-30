ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS wallet_currency VARCHAR(8) NOT NULL DEFAULT 'NGN';

ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS currency VARCHAR(8) NOT NULL DEFAULT 'NGN',
  ADD COLUMN IF NOT EXISTS amount_original_cents BIGINT,
  ADD COLUMN IF NOT EXISTS fx_rate_used NUMERIC(14,6);

ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS currency VARCHAR(8) NOT NULL DEFAULT 'NGN';

ALTER TABLE public.payment_intents
  ADD COLUMN IF NOT EXISTS provider VARCHAR(32) NOT NULL DEFAULT 'flutterwave',
  ADD COLUMN IF NOT EXISTS currency VARCHAR(8) NOT NULL DEFAULT 'NGN',
  ADD COLUMN IF NOT EXISTS amount_original_cents BIGINT,
  ADD COLUMN IF NOT EXISTS fx_rate_used NUMERIC(14,6),
  ADD COLUMN IF NOT EXISTS provider_ref VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_payment_intents_provider_ref
  ON public.payment_intents(provider, provider_ref);

CREATE TABLE IF NOT EXISTS public.fx_rates (
  currency VARCHAR(8) PRIMARY KEY,
  ngn_per_unit NUMERIC(14,6) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.fx_rates (currency, ngn_per_unit) VALUES
  ('USD', 1500), ('EUR', 1620), ('GBP', 1900)
ON CONFLICT (currency) DO NOTHING;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS prices JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.social_logs
  ADD COLUMN IF NOT EXISTS prices JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.boost_services
  ADD COLUMN IF NOT EXISTS prices JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.gift_products
  ADD COLUMN IF NOT EXISTS prices JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.pricing
  ADD COLUMN IF NOT EXISTS prices JSONB NOT NULL DEFAULT '{}'::jsonb;

UPDATE public.payment_intents
   SET provider = CASE
                    WHEN tx_ref LIKE 'paystack_%' THEN 'paystack'
                    WHEN tx_ref LIKE 'topup_%'    THEN 'flutterwave'
                    ELSE provider
                  END,
       amount_original_cents = COALESCE(amount_original_cents, amount_cents),
       fx_rate_used = COALESCE(fx_rate_used, 1)
 WHERE amount_original_cents IS NULL;

UPDATE public.transactions
   SET amount_original_cents = COALESCE(amount_original_cents, amount_cents),
       fx_rate_used = COALESCE(fx_rate_used, 1)
 WHERE amount_original_cents IS NULL;

UPDATE public.products
   SET prices = jsonb_build_object('NGN', price_cents)
 WHERE prices = '{}'::jsonb;

UPDATE public.social_logs
   SET prices = jsonb_build_object('NGN', price_cents)
 WHERE prices = '{}'::jsonb;

UPDATE public.boost_services
   SET prices = jsonb_build_object('NGN', rate_per_1000_cents)
 WHERE prices = '{}'::jsonb;

UPDATE public.gift_products
   SET prices = jsonb_build_object('NGN', price_cents)
 WHERE prices = '{}'::jsonb;

UPDATE public.pricing
   SET prices = jsonb_build_object('NGN', price_cents)
 WHERE prices = '{}'::jsonb;