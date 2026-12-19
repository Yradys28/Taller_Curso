import { Router } from 'express';
import pool from '../db.js';
import {
  actualizarOrden,
  agregarItemOrden,
  cambiarEstadoOrden,
  crearOrden,
  editarItemOrden,
  eliminarItemOrden,
  listarOrdenes,
  obtenerOrdenPorId,
  registrarAbonoOrden,
  reasignarTecnicoOrden,
} from '../services/ordenes.service.js';
import {
  eliminarFotoOrden,
  listarFotosOrden,
  subirFotoOrden,
} from '../services/fotos.service.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import { forbidden, unprocessable } from '../utils/errors.js';

const ESTADOS_SOLO_ADMIN = new Set(['entregado', 'cancelado']);

const router = Router();
const CAMPOS_TECNICO = new Set(['diagnostico_tecnico', 'estado_fisico']);

/* Middleware de aislamiento por rol técnico */
async function asegurarAccesoOrden(req, res, next) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return next();

  try {
    const [orden] = await pool.execute(
      `SELECT o.id, o.tecnico_id, u.nombre AS tecnico_nombre, u.usuario AS tecnico_usuario
       FROM ordenes_servicio o
       LEFT JOIN usuarios u ON u.id = o.tecnico_id
       WHERE o.id = ? LIMIT 1`,
      [id]
    );
    if (orden.length === 0) return next(); // no existe

    const o = orden[0];
    const esTecnico = req.user && req.user.rol === 'tecnico';

    if (esTecnico && o.tecnico_id !== req.user.id) {
      return res.status(403).json({
        error: 'Esta orden está asignada a otro técnico.',
      });
    }

    // Guardar info en req para uso posterior
    req.ordenTecnico = o.tecnico_id;
    req.ordenTecnicoNombre = o.tecnico_nombre;
    return next();
  } catch (e) {
    return next(e);
  }
}

/* Middleware para validar que el técnico solo puede editar campos permitidos */
function validarEdicionTecnico(req, res, next) {
  if (req.user.rol === 'tecnico') {
    const keys = req.body && typeof req.body === 'object' ? Object.keys(req.body) : [];
    const noPermitidos = keys.filter((k) => !CAMPOS_TECNICO.has(k));
    if (noPermitidos.length > 0) {
      return res.status(422).json({
        error: `El técnico solo puede actualizar ${Array.from(CAMPOS_TECNICO).join(', ')}.`,
      });
    }
  }
  next();
}

router.use(requireAuth);

router.get('/', async (req, res) => {
  const q = req.query.q || '';
  const estado = req.query.estado || '';
  const tecnico_id = req.query.tecnico_id || undefined;

  // Si es técnico, filtrar automáticamente por sus órdenes
  let tecnicoFilter = undefined;
  if (req.user.rol === 'tecnico') {
    tecnicoFilter = req.user.id;
  }

  const ordenes = await listarOrdenes({ q, estado, tecnico_id: tecnicoFilter });
  res.json(ordenes);
});

router.post('/', requireRole('administrativo'), async (req, res) => {
  const orden = await crearOrden(req.body, req.user);
  res.status(201).json(orden);
});

router.get('/:id', async (req, res, next) => {
  await asegurarAccesoOrden(req, res, next);
  if (res.headersSent) return;
  const orden = await obtenerOrdenPorId(req.params.id);
  if (!orden) {
    return res.status(404).json({ error: 'Orden de servicio no encontrada.' });
  }
  res.json(orden);
});

router.patch('/:id', validarEdicionTecnico, async (req, res) => {
  const orden = await actualizarOrden(req.params.id, req.body);
  res.json(orden);
});

router.patch('/:id/estado', async (req, res) => {
  const estadoDestino = String(req.body?.estado || '').trim();
  if (req.user.rol === 'tecnico' && ESTADOS_SOLO_ADMIN.has(estadoDestino)) {
    return res.status(403).json({
      error: `Solo el rol administrativo puede marcar una orden como "${estadoDestino}".`,
    });
  }
  const orden = await cambiarEstadoOrden(req.params.id, req.body);
  res.json(orden);
});

router.patch('/:id/tecnico', requireRole('administrativo'), async (req, res) => {
  const resultado = await reasignarTecnicoOrden(req.params.id, req.body.tecnico_id, req.user);
  res.json(resultado);
});

router.patch('/:id/abono', requireRole('administrativo'), async (req, res) => {
  const orden = await registrarAbonoOrden(req.params.id, req.body);
  res.json(orden);
});

router.post('/:id/items', async (req, res) => {
  const orden = await agregarItemOrden(req.params.id, req.body);
  res.status(201).json(orden);
});

router.put('/:id/items/:itemId', async (req, res) => {
  const orden = await editarItemOrden(req.params.id, req.params.itemId, req.body);
  res.json(orden);
});

router.delete('/:id/items/:itemId', async (req, res) => {
  const orden = await eliminarItemOrden(req.params.id, req.params.itemId);
  res.json(orden);
});

router.get('/:id/fotos', async (req, res) => {
  await asegurarAccesoOrden(req, res, async (next) => {
    if (res.headersSent) return;
    const fotos = await listarFotosOrden(req.params.id);
    res.json(fotos);
  });
  if (res.headersSent) return;
});

router.post('/:id/fotos', async (req, res) => {
  const foto = await subirFotoOrden(req.params.id, req.body);
  res.status(201).json(foto);
});

router.delete('/:id/fotos/:fotoId', async (req, res) => {
  const resultado = await eliminarFotoOrden(req.params.id, req.params.fotoId);
  res.json(resultado);
});

export default router;
