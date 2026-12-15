import { PrismaClient } from '@prisma/client';
import type { Usuario as UsuarioPrisma } from '@prisma/client';
import { Rol, Usuario } from '../../domain/entities/Usuario';
import {
  CrearUsuarioData,
  IUsuarioRepository,
} from '../../application/ports/IUsuarioRepository';

const aDominio = (fila: UsuarioPrisma): Usuario =>
  Usuario.rehidratar({
    id: fila.id,
    nombre: fila.nombre,
    correo: fila.correo,
    telefono: fila.telefono,
    passwordHash: fila.passwordHash,
    rol: fila.rol as Rol,
    barrioId: fila.barrioId,
    saldoPuntos: fila.saldoPuntos,
    activo: fila.activo,
    aceptaDatos: fila.aceptaDatos,
    fechaAceptacionDatos: fila.fechaAceptacionDatos,
    fechaRegistro: fila.fechaRegistro,
  });

/** Adaptador Prisma del puerto IUsuarioRepository. */
export class PrismaUsuarioRepository implements IUsuarioRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async buscarPorCorreo(correo: string): Promise<Usuario | null> {
    const fila = await this.prisma.usuario.findUnique({ where: { correo } });
    return fila ? aDominio(fila) : null;
  }

  async buscarPorId(id: string): Promise<Usuario | null> {
    const fila = await this.prisma.usuario.findUnique({ where: { id } });
    return fila ? aDominio(fila) : null;
  }

  async existePorCorreo(correo: string): Promise<boolean> {
    const fila = await this.prisma.usuario.findUnique({
      where: { correo },
      select: { id: true },
    });
    return fila !== null;
  }

  async crear(data: CrearUsuarioData): Promise<Usuario> {
    const fila = await this.prisma.usuario.create({
      data: {
        id: data.id,
        nombre: data.nombre,
        correo: data.correo,
        telefono: data.telefono,
        passwordHash: data.passwordHash,
        rol: data.rol,
        barrioId: data.barrioId,
        aceptaDatos: data.aceptaDatos,
        fechaAceptacionDatos: data.fechaAceptacionDatos,
        fechaRegistro: data.fechaRegistro,
      },
    });
    return aDominio(fila);
  }
}
