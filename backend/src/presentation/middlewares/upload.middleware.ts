import multer from 'multer';

const MB = 1024 * 1024;
const configurado = Number(process.env.MAX_UPLOAD_MB ?? 5);
const MAX_UPLOAD_MB =
  Number.isFinite(configurado) && configurado > 0 ? configurado : 5;

/**
 * Subida de la fotografía del reporte (RF08, RNF14).
 *
 * Multer solo recibe el archivo en memoria: aún no escribe nada en disco. El
 * controlador valida el resto del formulario y luego pide a IImageStorage
 * validar/re-codificar y guardar; si el caso de uso rechaza el reporte, la
 * imagen se elimina para no dejar archivos huérfanos.
 */
export const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Math.floor(MAX_UPLOAD_MB * MB),
    files: 1,
  },
}).single('foto');
