import 'dotenv/config';
import express from 'express';
import { testConnection } from './db.js';
import clientesRouter from './routes/clientes.routes.js';
import ordenesRouter from './routes/ordenes.routes.js';
import resumenRouter from './routes/resumen.routes.js';
import tiposEquipoRouter from './routes/tiposEquipo.routes.js';
import authRouter from './routes/auth.routes.js';
import usuariosRouter from './routes/usuarios.routes.js';
import { requireAuth } from './middlewares/auth.middleware.js';
import { UPLOADS_DIR, asegurarCarpetaUploads } from './services/fotos.service.js';

const app = express();
const PORT = Number(process.env.PORT || 3001);

await asegurarCarpetaUploads();

app.use(express.json({ limit: '5mb' }));
app.use('/uploads', requireAuth, express.static(UPLOADS_DIR));

app.get('/api/health', async (_req, res) => {
  const dbOk = await testConnection();
  res.json({
    ok: true,
    servicio: 'TallerPro API',
    db: dbOk ? 'conectado' : 'sin_respuesta',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/usuarios', usuariosRouter);
app.use('/api/resumen', resumenRouter);
app.use('/api/clientes', clientesRouter);
app.use('/api/ordenes', ordenesRouter);
app.use('/api/tipos-equipo', tiposEquipoRouter);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Ruta de API no encontrada.' });
});

app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    return res.status(413).json({ error: 'La solicitud excede el tamaño máximo permitido (5 MB).' });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'JSON inválido en la solicitud.' });
  }

  if (err?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'Ya existe un registro con ese valor único.' });
  }

  const status = err.status || 500;
  const mensaje = status >= 500 ? 'Error interno del servidor.' : err.message;

  if (status >= 500) {
    console.error('[TallerPro API]', err);
  }

  return res.status(status).json({
    error: mensaje,
    ...(err.detalles ? { detalles: err.detalles } : {}),
  });
});

app.listen(PORT, () => {
  console.log(`TallerPro API escuchando en http://localhost:${PORT}`);
});
