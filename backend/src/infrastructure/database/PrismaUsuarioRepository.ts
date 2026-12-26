import { Prisma, PrismaClient } from '@prisma/client';
import type { Usuario as UsuarioPrisma } from '@prisma/client';
import { Rol, Usuario } from '../../domain/entities/Usuario';
import { DomainError } from '../../domain/errors/DomainError';
import {
  ActualizarPerfilData,
  CrearUsuarioData,
  FiltrosListadoUsuarios,
  IUsuarioRepository,
  ListadoUsuarios,
  Paginacion,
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
    ciudad: fila.ciudad,
    direccion: fila.direccion,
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
    try {
      const fila = await this.prisma.usuario.create({
        data: {
          id: data.id,
          nombre: data.nombre,
          correo: data.correo,
          telefono: data.telefono,
          passwordHash: data.passwordHash,
          rol: data.rol,
          barrioId: data.barrioId,
          ciudad: data.ciudad,
          direccion: data.direccion,
          aceptaDatos: data.aceptaDatos,
          fechaAceptacionDatos: data.fechaAceptacionDatos,
          fechaRegistro: data.fechaRegistro,
        },
      });
      return aDominio(fila);
    } catch (error) {
      // P2002 = violación de restricción UNIQUE. Puede ocurrir si dos registros
      // con el mismo correo pasan existePorCorreo() a la vez; se traduce a 409
      // en vez de dejar escapar un 500 con detalles de Prisma.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new DomainError('El correo ya está registrado.', 409);
      }
      throw error;
    }
  }

  async listar(
    filtros: FiltrosListadoUsuarios,
    paginacion: Paginacion,
  ): Promise<ListadoUsuarios> {
    const where: Prisma.UsuarioWhereInput = {};
    if (filtros.rol) where.rol = filtros.rol;
    if (filtros.activo !== undefined) where.activo = filtros.activo;

    const skip = (paginacion.page - 1) * paginacion.limit;

    // findMany + count en la misma transacción: evita que el total y la página
    // se calculen sobre estados distintos si otro proceso inserta entre ambas.
    const [filas, total] = await this.prisma.$transaction([
      this.prisma.usuario.findMany({
        where,
        orderBy: { fechaRegistro: 'desc' },
        skip,
        take: paginacion.limit,
      }),
      this.prisma.usuario.count({ where }),
    ]);

    return {
      items: filas.map(aDominio),
      total,
      page: paginacion.page,
      limit: paginacion.limit,
    };
  }

  async actualizarPerfil(id: string, data: ActualizarPerfilData): Promise<Usuario> {
    await this.exigirExistencia(id);
    const fila = await this.prisma.usuario.update({
      where: { id },
      data: this.datosPerfil(data),
    });
    return aDominio(fila);
  }

  async actualizarRolYRevocarSesiones(id: string, rol: Rol): Promise<Usuario> {
    await this.exigirExistencia(id);
    return this.prisma.$transaction(async (tx) => {
      const fila = await tx.usuario.update({ where: { id }, data: { rol } });
      await tx.refreshToken.updateMany({
        where: { usuarioId: id, revocado: false },
        data: { revocado: true },
      });
      return aDominio(fila);
    });
  }

  async actualizarActivoYRevocarSesiones(id: string, activo: boolean): Promise<Usuario> {
    await this.exigirExistencia(id);
    return this.prisma.$transaction(async (tx) => {
      const fila = await tx.usuario.update({ where: { id }, data: { activo } });
      await tx.refreshToken.updateMany({
        where: { usuarioId: id, revocado: false },
        data: { revocado: true },
      });
      return aDominio(fila);
    });
  }

  async actualizarActivo(id: string, activo: boolean): Promise<Usuario> {
    await this.exigirExistencia(id);
    const fila = await this.prisma.usuario.update({ where: { id }, data: { activo } });
    return aDominio(fila);
  }

  async actualizarPerfilYRevocarSesiones(
    id: string,
    data: ActualizarPerfilData,
  ): Promise<Usuario> {
    await this.exigirExistencia(id);
    return this.prisma.$transaction(async (tx) => {
      const fila = await tx.usuario.update({
        where: { id },
        data: this.datosPerfil(data),
      });
      await tx.refreshToken.updateMany({
        where: { usuarioId: id, revocado: false },
        data: { revocado: true },
      });
      return aDominio(fila);
    });
  }

  private datosPerfil(data: ActualizarPerfilData) {
    return {
      ...(data.nombre === undefined ? {} : { nombre: data.nombre }),
      ...(data.telefono === undefined ? {} : { telefono: data.telefono }),
      ...(data.barrioId === undefined ? {} : { barrioId: data.barrioId }),
      ...(data.ciudad === undefined ? {} : { ciudad: data.ciudad }),
      ...(data.direccion === undefined ? {} : { direccion: data.direccion }),
      ...(data.passwordHash === undefined
        ? {}
        : { passwordHash: data.passwordHash }),
    };
  }

  private async exigirExistencia(id: string): Promise<void> {
    const existe = await this.prisma.usuario.findUnique({ where: { id }, select: { id: true } });
    if (!existe) {
      throw new DomainError('Usuario no encontrado.', 404);
    }
  }
}
