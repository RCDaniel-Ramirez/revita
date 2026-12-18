import { Router } from 'express';
import {
  adminController,
  authController,
  recoleccionController,
  reporteController,
} from '../../main/container';
import { crearAdminRouter } from './admin.routes';
import { crearAuthRouter } from './auth.routes';
import { crearRecoleccionRouter } from './recoleccion.routes';
import { crearReporteRouter } from './reporte.routes';

export const v1Router = Router();

/** Comprobación de salud para despliegues y monitoreo. */
v1Router.get('/health', (_req, res) => {
  res.json({ status: 'ok', version: 'v1' });
});

// Módulo de autenticación (RF01, RF02, RF04, RF07)
v1Router.use('/auth', crearAuthRouter(authController));

// Módulo de administración (RF05, RF06, RF07)
v1Router.use('/admin', crearAdminRouter(adminController));

// Módulo de reportes del ciudadano (RF08-RF10)
v1Router.use('/reportes', crearReporteRouter(reporteController));

// Módulo de recolección del gestor (RF11-RF14)
v1Router.use('/recolecciones', crearRecoleccionRouter(recoleccionController));

/*
 * TODO: montar aquí los routers de cada módulo, con su middleware de rol (RF07):
 *
 *   v1Router.use('/puntos',       puntosRouter);        // RF15-RF16
 *   v1Router.use('/recompensas',  recompensasRouter);   // RF17
 *   v1Router.use('/tablero',      tableroRouter);       // RF18
 */
