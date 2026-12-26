import { useNavigate } from 'react-router-dom';
import { listarMateriales } from '../../api/catalogo';
import { useSolicitud } from '../../ganchos/useSolicitud';
import { EncabezadoPublico } from '../../componentes/layout/EncabezadoPublico';
import { FormularioReporte } from '../../componentes/reportes/FormularioReporte';
import { Aviso } from '../../componentes/ui/Aviso';
import { Boton } from '../../componentes/ui/Boton';
import { EstadoCarga } from '../../componentes/ui/EstadoCarga';
import { EstadoError } from '../../componentes/ui/EstadoError';
import { EstadoVacio } from '../../componentes/ui/EstadoVacio';

/**
 * `/reportes/nuevo` — Crear reporte (web/DISENO.md §7.4, RF08-RF09).
 * Carga los materiales activos del catálogo con estados explícitos de carga,
 * error con reintento y vacío; al crear el reporte vuelve a `/reportes` con
 * el aviso de éxito.
 */
export function NuevoReportePagina() {
  const navigate = useNavigate();
  const { datos, cargando, error, recargar } = useSolicitud(listarMateriales);
  const materialesActivos = (datos ?? []).filter((material) => material.activo);

  let contenido;
  if (cargando && datos === null) {
    contenido = (
      <EstadoCarga forma="panel" etiqueta="Cargando materiales…" />
    );
  } else if (error !== null) {
    contenido = (
      <EstadoError
        titulo="No se pudieron cargar los materiales"
        mensaje={error}
        alReintentar={recargar}
      />
    );
  } else if (materialesActivos.length === 0) {
    contenido = (
      <EstadoVacio
        icono="reciclar"
        titulo="No hay materiales disponibles"
        descripcion="Cuando se activen materiales podrás registrar reportes."
        accion={
          <Boton
            variante="secundario"
            icono="reintentar"
            onClick={recargar}
          >
            Reintentar
          </Boton>
        }
      />
    );
  } else {
    contenido = (
      <FormularioReporte
        materiales={materialesActivos}
        alExito={() => {
          navigate('/reportes', {
            replace: true,
            state: { aviso: 'Reporte enviado.' },
          });
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-fondo">
      <EncabezadoPublico />
      <main className="flex-1">
        <section className="mx-auto w-full max-w-md px-4 py-12 sm:px-6">
          <p className="text-etiqueta uppercase text-tinta-tenue">Reportes</p>
          <h1 className="mt-2 text-h1">Nuevo reporte</h1>
          <Aviso variante="info" className="mt-6">
            El barrio se toma de tu perfil. Puedes cambiarlo en Perfil.
          </Aviso>
          <div className="mt-8">{contenido}</div>
        </section>
      </main>
    </div>
  );
}
