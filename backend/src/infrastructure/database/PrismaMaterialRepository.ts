import { PrismaClient } from '@prisma/client';
import { IMaterialRepository } from '../../application/ports/IMaterialRepository';

/** Adaptador Prisma del puerto IMaterialRepository. */
export class PrismaMaterialRepository implements IMaterialRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async existeActivo(id: number): Promise<boolean> {
    const material = await this.prisma.material.findFirst({
      where: { id, activo: true },
      select: { id: true },
    });
    return material !== null;
  }
}
