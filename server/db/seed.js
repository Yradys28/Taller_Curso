import { pool } from '../db.js';
import { hashPassword } from '../utils/auth.js';

const USUARIOS_SEED = [
  {
    nombre: 'Administrador Taller',
    usuario: 'admin',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin2026!',
    rol: 'administrativo',
  },
  {
    nombre: 'Técnico de Servicio',
    usuario: 'tecnico',
    password: process.env.SEED_TECNICO_PASSWORD || 'Tecnico2026!',
    rol: 'tecnico',
    activo: true,
  },
  {
    nombre: 'Técnico 2',
    usuario: 'tecnico2',
    password: process.env.SEED_TECNICO2_PASSWORD || 'Tecnico2026!',
    rol: 'tecnico',
    activo: true,
  },
  {
    nombre: 'Técnico 3',
    usuario: 'tecnico3',
    password: process.env.SEED_TECNICO3_PASSWORD || 'Tecnico2026!',
    rol: 'tecnico',
    activo: true,
  },
];

const CLIENTES_SEED = [
  { nombre: 'Carlos Mendoza', telefono: '04141234567', cedula: 'V-18452310' },
  { nombre: 'María Gabriela Torres', telefono: '04129876543', cedula: 'V-22619044' },
  { nombre: 'José Gregorio Silva', telefono: '04245551234', cedula: 'V-15903821' },
  { nombre: 'Andrea Carolina Pérez', telefono: '04167778899', cedula: 'V-25104782' },
];

const ahora = new Date();
const haceHoras = (h) => new Date(ahora.getTime() - h * 3600 * 1000).toISOString();

