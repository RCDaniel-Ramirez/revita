import { Router } from 'express';
import {
  adminController,
  authController,
  catalogoController,
  puntosController,
  recoleccionController,
  recompensaController,
  revalidarActorActivo,
  reporteController,
  tableroController,
} from '../../main/container';
import { crearAdminRouter } from './admin.routes';
import { crearAuthRouter } from './auth.routes';
import { crearCatalogoRouter } from './catalogo.routes';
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

// Módulo de administración (RF05, RF06, RF07, RF17, RF19)
v1Router.use(
  '/admin',
  crearAdminRouter({
    admin: adminController,
    recompensas: recompensaController,
    catalogo: catalogoController,
    revalidarActorActivo,
  }),
);

// Módulo de reportes del ciudadano (RF08-RF10)
v1Router.use('/reportes', crearReporteRouter(reporteController, revalidarActorActivo));

// Módulo de recolección del gestor (RF11-RF14)
v1Router.use(
  '/recolecciones',
  crearRecoleccionRouter(recoleccionController, revalidarActorActivo),
);

// Módulo de puntos y canjes del ciudadano (RF15-RF16)
v1Router.use('/puntos', crearPuntosRouter(puntosController, revalidarActorActivo));

// Catálogo de recompensas activas (RF16)
v1Router.use('/recompensas', crearRecompensaRouter(recompensaController));

// Catálogos públicos de barrios y materiales activos (RF01, RF08, RF19), sin autenticación
v1Router.use('/catalogo', crearCatalogoRouter(catalogoController));

// Tablero público de kilos reciclados (RF18), sin autenticación
v1Router.use('/tablero', crearTableroRouter(tableroController));
