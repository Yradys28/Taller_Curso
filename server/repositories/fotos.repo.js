export async function listarFotosPorOrden(executor, ordenId) {
  const [rows] = await executor.execute(
    `SELECT id, orden_id, ruta, creado_en
     FROM fotos_orden
     WHERE orden_id = ?
     ORDER BY id DESC`,
    [ordenId]
  );
  return rows;
}

export async function obtenerFotoPorId(executor, ordenId, fotoId) {
  const [rows] = await executor.execute(
    `SELECT id, orden_id, ruta, creado_en
     FROM fotos_orden
     WHERE id = ? AND orden_id = ?
     LIMIT 1`,
    [fotoId, ordenId]
  );
  return rows[0] || null;
}

export async function crearFoto(executor, ordenId, ruta) {
  const [result] = await executor.execute(
    `INSERT INTO fotos_orden (orden_id, ruta) VALUES (?, ?)`,
    [ordenId, ruta]
  );
  return result.insertId;
}

export async function eliminarFoto(executor, ordenId, fotoId) {
  const [result] = await executor.execute(
    `DELETE FROM fotos_orden WHERE id = ? AND orden_id = ?`,
    [fotoId, ordenId]
  );
  return result.affectedRows > 0;
}
