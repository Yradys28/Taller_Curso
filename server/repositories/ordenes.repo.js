import { conflict, notFound, unprocessable, forbidden } from '../utils/errors.js';

export async function listarOrdenes(executor, { q, estado, tecnico_id } = {}) {
  const conditions = [];
  const params = [];

  if (estado) {
    conditions.push('o.estado = ?');
    params.push(estado);
  }

  if (tecnico_id !== undefined) {
    if (tecnico_id === 'sin_asignar') {
      conditions.push('o.tecnico_id IS NULL');
    } else {
      conditions.push('o.tecnico_id = ?');
      params.push(tecnico_id);
    }
  }

  if (q) {
    const like = `%${q}%`;
    conditions.push(
      `(COALESCE(o.codigo, '') LIKE ? OR COALESCE(o.imei_serial, '') LIKE ? OR o.marca_modelo LIKE ? OR c.nombre LIKE ? OR c.telefono LIKE ? OR COALESCE(c.cedula, '') LIKE ?)`
    );
    params.push(like, like, like, like, like, like);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await executor.execute(
    `SELECT
       o.id, o.codigo, o.cliente_id, o.equipo_tipo, o.marca_modelo,
       o.imei_serial, o.estado, o.total_usd, o.abono_usd,
       ROUND(o.total_usd - o.abono_usd, 2) AS saldo_usd,
       o.creado_en, o.actualizado_en,
       c.nombre AS cliente_nombre, c.telefono AS cliente_telefono, c.cedula AS cliente_cedula,
       u.id AS tecnico_id, u.nombre AS tecnico_nombre, u.usuario AS tecnico_usuario
     FROM ordenes_servicio o
     INNER JOIN clientes c ON c.id = o.cliente_id
     LEFT JOIN usuarios u ON u.id = o.tecnico_id
     ${where}
     ORDER BY o.id DESC
     LIMIT 200`,
    params
  );
  return rows;
}

export async function obtenerOrdenDetallePorId(executor, id) {
  const [rows] = await executor.execute(
    `SELECT
       o.id, o.codigo, o.cliente_id, o.equipo_tipo, o.marca_modelo,
       o.imei_serial, o.clave_bloqueo, o.accesorios, o.estado_fisico, o.falla_reportada,
       o.diagnostico_tecnico, o.estado, o.total_usd, o.abono_usd,
       ROUND(o.total_usd - o.abono_usd, 2) AS saldo_usd,
       o.historial, o.creado_en, o.actualizado_en,
       c.nombre AS cliente_nombre, c.telefono AS cliente_telefono, c.cedula AS cliente_cedula,
       u.id AS tecnico_id, u.nombre AS tecnico_nombre, u.usuario AS tecnico_usuario
     FROM ordenes_servicio o
     INNER JOIN clientes c ON c.id = o.cliente_id
     LEFT JOIN usuarios u ON u.id = o.tecnico_id
     WHERE o.id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function obtenerOrdenForUpdate(executor, id) {
  const [rows] = await executor.execute(
    `SELECT id, codigo, estado, total_usd, abono_usd, historial, tecnico_id
     FROM ordenes_servicio
     WHERE id = ?
     LIMIT 1
     FOR UPDATE`,
    [id]
  );
  return rows[0] || null;
}

export async function crearOrden(executor, data) {
  const [result] = await executor.execute(
    `INSERT INTO ordenes_servicio (
       codigo, cliente_id, equipo_tipo, marca_modelo, imei_serial,
       clave_bloqueo, accesorios, estado_fisico, falla_reportada, diagnostico_tecnico,
       estado, total_usd, abono_usd, historial, tecnico_id
     ) VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'recibido', 0.00, ?, NULL)`,
    [
      data.cliente_id,
      data.equipo_tipo,
      data.marca_modelo,
      data.imei_serial,
      data.clave_bloqueo,
      data.accesorios,
      data.estado_fisico,
      data.falla_reportada,
      data.diagnostico_tecnico,
      data.abono_usd,
      JSON.stringify(data.historial),
    ]
  );
  return result.insertId;
}

export async function asignarCodigoOrden(executor, id, codigo) {
  await executor.execute(
    `UPDATE ordenes_servicio SET codigo = ? WHERE id = ?`,
    [codigo, id]
  );
}

export async function actualizarDatosOrden(executor, id, campos) {
  const entries = Object.entries(campos);
  if (entries.length === 0) return;
  const setClauses = entries.map(([col]) => `${col} = ?`).join(', ');
  const values = entries.map(([, val]) => val);
  await executor.execute(
    `UPDATE ordenes_servicio SET ${setClauses} WHERE id = ?`,
    [...values, id]
  );
}

export async function actualizarEstadoOrden(executor, id, estadoNuevo, historial) {
  await executor.execute(
    `UPDATE ordenes_servicio SET estado = ?, historial = ? WHERE id = ?`,
    [estadoNuevo, JSON.stringify(historial), id]
  );
}

export async function actualizarAbonoOrden(executor, id, abonoUsd) {
  await executor.execute(
    `UPDATE ordenes_servicio SET abono_usd = ? WHERE id = ?`,
    [abonoUsd, id]
  );
}

export async function recalcularTotalOrden(executor, ordenId) {
  await executor.execute(
    `UPDATE ordenes_servicio
     SET total_usd = COALESCE((SELECT SUM(subtotal_usd) FROM items_orden WHERE orden_id = ?), 0.00)
     WHERE id = ?`,
    [ordenId, ordenId]
  );
}

export async function obtenerConteoPorEstado(executor) {
  const [rows] = await executor.execute(
    `SELECT estado, COUNT(*) AS cantidad
     FROM ordenes_servicio
     GROUP BY estado`
  );
  return rows;
}

export async function obtenerTotalesResumen(executor) {
  const [rows] = await executor.execute(
    `SELECT
       COUNT(*) AS total_ordenes,
       SUM(CASE WHEN estado NOT IN ('entregado', 'cancelado') THEN 1 ELSE 0 END) AS ordenes_activas,
       SUM(CASE WHEN DATE(creado_en) = CURDATE() THEN 1 ELSE 0 END) AS ordenes_hoy,
       COALESCE(ROUND(SUM(CASE WHEN estado <> 'cancelado' THEN GREATEST(total_usd - abono_usd, 0) ELSE 0 END), 2), 0.00) AS saldo_pendiente_total,
       COALESCE(ROUND(SUM(CASE WHEN estado <> 'cancelado' THEN total_usd ELSE 0 END), 2), 0.00) AS facturado_total,
       COALESCE(ROUND(SUM(CASE WHEN estado <> 'cancelado' THEN abono_usd ELSE 0 END), 2), 0.00) AS cobrado_total
     FROM ordenes_servicio`
  );
  return rows[0];
}

export async function obtenerUltimasOrdenes(executor, limit = 5) {
  const [rows] = await executor.execute(
    `SELECT
       o.id, o.codigo, o.equipo_tipo, o.marca_modelo, o.imei_serial,
       o.estado, o.total_usd, o.abono_usd,
       ROUND(o.total_usd - o.abono_usd, 2) AS saldo_usd,
       o.creado_en, o.actualizado_en,
       c.nombre AS cliente_nombre, c.telefono AS cliente_telefone,
       u.id AS tecnico_id, u.nombre AS tecnico_nombre, u.usuario AS tecnico_usuario
     FROM ordenes_servicio o
     INNER JOIN clientes c ON c.id = o.cliente_id
     LEFT JOIN usuarios u ON u.id = o.tecnico_id
     ORDER BY o.actualizado_en DESC, o.id DESC
     LIMIT ?`,
    [Number(limit)]
  );
  return rows;
}

export async function obtenerTecnicosActivos(executor) {
  const [rows] = await executor.execute(
    `SELECT id, nombre, usuario FROM usuarios WHERE rol = 'tecnico' AND activo = 1 ORDER BY id ASC`
  );
  return rows;
}

export async function validarTecnicoActivo(executor, tecnicoId) {
  if (tecnicoId === null || tecnicoId === undefined) return true;
  const [rows] = await executor.execute(
    `SELECT id, nombre, usuario, rol, activo FROM usuarios WHERE id = ? LIMIT 1`,
    [tecnicoId]
  );
  return rows.length > 0 && rows[0].rol === 'tecnico' && rows[0].activo === 1;
}
