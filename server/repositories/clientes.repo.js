export async function buscarClientes(executor, q) {
  if (!q) {
    const [rows] = await executor.execute(
      `SELECT id, nombre, telefono, cedula, creado_en, actualizado_en
       FROM clientes
       ORDER BY id DESC
       LIMIT 100`
    );
    return rows;
  }

  const like = `%${q}%`;
  const [rows] = await executor.execute(
    `SELECT id, nombre, telefono, cedula, creado_en, actualizado_en
     FROM clientes
     WHERE nombre LIKE ? OR telefono LIKE ? OR COALESCE(cedula, '') LIKE ?
     ORDER BY nombre ASC
     LIMIT 100`,
    [like, like, like]
  );
  return rows;
}

export async function obtenerClientePorId(executor, id) {
  const [rows] = await executor.execute(
    `SELECT id, nombre, telefono, cedula, creado_en, actualizado_en
     FROM clientes
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function obtenerClientePorCedula(executor, cedula, excluirId = null) {
  if (!cedula) return null;
  if (excluirId) {
    const [rows] = await executor.execute(
      `SELECT id FROM clientes WHERE cedula = ? AND id <> ? LIMIT 1`,
      [cedula, excluirId]
    );
    return rows[0] || null;
  }
  const [rows] = await executor.execute(
    `SELECT id FROM clientes WHERE cedula = ? LIMIT 1`,
    [cedula]
  );
  return rows[0] || null;
}

export async function crearCliente(executor, { nombre, telefono, cedula }) {
  const [result] = await executor.execute(
    `INSERT INTO clientes (nombre, telefono, cedula) VALUES (?, ?, ?)`,
    [nombre, telefono, cedula]
  );
  return result.insertId;
}

export async function actualizarCliente(executor, id, { nombre, telefono, cedula }) {
  await executor.execute(
    `UPDATE clientes
     SET nombre = ?, telefono = ?, cedula = ?
     WHERE id = ?`,
    [nombre, telefono, cedula, id]
  );
}
