import { pool } from '../db.js';
import { conflict, notFound, unprocessable, forbidden } from '../utils/errors.js';
import {
  ESTADOS_ORDEN,
  esEstadoTerminal,
  esEstadoValido,
  obtenerTransiciones,
  puedeTransicionar,
} from '../utils/estados.js';
import {
  cleanText,
  isPlainObject,
  parseHistorial,
  parseMonto,
  parsePositiveInt,
  requireText,
  round2,
} from '../utils/validators.js';
import {
  crearCliente as repoCrearCliente,
  obtenerClientePorCedula,
  obtenerClientePorId,
} from '../repositories/clientes.repo.js';
import {
  actualizarAbonoOrden,
  actualizarDatosOrden,
  actualizarEstadoOrden,
  asignarCodigoOrden,
  crearOrden as repoCrearOrden,
  listarOrdenes as repoListarOrdenes,
  obtenerConteoPorEstado,
  obtenerOrdenDetallePorId,
  obtenerOrdenForUpdate,
  obtenerTotalesResumen,
  obtenerUltimasOrdenes,
  recalcularTotalOrden,
  obtenerTecnicosActivos,
  validarTecnicoActivo,
} from '../repositories/ordenes.repo.js';
import {
  actualizarItem as repoActualizarItem,
  crearItem as repoCrearItem,
  eliminarItem as repoEliminarItem,
  listarItemsPorOrden,
  obtenerItemPorId,
} from '../repositories/items.repo.js';
import { obtenerTipoPorNombre } from '../repositories/tiposEquipo.repo.js';
import { listarFotosPorOrden } from '../repositories/fotos.repo.js';
import { forbidden as authForbidden } from '../utils/errors.js';

const TIPOS_ITEM = new Set(['repuesto', 'mano_obra']);

const CAMPOS_EDITABLES_ORDEN = [
  ['equipo_tipo', 50, true],
  ['marca_modelo', 120, true],
  ['imei_serial', 60, false],
  ['clave_bloqueo', 60, false],
  ['accesorios', 255, false],
  ['estado_fisico', 2000, false],
  ['falla_reportada', 5000, true],
  ['diagnostico_tecnico', 5000, false],
];

function validarItemPayload(body = {}) {
  const tipo = String(body.tipo || '').trim();
  if (!TIPOS_ITEM.has(tipo)) {
    throw unprocessable('El campo "tipo" debe ser "repuesto" o "mano_obra".');
  }
  const descripcion = requireText(body.descripcion, 'descripcion', 180);
  const cantidad = body.cantidad === undefined ? 1 : parseMonto(body.cantidad, 'cantidad', { permitirCero: false });
  const precio_unitario_usd = parseMonto(body.precio_unitario_usd, 'precio_unitario_usd', { permitirCero: true });
  return { tipo, descripcion, cantidad, precio_unitario_usd };
}

function formatearOrdenLista(row) {
  return {
    id: row.id,
    codigo: row.codigo,
    cliente_id: row.cliente_id,
    equipo_tipo: row.equipo_tipo,
    marca_modelo: row.marca_modelo,
    imei_serial: row.imei_serial,
    estado: row.estado,
    total_usd: round2(row.total_usd),
    abono_usd: round2(row.abono_usd),
    saldo_usd: round2(row.saldo_usd),
    creado_en: row.creado_en,
    actualizado_en: row.actualizado_en,
    cliente: {
      id: row.cliente_id,
      nombre: row.cliente_nombre,
      telefono: row.cliente_telefono,
      cedula: row.cliente_cedula,
    },
    tecnico: row.tecnico_id !== null ? { id: row.tecnico_id, nombre: row.tecnico_nombre, usuario: row.tecnico_usuario } : null,
  };
}

