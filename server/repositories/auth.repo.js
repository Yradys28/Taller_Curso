export async function obtenerUsuarioPorUsername(executor, usuario) {
  const [rows] = await executor.execute(
    `SELECT id, nombre, usuario, password_hash, rol, activo, creado_en, actualizado_en
     FROM usuarios
     WHERE usuario = ?
     LIMIT 1`,
    [usuario]
  );
  return rows[0] || null;
}

export async function obtenerUsuarioPublicoPorId(executor, id) {
  const [rows] = await executor.execute(
    `SELECT id, nombre, usuario, rol, activo, creado_en, actualizado_en
     FROM usuarios
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function obtenerUsuarioPorUsernameExcluyendo(executor, usuario, excluirId) {
  const [rows] = await executor.execute(
    `SELECT id FROM usuarios WHERE usuario = ? AND id <> ? LIMIT 1`,
    [usuario, excluirId]
  );
  return rows[0] || null;
}

export async function listarUsuarios(executor) {
  const [rows] = await executor.execute(
    `SELECT id, nombre, usuario, rol, activo, creado_en, actualizado_en
     FROM usuarios
     ORDER BY activo DESC, rol ASC, nombre ASC`
  );
  return rows;
}

export async function crearUsuario(executor, { nombre, usuario, password_hash, rol, activo }) {
  const [result] = await executor.execute(
    `INSERT INTO usuarios (nombre, usuario, password_hash, rol, activo)
     VALUES (?, ?, ?, ?, ?)`,
    [nombre, usuario, password_hash, rol, activo ? 1 : 0]
  );
  return result.insertId;
}

export async function actualizarUsuario(executor, id, campos) {
  const entries = Object.entries(campos);
  if (entries.length === 0) return;
  const setClauses = entries.map(([col]) => `${col} = ?`).join(', ');
  const values = entries.map(([, val]) => val);
  await executor.execute(
    `UPDATE usuarios SET ${setClauses} WHERE id = ?`,
    [...values, id]
  );
}

export async function crearSesion(executor, { token_hash, usuario_id, expira_en }) {
  const [result] = await executor.execute(
    `INSERT INTO sesiones (token_hash, usuario_id, expira_en)
     VALUES (?, ?, ?)`,
    [token_hash, usuario_id, expira_en]
  );
  return result.insertId;
}

export async function obtenerSesionActiva(executor, tokenHash) {
  const [rows] = await executor.execute(
    `SELECT
       s.id AS sesion_id,
       s.expira_en,
       u.id,
       u.nombre,
       u.usuario,
       u.rol,
       u.activo
     FROM sesiones s
     INNER JOIN usuarios u ON u.id = s.usuario_id
     WHERE s.token_hash = ?
       AND s.expira_en > UTC_TIMESTAMP()
       AND u.activo = 1
     LIMIT 1`,
    [tokenHash]
  );
  return rows[0] || null;
}

export async function eliminarSesionPorHash(executor, tokenHash) {
  await executor.execute(
    `DELETE FROM sesiones WHERE token_hash = ?`,
    [tokenHash]
  );
}

export async function eliminarSesionesPorUsuario(executor, usuarioId) {
  await executor.execute(
    `DELETE FROM sesiones WHERE usuario_id = ?`,
    [usuarioId]
  );
}

export async function limpiarSesionesExpiradas(executor) {
  await executor.execute(
    `DELETE FROM sesiones WHERE expira_en <= UTC_TIMESTAMP()`
  );
}
