-- =============================================================================
-- Reciclaje por Barrio - DDL base (PostgreSQL 16)
-- Ejecutar como: psql "$DATABASE_URL" -f 01_schema.sql
-- Nota: gen_random_uuid() es nativo desde PostgreSQL 13; no requiere pgcrypto.
-- =============================================================================

BEGIN;

-- Tipos enumerados para integridad de dominio
CREATE TYPE rol_usuario AS ENUM ('CIUDADANO', 'GESTOR', 'ADMIN');
CREATE TYPE estado_reporte AS ENUM ('PENDIENTE', 'RECOGIDO', 'CANCELADO');
CREATE TYPE tipo_movimiento AS ENUM ('GANADO', 'CANJEADO');

-- 1. Catálogos
CREATE TABLE barrios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE materiales (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE,
    puntos_por_kilo INT NOT NULL CHECK (puntos_por_kilo > 0),
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE recompensas (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL UNIQUE,
    descripcion TEXT,
    costo_puntos INT NOT NULL CHECK (costo_puntos > 0),
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

-- 2. Usuarios y Seguridad (RF01-RF07, RNF01, RNF12)
CREATE TABLE usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(120) NOT NULL,
    correo VARCHAR(150) NOT NULL UNIQUE,
    telefono VARCHAR(25) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol rol_usuario NOT NULL DEFAULT 'CIUDADANO',
    barrio_id INT REFERENCES barrios(id),
    ciudad VARCHAR(120),
    direccion VARCHAR(200),
    saldo_puntos INT NOT NULL DEFAULT 0 CHECK (saldo_puntos >= 0),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    acepta_datos BOOLEAN NOT NULL CHECK (acepta_datos = TRUE),
    fecha_aceptacion_datos TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_registro TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expira_en TIMESTAMPTZ NOT NULL,
    revocado BOOLEAN NOT NULL DEFAULT FALSE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Operación: Reportes y Recolecciones (RF08-RF14, RNF10)
CREATE TABLE reportes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ciudadano_id UUID NOT NULL REFERENCES usuarios(id),
    material_id INT NOT NULL REFERENCES materiales(id),
    barrio_id INT NOT NULL REFERENCES barrios(id),
    descripcion VARCHAR(500),
    direccion VARCHAR(200),
    foto_url VARCHAR(255),
    latitud DECIMAL(9, 6),
    longitud DECIMAL(9, 6),
    estado estado_reporte NOT NULL DEFAULT 'PENDIENTE',
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- H-08: defensa en profundidad; latitud y longitud van juntas o ninguna.
    CONSTRAINT chk_reportes_coordenadas CHECK ((latitud IS NULL) = (longitud IS NULL))
);

CREATE TABLE recolecciones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporte_id UUID NOT NULL UNIQUE REFERENCES reportes(id), -- Evita doble recolección (RNF10)
    gestor_id UUID NOT NULL REFERENCES usuarios(id),
    peso_kg DECIMAL(8, 2) NOT NULL CHECK (peso_kg > 0),
    puntos_generados INT NOT NULL CHECK (puntos_generados >= 0),
    fecha_recoleccion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Ledger de Puntos (RF15-RF16)
CREATE TABLE movimientos_puntos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ciudadano_id UUID NOT NULL REFERENCES usuarios(id),
    tipo tipo_movimiento NOT NULL,
    puntos INT NOT NULL CHECK (puntos > 0),
    recoleccion_id UUID UNIQUE REFERENCES recolecciones(id),
    recompensa_id INT REFERENCES recompensas(id),
    fecha TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_origen_movimiento CHECK (
        (tipo = 'GANADO' AND recoleccion_id IS NOT NULL AND recompensa_id IS NULL) OR
        (tipo = 'CANJEADO' AND recompensa_id IS NOT NULL AND recoleccion_id IS NULL)
    )
);

-- 5. Índices de rendimiento (RNF03)
CREATE INDEX idx_reportes_estado_barrio ON reportes(estado, barrio_id);
CREATE INDEX idx_reportes_ciudadano ON reportes(ciudadano_id);
CREATE INDEX idx_movimientos_ciudadano ON movimientos_puntos(ciudadano_id, fecha DESC);
CREATE INDEX idx_recolecciones_gestor ON recolecciones(gestor_id);
-- Revocación de sesiones por usuario (H-05) y limpieza de tokens.
CREATE INDEX idx_refresh_tokens_usuario ON refresh_tokens(usuario_id);

-- Unicidad sin distinguir mayúsculas/minúsculas (defensa en profundidad).
-- La aplicación ya normaliza correos a minúsculas, pero la BD debe impedir
-- duplicados como "Ana@x.com" y "ana@x.com" aunque otro cliente lo intente.
CREATE UNIQUE INDEX idx_usuarios_correo_lower ON usuarios (LOWER(correo));
CREATE UNIQUE INDEX idx_barrios_nombre_lower ON barrios (LOWER(nombre));
CREATE UNIQUE INDEX idx_materiales_nombre_lower ON materiales (LOWER(nombre));
CREATE UNIQUE INDEX idx_recompensas_nombre_lower ON recompensas (LOWER(nombre));

-- 6. Vista para el Tablero Público (RF18, RNF03)
CREATE OR REPLACE VIEW v_tablero_publico AS
SELECT
    b.id AS barrio_id,
    b.nombre AS barrio,
    m.id AS material_id,
    m.nombre AS material,
    COUNT(rec.id) AS total_recolecciones,
    COALESCE(SUM(rec.peso_kg), 0) AS total_kilos
FROM recolecciones rec
JOIN reportes rep ON rec.reporte_id = rep.id
JOIN barrios b ON rep.barrio_id = b.id
JOIN materiales m ON rep.material_id = m.id
GROUP BY b.id, b.nombre, m.id, m.nombre;

COMMIT;
