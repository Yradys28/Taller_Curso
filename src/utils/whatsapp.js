import { formatUsd } from './formatters';
import { obtenerMetaEstado } from './estados';

export function normalizarTelefono(telefono, prefijoPais = '+58') {
  const soloDigitos = String(telefono || '').replace(/\D/g, '');
  const prefijoDigitos = String(prefijoPais || '+58').replace(/\D/g, '');
  if (!soloDigitos) return '';

  if (soloDigitos.startsWith(prefijoDigitos) && soloDigitos.length > prefijoDigitos.length + 6) {
    return soloDigitos;
  }

  const sinCeroInicial = soloDigitos.replace(/^0+/, '');
  return `${prefijoDigitos}${sinCeroInicial}`;
}

export function construirUrlWhatsApp({ telefono, prefijoPais, mensaje }) {
  const numero = normalizarTelefono(telefono, prefijoPais);
  if (!numero) return '';
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

// Nota de privacidad: nunca incluir clave_bloqueo en mensajes externos.
export function mensajeEquipoListo(orden, taller) {
  const nombreTaller = taller?.nombre || 'TallerPro';
  const saldo = Number(orden?.saldo_usd ?? (Number(orden?.total_usd || 0) - Number(orden?.abono_usd || 0)));
  const lineaSaldo =
    saldo > 0
      ? `Saldo pendiente: ${formatUsd(saldo)}`
      : `Saldo pendiente: $0.00 (Pagado)`;

  return [
    `Hola ${orden?.cliente?.nombre || ''}, le saluda ${nombreTaller}.`,
    `Su equipo está *LISTO* para retiro.`,
    `Orden: ${orden?.codigo || `#${orden?.id}`}`,
    `Equipo: ${orden?.marca_modelo || orden?.equipo_tipo || ''}`,
    `Total: ${formatUsd(orden?.total_usd)} | Abonado: ${formatUsd(orden?.abono_usd)}`,
    lineaSaldo,
    taller?.direccion ? `Dirección: ${taller.direccion}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

export function mensajeRecepcion(orden, taller) {
  const nombreTaller = taller?.nombre || 'TallerPro';
  const estado = obtenerMetaEstado(orden?.estado).label;

  return [
    `Hola ${orden?.cliente?.nombre || ''}, gracias por confiar en ${nombreTaller}.`,
    `Registramos la recepción de su equipo:`,
    `Orden: ${orden?.codigo || `#${orden?.id}`}`,
    `Equipo: ${orden?.marca_modelo || orden?.equipo_tipo || ''}`,
    `Estado actual: ${estado}`,
    orden?.falla_reportada ? `Falla reportada: ${orden.falla_reportada}` : null,
    Number(orden?.abono_usd || 0) > 0 ? `Abono inicial: ${formatUsd(orden.abono_usd)}` : null,
    `Le avisaremos por este medio ante cualquier actualización.`,
  ]
    .filter(Boolean)
    .join('\n');
}
