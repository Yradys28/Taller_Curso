import { Router } from 'express';
import { obtenerResumen } from '../services/ordenes.service.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  const incluirFinanzas = req.user.rol === 'administrativo';
  const resumen = await obtenerResumen({ incluirFinanzas });
  res.json(resumen);
});

export default router;
