import { createBrowserRouter } from 'react-router-dom';
import { AdminCatalogosPagina } from '../paginas/admin/AdminCatalogosPagina';
import { AdminUsuariosPagina } from '../paginas/admin/AdminUsuariosPagina';
import { MisReportesPagina } from '../paginas/ciudadano/MisReportesPagina';
import { NuevoReportePagina } from '../paginas/ciudadano/NuevoReportePagina';
import { PerfilPagina } from '../paginas/ciudadano/PerfilPagina';
import { PuntosPagina } from '../paginas/ciudadano/PuntosPagina';
import { RecompensasPagina } from '../paginas/ciudadano/RecompensasPagina';
import { RecoleccionesPagina } from '../paginas/gestor/RecoleccionesPagina';
import { LoginPagina } from '../paginas/publicas/LoginPagina';
import { NoEncontradaPagina } from '../paginas/publicas/NoEncontradaPagina';
import { RegistroPagina } from '../paginas/publicas/RegistroPagina';
import { TableroPagina } from '../paginas/publicas/TableroPagina';
import { SinAccesoPagina } from '../paginas/sistema/SinAccesoPagina';
import { RutaPorRol } from '../sesion/RutaPorRol';
import { RutaPrivada } from '../sesion/RutaPrivada';
import { RutaPublica } from '../sesion/RutaPublica';

/**
 * Enrutador del cliente web con guardas de sesión y rol (`DISENO.md` §7.10):
 * - `/` y 404 son públicas.
 * - `/login` y `/registro` son solo para visitantes.
 * - `/reportes*`, `/puntos` y `/recompensas` exigen rol CIUDADANO.
 * - `/recolecciones` exige rol GESTOR o ADMIN (backend actual: solo GESTOR).
 * - `/admin/*` exige rol ADMIN.
 * - `/perfil` y `/sin-acceso` exigen cualquier sesión activa.
 */
export const enrutador = createBrowserRouter([
  { path: '/', element: <TableroPagina /> },
  {
    path: '/login',
    element: (
      <RutaPublica>
        <LoginPagina />
      </RutaPublica>
    ),
  },
  {
    path: '/registro',
    element: (
      <RutaPublica>
        <RegistroPagina />
      </RutaPublica>
    ),
  },
  {
    path: '/reportes',
    element: (
      <RutaPorRol roles={['CIUDADANO']}>
        <MisReportesPagina />
      </RutaPorRol>
    ),
  },
  {
    path: '/reportes/nuevo',
    element: (
      <RutaPorRol roles={['CIUDADANO']}>
        <NuevoReportePagina />
      </RutaPorRol>
    ),
  },
  {
    path: '/puntos',
    element: (
      <RutaPorRol roles={['CIUDADANO']}>
        <PuntosPagina />
      </RutaPorRol>
    ),
  },
  {
    path: '/recompensas',
    element: (
      <RutaPorRol roles={['CIUDADANO']}>
        <RecompensasPagina />
      </RutaPorRol>
    ),
  },
  {
    path: '/recolecciones',
    element: (
      <RutaPorRol roles={['GESTOR', 'ADMIN']}>
        <RecoleccionesPagina />
      </RutaPorRol>
    ),
  },
  {
    path: '/admin/usuarios',
    element: (
      <RutaPorRol roles={['ADMIN']}>
        <AdminUsuariosPagina />
      </RutaPorRol>
    ),
  },
  {
    path: '/admin/catalogos',
    element: (
      <RutaPorRol roles={['ADMIN']}>
        <AdminCatalogosPagina />
      </RutaPorRol>
    ),
  },
  {
    path: '/perfil',
    element: (
      <RutaPrivada>
        <PerfilPagina />
      </RutaPrivada>
    ),
  },
  {
    path: '/sin-acceso',
    element: (
      <RutaPrivada>
        <SinAccesoPagina />
      </RutaPrivada>
    ),
  },
  { path: '*', element: <NoEncontradaPagina /> },
]);
