import { unprocessable } from './errors.js';

export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function parsePositiveInt(raw, nombreCampo = 'id') {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw unprocessable(`El parámetro "${nombreCampo}" debe ser un entero positivo.`);
  }
  return num;
}

export function parseMonto(raw, nombreCampo, { permitirCero = true } = {}) {
  if (raw === undefined || raw === null || raw === '') {
    throw unprocessable(`El campo "${nombreCampo}" es obligatorio.`);
  }
  const num = Number(raw);
  if (!Number.isFinite(num)) {
    throw unprocessable(`El campo "${nombreCampo}" debe ser numérico.`);
  }
  if (permitirCero ? num < 0 : num <= 0) {
    const regla = permitirCero ? 'mayor o igual a 0' : 'mayor que 0';
    throw unprocessable(`El campo "${nombreCampo}" debe ser ${regla}.`);
  }
  return round2(num);
}

export function cleanText(value, maxLen) {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  if (maxLen && trimmed.length > maxLen) {
    throw unprocessable(`El texto supera el máximo permitido de ${maxLen} caracteres.`);
  }
  return trimmed;
}

export function requireText(value, nombreCampo, maxLen) {
  const trimmed = cleanText(value, maxLen);
  if (!trimmed) {
    throw unprocessable(`El campo "${nombreCampo}" es obligatorio.`);
  }
  return trimmed;
}

export function parseHistorial(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
