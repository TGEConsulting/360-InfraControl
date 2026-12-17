-- InfraControl 360 · Esquema de la base tal como estaba el 13 dic 2026 (leído de Neon, solo tablas y restricciones).
-- Sirve para levantar una base de prueba. Las migraciones en db/migrations se aplican encima, en orden de fecha.
CREATE TABLE planes (
  id text PRIMARY KEY, nombre text NOT NULL, secciones text[] NOT NULL, orden integer NOT NULL);
CREATE TABLE empresas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nombre text NOT NULL, plan_id text NOT NULL REFERENCES planes(id),
  activa boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), secciones text[] NOT NULL DEFAULT '{}');
CREATE TABLE usuarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL, nombre text NOT NULL, pass_hash text NOT NULL,
  rol text NOT NULL CHECK (rol IN ('superadmin','admin','mantenimiento','inocuidad','lectura')),
  empresa_id uuid REFERENCES empresas(id) ON DELETE CASCADE, activo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), CHECK ((rol = 'superadmin') = (empresa_id IS NULL)));
CREATE TABLE invitaciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), token_hash text NOT NULL UNIQUE, email text,
  rol text NOT NULL CHECK (rol IN ('superadmin','admin','mantenimiento','inocuidad','lectura')),
  empresa_id uuid REFERENCES empresas(id) ON DELETE CASCADE, expira timestamptz NOT NULL, usada_en timestamptz,
  creada_por uuid REFERENCES usuarios(id) ON DELETE SET NULL, created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((rol = 'superadmin') = (empresa_id IS NULL)));
CREATE TABLE hallazgos (
  empresa_id uuid NOT NULL REFERENCES empresas(id) ON DELETE CASCADE, num integer NOT NULL, id text NOT NULL, folio text NOT NULL,
  fecha text NOT NULL DEFAULT '—', origen text, reportado_por text, area text, edificio text, categoria text, tipo text, norma text,
  ejecutor text, proveedor text, prio text NOT NULL DEFAULT 'Media' CHECK (prio IN ('Alta','Media','Baja')),
  estatus text NOT NULL DEFAULT 'Abierto' CHECK (estatus IN ('Abierto','En proceso','Pendiente verificación','Cerrado')),
  costo_est text DEFAULT 'No especificado', fecha_prog text DEFAULT '—', obs text, accion text, descr text NOT NULL,
  checklist jsonb NOT NULL DEFAULT '[]', comments jsonb NOT NULL DEFAULT '[]', validacion jsonb NOT NULL DEFAULT '{"estado": "—", "motivo": ""}',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (empresa_id, num), UNIQUE (empresa_id, id), UNIQUE (empresa_id, folio));
