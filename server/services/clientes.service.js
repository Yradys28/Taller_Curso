import { pool } from '../db.js';
import { conflict, notFound } from '../utils/errors.js';
import { cleanText, parsePositiveInt, requireText } from '../utils/validators.js';
import {
  actualizarCliente as repoActualizarCliente,
  buscarClientes as repoBuscarClientes,
  crearCliente as repoCrearCliente,
  obtenerClientePorCedula,
  obtenerClientePorId,
} from '../repositories/clientes.repo.js';

function validarPayloadCliente(body = {}) {
  const nombre = requireText(body.nombre, 'nombre', 120);
  const telefono = requireText(body.telefono, 'telefono', 30);
  const cedula = cleanText(body.cedula, 30);
  return { nombre, telefono, cedula };
}

export async function listarClientes(qRaw) {
  const q = cleanText(qRaw, 120) || '';
  return repoBuscarClientes(pool, q);
}

export async function crearCliente(body) {
  const data = validarPayloadCliente(body);

  if (data.cedula) {
    const existente = await obtenerClientePorCedula(pool, data.cedula);
    if (existente) {
      throw conflict(`Ya existe un cliente registrado con la cédula "${data.cedula}".`);
    }
  }

  const id = await repoCrearCliente(pool, data);
  return obtenerClientePorId(pool, id);
}

export async function actualizarCliente(idRaw, body) {
  const id = parsePositiveInt(idRaw, 'id');
  const existente = await obtenerClientePorId(pool, id);
  if (!existente) {
    throw notFound('Cliente no encontrado.');
  }

  const data = validarPayloadCliente(body);
  if (data.cedula) {
    const duplicado = await obtenerClientePorCedula(pool, data.cedula, id);
    if (duplicado) {
      throw conflict(`Ya existe otro cliente con la cédula "${data.cedula}".`);
    }
  }

  await repoActualizarCliente(pool, id, data);
  return obtenerClientePorId(pool, id);
}
