import { Router } from 'express';
import {
  clearSessionCookie,
  extractSessionToken,
  setSessionCookie,
} from '../utils/auth.js';
import { login, logout } from '../services/auth.service.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/login', async (req, res) => {
  const { token, usuario } = await login(req.body);
  setSessionCookie(res, token);
  res.json({ usuario, token });
});

router.post('/logout', async (req, res) => {
  const token = extractSessionToken(req);
  await logout(token);
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ usuario: req.user });
});

export default router;
