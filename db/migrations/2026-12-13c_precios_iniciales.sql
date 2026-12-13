-- InfraControl 360 · Precios iniciales aprobados por Edgar el 13 dic 2026 (MXN, más IVA).
-- Correrla después de 2026-12-13_precios_por_paquete.sql. Solo llena los precios que sigan vacíos,
-- así que no pisa lo que el superadmin ya haya editado y es segura de repetir.

BEGIN;

UPDATE planes p SET
  precio_mensual = COALESCE(p.precio_mensual, v.mensual),
  precio_anual   = COALESCE(p.precio_anual, v.anual),
  actualizado_en = now()
FROM (VALUES
  ('basico',      1490.00,  14900.00),
  ('profesional', 2790.00,  27900.00),
  ('empresarial', 4990.00,  49900.00)
) AS v(id, mensual, anual)
WHERE p.id = v.id AND (p.precio_mensual IS NULL OR p.precio_anual IS NULL);

COMMIT;
