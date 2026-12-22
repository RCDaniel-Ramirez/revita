import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { IImageStorage } from '../../application/ports/IImageStorage';
import { DomainError } from '../../domain/errors/DomainError';

const FIRMA_JPEG = Buffer.from([0xff, 0xd8, 0xff]);
const FIRMA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PATRON_URL_PROPIA =
  /^\/uploads\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png))$/i;

type TipoImagen = { ext: 'jpg' | 'png' };

/**
 * Detección por firma binaria (magic bytes), sin confiar en la extensión ni en
 * el Content-Type que envía el cliente.
 */
const detectarTipoImagen = (buffer: Buffer): TipoImagen | null => {
  if (buffer.length >= FIRMA_JPEG.length && buffer.subarray(0, 3).equals(FIRMA_JPEG)) {
    return { ext: 'jpg' };
  }
  if (buffer.length >= FIRMA_PNG.length && buffer.subarray(0, 8).equals(FIRMA_PNG)) {
    return { ext: 'png' };
  }
  return null;
};

/**
 * Adaptador local de fotografías (RNF14).
 *
 *  - Escribe en `UPLOAD_DIR` con un nombre UUID: evita path traversal y colisiones.
 *  - Re-codifica con sharp (rotate + resize + sin EXIF) para eliminar metadatos
 *    y payloads embebidos.
 *  - Si sharp falla, borra el archivo parcial y responde 400, no 500.
 *  - `eliminar` solo acepta URLs generadas por este adaptador.
 */
export class LocalImageStorage implements IImageStorage {
  constructor(
    private readonly baseDir: string = path.resolve(
      process.cwd(),
      process.env.UPLOAD_DIR ?? 'uploads',
    ),
  ) {}

  async guardar(buffer: Buffer): Promise<string> {
    const tipo = detectarTipoImagen(buffer);
    if (!tipo) {
      throw new DomainError(
        'Formato no permitido. Solo se aceptan imágenes JPG o PNG.',
        400,
      );
    }

    await fs.mkdir(this.baseDir, { recursive: true });
    const nombreArchivo = `${crypto.randomUUID()}.${tipo.ext}`;
    const rutaCompleta = path.join(this.baseDir, nombreArchivo);

    try {
      // Límite de píxeles de entrada: evita bombas de descompresión (PNG muy
      // pequeño comprimido que expandiría a dimensiones enormes en memoria).
      const pipeline = sharp(buffer, {
        limitInputPixels: 25_000_000,
        failOn: 'error',
      })
        .rotate()
        .resize({ width: 1600, withoutEnlargement: true });

      if (tipo.ext === 'png') {
        await pipeline.png({ compressionLevel: 8 }).toFile(rutaCompleta);
      } else {
        await pipeline.jpeg({ quality: 82 }).toFile(rutaCompleta);
      }
    } catch {
      await fs.rm(rutaCompleta, { force: true });
      throw new DomainError('La imagen no es válida o está dañada.', 400);
    }

    return `/uploads/${nombreArchivo}`;
  }

  async eliminar(url: string): Promise<void> {
    const coincidencia = PATRON_URL_PROPIA.exec(url);
    const nombreArchivo = coincidencia?.[1];
    if (!nombreArchivo) return;

    await fs.rm(path.join(this.baseDir, nombreArchivo), { force: true });
  }
}
