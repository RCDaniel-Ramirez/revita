import { useContext } from 'react';
import { SesionContexto, type ValorSesion } from './SesionContexto';

/** Acceso tipado al estado de sesión; debe usarse dentro de `<SesionProvider>`. */
export function useSesion(): ValorSesion {
  const valor = useContext(SesionContexto);
  if (valor === null) {
    throw new Error('useSesion debe usarse dentro de <SesionProvider>.');
  }
  return valor;
}
