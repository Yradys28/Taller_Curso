export const ESTADOS_ORDEN = [
  'recibido',
  'diagnostico',
  'aprobado',
  'en_reparacion',
  'listo',
  'entregado',
  'cancelado',
];

export const ESTADOS_TERMINALES = new Set(['entregado', 'cancelado']);

export const TRANSICIONES_PERMITIDAS = {
  recibido: ['diagnostico', 'cancelado'],
  diagnostico: ['aprobado', 'cancelado'],
  aprobado: ['en_reparacion', 'diagnostico', 'cancelado'],
  en_reparacion: ['listo', 'diagnostico', 'cancelado'],
  listo: ['entregado', 'cancelado'],
  entregado: [],
  cancelado: [],
};

export function esEstadoValido(estado) {
  return ESTADOS_ORDEN.includes(estado);
}

export function esEstadoTerminal(estado) {
  return ESTADOS_TERMINALES.has(estado);
}

export function obtenerTransiciones(estadoActual) {
  return TRANSICIONES_PERMITIDAS[estadoActual] ?? [];
}

export function puedeTransicionar(estadoActual, estadoNuevo) {
  return obtenerTransiciones(estadoActual).includes(estadoNuevo);
}
