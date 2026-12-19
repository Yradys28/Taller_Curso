export class HttpError extends Error {
  constructor(status, message, detalles) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    if (detalles !== undefined) {
      this.detalles = detalles;
    }
  }
}

export const badRequest = (msg = 'Solicitud inválida.', detalles) => new HttpError(400, msg, detalles);
export const unauthorized = (msg = 'Debes iniciar sesión para continuar.', detalles) => new HttpError(401, msg, detalles);
export const forbidden = (msg = 'No tienes permisos para realizar esta acción.', detalles) => new HttpError(403, msg, detalles);
export const notFound = (msg = 'Recurso no encontrado.', detalles) => new HttpError(404, msg, detalles);
export const conflict = (msg = 'Conflicto con el estado actual.', detalles) => new HttpError(409, msg, detalles);
export const unprocessable = (msg = 'Datos no válidos para esta operación.', detalles) => new HttpError(422, msg, detalles);
