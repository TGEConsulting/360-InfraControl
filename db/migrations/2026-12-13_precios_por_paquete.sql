-- InfraControl 360 · Precios por paquete editables por el superadmin.
-- NO se aplica sola: correrla una vez en la base (Neon) ANTES de publicar esta versión.
-- Es segura de repetir (IF NOT EXISTS) y no cambia datos existentes: los tres paquetes quedan con precio vacío = "Precio por definir".

BEGIN;

ALTER TABLE planes ADD COLUMN IF NOT EXISTS precio_mensual numeric(12,2);
ALTER TABLE planes ADD COLUMN IF NOT EXISTS precio_anual   numeric(12,2);
ALTER TABLE planes ADD COLUMN IF NOT EXISTS nota           text        NOT NULL DEFAULT '';
ALTER TABLE planes ADD COLUMN IF NOT EXISTS actualizado_en  timestamptz NOT NULL DEFAULT now();
ALTER TABLE planes ADD COLUMN IF NOT EXISTS actualizado_por uuid REFERENCES usuarios(id) ON DELETE SET NULL;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planes_precios_validos') THEN
    ALTER TABLE planes ADD CONSTRAINT planes_precios_validos CHECK (
      (precio_mensual IS NULL OR precio_mensual BETWEEN 0 AND 10000000) AND
      (precio_anual   IS NULL OR precio_anual   BETWEEN 0 AND 10000000));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planes_con_secciones') THEN
    ALTER TABLE planes ADD CONSTRAINT planes_con_secciones CHECK (cardinality(secciones) > 0);
  END IF;
END $$;

COMMIT;