function formatearOrdenDetalle(row, items, fotos = []) {
  return {
    id: row.id,
    codigo: row.codigo,
    cliente_id: row.cliente_id,
    equipo_tipo: row.equipo_tipo,
    marca_modelo: row.marca_modelo,
    imei_serial: row.imei_serial,
    clave_bloqueo: row.clave_bloqueo,
    accesorios: row.accesorios,
    estado_fisico: row.estado_fisico,
    falla_reportada: row.falla_reportada,
    diagnostico_tecnico: row.diagnostico_tecnico,
    estado: row.estado,
    total_usd: round2(row.total_usd),
    abono_usd: round2(row.abono_usd),
    saldo_usd: round2(row.saldo_usd),
    historial: parseHistorial(row.historial),
    transiciones_permitidas: obtenerTransiciones(row.estado),
    creado_en: row.creado_en,
    actualizado_en: row.actualizado_en,
    cliente: {
      id: row.cliente_id,
      nombre: row.cliente_nombre,
      telefono: row.cliente_telefono,
      cedula: row.cliente_cedula,
    },
    tecnico: row.tecnico_id !== null ? { id: row.tecnico_id, nombre: row.tecnico_nombre, usuario: row.tecnico_usuario } : null,
    items: items.map((item) => ({
      ...item,
      cantidad: round2(item.cantidad),
      precio_unitario_usd: round2(item.precio_unitario_usd),
      subtotal_usd: round2(item.subtotal_usd),
    })),
    fotos,
  };
}

async function cargarDetalleConExecutor(executor, id) {
  const orden = await obtenerOrdenDetallePorId(executor, id);
  if (!orden) {
    throw notFound('Orden de servicio no encontrada.');
  }
  const items = await listarItemsPorOrden(executor, id);
  const fotos = await listarFotosPorOrden(executor, id);
  return formatearOrdenDetalle(orden, items, fotos);
}

export async function listarOrdenes({ q: qRaw, estado: estadoRaw, tecnico_id: tecnicoIdRaw } = {}) {
  const q = cleanText(qRaw, 120) || '';
  const estado = cleanText(estadoRaw, 30) || '';
  const tecnicoId = tecnicoIdRaw !== undefined ? String(tecnicoIdRaw).trim() : '';

  if (estado && !esEstadoValido(estado)) {
    throw unprocessable(`Estado de filtro inválido: "${estado}".`);
  }

  const rows = await repoListarOrdenes(pool, { q, estado, tecnico_id: tecnicoId });
  return rows.map(formatearOrdenLista);
}

export async function obtenerOrdenPorId(idRaw) {
  const id = parsePositiveInt(idRaw, 'id');
  return cargarDetalleConExecutor(pool, id);
}

