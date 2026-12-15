import multer from 'multer';
import { Request, Response, NextFunction } from 'express';
import sharp from 'sharp';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs/promises';

const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const UPLOAD_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? 'uploads');

/**
 * Detección de tipo por firma binaria (magic bytes), sin depender de la extensión.
 * Se implementa aquí en lugar de usar `file-type` porque esa librería es ESM-only
 * y este backend compila a CommonJS; además solo necesitamos JPG y PNG (RNF14).
 */
const FIRMA_JPEG = Buffer.from([0xff, 0xd8, 0xff]);
const FIRMA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

type TipoImagen = { mime: 'image/jpeg' | 'image/png'; ext: 'jpg' | 'png' };

const detectarTipoImagen = (buffer: Buffer): TipoImagen | null => {
  if (buffer.length >= FIRMA_JPEG.length && buffer.subarray(0, 3).equals(FIRMA_JPEG)) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  if (buffer.length >= FIRMA_PNG.length && buffer.subarray(0, 8).equals(FIRMA_PNG)) {
    return { mime: 'image/png', ext: 'png' };
  }
  return null;
};

export const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE_BYTES, files: 1 },
}).single('foto');

/**
 * Valida y guarda la fotografía del reporte (RNF14):
 *  - Límite estricto de 5 MB (multer, en memoria: nunca escribe archivos sin validar).
 *  - Magic bytes: confirma que el archivo ES un JPG/PNG real, no solo la extensión.
 *  - Renombrado con UUID: evita path traversal y colisiones.
 *  - Re-codificación con sharp: elimina EXIF y posibles payloads embebidos.
 */
export const validateAndSaveImage = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.file) {
    return res.status(400).json({ error: 'La fotografía del material es obligatoria.' });
  }

  const detected = detectarTipoImagen(req.file.buffer);
  if (!detected) {
    return res.status(400).json({ error: 'Formato no permitido. Solo se aceptan imágenes JPG o PNG.' });
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const ext = detected.ext;
  const safeFilename = `${crypto.randomUUID()}.${ext}`;
  const fullPath = path.join(UPLOAD_DIR, safeFilename);

  // Re-codifica la imagen con sharp para eliminar metadatos EXIF y posibles payloads ocultos
  const pipeline = sharp(req.file.buffer).rotate().resize({ width: 1600, withoutEnlargement: true });
  if (ext === 'png') {
    await pipeline.png({ compressionLevel: 8 }).toFile(fullPath);
  } else {
    await pipeline.jpeg({ quality: 82 }).toFile(fullPath);
  }

  req.body.fotoUrl = `/uploads/${safeFilename}`;
  return next();
};
