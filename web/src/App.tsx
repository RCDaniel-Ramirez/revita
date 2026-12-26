import { RouterProvider } from 'react-router-dom';
import { enrutador } from './rutas/enrutador';
import { SesionProvider } from './sesion/SesionContexto';

export function App() {
  return (
    <SesionProvider>
      <RouterProvider router={enrutador} />
    </SesionProvider>
  );
}
