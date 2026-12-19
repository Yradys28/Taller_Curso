import { Router } from 'express';
import {
  actualizarTipoEquipo,
  crearTipoEquipo,
  eliminarTipoEquipo,
  listarTiposEquipo,
} from '../services/tiposEquipo.service.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (req, res) => {
  const tipos = await listarTiposEquipo({ activos: req.query.activos });
  res.json(tipos);
});

router.post('/', requireRole('administrativo'), async (req, res) => {
  const tipo = await crearTipoEquipo(req.body);
  res.status(201).json(tipo);
});

router.put('/:id', requireRole('administrativo'), async (req, res) => {
  const tipo = await actualizarTipoEquipo(req.params.id, req.body);
  res.json(tipo);
});

router.delete('/:id', requireRole('administrativo'), async (req, res) => {
  const resultado = await eliminarTipoEquipo(req.params.id);
  res.json(resultado);
});

export default router;
