import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../db.js';
import { notFound, unprocessable } from '../utils/errors.js';
import { isPlainObject, parsePositiveInt } from '../utils/validators.js';
import { obtenerOrdenDetallePorId } from '../repositories/ordenes.repo.js';
import {
  crearFoto as repoCrearFoto,
  eliminarFoto as repoEliminarFoto,
  listarFotosPorOrden as repoListarFotos,
  obtenerFotoPorId,
} from '../repositories/fotos.repo.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const UPLOADS_DIR = path.resolve(__dirname, '..', 'uploads');

const MAX_BYTES_BINARIO = 3.5 * 1024 * 1024;
const DATA_URL_JPEG_RE = /^data:image\/jpe?g;base64,([A-Za-z0-9+/=\s]+)$/i;

export async function asegurarCarpetaUploads() {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

function decodificarJpegBase64(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.trim()) {
    throw unprocessable('El campo "imagen_base64" es obligatorio.');
  }

  const match = dataUrl.trim().match(DATA_URL_JPEG_RE);
  if (!match) {
    throw unprocessable('La imagen debe enviarse como Data URL JPEG válida (data:image/jpeg;base64,...).');
  }

  const base64Limpio = match[1].replace(/\s+/g, '');
  const buffer = Buffer.from(base64Limpio, 'base64');

  if (buffer.length === 0) {
    throw unprocessable('La imagen recibida está vacía.');
  }
  if (buffer.length > MAX_BYTES_BINARIO) {
    throw unprocessable('La imagen excede el tamaño máximo permitido (3.5 MB).');
  }

  const esJpegValido =
    buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (!esJpegValido) {
    throw unprocessable('El archivo no corresponde a una imagen JPEG válida.');
  }

  return buffer;
}

function resolverRutaSegura(rutaPublica) {
  const nombreArchivo = path.basename(String(rutaPublica || ''));
  if (!nombreArchivo || nombreArchivo !== String(rutaPublica || '').replace(/^\/uploads\//, '')) {
    return null;
  }
  const destino = path.resolve(UPLOADS_DIR, nombreArchivo);
  if (!destino.startsWith(`${UPLOADS_DIR}${path.sep}`)) {
    return null;
  }
  return destino;
}

export async function listarFotosOrden(idRaw) {
  const ordenId = parsePositiveInt(idRaw, 'id');
  const orden = await obtenerOrdenDetallePorId(pool, ordenId);
  if (!orden) {
    throw notFound('Orden de servicio no encontrada.');
  }
  return repoListarFotos(pool, ordenId);
}

export async function subirFotoOrden(idRaw, body) {
  const ordenId = parsePositiveInt(idRaw, 'id');
  if (!isPlainObject(body)) {
    throw unprocessable('El cuerpo de la solicitud debe ser un objeto JSON.');
  }

  const orden = await obtenerOrdenDetallePorId(pool, ordenId);
  if (!orden) {
    throw notFound('Orden de servicio no encontrada.');
  }

  const buffer = decodificarJpegBase64(body.imagen_base64);
  await asegurarCarpetaUploads();

  const nombreArchivo = `ord-${ordenId}-${crypto.randomUUID()}.jpg`;
  const rutaDisco = path.join(UPLOADS_DIR, nombreArchivo);
  const rutaPublica = `/uploads/${nombreArchivo}`;

  await fs.writeFile(rutaDisco, buffer);

  try {
    const id = await repoCrearFoto(pool, ordenId, rutaPublica);
    return obtenerFotoPorId(pool, ordenId, id);
  } catch (err) {
    await fs.unlink(rutaDisco).catch(() => {});
    throw err;
  }
}

export async function eliminarFotoOrden(idRaw, fotoIdRaw) {
  const ordenId = parsePositiveInt(idRaw, 'id');
  const fotoId = parsePositiveInt(fotoIdRaw, 'fotoId');

  const foto = await obtenerFotoPorId(pool, ordenId, fotoId);
  if (!foto) {
    throw notFound('Foto no encontrada en esta orden.');
  }

  await repoEliminarFoto(pool, ordenId, fotoId);

  const rutaDisco = resolverRutaSegura(foto.ruta);
  if (rutaDisco) {
    await fs.unlink(rutaDisco).catch(() => {});
  }

  return { ok: true, id: fotoId };
}