const ORDENES_SEED = [
  {
    codigo: 'ORD-0001',
    clienteCedula: 'V-18452310',
    equipo_tipo: 'Celular',
    marca_modelo: 'Samsung Galaxy S23 Ultra (SM-S918B)',
    imei_serial: '352891104523190',
    clave_bloqueo: '2580',
    accesorios: 'Funda silicona negra, bandeja SIM',
    falla_reportada: 'Pantalla fracturada tras caída, táctil no responde en la zona inferior.',
    diagnostico_tecnico: 'Módulo AMOLED dañado; placa base y cámaras operativas.',
    estado: 'listo',
    abono_usd: 120.0,
    historial: [
      { estado_anterior: null, estado_nuevo: 'recibido', nota: 'Recepción de equipo', fecha: haceHoras(72) },
      { estado_anterior: 'recibido', estado_nuevo: 'diagnostico', nota: 'Prueba de pantalla y consumo', fecha: haceHoras(60) },
      { estado_anterior: 'diagnostico', estado_nuevo: 'aprobado', nota: 'Presupuesto aprobado por el cliente', fecha: haceHoras(48) },
      { estado_anterior: 'aprobado', estado_nuevo: 'en_reparacion', nota: 'Sustitución de módulo AMOLED', fecha: haceHoras(24) },
      { estado_anterior: 'en_reparacion', estado_nuevo: 'listo', nota: 'Control de calidad OK', fecha: haceHoras(3) },
    ],
    items: [
      { tipo: 'repuesto', descripcion: 'Pantalla AMOLED Samsung S23 Ultra original', cantidad: 1, precio_unitario_usd: 215.0 },
      { tipo: 'mano_obra', descripcion: 'Instalación, sellado y calibración táctil', cantidad: 1, precio_unitario_usd: 35.0 },
    ],
  },
  {
    codigo: 'ORD-0002',
    clienteCedula: 'V-22619044',
    equipo_tipo: 'Celular',
    marca_modelo: 'iPhone 13 (A2633)',
    imei_serial: '356741098234561',
    clave_bloqueo: '199402',
    accesorios: 'Sin accesorios',
    falla_reportada: 'No carga, el cable queda flojo en el puerto Lightning.',
    diagnostico_tecnico: 'Pin de carga con sulfato y desgaste en contactos internos.',
    estado: 'en_reparacion',
    abono_usd: 25.0,
    historial: [
      { estado_anterior: null, estado_nuevo: 'recibido', nota: 'Recepción de equipo', fecha: haceHoras(40) },
      { estado_anterior: 'recibido', estado_nuevo: 'diagnostico', nota: 'Inspección bajo microscopio', fecha: haceHoras(30) },
      { estado_anterior: 'diagnostico', estado_nuevo: 'aprobado', nota: 'Cliente aprueba reemplazo de flex', fecha: haceHoras(18) },
      { estado_anterior: 'aprobado', estado_nuevo: 'en_reparacion', nota: 'Desarmado e instalación de flex', fecha: haceHoras(6) },
    ],
    items: [
      { tipo: 'repuesto', descripcion: 'Flex puerto de carga Lightning iPhone 13', cantidad: 1, precio_unitario_usd: 28.0 },
      { tipo: 'mano_obra', descripcion: 'Cambio de flex de carga y limpieza ultrasónica', cantidad: 1, precio_unitario_usd: 22.0 },
    ],
  },
  {
    codigo: 'ORD-0003',
    clienteCedula: 'V-15903821',
    equipo_tipo: 'Celular',
    marca_modelo: 'Samsung Galaxy A54 5G (SM-A546E)',
    imei_serial: '359012348765432',
    clave_bloqueo: null,
    accesorios: 'Cargador original 25W',
    falla_reportada: 'Batería se descarga en menos de 2 horas y se calienta.',
    diagnostico_tecnico: 'Batería degradada (salud baja) y ligera sulfatación en conector.',
    estado: 'aprobado',
    abono_usd: 20.0,
    historial: [
      { estado_anterior: null, estado_nuevo: 'recibido', nota: 'Recepción de equipo', fecha: haceHoras(28) },
      { estado_anterior: 'recibido', estado_nuevo: 'diagnostico', nota: 'Test de descarga y amperímetro', fecha: haceHoras(20) },
      { estado_anterior: 'diagnostico', estado_nuevo: 'aprobado', nota: 'Aprobado con abono inicial', fecha: haceHoras(10) },
    ],
    items: [
      { tipo: 'repuesto', descripcion: 'Batería EB-BA546ABY 5000mAh', cantidad: 1, precio_unitario_usd: 26.5 },
      { tipo: 'mano_obra', descripcion: 'Reemplazo de batería y adhesivo posterior', cantidad: 1, precio_unitario_usd: 18.5 },
    ],
  },
  {
    codigo: 'ORD-0004',
    clienteCedula: 'V-25104782',
    equipo_tipo: 'Tablet',
    marca_modelo: 'Samsung Galaxy Tab S8 (SM-X700)',
    imei_serial: 'R52T309ABCD',
    clave_bloqueo: 'Patrón L',
    accesorios: 'S-Pen',
    falla_reportada: 'Enciende pero se reinicia en el logo después de una actualización.',
    diagnostico_tecnico: 'Posible corrupción de partición de sistema o falla en IC de energía.',
    estado: 'diagnostico',
    abono_usd: 0.0,
    historial: [
      { estado_anterior: null, estado_nuevo: 'recibido', nota: 'Recepción de equipo', fecha: haceHoras(14) },
      { estado_anterior: 'recibido', estado_nuevo: 'diagnostico', nota: 'En banco de pruebas', fecha: haceHoras(5) },
    ],
    items: [
      { tipo: 'mano_obra', descripcion: 'Revisión electrónica y reflasheo de firmware', cantidad: 1, precio_unitario_usd: 25.0 },
    ],
  },
  {
    codigo: 'ORD-0005',
    clienteCedula: 'V-18452310',
    equipo_tipo: 'Laptop',
    marca_modelo: 'Lenovo ThinkPad T14 Gen 2',
    imei_serial: 'PF3K9M21',
    clave_bloqueo: 'Sin clave',
    accesorios: 'Cargador USB-C 65W',
    falla_reportada: 'Mantenimiento preventivo y cambio de pasta térmica.',
    diagnostico_tecnico: null,
    estado: 'recibido',
    abono_usd: 0.0,
    historial: [
      { estado_anterior: null, estado_nuevo: 'recibido', nota: 'Recepción de equipo', fecha: haceHoras(2) },
    ],
    items: [
      { tipo: 'repuesto', descripcion: 'Pasta térmica Arctic MX-4 (aplicación)', cantidad: 1, precio_unitario_usd: 10.0 },
      { tipo: 'mano_obra', descripcion: 'Limpieza interna y mantenimiento preventivo', cantidad: 1, precio_unitario_usd: 30.0 },
    ],
  },
];

