-- InfraControl 360 · Cobro de suscripciones con Stripe.
-- NO se aplica sola: correrla en la base (Neon) después de 2026-12-13_precios_por_paquete.sql y antes de publicar.
-- Es segura de repetir y no cambia datos existentes.

BEGIN;

ALTER TABLE empresas ADD COLUMN IF NOT EXISTS stripe_customer_id     text;
ALTER TABLE empresas ADD COLUMN IF NOT EXISTS stripe_subscription_id text;
ALTER TABLE empresas ADD COLUMN IF NOT EXISTS suscripcion_estado     text;   -- estado que reporta Stripe: active, trialing, past_due, canceled, unpaid...
ALTER TABLE empresas ADD COLUMN IF NOT EXISTS suscripcion_intervalo  text;   -- mensual | anual
ALTER TABLE empresas ADD COLUMN IF NOT EXISTS suscripcion_vence      timestamptz;
ALTER TABLE empresas ADD COLUMN IF NOT EXISTS suscripcion_cancela_al_vencer boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS empresas_stripe_customer_uq ON empresas (stripe_customer_id) WHERE stripe_customer_id IS NOT NULL;

-- Eventos de Stripe ya procesados (evita procesar dos veces el mismo aviso).
CREATE TABLE IF NOT EXISTS stripe_eventos (
  id          text PRIMARY KEY,
  tipo        text NOT NULL,
  recibido_en timestamptz NOT NULL DEFAULT now()
);

COMMIT;
