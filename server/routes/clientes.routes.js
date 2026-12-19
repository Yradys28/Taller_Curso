import { Router } from 'express';
import {
  actualizarCliente,
  crearCliente,
  listarClientes,
} from '../services/clientes.service.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(requireAuth, requireRole('administrativo'));

router.get('/', async (req, res) => {
  const clientes = await listarClientes(req.query.q);
  res.json(clientes);
});

router.post('/', async (req, res) => {
  const cliente = await crearCliente(req.body);
  res.status(201).json(cliente);
});

router.put('/:id', async (req, res) => {
  const cliente = await actualizarCliente(req.params.id, req.body);
  res.json(cliente);
});

export default router;
