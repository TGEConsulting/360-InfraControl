-- InfraControl 360 · Prueba gratis con alta propia (correo verificado y teléfono).
-- NO se aplica sola: correrla en la base (Neon) después de las migraciones del 13 dic y antes de publicar.
-- Es segura de repetir y no cambia datos existentes: las empresas actuales quedan sin fecha de fin de prueba (sin límite).

BEGIN;

-- Fin de la prueba de cada empresa. NULL = la empresa no está en prueba (la dio de alta el superadmin o ya pagó).
ALTER TABLE empresas ADD COLUMN IF NOT EXISTS prueba_vence timestamptz;

-- Ajustes de la prueba gratis que edita el superadmin. Una sola fila.
CREATE TABLE IF NOT EXISTS config_prueba (
  id              boolean     PRIMARY KEY DEFAULT true CHECK (id),
  dias            integer     NOT NULL DEFAULT 14 CHECK (dias BETWEEN 1 AND 365),
  plan_id         text        NOT NULL DEFAULT 'empresarial' REFERENCES planes(id),
  alta_abierta    boolean     NOT NULL DEFAULT true,
  actualizado_en  timestamptz NOT NULL DEFAULT now(),
  actualizado_por uuid        REFERENCES usuarios(id) ON DELETE SET NULL
);
-- La prueba arranca con el paquete Empresarial (todas las secciones); si no existe, con el paquete más completo.
INSERT INTO config_prueba (id, plan_id)
  SELECT true, COALESCE((SELECT id FROM planes WHERE id = 'empresarial'), (SELECT id FROM planes ORDER BY orden DESC LIMIT 1))
  ON CONFLICT (id) DO NOTHING;

-- Registro de cada alta de prueba, verificada o no. Lo consulta el superadmin.
CREATE TABLE IF NOT EXISTS altas_prueba (
  id                   uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_nombre       text        NOT NULL CHECK (char_length(empresa_nombre) BETWEEN 2 AND 120),
  nombre               text        NOT NULL CHECK (char_length(nombre) BETWEEN 2 AND 120),
  email                text        NOT NULL CHECK (email = lower(email)),
  telefono             text        NOT NULL CHECK (telefono ~ '^\+[0-9]{10,15}$'),
  pass_hash            text,                      -- solo mientras el correo no se verifica; se borra al crear la cuenta
  codigo_hash          text,                      -- código de 6 dígitos enviado por correo (solo su hash)
  codigo_expira        timestamptz,
  codigo_enviado_en    timestamptz,
  codigos_enviados     integer     NOT NULL DEFAULT 0,
  intentos             integer     NOT NULL DEFAULT 0,
  correo_verificado_en timestamptz,
  empresa_id           uuid        REFERENCES empresas(id) ON DELETE SET NULL,
  usuario_id           uuid        REFERENCES usuarios(id) ON DELETE SET NULL,
  prueba_dias          integer,
  prueba_vence         timestamptz,
  convertida_en        timestamptz,               -- primera vez que la empresa tuvo una suscripción de pago activa
  ip                   text,
  created_at           timestamptz NOT NULL DEFAULT now(),
  CHECK (correo_verificado_en IS NULL OR (pass_hash IS NULL AND codigo_hash IS NULL))
);
-- Un solo registro pendiente por correo: si la persona vuelve a llenar el formulario, se reemplaza el pendiente.
CREATE UNIQUE INDEX IF NOT EXISTS altas_prueba_pendiente_uq ON altas_prueba (email) WHERE correo_verificado_en IS NULL;
CREATE INDEX IF NOT EXISTS altas_prueba_created_idx ON altas_prueba (created_at DESC);
CREATE INDEX IF NOT EXISTS altas_prueba_empresa_idx ON altas_prueba (empresa_id) WHERE empresa_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS altas_prueba_ip_idx ON altas_prueba (ip, created_at) WHERE ip IS NOT NULL;

COMMIT;
