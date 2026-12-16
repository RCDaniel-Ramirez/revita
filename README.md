# Reciclaje por Barrio

Sistema multiplataforma que conecta a los ciudadanos con los gestores de recolección de material reciclable. El ciudadano reporta material desde su celular; el gestor lo recoge y pesa desde la aplicación de escritorio; el sistema acredita puntos canjeables por recompensas y publica el tablero de kilos por barrio en la web.

Proyecto de la asignatura **Arquitectura de Software (ACA)**.

## Contenido del repositorio

| Carpeta | Contenido | Artefacto |
|---|---|---|
| `backend/` | API REST (Node.js 20 + TypeScript + Express + Prisma) | Servidor `dist/` |
| `web/` | Sitio web (React + Vite + Tailwind) | Bundle estático |
| `desktop/` | App de escritorio (Electron + React + Leaflet) | `.exe` |
| `mobile/` | App móvil (React Native / Expo) | `.apk` |
| `database/` | DDL, datos iniciales y respaldo | `.sql`, `backup.sh` |
| `docs/` | Requisitos, stack, estructura y diagramas | Documentación |

## Arquitectura (resumen)

- **Modelo:** C4 (Contexto, Contenedores, Componentes, Código) + vista de despliegue.
- **Macro:** cliente-servidor desacoplado con API REST stateless (JWT).
- **Backend:** monolito modular con Clean Architecture (dominio → aplicación → infraestructura → presentación). La regla de dependencia apunta siempre hacia el dominio.
- **Persistencia:** PostgreSQL 16, con `UNIQUE(reporte_id)` en recolecciones y bloqueo `FOR UPDATE` para evitar doble recolección.

Detalle completo en `docs/00-Requisitos.txt`, `docs/01-Stack-Tecnologico.txt` y `docs/02-inicio-desarrollo.txt`.

## Requisitos previos

- Node.js 20 LTS
- Docker Desktop (recomendado) **o** PostgreSQL 16 local
- (Opcional) Android Studio / EAS para compilar el APK

## Puesta en marcha

### 1. Base de datos (Docker)

```bash
docker compose up -d          # PostgreSQL 16 + esquema + seed la primera vez
docker compose logs -f postgres
```

El contenedor monta `database/` en `/docker-entrypoint-initdb.d`, así que en el primer arranque ejecuta `01_schema.sql` y `02_seed.sql` automáticamente. Para reinicializar desde cero: `docker compose down -v && docker compose up -d`.

### 2. Backend

```bash
cd backend
cp .env.example .env        # ajustar DATABASE_URL y generar secretos JWT
npm install
npm run prisma:generate
npm run dev
```

No se usa `prisma migrate`: el esquema se define en `database/01_schema.sql` (ver abajo).
API disponible en `http://localhost:3000/api/v1` (comprobar con `GET /health`).

## Esquema: fuente de verdad

`database/01_schema.sql` es la fuente de verdad (es requisito de entrega e incluye la vista `v_tablero_publico`, que Prisma no modela). `backend/prisma/schema.prisma` describe las mismas tablas para el cliente tipado y mapea los nombres físicos con `@@map` / `@map` (por ejemplo, el enum `rol_usuario`).

Regla al cambiar el modelo: editar **primero** el SQL, aplicar el cambio, y actualizar `schema.prisma` + `npm run prisma:generate`.

Usuario administrador inicial de desarrollo: `admin@reciclaje.local` / `Admin123*` (cambiar antes de desplegar).

## Respaldo (RNF09)

```bash
DATABASE_URL="postgresql://..." bash database/backup.sh
DATABASE_URL="postgresql://..." bash database/backup.sh restore ./backups/archivo.dump
```

## Enlaces de entrega

- Repositorio: _(pendiente)_
- Video de sustentación (máx. 5 min): _(pendiente)_
