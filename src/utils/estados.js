export const ESTADOS_LISTA = [
  'recibido',
  'diagnostico',
  'aprobado',
  'en_reparacion',
  'listo',
  'entregado',
  'cancelado',
];

export const ESTADOS_TABLERO = [
  'recibido',
  'diagnostico',
  'aprobado',
  'en_reparacion',
  'listo',
  'entregado',
];

export const ESTADOS_META = {
  recibido: {
    label: 'Recibido',
    descripcion: 'Ingreso registrado y equipo en espera',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700',
    dotClass: 'bg-slate-500',
    headerBorder: 'border-t-slate-500',
  },
  diagnostico: {
    label: 'Diagnóstico',
    descripcion: 'Revisión técnica y cotización',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
    dotClass: 'bg-amber-500',
    headerBorder: 'border-t-amber-500',
  },
  aprobado: {
    label: 'Aprobado',
    descripcion: 'Presupuesto aprobado por el cliente',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70',
    dotClass: 'bg-sky-500',
    headerBorder: 'border-t-sky-500',
  },
  en_reparacion: {
    label: 'En reparación',
    descripcion: 'Intervención activa en taller',
    badgeClass: 'bg-blue-50 text-[#1428A0] border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/70',
    dotClass: 'bg-[#1428A0] dark:bg-[#3B66F5]',
    headerBorder: 'border-t-[#1428A0] dark:border-t-[#3B66F5]',
  },
  listo: {
    label: 'Listo',
    descripcion: 'Reparación completada y pruebas OK',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    dotClass: 'bg-emerald-500',
    headerBorder: 'border-t-emerald-500',
  },
  entregado: {
    label: 'Entregado',
    descripcion: 'Cerrado y entregado al cliente',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/70',
    dotClass: 'bg-teal-500',
    headerBorder: 'border-t-teal-500',
  },
  cancelado: {
    label: 'Cancelado',
    descripcion: 'Anulado o no aprobado',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
    dotClass: 'bg-rose-500',
    headerBorder: 'border-t-rose-500',
  },
};

export function obtenerMetaEstado(estado) {
  return ESTADOS_META[estado] || ESTADOS_META.recibido;
}

export function esEstadoTerminal(estado) {
  return estado === 'entregado' || estado === 'cancelado';
}
