export async function listarTiposEquipo(executor, { soloActivos = false } = {}) {
  if (soloActivos) {
    const [rows] = await executor.execute(
      `SELECT id, nombre, activo, creado_en, actualizado_en
       FROM tipos_equipo
       WHERE activo = 1
       ORDER BY nombre ASC`
    );
    return rows;
  }

  const [rows] = await executor.execute(
    `SELECT t.id, t.nombre, t.activo, t.creado_en, t.actualizado_en,
            COUNT(o.id) AS total_ordenes
     FROM tipos_equipo t
     LEFT JOIN ordenes_servicio o ON o.equipo_tipo = t.nombre
     GROUP BY t.id
     ORDER BY t.activo DESC, t.nombre ASC`
  );
  return rows;
}

export async function obtenerTipoPorId(executor, id) {
  const [rows] = await executor.execute(
    `SELECT id, nombre, activo, creado_en, actualizado_en
     FROM tipos_equipo
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function obtenerTipoPorNombre(executor, nombre, excluirId = null) {
  if (excluirId) {
    const [rows] = await executor.execute(
      `SELECT id, nombre, activo FROM tipos_equipo WHERE nombre = ? AND id <> ? LIMIT 1`,
      [nombre, excluirId]
    );
    return rows[0] || null;
  }
  const [rows] = await executor.execute(
    `SELECT id, nombre, activo FROM tipos_equipo WHERE nombre = ? LIMIT 1`,
    [nombre]
  );
  return rows[0] || null;
}

export async function contarOrdenesPorTipo(executor, nombreTipo) {
  const [rows] = await executor.execute(
    `SELECT COUNT(*) AS total FROM ordenes_servicio WHERE equipo_tipo = ?`,
    [nombreTipo]
  );
  return Number(rows[0]?.total || 0);
}

export async function crearTipoEquipo(executor, { nombre, activo }) {
  const [result] = await executor.execute(
    `INSERT INTO tipos_equipo (nombre, activo) VALUES (?, ?)`,
    [nombre, activo ? 1 : 0]
  );
  return result.insertId;
}

export async function actualizarTipoEquipo(executor, id, { nombre, activo }) {
  await executor.execute(
    `UPDATE tipos_equipo SET nombre = ?, activo = ? WHERE id = ?`,
    [nombre, activo ? 1 : 0, id]
  );
}

export async function eliminarTipoEquipo(executor, id) {
  const [result] = await executor.execute(
    `DELETE FROM tipos_equipo WHERE id = ?`,
    [id]
  );
  return result.affectedRows > 0;
}
