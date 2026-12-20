import { NextFunction, Request, Response } from 'express';
import { MulterError } from 'multer';
import { describe, expect, it, vi } from 'vitest';
import { DomainError } from '../../../src/domain/errors/DomainError';
import { errorHandler } from '../../../src/presentation/middlewares/error.middleware';

const ejecutar = (error: unknown) => {
  const status = vi.fn();
  const json = vi.fn();
  const res = { status, json } as unknown as Response;
  status.mockReturnValue(res);

  errorHandler(error, {} as Request, res, vi.fn() as NextFunction);

  return { status, json };
};

describe('errorHandler (RNF13)', () => {
  it('conserva el statusCode de un DomainError', () => {
    const { status, json } = ejecutar(
      new DomainError('Ya existe una recompensa con ese nombre.', 409),
    );

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      error: 'Ya existe una recompensa con ese nombre.',
    });
  });

  it('traduce Multer LIMIT_FILE_SIZE a 413', () => {
    const { status, json } = ejecutar(new MulterError('LIMIT_FILE_SIZE'));

    expect(status).toHaveBeenCalledWith(413);
    expect(json).toHaveBeenCalledWith({
      error: 'La fotografía supera el tamaño máximo permitido.',
    });
  });

  it('traduce los demás MulterError a 400', () => {
    const { status } = ejecutar(
      new MulterError('LIMIT_UNEXPECTED_FILE', 'foto'),
    );

    expect(status).toHaveBeenCalledWith(400);
  });

  it('traduce un JSON malformado a 400', () => {
    const error = new SyntaxError('Unexpected end of JSON input');
    Object.assign(error, {
      status: 400,
      type: 'entity.parse.failed',
      body: '{"correo":',
    });

    const { status, json } = ejecutar(error);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      error: 'El cuerpo de la petición no es un JSON válido.',
    });
  });

  it('traduce un cuerpo JSON demasiado grande a 413', () => {
    const error = Object.assign(new Error('request entity too large'), {
      type: 'entity.too.large',
    });

    const { status } = ejecutar(error);

    expect(status).toHaveBeenCalledWith(413);
  });

  it('oculta los detalles de un error inesperado y responde 500', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { status, json } = ejecutar(new Error('detalle interno sensible'));

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      error: 'Error interno del servidor.',
    });
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
