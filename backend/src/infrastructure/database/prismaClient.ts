import { PrismaClient } from '@prisma/client';

/**
 * Instancia única de Prisma para toda la aplicación.
 * En desarrollo, tsx watch recarga el módulo: se reutiliza la instancia global
 * para no agotar el pool de conexiones de PostgreSQL.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
