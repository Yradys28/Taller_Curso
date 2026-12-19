export async function listarItemsPorOrden(executor, ordenId) {
  const [rows] = await executor.execute(
    `SELECT id, orden_id, tipo, descripcion, cantidad, precio_unitario_usd, subtotal_usd, creado_en
     FROM items_orden
     WHERE orden_id = ?
     ORDER BY id ASC`,
    [ordenId]
  );
  return rows;
}

export async function obtenerItemPorId(executor, ordenId, itemId) {
  const [rows] = await executor.execute(
    `SELECT id, orden_id, tipo, descripcion, cantidad, precio_unitario_usd, subtotal_usd, creado_en
     FROM items_orden
     WHERE id = ? AND orden_id = ?
     LIMIT 1`,
    [itemId, ordenId]
  );
  return rows[0] || null;
}

export async function crearItem(executor, ordenId, { tipo, descripcion, cantidad, precio_unitario_usd }) {
  const [result] = await executor.execute(
    `INSERT INTO items_orden (orden_id, tipo, descripcion, cantidad, precio_unitario_usd)
     VALUES (?, ?, ?, ?, ?)`,
    [ordenId, tipo, descripcion, cantidad, precio_unitario_usd]
  );
  return result.insertId;
}

export async function actualizarItem(executor, ordenId, itemId, { tipo, descripcion, cantidad, precio_unitario_usd }) {
  await executor.execute(
    `UPDATE items_orden
     SET tipo = ?, descripcion = ?, cantidad = ?, precio_unitario_usd = ?
     WHERE id = ? AND orden_id = ?`,
    [tipo, descripcion, cantidad, precio_unitario_usd, itemId, ordenId]
  );
}

export async function eliminarItem(executor, ordenId, itemId) {
  const [result] = await executor.execute(
    `DELETE FROM items_orden WHERE id = ? AND orden_id = ?`,
    [itemId, ordenId]
  );
  return result.affectedRows > 0;
}
