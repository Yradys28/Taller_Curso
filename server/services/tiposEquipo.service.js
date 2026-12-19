import { pool } from '../db.js';
import { conflict, notFound, unprocessable } from '../utils/errors.js';
import { isPlainObject, parsePositiveInt, requireText } from '../utils/validators.js';
import {
  actualizarTipoEquipo as repoActualizarTipo,
  contarOrdenesPorTipo,
  crearTipoEquipo as repoCrearTipo,
  eliminarTipoEquipo as repoEliminarTipo,
  listarTiposEquipo as repoListarTipos,
  obtenerTipoPorId,
  obtenerTipoPorNombre,
} from '../repositories/tiposEquipo.repo.js';

function formatearTipo(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    activo: Boolean(row.activo),
    ...(row.total_ordenes !== undefined ? { total_ordenes: Number(row.total_ordenes) } : {}),
    creado_en: row.creado_en,
    actualizado_en: row.actualizado_en,
  };
}

function parseActivo(raw, fallback = true) {
  if (raw === undefined) return fallback;
  if (typeof raw === 'boolean') return raw;
  if (raw === 1 || raw === '1' || raw === 'true') return true;
  if (raw === 0 || raw === '0' || raw === 'false') return false;
  throw unprocessable('El campo "activo" debe ser booleano.');
}

export async function listarTiposEquipo({ activos } = {}) {
  const soloActivos = activos === '1' || activos === 'true';
  const rows = await repoListarTipos(pool, { soloActivos });
  return rows.map(formatearTipo);
}

export async function crearTipoEquipo(body) {
  if (!isPlainObject(body)) {
    throw unprocessable('El cuerpo de la solicitud debe ser un objeto JSON.');
  }

  const nombre = requireText(body.nombre, 'nombre', 50);
  const activo = parseActivo(body.activo, true);

  const existente = await obtenerTipoPorNombre(pool, nombre);
  if (existente) {
    throw conflict(`Ya existe el tipo de equipo "${nombre}".`);
  }

  const id = await repoCrearTipo(pool, { nombre, activo });
  const creado = await obtenerTipoPorId(pool, id);
  return formatearTipo(creado);
}

export async function actualizarTipoEquipo(idRaw, body) {
  const id = parsePositiveInt(idRaw, 'id');
  if (!isPlainObject(body)) {
    throw unprocessable('El cuerpo de la solicitud debe ser un objeto JSON.');
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const actual = await obtenerTipoPorId(conn, id);
    if (!actual) {
      throw notFound('Tipo de equipo no encontrado.');
    }

    const nombre =
      body.nombre !== undefined
        ? requireText(body.nombre, 'nombre', 50)
        : actual.nombre;
    const activo = parseActivo(body.activo, Boolean(actual.activo));

    if (nombre !== actual.nombre) {
      const duplicado = await obtenerTipoPorNombre(conn, nombre, id);
      if (duplicado) {
        throw conflict(`Ya existe otro tipo de equipo con el nombre "${nombre}".`);
      }

      const enUso = await contarOrdenesPorTipo(conn, actual.nombre);
      if (enUso > 0) {
        await conn.execute(
          `UPDATE ordenes_servicio SET equipo_tipo = ? WHERE equipo_tipo = ?`,
          [nombre, actual.nombre]
        );
      }
    }

    await repoActualizarTipo(conn, id, { nombre, activo });
    const actualizado = await obtenerTipoPorId(conn, id);
    await conn.commit();
    return formatearTipo(actualizado);
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function eliminarTipoEquipo(idRaw) {
  const id = parsePositiveInt(idRaw, 'id');
  const actual = await obtenerTipoPorId(pool, id);
  if (!actual) {
    throw notFound('Tipo de equipo no encontrado.');
  }

  const enUso = await contarOrdenesPorTipo(pool, actual.nombre);
  if (enUso > 0) {
    throw conflict(
      `No se puede eliminar "${actual.nombre}" porque está usado en ${enUso} orden(es). Desactívalo en su lugar.`
    );
  }

  await repoEliminarTipo(pool, id);
  return { ok: true, id };
}
