import multer from 'multer';
import { Request, Response, NextFunction } from 'express';
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs/promises';

const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png']);
const UPLOAD_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? 'uploads');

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

  const detected = await fileTypeFromBuffer(req.file.buffer);
  if (!detected || !ALLOWED_MIMES.has(detected.mime)) {
    return res.status(400).json({ error: 'Formato no permitido. Solo se aceptan imágenes JPG o PNG.' });
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const ext = detected.ext === 'png' ? 'png' : 'jpg';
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
