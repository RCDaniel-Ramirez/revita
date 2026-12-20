/**
 * Puerto de almacenamiento de fotografías (RNF14).
 *
 * La capa de aplicación no conoce disco, sharp ni Multer: solo pide guardar un
 * buffer y recibe la URL pública. `eliminar` permite compensar el guardado si
 * el caso de uso rechaza el reporte después de escribir la imagen.
 */
export interface IImageStorage {
  /** Valida el contenido, lo re-codifica y devuelve la URL pública `/uploads/...`. */
  guardar(buffer: Buffer): Promise<string>;
  /** Elimina una imagen propia; ignora URLs que no pertenezcan al almacenamiento. */
  eliminar(url: string): Promise<void>;
}
