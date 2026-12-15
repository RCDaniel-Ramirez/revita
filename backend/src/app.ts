import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { v1Router } from './presentation/routes/v1.routes';
import { errorHandler } from './presentation/middlewares/error.middleware';

export const app = express();

// Cabeceras de seguridad HTTP (RNF01)
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS restrictivo por variables de entorno
const allowedOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173').split(',');
app.use(
  cors({
    origin: (origin, callback) => {
      // Permite peticiones sin Origin (apps móviles/escritorio nativas) o orígenes autorizados
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Origen no permitido por CORS'));
    },
    credentials: true,
  }),
);

// Límite de tasa global y estricto para autenticación
app.use('/api/v1/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true }));
app.use('/api/v1', rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true }));

app.use(express.json({ limit: '1mb' }));

// Servicio seguro de imágenes subidas (sin ejecución de scripts)
app.use(
  '/uploads',
  express.static(path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? 'uploads'), {
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'");
    },
  }),
);

app.use('/api/v1', v1Router);
app.use(errorHandler);
