import { extractSessionToken } from '../utils/auth.js';
import { forbidden, unauthorized } from '../utils/errors.js';
import { validarSesionPorToken } from '../services/auth.service.js';

export async function requireAuth(req, _res, next) {
  const token = extractSessionToken(req);
  if (!token) {
    return next(unauthorized('Debes iniciar sesión para continuar.'));
  }

  const usuario = await validarSesionPorToken(token);
  if (!usuario) {
    return next(unauthorized('Tu sesión ha expirado o no es válida. Inicia sesión nuevamente.'));
  }

  req.user = usuario;
  req.sessionToken = token;
  return next();
}

export function requireRole(...rolesPermitidos) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(unauthorized('Debes iniciar sesión para continuar.'));
    }
    if (!rolesPermitidos.includes(req.user.rol)) {
      return next(forbidden('No tienes permisos para realizar esta acción.'));
    }
    return next();
  };
}
