import { Router } from 'express';
import {
  adminController,
  authController,
  puntosController,
  recoleccionController,
  recompensaController,
  reporteController,
  tableroController,
} from '../../main/container';
import { crearAdminRouter } from './admin.routes';
import { crearAuthRouter } from './auth.routes';
import { crearPuntosRouter } from './puntos.routes';
import { crearRecoleccionRouter } from './recoleccion.routes';
import { crearRecompensaRouter } from './recompensa.routes';
import { crearReporteRouter } from './reporte.routes';
import { crearTableroRouter } from './tablero.routes';

export const v1Router = Router();

/** Comprobación de salud para despliegues y monitoreo. */
v1Router.get('/health', (_req, res) => {
  res.json({ status: 'ok', version: 'v1' });
});

// Módulo de autenticación (RF01, RF02, RF04, RF07)
v1Router.use('/auth', crearAuthRouter(authController));

// Módulo de administración (RF05, RF06, RF07, RF17)
v1Router.use('/admin', crearAdminRouter(adminController, recompensaController));

// Módulo de reportes del ciudadano (RF08-RF10)
v1Router.use('/reportes', crearReporteRouter(reporteController));

// Módulo de recolección del gestor (RF11-RF14)
v1Router.use('/recolecciones', crearRecoleccionRouter(recoleccionController));

// Módulo de puntos y canjes del ciudadano (RF15-RF16)
v1Router.use('/puntos', crearPuntosRouter(puntosController));

// Catálogo de recompensas activas (RF16)
v1Router.use('/recompensas', crearRecompensaRouter(recompensaController));

// Tablero público de kilos reciclados (RF18), sin autenticación
v1Router.use('/tablero', crearTableroRouter(tableroController));