export async function crearOrden(body, user) {
  if (!isPlainObject(body)) {
    throw unprocessable('El cuerpo de la solicitud debe ser un objeto JSON.');
  }

  const equipo_tipo = requireText(body.equipo_tipo, 'equipo_tipo', 50);
  const marca_modelo = requireText(body.marca_modelo, 'marca_modelo', 120);
  const imei_serial = cleanText(body.imei_serial, 60);
  const clave_bloqueo = cleanText(body.clave_bloqueo, 60);
  const accesorios = cleanText(body.accesorios, 255);
  const estado_fisico = cleanText(body.estado_fisico, 2000);
  const falla_reportada = requireText(body.falla_reportada, 'falla_reportada', 5000);
  const diagnostico_tecnico = cleanText(body.diagnostico_tecnico, 5000);
  const abono_usd =
    body.abono_usd === undefined || body.abono_usd === null || body.abono_usd === ''
      ? 0
      : parseMonto(body.abono_usd, 'abono_usd', { permitirCero: true });

  const itemsIniciales = Array.isArray(body.items) ? body.items.map(validarItemPayload) : [];
  if (body.items !== undefined && !Array.isArray(body.items)) {
    throw unprocessable('El campo "items" debe ser un arreglo.');
  }

  const notaInicial = cleanText(body.nota, 250) || 'Recepción de equipo';

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const tipoEquipo = await obtenerTipoPorNombre(conn, equipo_tipo);
    if (!tipoEquipo || !tipoEquipo.activo) {
      throw unprocessable(`El tipo de equipo "${equipo_tipo}" no existe o está inactivo.`);
    }

    let clienteId;
    if (body.cliente_id !== undefined && body.cliente_id !== null && body.cliente_id !== '') {
      clienteId = parsePositiveInt(body.cliente_id, 'cliente_id');
      const cliente = await obtenerClientePorId(conn, clienteId);
      if (!cliente) {
        throw notFound('El cliente especificado no existe.');
      }
    } else if (isPlainObject(body.cliente)) {
      const nombre = requireText(body.cliente.nombre, 'cliente.nombre', 120);
      const telefono = requireText(body.cliente.telefono, 'cliente.telefono', 30);
      const cedula = cleanText(body.cliente.cedula, 30);

      if (cedula) {
        const duplicado = await obtenerClientePorCedula(conn, cedula);
        if (duplicado) {
          throw conflict(`Ya existe un cliente registrado con la cédula "${cedula}".`);
        }
      }
      clienteId = await repoCrearCliente(conn, { nombre, telefono, cedula });
    } else {
      throw unprocessable('Debe indicar un "cliente_id" existente o los datos del objeto "cliente".');
    }

    // --- Lógica Round-Robin de asignación de técnico ---
    let tecnicoIdFinal = null;
    let notaHistorial = 'Recepción de equipo';

    // Si el usuario es admin y envió tecnico_id manual, lo validamos y usamos ese (sin mover cursor)
    // El admin puede pasar tecnico_id en el body; lo validamos aquí abajo
    // Si el usuario es tecnico, no debería llegar aquí (RBAC en ruta), pero por seguridad lo dejamos pasar

    // Bloqueo de fila del cursor
    const [cursorRows] = await conn.execute(
      'SELECT ultimo_tecnico_id FROM asignacion_cursor WHERE id = 1 FOR UPDATE'
    );
    let ultimoTecnicoId = null;
    if (cursorRows.length > 0 && cursorRows[0].ultimo_tecnico_id !== null) {
      ultimoTecnicoId = cursorRows[0].ultimo_tecnico_id;
    }

    // Obtener técnicos activos ordenados
    const tecnicosActivos = await obtenerTecnicosActivos(conn);
    const tieneTecnicos = tecnicosActivos.length > 0;

    if (tieneTecnicos) {
      // Validar si se envió tecnico_id manual (solo admin; si viene de req.body y es válido, lo usamos sin tocar cursor)
      let tecnicoIdManual = null;
      if (body.tecnico_id !== undefined && body.tecnico_id !== null) {
        tecnicoIdManual = parsePositiveInt(body.tecnico_id, 'tecnico_id');
        const valido = await validarTecnicoActivo(conn, tecnicoIdManual);
        if (!valido) {
          throw unprocessable('El técnico especificado no existe, no tiene rol "tecnico" o está inactivo.');
        }
        // Si es válido manual, usamos ese y NO actualizamos el cursor automático
        tecnicoIdFinal = tecnicoIdManual;
        notaHistorial = `Recepción de equipo · Asignado a ${tecnicosActivos.find(t => t.id === tecnicoIdManual).nombre}`;
      } else {
        // Sin envío manual: aplicar Round-Robin
        if (!ultimoTecnicoId) {
          // Cursor NULL o inexistente: empezamos desde el primero
          tecnicoIdFinal = tecnicosActivos[0].id;
        } else {
          // Buscamos el primer técnico con id > ultimoTecnicoId
          let siguiente = null;
          for (const t of tecnicosActivos) {
            if (t.id > ultimoTecnicoId) {
              siguiente = t.id;
              break;
            }
          }
          if (siguiente !== null) {
            tecnicoIdFinal = siguiente;
          } else {
            // Al final del ciclo: reiniciamos desde el primero
            tecnicoIdFinal = tecnicosActivos[0].id;
          }
        }
        // Actualizar cursor
        await conn.execute(
          'UPDATE asignacion_cursor SET ultimo_tecnico_id = ?, actualizado_en = CURRENT_TIMESTAMP WHERE id = 1',
          [tecnicoIdFinal]
        );
        const nombreTecnico = tecnicosActivos.find(t => t.id === tecnicoIdFinal).nombre;
        notaHistorial = `Recepción de equipo · Asignado a ${nombreTecnico}`;
      }
    } else {
      // No hay técnicos activos: tecnico_id se queda NULL, la orden se crea igual
      notaHistorial = 'Recepción de equipo';
    }

    const historialInicial = [
      {
        estado_anterior: null,
        estado_nuevo: 'recibido',
        nota: notaHistorial,
        fecha: new Date().toISOString(),
      },
    ];

    const ordenId = await repoCrearOrden(conn, {
      cliente_id: clienteId,
      equipo_tipo,
      marca_modelo,
      imei_serial,
      clave_bloqueo,
      accesorios,
      estado_fisico,
      falla_reportada,
      diagnostico_tecnico,
      abono_usd,
      historial: historialInicial,
      tecnico_id: tecnicoIdFinal,  // <-- importante: incluimos en INSERT
    });

    const codigo = `ORD-${String(ordenId).padStart(4, '0')}`;
    await asignarCodigoOrden(conn, ordenId, codigo);

    for (const item of itemsIniciales) {
      await repoCrearItem(conn, ordenId, item);
    }

    if (itemsIniciales.length > 0) {
      await recalcularTotalOrden(conn, ordenId);
    }

    const detalle = await cargarDetalleConExecutor(conn, ordenId);
    await conn.commit();
    return detalle;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function actualizarOrden(idRaw, body) {
  const id = parsePositiveInt(idRaw, 'id');
  if (!isPlainObject(body)) {
    throw unprocessable('El cuerpo de la solicitud debe ser un objeto JSON.');
  }

  const cambios = {};
  for (const [campo, maxLen, obligatorio] of CAMPOS_EDITABLES_ORDEN) {
    if (Object.prototype.hasOwnProperty.call(body, campo)) {
      cambios[campo] = obligatorio
        ? requireText(body[campo], campo, maxLen)
        : cleanText(body[campo], maxLen);
    }
  }

  if (Object.keys(cambios).length === 0) {
    throw unprocessable('No se proporcionaron campos válidos para actualizar.');
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const orden = await obtenerOrdenForUpdate(conn, id);
    if (!orden) {
      throw notFound('Orden de servicio no encontrada.');
    }

    await actualizarDatosOrden(conn, id, cambios);
    const detalle = await cargarDetalleConExecutor(conn, id);
    await conn.commit();
    return detalle;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function cambiarEstadoOrden(idRaw, body) {
  const id = parsePositiveInt(idRaw, 'id');
  if (!isPlainObject(body)) {
    throw unprocessable('El cuerpo de la solicitud debe ser un objeto JSON.');
  }

  const estadoNuevo = String(body.estado || '').trim();
  if (!esEstadoValido(estadoNuevo)) {
    throw unprocessable(`Estado inválido: "${estadoNuevo}".`);
  }
  const nota = cleanText(body.nota, 250) || `Cambio de estado a ${estadoNuevo}`;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const orden = await obtenerOrdenForUpdate(conn, id);
    if (!orden) {
      throw notFound('Orden de servicio no encontrada.');
    }

    if (orden.estado === estadoNuevo) {
      throw conflict(`La orden ya se encuentra en estado "${estadoNuevo}".`);
    }

    if (!puedeTransicionar(orden.estado, estadoNuevo)) {
      throw conflict(
        `Transición de estado inválida: no se puede pasar de "${orden.estado}" a "${estadoNuevo}".`,
        { transiciones_permitidas: obtenerTransiciones(orden.estado) }
      );
    }

    const historial = parseHistorial(orden.historial);
    historial.push({
      estado_anterior: orden.estado,
      estado_nuevo: estadoNuevo,
      nota,
      fecha: new Date().toISOString(),
    });

    await actualizarEstadoOrden(conn, id, estadoNuevo, historial);
    const detalle = await cargarDetalleConExecutor(conn, id);
    await conn.commit();
    return detalle;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function registrarAbonoOrden(idRaw, body) {
  const id = parsePositiveInt(idRaw, 'id');
  if (!isPlainObject(body)) {
    throw unprocessable('El cuerpo de la solicitud debe ser un objeto JSON.');
  }

  const modo = body.modo === undefined ? 'set' : String(body.modo).trim();
  if (modo !== 'set' && modo !== 'add') {
    throw unprocessable('El campo "modo" debe ser "set" o "add".');
  }

  const monto = parseMonto(body.monto_usd, 'monto_usd', { permitirCero: modo === 'set' });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const orden = await obtenerOrdenForUpdate(conn, id);
    if (!orden) {
      throw notFound('Orden de servicio no encontrada.');
    }

    const nuevoAbono = modo === 'add' ? round2(Number(orden.abono_usd) + monto) : monto;
    if (nuevoAbono < 0) {
      throw unprocessable('El abono resultante no puede ser negativo.');
    }

    await actualizarAbonoOrden(conn, id, nuevoAbono);
    const detalle = await cargarDetalleConExecutor(conn, id);
    await conn.commit();
    return detalle;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function agregarItemOrden(idRaw, body) {
  const ordenId = parsePositiveInt(idRaw, 'id');
  const itemData = validarItemPayload(body);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const orden = await obtenerOrdenForUpdate(conn, ordenId);
    if (!orden) {
      throw notFound('Orden de servicio no encontrada.');
    }
    if (esEstadoTerminal(orden.estado)) {
      throw conflict(`No se pueden agregar ítems a una orden en estado "${orden.estado}".`);
    }

    await repoCrearItem(conn, ordenId, itemData);
    await recalcularTotalOrden(conn, ordenId);
    const detalle = await cargarDetalleConExecutor(conn, ordenId);
    await conn.commit();
    return detalle;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function editarItemOrden(idRaw, itemIdRaw, body) {
  const ordenId = parsePositiveInt(idRaw, 'id');
  const itemId = parsePositiveInt(itemIdRaw, 'itemId');
  const itemData = validarItemPayload(body);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const orden = await obtenerOrdenForUpdate(conn, ordenId);
    if (!orden) {
      throw notFound('Orden de servicio no encontrada.');
    }
    if (esEstadoTerminal(orden.estado)) {
      throw conflict(`No se pueden modificar ítems de una orden en estado "${orden.estado}".`);
    }

    const existente = await obtenerItemPorId(conn, ordenId, itemId);
    if (!existente) {
      throw notFound('Ítem de presupuesto no encontrado en esta orden.');
    }

    await repoActualizarItem(conn, ordenId, itemId, itemData);
    await recalcularTotalOrden(conn, ordenId);
    const detalle = await cargarDetalleConExecutor(conn, ordenId);
    await conn.commit();
    return detalle;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function eliminarItemOrden(idRaw, itemIdRaw) {
  const ordenId = parsePositiveInt(idRaw, 'id');
  const itemId = parsePositiveInt(itemIdRaw, 'itemId');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const orden = await obtenerOrdenForUpdate(conn, ordenId);
    if (!orden) {
      throw notFound('Orden de servicio no encontrada.');
    }
    if (esEstadoTerminal(orden.estado)) {
      throw conflict(`No se pueden eliminar ítems de una orden en estado "${orden.estado}".`);
    }

    const eliminado = await repoEliminarItem(conn, ordenId, itemId);
    if (!eliminado) {
      throw notFound('Ítem de presupuesto no encontrado en esta orden.');
    }

    await recalcularTotalOrden(conn, ordenId);
    const detalle = await cargarDetalleConExecutor(conn, ordenId);
    await conn.commit();
    return detalle;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function obtenerResumen({ incluirFinanzas = true } = {}) {
  const [conteos, totales, ultimas] = await Promise.all([
    obtenerConteoPorEstado(pool),
    obtenerTotalesResumen(pool),
    obtenerUltimasOrdenes(pool, 5),
  ]);

  const por_estado = Object.fromEntries(ESTADOS_ORDEN.map((e) => [e, 0]));
  for (const row of conteos) {
    if (row.estado in por_estado) {
      por_estado[row.estado] = Number(row.cantidad);
    }
  }

  return {
    total_ordenes: Number(totales.total_ordenes || 0),
    ordenes_activas: Number(totales.ordenes_activas || 0),
    ordenes_hoy: Number(totales.ordenes_hoy || 0),
    ...(incluirFinanzas
      ? {
          saldo_pendiente_total: round2(totales.saldo_pendiente_total || 0),
          facturado_total: round2(totales.facturado_total || 0),
          cobrado_total: round2(totales.cobrado_total || 0),
        }
      : {
          saldo_pendiente_total: null,
          facturado_total: null,
          cobrado_total: null,
        }),
    por_estado,
    ultimas_ordenes: ultimas.map((r) => ({
      id: r.id,
      codigo: r.codigo,
      equipo_tipo: r.equipo_tipo,
      marca_modelo: r.marca_modelo,
      imei_serial: r.imei_serial,
      estado: r.estado,
      total_usd: round2(r.total_usd),
      abono_usd: round2(r.abono_usd),
      saldo_usd: round2(r.saldo_usd),
      creado_en: r.creado_en,
      actualizado_en: r.actualizado_en,
      cliente: {
        nombre: r.cliente_nombre,
        telefono: r.cliente_telefono,
      },
      tecnico: r.tecnico_id !== null ? { id: r.tecnico_id, nombre: r.tecnico_nombre, usuario: r.tecnico_usuario } : null,
    })),
  };
}

export async function obtenerTecnicosTurno() {
  const [rows] = await pool.execute(
    `SELECT id, nombre, usuario FROM usuarios WHERE rol = 'tecnico' AND activo = 1 ORDER BY id ASC`
  );
  return rows;
}

export async function obtenerUltimoCursor() {
  const [rows] = await pool.execute(
    'SELECT ultimo_tecnico_id FROM asignacion_cursor WHERE id = 1 LIMIT 1'
  );
  return rows.length > 0 ? rows[0].ultimo_tecnico_id : null;
}

export async function reasignarTecnicoOrden(idRaw, nuevoTecnicoId, user) {
  const id = parsePositiveInt(idRaw, 'id');

  if (nuevoTecnicoId === null || nuevoTecnicoId === undefined) {
    // Desasignar
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const orden = await obtenerOrdenForUpdate(conn, id);
      if (!orden) {
        throw notFound('Orden de servicio no encontrada.');
      }
      if (orden.tecnico_id !== user.id && user.rol !== 'administrativo') {
        throw forbidden('No tienes permisos para desasignar esta orden.');
      }
      await conn.execute(
        'UPDATE ordenes_servicio SET tecnico_id = NULL WHERE id = ?',
        [id]
      );
      // Agregar evento al historial
      const historial = parseHistorial(orden.historial);
      historial.push({
        estado_anterior: null, // placeholder; usaremos la nota
        estado_nuevo: null,
        nota: `Reasignado de ${orden.tecnico_nombre || 'Sin asignación'} a Sin asignación`,
        fecha: new Date().toISOString(),
      });
      // Reconstruir historial real: hay que obtener el historial actual y empujar
      // Mejor: actualizamos solo la última nota; simplificamos agregando al final
      // Vamos a obtener el historial actual y reemplazar el último evento o añadir
      // Para simplificar, vamos a añadir un nuevo evento al final
      const [rows] = await conn.execute('SELECT historial FROM ordenes_servicio WHERE id = ?', [id]);
      let hist = [];
      if (rows[0] && rows[0].historial) {
        hist = JSON.parse(rows[0].historial);
      }
      // Buscar el último evento y reemplazar su nota, o empujar nuevo
      if (hist.length > 0) {
        const ultimo = hist[hist.length - 1];
        ultimo.nota = `Reasignado de ${orden.tecnico_nombre || 'Sin asignación'} a Sin asignación`;
        ultimo.fecha = new Date().toISOString();
      } else {
        hist.push({
          estado_anterior: null,
          estado_nuevo: null,
          nota: `Reasignado de ${orden.tecnico_nombre || 'Sin asignación'} a Sin asignación`,
          fecha: new Date().toISOString(),
        });
      }
      await conn.execute(
        'UPDATE ordenes_servicio SET historial = ? WHERE id = ?',
        [JSON.stringify(hist), id]
      );
      await conn.commit();
      return { ok: true, tecnico_id: null };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }

  // Reasignar a un técnico específico (solo admin)
  if (user.rol !== 'administrativo') {
    throw forbidden('Solo el rol administrativo puede reasignar órdenes a técnicos.');
  }

  const valido = await validarTecnicoActivo(pool, nuevoTecnicoId);
  if (!valido) {
    throw unprocessable('El técnico especificado no existe, no tiene rol "tecnico" o está inactivo.');
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const orden = await obtenerOrdenForUpdate(conn, id);
    if (!orden) {
      throw notFound('Orden de servicio no encontrada.');
    }

    const nombreAnterior = orden.tecnico_nombre || 'Sin asignación';

    // Actualizar tecnico_id
    await conn.execute(
      'UPDATE ordenes_servicio SET tecnico_id = ? WHERE id = ?',
      [nuevoTecnicoId, id]
    );

    // Agregar evento al historial
    const historial = parseHistorial(orden.historial);
    historial.push({
      estado_anterior: orden.estado,
      estado_nuevo: orden.estado, // el estado no cambia, solo el técnico
      nota: `Reasignado de ${nombreAnterior} a ${tecnicosActivos.find(t => t.id === nuevoTecnicoId).nombre}`,
      fecha: new Date().toISOString(),
    });

    // Reconstruir historial tomando el actual + nuevo evento
    const [rows] = await conn.execute('SELECT historial FROM ordenes_servicio WHERE id = ?', [id]);
    let hist = [];
    if (rows[0] && rows[0].historial) {
      hist = JSON.parse(rows[0].historial);
    }
    // Empujar el nuevo evento al historial existente
    hist.push({
      estado_anterior: orden.estado,
      estado_nuevo: orden.estado,
      nota: `Reasignado de ${nombreAnterior} a ${tecnicosActivos.find(t => t.id === nuevoTecnicoId).nombre}`,
      fecha: new Date().toISOString(),
    });

    await conn.execute(
      'UPDATE ordenes_servicio SET historial = ? WHERE id = ?',
      [JSON.stringify(hist), id]
    );
    await conn.commit();
    return { ok: true, tecnico_id: nuevoTecnicoId };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
