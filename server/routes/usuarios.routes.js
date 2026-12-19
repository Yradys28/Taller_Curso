import { Router } from 'express';
import {
  actualizarUsuario,
  crearUsuario,
  listarUsuarios,
} from '../services/auth.service.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(requireAuth, requireRole('administrativo'));

router.get('/', async (_req, res) => {
  const usuarios = await listarUsuarios();
  res.json(usuarios);
});

router.post('/', async (req, res) => {
  const usuario = await crearUsuario(req.body);
  res.status(201).json(usuario);
});

router.put('/:id', async (req, res) => {
  const usuario = await actualizarUsuario(req.params.id, req.body, req.user);
  res.json(usuario);
});

/* Nuevo endpoint: lista técnicos activos en orden de turno */
router.get('/tecnicos', async (req, res) => {
  const [tecnicos] = await pool.execute(
    `SELECT u.id, u.nombre, u.usuario,
            (SELECT COUNT(*) FROM ordenes_servicio o WHERE o.tecnico_id = u.id AND o.estado NOT IN ('entregado', 'cancelado')) AS ordenes_activas
     FROM usuarios u
     WHERE u.rol = 'tecnico' AND u.activo = 1
     ORDER BY u.id ASC`
  );
  // Agregar booleano es_siguiente basado en el cursor actual
  const [cursor] = await pool.execute(
    'SELECT ultimo_tecnico_id FROM asignacion_cursor WHERE id = 1 LIMIT 1'
  );
  let ultimoTecnicoId = null;
  if (cursor.length > 0) {
    ultimoTecnicoId = cursor[0].ultimo_tecnico_id;
  }

  const tecnicosConSiguiente = tecnicos.map((t) => {
    let esSiguiente;
    if (ultimoTecnicoId === null) {
      // Si no hay cursor, el primero de la lista es "siguiente"
      esSiguiente = t.id === tecnicos[0].id;
    } else {
      // Buscar el primer técnico con id > ultimoTecnicoId
      let siguiente = null;
      for (const tt of tecnicos) {
        if (tt.id > ultimoTecnicoId) {
          siguiente = tt.id;
          break;
        }
      }
      // Si no hay nadie después, reiniciamos desde el primero
      esSiguiente = t.id === (siguiente || tecnicos[0].id);
    }
    return { ...t, es_siguiente };
  });

  res.json(tecnicosConSiguiente);
});

export default router;
