#!/usr/bin/env bash
# =============================================================================
# Respaldo y restauración de la base de datos (RNF09)
# Uso:
#   DATABASE_URL="postgresql://user:pass@host:5432/reciclaje" ./backup.sh
#   DATABASE_URL="..." ./backup.sh restore ./backups/reciclaje-AAAAMMDD-HHMMSS.dump
# =============================================================================
set -euo pipefail

# Los respaldos contienen datos personales y hashes: solo el propietario puede
# leerlos o listarlos (equivalente a chmod 600 en archivos y 700 en carpetas).
umask 077

: "${DATABASE_URL:?Debes definir DATABASE_URL (cadena de conexión PostgreSQL)}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
mkdir -p "$BACKUP_DIR"

if [[ "${1:-backup}" == "restore" ]]; then
  FILE="${2:?Uso: ./backup.sh restore <archivo.dump>}"
  pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" "$FILE"
  echo "Restauración completada desde $FILE"
  exit 0
fi

STAMP="$(date +%Y%m%d-%H%M%S)"
FILE="$BACKUP_DIR/reciclaje-$STAMP.dump"
pg_dump "$DATABASE_URL" --format=custom --no-owner --file="$FILE"
echo "Respaldo creado: $FILE"
