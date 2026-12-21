/**
 * Normaliza CORS_ORIGINS: separa por coma, elimina espacios y descarta vacíos.
 * Si no se configura nada, se conserva el origen local de desarrollo.
 */
export const parsearOrigenesPermitidos = (valor: string | undefined): string[] => {
  const origenes = (valor ?? 'http://localhost:5173')
    .split(',')
    .map((origen) => origen.trim())
    .filter((origen) => origen.length > 0);

  return origenes.length > 0 ? origenes : ['http://localhost:5173'];
};
