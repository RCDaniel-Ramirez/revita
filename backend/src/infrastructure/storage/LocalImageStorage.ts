import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

export interface IImageStorage {
  save(buffer: Buffer, ext: 'jpg' | 'png'): Promise<string>;
  remove(url: string): Promise<void>;
}

/**
 * Adaptador de almacenamiento local de fotografías (RNF14).
 *
 * ESTADO: esqueleto. La validación y re-codificación con sharp está hoy
 * inline en `upload.middleware.ts`; este adaptador existe para extraerla.
 *
 * TODO: mover la lógica de sharp (rotate + resize + strip EXIF) a `save()`
 * y dejar el middleware solo con multer + llamada al puerto.
 * TODO: para producción, sustituir por un adaptador S3/Object Storage.
 */
export class LocalImageStorage implements IImageStorage {
  constructor(
    private readonly baseDir: string = path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? 'uploads'),
  ) {}

  async save(buffer: Buffer, ext: 'jpg' | 'png'): Promise<string> {
    await fs.mkdir(this.baseDir, { recursive: true });
    const filename = `${crypto.randomUUID()}.${ext}`;
    // TODO: re-codificar con sharp antes de escribir para eliminar metadatos.
    await fs.writeFile(path.join(this.baseDir, filename), buffer);
    return `/uploads/${filename}`;
  }

  async remove(url: string): Promise<void> {
    // TODO: validar que la URL pertenezca a este almacenamiento (anti path traversal).
    const filename = path.basename(url);
    await fs.rm(path.join(this.baseDir, filename), { force: true });
  }
}
