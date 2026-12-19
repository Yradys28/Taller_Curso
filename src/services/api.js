const BASE_URL = '/api';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

async function request(path, options = {}) {
  const { body, headers, skipAuthRedirect = false, ...rest } = options;
  const init = {
    ...rest,
    credentials: 'include',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  };

  const res = await fetch(`${BASE_URL}${path}`, init);
  let data = null;

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    const text = await res.text();
    data = text ? { error: text } : null;
  }

  if (!res.ok) {
    if (res.status === 401 && !skipAuthRedirect && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler();
    }
    const err = new Error(data?.error || `Error HTTP ${res.status}`);
    err.status = res.status;
    err.detalles = data?.detalles;
    throw err;
  }

  return data;
}

export const api = {
  health: () => request('/health', { skipAuthRedirect: true }),

  login: (usuario, password) =>
    request('/auth/login', {
      method: 'POST',
      body: { usuario, password },
      skipAuthRedirect: true,
    }),
  logout: () => request('/auth/logout', { method: 'POST', skipAuthRedirect: true }),
  me: () => request('/auth/me', { skipAuthRedirect: true }),

  listarUsuarios: () => request('/usuarios'),
  crearUsuario: (payload) => request('/usuarios', { method: 'POST', body: payload }),
  actualizarUsuario: (id, payload) => request(`/usuarios/${id}`, { method: 'PUT', body: payload }),

  listarTecnicosTurno: () => request('/usuarios/tecnicos'),

  listarOrdenes: ({ q = '', estado = '', tecnico_id } = {}) => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (estado) params.set('estado', estado);
    if (tecnico_id !== undefined && tecnico_id !== '') params.set('tecnico_id', tecnico_id);
    const qs = params.toString();
    return request(`/ordenes${qs ? `?${qs}` : ''}`);
  },
  obtenerOrden: (id) => request(`/ordenes/${id}`),
  crearOrden: (payload) => request('/ordenes', { method: 'POST', body: payload }),
  actualizarOrden: (id, payload) => request(`/ordenes/${id}`, { method: 'PATCH', body: payload }),
  cambiarEstado: (id, payload) => request(`/ordenes/${id}/estado`, { method: 'PATCH', body: payload }),
  registrarAbono: (id, payload) => request(`/ordenes/${id}/abono`, { method: 'PATCH', body: payload }),

  agregarItem: (ordenId, payload) => request(`/ordenes/${ordenId}/items`, { method: 'POST', body: payload }),
  editarItem: (ordenId, itemId, payload) => request(`/ordenes/${ordenId}/items/${itemId}`, { method: 'PUT', body: payload }),
  eliminarItem: (ordenId, itemId) => request(`/ordenes/${ordenId}/items/${itemId}`, { method: 'DELETE' }),

  listarTiposEquipo: ({ activos = false } = {}) => {
    const qs = activos ? '?activos=1' : '';
    return request(`/tipos-equipo${qs}`);
  },
  crearTipoEquipo: (payload) => request('/tipos-equipo', { method: 'POST', body: payload }),
  actualizarTipoEquipo: (id, payload) => request(`/tipos-equipo/${id}`, { method: 'PUT', body: payload }),
  eliminarTipoEquipo: (id) => request(`/tipos-equipo/${id}`, { method: 'DELETE' }),

  subirFotoOrden: (ordenId, imagen_base64) =>
    request(`/ordenes/${ordenId}/fotos`, { method: 'POST', body: { imagen_base64 } }),
  eliminarFotoOrden: (ordenId, fotoId) =>
    request(`/ordenes/${ordenId}/fotos/${fotoId}`, { method: 'DELETE' }),

  reasignarTecnicoOrden: (ordenId, tecnicoId) =>
    request(`/ordenes/${ordenId}/tecnico`, { method: 'PATCH', body: { tecnico_id: tecnicoId }) },
};
