import { pool } from './server/db.js';

async function main() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query('SELECT id, codigo, tecnico_id FROM ordenes_servicio ORDER BY id LIMIT 10');
    console.log('Órdenes:', rows);
    const [cursor] = await conn.query('SELECT * FROM asignacion_cursor');
    console.log('Cursor:', cursor);
    const [tecnicos] = await conn.query('SELECT id, nombre, usuario FROM usuarios WHERE rol="tecnico" AND activo=1');
    console.log('Técnicos activos:', tecnicos);
  } finally {
    conn.release();
  }
}

main().then(() => console.log('Done')).catch(e => console.error('Fatal:', e.message));
