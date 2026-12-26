export function NoEncontradaPagina() {
  return (
    <main className="mx-auto min-h-screen max-w-contenedor px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-etiqueta uppercase text-tinta-tenue">Error 404</p>
      <h1 className="mt-2 text-h1">Página no encontrada</h1>
      <p className="mt-4 max-w-prose text-cuerpo text-tinta-suave">
        La dirección puede estar equivocada o la página ya no existe.
      </p>
    </main>
  );
}
