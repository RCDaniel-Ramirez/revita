import { Link } from 'react-router-dom';
import { clasesBoton, Boton } from '../../componentes/ui/Boton';
import { logoSinLema } from '../../api/recursos';
import { useSesion } from '../../sesion/useSesion';

/**
 * `/sin-acceso` — Aviso para GESTOR/ADMIN (web/DISELO.md §7.8).
 * Explica que la operación vive en la app de escritorio, con enlaces al
 * tablero público y al perfil, más la opción de cerrar sesión.
 */
export function SinAccesoPagina() {
  const sesion = useSesion();

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <img
        src={logoSinLema}
        alt=""
        className="h-40 w-40"
      />
      <h1 className="mt-6 text-h1">Este módulo es para la app de escritorio</h1>
      <p className="mt-4 max-w-prose text-cuerpo text-tinta-suave">
        La gestión de recolecciones y la administración se realizan en la
        aplicación de escritorio de ReVita.
      </p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          to="/"
          className={clasesBoton({
            variante: 'primario',
            tamano: 'md',
            className: 'w-full sm:w-auto',
          })}
        >
          Ir al tablero
        </Link>
        <Link
          to="/perfil"
          className={clasesBoton({
            variante: 'secundario',
            tamano: 'md',
            className: 'w-full sm:w-auto',
          })}
        >
          Mi perfil
        </Link>
        <Boton
          variante="secundario"
          tamano="md"
          icono="salir"
          onClick={() => {
            void sesion.cerrarSesion();
          }}
          className="w-full sm:w-auto"
        >
          Cerrar sesión
        </Boton>
      </div>
    </main>
  );
}
