import { PrismaClient } from '@prisma/client';
import { IBarrioRepository } from '../../application/ports/IBarrioRepository';

/** Adaptador Prisma del puerto IBarrioRepository. */
export class PrismaBarrioRepository implements IBarrioRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async existeActivo(id: number): Promise<boolean> {
    const barrio = await this.prisma.barrio.findFirst({
      where: { id, activo: true },
      select: { id: true },
    });
    return barrio !== null;
  }
}
