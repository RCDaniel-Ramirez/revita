import multer from 'multer';

const MB = 1024 * 1024;
const configurado = Number(process.env.MAX_UPLOAD_MB ?? 5);
const MAX_UPLOAD_MB =
  Number.isFinite(configurado) && configurado > 0 ? configurado : 5;

/**
 * Subida de la fotografía del reporte (RF08, RNF14).
 *
 * La fotografía es opcional: si el formulario no incluye archivo, el reporte se
 * guarda con fotoUrl null. Multer solo recibe el archivo en memoria: aún no
 * escribe nada en disco. El controlador valida el resto del formulario y luego
 * pide a IImageStorage validar/re-codificar y guardar; si el caso de uso rechaza
 * el reporte, la imagen se elimina para no dejar archivos huérfanos.
 */
export const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Math.floor(MAX_UPLOAD_MB * MB),
    files: 1,
    // Solo se esperan materialId, descripcion, direccion, latitud y longitud:
    // se acota el número de campos y el tamaño de cada uno para evitar abuso multipart.
    fields: 10,
    fieldSize: 64 * 1024,
  },
}).single('foto');