async function seed() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const clienteIdsPorCedula = new Map();
    let clientesInsertados = 0;

    for (const c of CLIENTES_SEED) {
      const [existentes] = await conn.execute(
        'SELECT id FROM clientes WHERE cedula = ? LIMIT 1',
        [c.cedula]
      );

      if (existentes.length > 0) {
        clienteIdsPorCedula.set(c.cedula, existentes[0].id);
      } else {
        const [res] = await conn.execute(
          'INSERT INTO clientes (nombre, telefono, cedula) VALUES (?, ?, ?)',
          [c.nombre, c.telefono, c.cedula]
        );
        clienteIdsPorCedula.set(c.cedula, res.insertId);
        clientesInsertados += 1;
      }
    }

    let ordenesInsertadas = 0;

    for (const o of ORDENES_SEED) {
      const [existentes] = await conn.execute(
        'SELECT id FROM ordenes_servicio WHERE codigo = ? LIMIT 1',
        [o.codigo]
      );

      if (existentes.length > 0) {
        continue;
      }

      const clienteId = clienteIdsPorCedula.get(o.clienteCedula);
      const [resOrden] = await conn.execute(
        `INSERT INTO ordenes_servicio (
          codigo, cliente_id, equipo_tipo, marca_modelo, imei_serial,
          clave_bloqueo, accesorios, falla_reportada, diagnostico_tecnico,
          estado, total_usd, abono_usd, historial
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.00, ?, ?)`,
        [
          o.codigo,
          clienteId,
          o.equipo_tipo,
          o.marca_modelo,
          o.imei_serial,
          o.clave_bloqueo,
          o.accesorios,
          o.falla_reportada,
          o.diagnostico_tecnico,
          o.estado,
          o.abono_usd,
          JSON.stringify(o.historial),
        ]
      );

      const ordenId = resOrden.insertId;

      for (const item of o.items) {
        await conn.execute(
          `INSERT INTO items_orden (orden_id, tipo, descripcion, cantidad, precio_unitario_usd)
           VALUES (?, ?, ?, ?, ?)`,
          [ordenId, item.tipo, item.descripcion, item.cantidad, item.precio_unitario_usd]
        );
      }

      await conn.execute(
        `UPDATE ordenes_servicio
         SET total_usd = COALESCE((SELECT SUM(subtotal_usd) FROM items_orden WHERE orden_id = ?), 0.00)
         WHERE id = ?`,
        [ordenId, ordenId]
      );

      ordenesInsertadas += 1;
    }

    // Semilla idempotente de usuarios: busca si existen ya por username; solo inserta si no hay ninguno
    let usuariosInsertados = 0;
    for (const u of USUARIOS_SEED) {
      const [existentes] = await conn.execute(
        'SELECT id FROM usuarios WHERE usuario = ? LIMIT 1',
        [u.usuario]
      );
      if (existentes.length === 0) {
        await conn.execute(
          'INSERT INTO usuarios (nombre, usuario, password_hash, rol, activo) VALUES (?, ?, ?, ?, 1)',
          [u.nombre, u.usuario, hashPassword(u.password), u.rol]
        );
        usuariosInsertados += 1;
      }
    }

    // Distribución Round-Robin SOLO de órdenes con tecnico_id IS NULL (sin tocar las ya asignadas)
    const [rows] = await conn.execute(
      'SELECT id FROM ordenes_servicio WHERE tecnico_id IS NULL ORDER BY id ASC'
    );
    const ordenesSinAsignar = rows.map(r => r.id);

    // Obtener técnicos activos en orden de id
    const [tecnicos] = await conn.execute(
      'SELECT id, nombre, usuario FROM usuarios WHERE rol = "tecnico" AND activo = 1 ORDER BY id ASC'
    );

    if (tecnicos.length > 0) {
      // Reutilizar el último tecnico_id ya guardado en el cursor para continuidad
      const [cursorRows] = await conn.execute(
        'SELECT ultimo_tecnico_id FROM asignacion_cursor WHERE id = 1 LIMIT 1'
      );
      let ultimoTecnicoId = null;
      if (cursorRows.length > 0 && cursorRows[0].ultimo_tecnico_id !== null) {
        ultimoTecnicoId = cursorRows[0].ultimo_tecnico_id;
      }

      // Si tenemos cursor guardado, empezar a partir de ese id; si no, empezar desde el primero (NULL para asignar el primero)
      let cursor = ultimoTecnicoId;

      for (const ordenId of ordenesSinAsignar) {
        if (cursor === null) {
          // Sin cursor o al inicio: elige el primero de la lista de técnicos
          cursor = tecnicos[0].id;
        } else {
          // Busca el primer técnico con id > cursor
          let siguiente = null;
          for (const t of tecnicos) {
            if (t.id > cursor) {
              siguiente = t.id;
              break;
            }
          }
          if (siguiente !== null) {
            cursor = siguiente;
          } else {
            // Regresamos al primero (reinicio de ciclo)
            cursor = tecnicos[0].id;
          }
        }

        await conn.execute(
          'UPDATE ordenes_servicio SET tecnico_id = ? WHERE id = ?',
          [cursor, ordenId]
        );

        // Avanzar el cursor guardado
        await conn.execute(
          'UPDATE asignacion_cursor SET ultimo_tecnico_id = ?, actualizado_en = CURRENT_TIMESTAMP WHERE id = 1',
          [cursor]
        );
      }
    }

    await conn.commit();
    console.log(
      `Seed completado (idempotente). Nuevos clientes: ${clientesInsertados}, nuevas órdenes: ${ordenesInsertadas}, nuevos usuarios: ${usuariosInsertados}.`
    );
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

seed().catch((err) => {
  console.error('Error al ejecutar seed:', err.message);
  process.exit(1);
});
