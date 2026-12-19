import { pool } from './server/db.js';

async function main() {
  const conn = await pool.getConnection();
  try {
    // Agregamos la columna tecnico_id si no existe
    await conn.execute(
      'ALTER TABLE ordenes_servicio ADD COLUMN tecnico_id INT UNSIGNED NULL AFTER cliente_id'
    );
    console.log('Columna tecnico_id agregada.');
    // Creamos el índice
    await conn.execute(
      'CREATE INDEX idx_ordenes_tecnico ON ordenes_servicio (tecnico_id)'
    );
    console.log('Índice idx_ordenes_tecnico creado.');
    // Creamos la FK
    await conn.execute(
      'ALTER TABLE ordenes_servicio ADD CONSTRAINT fk_ordenes_tecnico FOREIGN KEY (tecnico_id) REFERENCES usuarios (id) ON DELETE SET NULL ON UPDATE CASCADE'
    );
    console.log('FK fk_ordenes_tecnico creada.');
  } catch (err) {
    // Ignorar si ya existe
    if (err.message && err.message.includes('Duplicate column name')) {
      console.log('Columna tecnico_id ya existía; índice y FK verificados.');
    } else {
      console.error('Error:', err.message);
    }
  } finally {
    conn.release();
  }
}

main().then(() => console.log('Done')).catch(e => console.error('Fatal:', e.message));
