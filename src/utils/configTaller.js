const STORAGE_KEY = 'tallerpro_config_v1';

export const CONFIG_DEFAULT = {
  nombre: 'TallerPro Servicio Técnico',
  rif: 'J-00000000-0',
  direccion: 'Av. Principal, Local 12',
  telefono: '0414-0000000',
  prefijoPais: '+58',
  pieTicket: 'Presente este comprobante para retirar su equipo. Garantía de 30 días en mano de obra.',
  formatoTicketDefault: '80mm',
};

export function leerConfigTaller() {
  if (typeof window === 'undefined') return { ...CONFIG_DEFAULT };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...CONFIG_DEFAULT };
    const parsed = JSON.parse(raw);
    return {
      ...CONFIG_DEFAULT,
      ...parsed,
      formatoTicketDefault: parsed?.formatoTicketDefault === 'a4' ? 'a4' : '80mm',
    };
  } catch {
    return { ...CONFIG_DEFAULT };
  }
}

export function guardarConfigTaller(cfg) {
  const normalizada = {
    ...CONFIG_DEFAULT,
    ...cfg,
    formatoTicketDefault: cfg?.formatoTicketDefault === 'a4' ? 'a4' : '80mm',
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizada));
  return normalizada;
}
