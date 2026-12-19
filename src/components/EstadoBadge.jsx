import { obtenerMetaEstado } from '../utils/estados';

export default function EstadoBadge({ estado, className = '' }) {
  const meta = obtenerMetaEstado(estado);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${meta.badgeClass} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
}
