-- =============================================================================
-- Reciclaje por Barrio - Datos iniciales
-- Ejecutar como: psql "$DATABASE_URL" -f 02_seed.sql
-- Idempotente: se puede ejecutar varias veces sin duplicar catálogos.
-- =============================================================================

BEGIN;

-- pgcrypto permite generar el hash bcrypt del administrador inicial desde SQL.
-- bcryptjs (backend) verifica sin problema los hashes $2a$ generados aquí.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Barrios
INSERT INTO barrios (nombre) VALUES
    ('Centro'),
    ('La Esperanza'),
    ('El Prado'),
    ('Villa Nueva'),
    ('San José')
ON CONFLICT (nombre) DO NOTHING;

-- 2. Materiales y puntos por kilo (RF14, RF19)
INSERT INTO materiales (nombre, puntos_por_kilo) VALUES
    ('Plástico', 12),
    ('Cartón', 8),
    ('Vidrio', 5),
    ('Metal', 20),
    ('Papel', 6)
ON CONFLICT (nombre) DO NOTHING;

-- 3. Recompensas (RF17)
INSERT INTO recompensas (nombre, descripcion, costo_puntos) VALUES
    ('Bono de mercado', 'Bono de descuento en comercios aliados', 500),
    ('Recarga telefónica', 'Recarga de 10.000 COP', 300),
    ('Kit de reciclaje', 'Bolsas reutilizables y guantes', 200)
ON CONFLICT (nombre) DO NOTHING;

-- 4. Administrador inicial (RF05)
-- Credenciales de desarrollo: admin@reciclaje.local / Admin123*
-- CAMBIAR la contraseña antes de cualquier despliegue real.
INSERT INTO usuarios (
    nombre, correo, telefono, password_hash, rol, barrio_id, acepta_datos
) VALUES (
    'Administrador del sistema',
    'admin@reciclaje.local',
    '3000000000',
    crypt('Admin123*', gen_salt('bf', 12)),
    'ADMIN',
    (SELECT id FROM barrios WHERE nombre = 'Centro'),
    TRUE
)
ON CONFLICT (correo) DO NOTHING;

COMMIT;
