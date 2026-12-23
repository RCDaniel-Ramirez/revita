import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { parsearOrigenesPermitidos } from './infrastructure/config/cors';
import { parsearTrustProxy } from './infrastructure/config/trustProxy';
import { DomainError } from './domain/errors/DomainError';
import { v1Router } from './presentation/routes/v1.routes';
import { errorHandler } from './presentation/middlewares/error.middleware';

export const app = express();

// Detrás de un proxy inverso configurar TRUST_PROXY (p. ej. 1). Sin proxy debe
// quedar en false para que el cliente no falsee su IP con X-Forwarded-For.
app.set('trust proxy', parsearTrustProxy(process.env.TRUST_PROXY));

// Cabeceras de seguridad HTTP (RNF01)
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS restrictivo por variables de entorno (H-04: .trim() y 403 en vez de 500)
const allowedOrigins = parsearOrigenesPermitidos(process.env.CORS_ORIGINS);
app.use(
  cors({
    origin: (origin, callback) => {
      // Permite peticiones sin Origin (apps móviles/escritorio nativas) o orígenes autorizados
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new DomainError('Origen no permitido por CORS.', 403));
    },
    credentials: true,
  }),
);

// Límite de tasa global para /api/v1. El límite estricto de autenticación se
// aplica solo a POST /auth/login, POST /auth/register y PATCH /auth/me (H-03).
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

// 404 uniforme en JSON para cualquier ruta inexistente (incluidas /uploads).
app.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});

app.use(errorHandler);
