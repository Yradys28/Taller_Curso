import { pool } from '../db.js';
import { conflict, notFound, unauthorized, unprocessable } from '../utils/errors.js';
import {
  SESSION_TTL_HOURS,
  generarToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from '../utils/auth.js';
import { isPlainObject, parsePositiveInt, requireText } from '../utils/validators.js';
import {
  actualizarUsuario as repoActualizarUsuario,
  crearSesion,
  crearUsuario as repoCrearUsuario,
  eliminarSesionPorHash,
  eliminarSesionesPorUsuario,
  limpiarSesionesExpiradas,
  listarUsuarios as repoListarUsuarios,
  obtenerSesionActiva,
  obtenerUsuarioPorUsername,
  obtenerUsuarioPorUsernameExcluyendo,
  obtenerUsuarioPublicoPorId,
} from '../repositories/auth.repo.js';

const ROLES_VALIDOS = new Set(['administrativo', 'tecnico']);
const USERNAME_RE = /^[a-zA-Z0-9._-]{3,60}$/;

function formatearUsuario(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    usuario: row.usuario,
    rol: row.rol,
    activo: Boolean(row.activo),
    ...(row.creado_en ? { creado_en: row.creado_en } : {}),
    ...(row.actualizado_en ? { actualizado_en: row.actualizado_en } : {}),
  };
}

function normalizarUsername(raw) {
  const limpio = requireText(raw, 'usuario', 60).toLowerCase();
  if (!USERNAME_RE.test(limpio)) {
    throw unprocessable(
      'El usuario debe tener entre 3 y 60 caracteres (letras, números, punto, guion o guion bajo).'
    );
  }
  return limpio;
}

function validarPassword(raw) {
  if (typeof raw !== 'string' || raw.length < 6 || raw.length > 120) {
    throw unprocessable('La contraseña debe tener entre 6 y 120 caracteres.');
  }
  return raw;
}

function parseActivo(raw, fallback = true) {
  if (raw === undefined) return fallback;
  if (typeof raw === 'boolean') return raw;
  if (raw === 1 || raw === '1' || raw === 'true') return true;
  if (raw === 0 || raw === '0' || raw === 'false') return false;
  throw unprocessable('El campo "activo" debe ser booleano.');
}

function calcularExpiracionUtc() {
  return new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');
}

export async function login(body) {
  if (!isPlainObject(body)) {
    throw unprocessable('El cuerpo de la solicitud debe ser un objeto JSON.');
  }

  const usuarioInput = requireText(body.usuario, 'usuario', 60).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!password) {
    throw unprocessable('El campo "password" es obligatorio.');
  }

  const user = await obtenerUsuarioPorUsername(pool, usuarioInput);
  if (!user || !user.activo || !verifyPassword(password, user.password_hash)) {
    throw unauthorized('Usuario o contraseña incorrectos.');
  }

  const token = generarToken();
  const token_hash = hashToken(token);
  const expira_en = calcularExpiracionUtc();

  await limpiarSesionesExpiradas(pool).catch(() => {});
  await crearSesion(pool, { token_hash, usuario_id: user.id, expira_en });

  return {
    token,
    usuario: formatearUsuario(user),
  };
}

export async function logout(token) {
  if (token) {
    await eliminarSesionPorHash(pool, hashToken(token));
  }
  return { ok: true };
}

export async function validarSesionPorToken(token) {
  if (!token) return null;
  const row = await obtenerSesionActiva(pool, hashToken(token));
  if (!row) return null;
  return formatearUsuario(row);
}

export async function listarUsuarios() {
  const rows = await repoListarUsuarios(pool);
  return rows.map(formatearUsuario);
}

export async function crearUsuario(body) {
  if (!isPlainObject(body)) {
    throw unprocessable('El cuerpo de la solicitud debe ser un objeto JSON.');
  }

  const nombre = requireText(body.nombre, 'nombre', 120);
  const usuario = normalizarUsername(body.usuario);
  const password = validarPassword(body.password);
  const rol = String(body.rol || '').trim();
  if (!ROLES_VALIDOS.has(rol)) {
    throw unprocessable('El rol debe ser "administrativo" o "tecnico".');
  }
  const activo = parseActivo(body.activo, true);

  const existente = await obtenerUsuarioPorUsername(pool, usuario);
  if (existente) {
    throw conflict(`Ya existe un usuario con el nombre "${usuario}".`);
  }

  const id = await repoCrearUsuario(pool, {
    nombre,
    usuario,
    password_hash: hashPassword(password),
    rol,
    activo,
  });

  const creado = await obtenerUsuarioPublicoPorId(pool, id);
  return formatearUsuario(creado);
}

export async function actualizarUsuario(idRaw, body, actorUser) {
  const id = parsePositiveInt(idRaw, 'id');
  if (!isPlainObject(body)) {
    throw unprocessable('El cuerpo de la solicitud debe ser un objeto JSON.');
  }

  const actual = await obtenerUsuarioPublicoPorId(pool, id);
  if (!actual) {
    throw notFound('Usuario no encontrado.');
  }

  const cambios = {};

  if (body.nombre !== undefined) {
    cambios.nombre = requireText(body.nombre, 'nombre', 120);
  }

  if (body.usuario !== undefined) {
    const nuevoUsuario = normalizarUsername(body.usuario);
    if (nuevoUsuario !== actual.usuario) {
      const dup = await obtenerUsuarioPorUsernameExcluyendo(pool, nuevoUsuario, id);
      if (dup) {
        throw conflict(`Ya existe otro usuario con el nombre "${nuevoUsuario}".`);
      }
      cambios.usuario = nuevoUsuario;
    }
  }

  if (body.rol !== undefined) {
    const nuevoRol = String(body.rol || '').trim();
    if (!ROLES_VALIDOS.has(nuevoRol)) {
      throw unprocessable('El rol debe ser "administrativo" o "tecnico".');
    }
    if (actorUser && actorUser.id === id && nuevoRol !== 'administrativo') {
      throw unprocessable('No puedes quitarte tu propio rol administrativo.');
    }
    cambios.rol = nuevoRol;
  }

  if (body.activo !== undefined) {
    const nuevoActivo = parseActivo(body.activo, Boolean(actual.activo));
    if (actorUser && actorUser.id === id && !nuevoActivo) {
      throw unprocessable('No puedes desactivar tu propia cuenta mientras tienes sesión activa.');
    }
    cambios.activo = nuevoActivo ? 1 : 0;
  }

  let revocarSesiones = false;
  if (body.password !== undefined && body.password !== '') {
    const nuevaPassword = validarPassword(body.password);
    cambios.password_hash = hashPassword(nuevaPassword);
    revocarSesiones = actorUser?.id !== id;
  }

  if (cambios.activo === 0) {
    revocarSesiones = true;
  }

  if (Object.keys(cambios).length === 0) {
    throw unprocessable('No se proporcionaron cambios válidos.');
  }

  await repoActualizarUsuario(pool, id, cambios);
  if (revocarSesiones) {
    await eliminarSesionesPorUsuario(pool, id);
  }

  const actualizado = await obtenerUsuarioPublicoPorId(pool, id);
  return formatearUsuario(actualizado);
}
