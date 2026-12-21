import 'dotenv/config';
import { app } from './app';
import { prisma } from './infrastructure/database/prismaClient';

const port = Number(process.env.PORT ?? 3000);

const server = app.listen(port, () => {
  console.log(`API Reciclaje por Barrio escuchando en http://localhost:${port}/api/v1`);
});

let cerrando = false;

/**
 * Cierre ordenado ante SIGTERM/SIGINT (Docker, systemd, Ctrl+C):
 * deja de aceptar conexiones nuevas, espera a las en curso y desconecta Prisma.
 * Si alguna petición se cuelga, fuerza la salida tras 10 segundos.
 */
const cerrar = (senal: string): void => {
  if (cerrando) return;
  cerrando = true;
  console.log(`Señal ${senal} recibida: cerrando servidor...`);

  const forzar = setTimeout(() => {
    console.error('Cierre forzado: quedaron conexiones abiertas.');
    process.exit(1);
  }, 10_000);
  forzar.unref();

  server.close(async (error) => {
    clearTimeout(forzar);
    try {
      await prisma.$disconnect();
    } catch (errorDesconexion) {
      console.error('Error al desconectar Prisma:', errorDesconexion);
    }
    if (error) {
      console.error('Error al cerrar el servidor HTTP:', error);
      process.exit(1);
    }
    process.exit(0);
  });
};

process.on('SIGTERM', () => cerrar('SIGTERM'));
process.on('SIGINT', () => cerrar('SIGINT'));
