import { formatCantidad, formatFechaHora, formatUsd } from '../utils/formatters';
import { obtenerMetaEstado } from '../utils/estados';

// Nota de privacidad: clave_bloqueo se omite deliberadamente del ticket impreso.
export default function TicketImprimible({ orden, taller, formato = '80mm' }) {
  const esTermico = formato === '80mm';
  const saldo = Number(orden?.saldo_usd ?? (Number(orden?.total_usd || 0) - Number(orden?.abono_usd || 0)));
  const estadoLabel = obtenerMetaEstado(orden?.estado).label;

  if (esTermico) {
    return (
      <article className="ticket-80mm mx-auto w-full max-w-[320px] rounded-xl border border-zinc-300 bg-white p-4 font-mono text-[11px] leading-snug text-black shadow-sm">
        <header className="border-b border-dashed border-black pb-2.5 text-center">
          <h1 className="text-sm font-bold uppercase">{taller.nombre}</h1>
          {taller.rif && <p>RIF: {taller.rif}</p>}
          {taller.direccion && <p>{taller.direccion}</p>}
          {taller.telefono && <p>Tel: {taller.telefono}</p>}
        </header>

        <section className="space-y-0.5 border-b border-dashed border-black py-2.5">
          <div className="flex justify-between font-bold">
            <span>ORDEN:</span>
            <span className="text-xs">{orden.codigo}</span>
          </div>
          <div className="flex justify-between">
            <span>Estado:</span>
            <span className="uppercase">{estadoLabel}</span>
          </div>
          <div className="flex justify-between">
            <span>Ingreso:</span>
            <span>{formatFechaHora(orden.creado_en)}</span>
          </div>
        </section>

        <section className="space-y-0.5 border-b border-dashed border-black py-2.5">
          <p className="font-bold uppercase">Cliente</p>
          <p>{orden.cliente?.nombre}</p>
          <p>Tel: {orden.cliente?.telefono}</p>
          {orden.cliente?.cedula && <p>Cédula: {orden.cliente.cedula}</p>}
        </section>

        <section className="space-y-0.5 border-b border-dashed border-black py-2.5">
          <p className="font-bold uppercase">Equipo</p>
          <p>
            {orden.equipo_tipo}: {orden.marca_modelo}
          </p>
          {orden.imei_serial && <p>IMEI/S: {orden.imei_serial}</p>}
          {orden.accesorios && <p>Acc: {orden.accesorios}</p>}
          {orden.estado_fisico && (
            <p className="pt-0.5">
              <span className="font-bold">Est. físico: </span>
              {orden.estado_fisico}
            </p>
          )}
          <p className="pt-1">
            <span className="font-bold">Falla: </span>
            {orden.falla_reportada}
          </p>
          {orden.diagnostico_tecnico && (
            <p className="pt-0.5">
              <span className="font-bold">Diag.: </span>
              {orden.diagnostico_tecnico}
            </p>
          )}
        </section>

        <section className="border-b border-dashed border-black py-2.5">
          <div className="mb-1 flex justify-between font-bold">
            <span>DETALLE</span>
            <span>SUBTOTAL</span>
          </div>
          {orden.items?.length > 0 ? (
            <div className="space-y-1">
              {orden.items.map((item) => (
                <div key={item.id}>
                  <p>{item.descripcion}</p>
                  <div className="flex justify-between text-[10px]">
                    <span>
                      {formatCantidad(item.cantidad)} x {formatUsd(item.precio_unitario_usd)} ({item.tipo === 'repuesto' ? 'REP' : 'M.O'})
                    </span>
                    <span className="font-bold">{formatUsd(item.subtotal_usd)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[10px] italic">Sin ítems de presupuesto cargados.</p>
          )}
        </section>

        <section className="space-y-0.5 border-b border-dashed border-black py-2.5 tabular-nums">
          <div className="flex justify-between">
            <span>TOTAL:</span>
            <span className="font-bold">{formatUsd(orden.total_usd)}</span>
          </div>
          <div className="flex justify-between">
            <span>ABONADO:</span>
            <span>{formatUsd(orden.abono_usd)}</span>
          </div>
          <div className="flex justify-between border-t border-dotted border-black pt-1 text-xs font-bold">
            <span>SALDO PENDIENTE:</span>
            <span>{formatUsd(saldo)}</span>
          </div>
        </section>

        <footer className="pt-2.5 text-center text-[10px]">
          <p>{taller.pieTicket}</p>
          <p className="mt-2 font-bold">*** GRACIAS POR SU PREFERENCIA ***</p>
        </footer>
      </article>
    );
  }

  return (
    <article className="ticket-a4 mx-auto w-full max-w-3xl rounded-xl border border-zinc-300 bg-white p-8 text-sm text-black shadow-sm">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-black pb-4">
        <div>
          <h1 className="text-xl font-bold uppercase tracking-tight">{taller.nombre}</h1>
          {taller.rif && <p className="text-xs">RIF / ID fiscal: {taller.rif}</p>}
          {taller.direccion && <p className="text-xs">{taller.direccion}</p>}
          {taller.telefono && <p className="text-xs">Teléfono: {taller.telefono}</p>}
        </div>
        <div className="text-right font-mono">
          <p className="text-xs uppercase text-zinc-600">Orden de servicio</p>
          <p className="text-2xl font-bold">{orden.codigo}</p>
          <p className="text-xs uppercase">{estadoLabel}</p>
          <p className="text-[11px] text-zinc-600">Ingreso: {formatFechaHora(orden.creado_en)}</p>
        </div>
      </header>

      <section className="grid gap-4 border-b border-zinc-300 py-4 sm:grid-cols-2">
        <div>
          <h2 className="mb-1 text-xs font-bold uppercase tracking-wide text-zinc-600">Datos del cliente</h2>
          <p className="font-semibold">{orden.cliente?.nombre}</p>
          <p className="font-mono text-xs">Teléfono: {orden.cliente?.telefono}</p>
          {orden.cliente?.cedula && <p className="font-mono text-xs">Cédula: {orden.cliente.cedula}</p>}
        </div>
        <div>
          <h2 className="mb-1 text-xs font-bold uppercase tracking-wide text-zinc-600">Datos del equipo</h2>
          <p className="font-semibold">
            {orden.equipo_tipo} · {orden.marca_modelo}
          </p>
          {orden.imei_serial && <p className="font-mono text-xs">IMEI / Serial: {orden.imei_serial}</p>}
          {orden.accesorios && <p className="text-xs">Accesorios: {orden.accesorios}</p>}
        </div>
      </section>

      <section className="space-y-2 border-b border-zinc-300 py-4 text-xs">
        {orden.estado_fisico && (
          <div>
            <span className="font-bold uppercase text-zinc-600">Estado físico: </span>
            <span>{orden.estado_fisico}</span>
          </div>
        )}
        <div>
          <span className="font-bold uppercase text-zinc-600">Falla reportada: </span>
          <span>{orden.falla_reportada}</span>
        </div>
        {orden.diagnostico_tecnico && (
          <div>
            <span className="font-bold uppercase text-zinc-600">Diagnóstico técnico: </span>
            <span>{orden.diagnostico_tecnico}</span>
          </div>
        )}
      </section>

      <section className="py-4">
        <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-600">Detalle de presupuesto</h2>
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-y border-black text-left">
              <th className="py-2 pr-2">Tipo</th>
              <th className="py-2 pr-2">Descripción</th>
              <th className="py-2 px-2 text-right">Cant.</th>
              <th className="py-2 px-2 text-right">P. Unit.</th>
              <th className="py-2 pl-2 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {orden.items?.length > 0 ? (
              orden.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2 pr-2">{item.tipo === 'repuesto' ? 'Repuesto' : 'Mano de obra'}</td>
                  <td className="py-2 pr-2">{item.descripcion}</td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums">{formatCantidad(item.cantidad)}</td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums">{formatUsd(item.precio_unitario_usd)}</td>
                  <td className="py-2 pl-2 text-right font-mono font-semibold tabular-nums">{formatUsd(item.subtotal_usd)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="py-3 text-center italic text-zinc-500">
                  Sin ítems de presupuesto cargados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="flex justify-end border-t border-black pt-3">
        <div className="w-full max-w-xs space-y-1 font-mono text-xs tabular-nums">
          <div className="flex justify-between">
            <span>TOTAL:</span>
            <span className="font-bold">{formatUsd(orden.total_usd)}</span>
          </div>
          <div className="flex justify-between">
            <span>ABONADO:</span>
            <span>{formatUsd(orden.abono_usd)}</span>
          </div>
          <div className="flex justify-between border-t border-zinc-400 pt-1 text-sm font-bold">
            <span>SALDO PENDIENTE:</span>
            <span>{formatUsd(saldo)}</span>
          </div>
        </div>
      </section>

      <footer className="mt-8 border-t border-zinc-300 pt-4 text-xs text-zinc-700">
        <p>{taller.pieTicket}</p>
        <div className="mt-10 grid grid-cols-2 gap-8 text-center">
          <div className="border-t border-black pt-1">Firma del cliente</div>
          <div className="border-t border-black pt-1">Recibido por el taller</div>
        </div>
      </footer>
    </article>
  );
}
