import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationsDir = path.join(__dirname, 'migrations');

async function migrate() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD ?? '';
  const dbName = process.env.DB_NAME || 'tallerjy';

  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error(`Nombre de base de datos inválido: ${dbName}`);
  }

  let conn;
  try {
    conn = await mysql.createConnection({
      host,
      port,
      user,
      password,
      multipleStatements: true,
    });

    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await conn.changeUser({ database: dbName });

    const files = (await fs.readdir(migrationsDir))
      .filter((f) => f.endsWith('.sql'))
      .sort();

    if (files.length === 0) {
      console.log('No se encontraron archivos de migración.');
      return;
    }

    for (const file of files) {
      const sql = await fs.readFile(path.join(migrationsDir, file), 'utf8');
      await conn.query(sql);
      console.log(`Migración aplicada: ${file}`);
    }

    console.log(`Base de datos "${dbName}" migrada correctamente.`);
  } finally {
    if (conn) await conn.end();
  }
}

migrate().catch((err) => {
  console.error('Error al ejecutar migraciones:', err.message);
  process.exit(1);
});
