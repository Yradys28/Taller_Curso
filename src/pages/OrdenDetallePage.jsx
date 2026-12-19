import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  DollarSign,
  Eye,
  EyeOff,
  MessageCircle,
  Printer,
  Save,
  Smartphone,
  User,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { esEstadoTerminal, obtenerMetaEstado } from '../utils/estados';
import { formatFechaHora, formatUsd } from '../utils/formatters';
import { leerConfigTaller } from '../utils/configTaller';
import {
  construirUrlWhatsApp,
  mensajeEquipoListo,
  mensajeRecepcion,
} from '../utils/whatsapp';
import EstadoBadge from '../components/EstadoBadge';
import TablaItemsOrden from '../components/TablaItemsOrden';
import GaleriaFotosOrden from '../components/GaleriaFotosOrden';

export default function OrdenDetallePage() {
  const { id } = useParams();
  const { esAdmin } = useAuth();
  const [orden, setOrden] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const [mostrarClave, setMostrarClave] = useState(false);
  const [diagnosticoDraft, setDiagnosticoDraft] = useState('');
  const [estadoFisicoDraft, setEstadoFisicoDraft] = useState('');
  const [notaEstado, setNotaEstado] = useState('');
  const [abonoModo, setAbonoModo] = useState('add');
  const [abonoMonto, setAbonoMonto] = useState('');

  const taller = leerConfigTaller();

  const cargarOrden = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const data = await api.obtenerOrden(id);
      setOrden(data);
      setDiagnosticoDraft(data.diagnostico_tecnico || '');
      setEstadoFisicoDraft(data.estado_fisico || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, [id]);

  useEffect(() => {
    cargarOrden();
  }, [cargarOrden]);

  const notificar = (texto) => {
    setAviso(texto);
    setTimeout(() => setAviso(''), 3500);
  };

  const ejecutarAccion = async (fn, mensajeOk) => {
    setOcupado(true);
    setError('');
    try {
      const actualizada = await fn();
      setOrden(actualizada);
      setDiagnosticoDraft(actualizada.diagnostico_tecnico || '');
      setEstadoFisicoDraft(actualizada.estado_fisico || '');
      if (mensajeOk) notificar(mensajeOk);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const handleCambiarEstado = async (nuevoEstado) => {
    const ok = await ejecutarAccion(
      () =>
        api.cambiarEstado(id, {
          estado: nuevoEstado,
          nota: notaEstado.trim() || undefined,
        }),
      `Estado actualizado a "${obtenerMetaEstado(nuevoEstado).label}".`
    );
    if (ok) setNotaEstado('');
  };

  const handleGuardarDiagnostico = async () => {
    await ejecutarAccion(
      () =>
        api.actualizarOrden(id, {
          diagnostico_tecnico: diagnosticoDraft,
          estado_fisico: estadoFisicoDraft,
        }),
      'Estado físico y diagnóstico guardados.'
    );
  };

  const handleRegistrarAbono = async (e) => {
    e.preventDefault();
    if (abonoMonto === '') return;
    const ok = await ejecutarAccion(
      () =>
        api.registrarAbono(id, {
          modo: abonoModo,
          monto_usd: Number(abonoMonto),
        }),
      'Abono actualizado correctamente.'
    );
    if (ok) setAbonoMonto('');
  };

  if (cargando) {
    return <p className="py-10 text-center text-sm text-zinc-500">Cargando orden...</p>;
  }

  if (!orden) {
    return (
      <div className="space-y-4 rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
        <p className="font-semibold">{error || 'No se encontró la orden.'}</p>
        <Link to="/ordenes" className="inline-flex items-center gap-1.5 text-sm font-medium underline">
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Volver al listado
        </Link>
      </div>
    );
  }

  const bloqueado = esEstadoTerminal(orden.estado);
  const waListo = construirUrlWhatsApp({
    telefono: orden.cliente?.telefono,
    prefijoPais: taller.prefijoPais,
    mensaje: mensajeEquipoListo(orden, taller),
  });
  const waRecepcion = construirUrlWhatsApp({
    telefono: orden.cliente?.telefono,
    prefijoPais: taller.prefijoPais,
    mensaje: mensajeRecepcion(orden, taller),
  });

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/ordenes"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-[#1428A0] dark:hover:text-[#3B66F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Volver a órdenes
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-bold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-50">
              {orden.codigo}
            </h1>
            <EstadoBadge estado={orden.estado} />
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            Ingreso: {formatFechaHora(orden.creado_en)} · Última actualización: {formatFechaHora(orden.actualizado_en)}
          </p>
        </div>

        {esAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            {waRecepcion && (
              <a
                href={waRecepcion}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} />
                Aviso recepción
              </a>
            )}
            {waListo && (
              <a
                href={waListo}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                WhatsApp: Equipo listo
              </a>
            )}
            <Link
              to={`/ordenes/${orden.id}/ticket`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1428A0] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0f1f80] dark:bg-[#3B66F5] dark:hover:bg-[#2d56e0]"
            >
              <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
              Imprimir ticket
            </Link>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}
      {aviso && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200">
          {aviso}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                <User className="h-3.5 w-3.5" strokeWidth={1.75} />
                Cliente
              </div>
              <p className="font-semibold text-zinc-900 dark:text-zinc-50">{orden.cliente?.nombre}</p>
              <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                Tel: {orden.cliente?.telefono}
              </p>
              <p className="font-mono text-xs text-zinc-500">
                Cédula: {orden.cliente?.cedula || 'No registrada'}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                <Smartphone className="h-3.5 w-3.5" strokeWidth={1.75} />
                Equipo
              </div>
              <p className="font-semibold text-zinc-900 dark:text-zinc-50">
                {orden.equipo_tipo} · {orden.marca_modelo}
              </p>
              <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                IMEI/S: {orden.imei_serial || '—'}
              </p>
              <div className="mt-1 flex items-center gap-2 text-xs text-zinc-500">
                <span>Clave:</span>
                <span className="font-mono text-zinc-800 dark:text-zinc-200">
                  {orden.clave_bloqueo
                    ? mostrarClave
                      ? orden.clave_bloqueo
                      : '••••••'
                    : 'Sin clave'}
                </span>
                {orden.clave_bloqueo && (
                  <button
                    type="button"
                    onClick={() => setMostrarClave((v) => !v)}
                    className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    title={mostrarClave ? 'Ocultar clave' : 'Mostrar clave'}
                  >
                    {mostrarClave ? (
                      <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                    ) : (
                      <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Falla reportada</p>
              <p className="mt-1 text-sm text-zinc-800 dark:text-zinc-200">{orden.falla_reportada}</p>
              {orden.accesorios && (
                <p className="mt-2 text-xs text-zinc-500">
                  <strong className="font-medium text-zinc-700 dark:text-zinc-300">Accesorios:</strong>{' '}
                  {orden.accesorios}
                </p>
              )}
            </div>

            <div className="border-t border-zinc-200 pt-4 dark:border-zinc-800 space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Estado físico (rayones, golpes, detalles)
                </label>
                <textarea
                  rows={2}
                  value={estadoFisicoDraft}
                  onChange={(e) => setEstadoFisicoDraft(e.target.value)}
                  placeholder="Sin detalles físicos reportados..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Diagnóstico técnico
                </label>
                <textarea
                  rows={3}
                  value={diagnosticoDraft}
                  onChange={(e) => setDiagnosticoDraft(e.target.value)}
                  placeholder="Registra los hallazgos técnicos de la revisión..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={handleGuardarDiagnostico}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                >
                  <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Guardar notas técnicas
                </button>
              </div>
            </div>
          </div>

          <TablaItemsOrden
            items={orden.items || []}
            totalUsd={orden.total_usd}
            bloqueado={bloqueado}
            estado={orden.estado}
            ocupado={ocupado}
            onAgregar={(payload) =>
              ejecutarAccion(() => api.agregarItem(id, payload), 'Ítem agregado y total recalculado.')
            }
            onEditar={(itemId, payload) =>
              ejecutarAccion(() => api.editarItem(id, itemId, payload), 'Ítem actualizado y total recalculado.')
            }
            onEliminar={(itemId) =>
              ejecutarAccion(() => api.eliminarItem(id, itemId), 'Ítem eliminado y total recalculado.')
            }
          />

          <GaleriaFotosOrden
            fotos={orden.fotos || []}
            onSubir={async (imagenBase64) => {
              const nuevaFoto = await api.subirFotoOrden(id, imagenBase64);
              setOrden((prev) => ({
                ...prev,
                fotos: [nuevaFoto, ...(prev?.fotos || [])],
              }));
              notificar('Foto subida correctamente.');
            }}
            onEliminar={async (fotoId) => {
              await api.eliminarFotoOrden(id, fotoId);
              setOrden((prev) => ({
                ...prev,
                fotos: (prev?.fotos || []).filter((f) => f.id !== fotoId),
              }));
              notificar('Foto eliminada.');
            }}
          />
        </div>

        <div className="space-y-5">
          <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              <DollarSign className="h-4 w-4 text-amber-500" strokeWidth={1.75} />
              Balance y abono (USD)
            </div>

            <div className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 font-mono text-sm tabular-nums dark:border-zinc-800 dark:bg-zinc-800/50">
              <div className="flex justify-between">
                <span className="text-zinc-500">Total</span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatUsd(orden.total_usd)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Abonado</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatUsd(orden.abono_usd)}
                </span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-2 text-base font-bold dark:border-zinc-700">
                <span>Saldo</span>
                <span className={orden.saldo_usd > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}>
                  {formatUsd(orden.saldo_usd)}
                </span>
              </div>
            </div>

            {esAdmin && (
              <form onSubmit={handleRegistrarAbono} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-800/70">
                  <button
                    type="button"
                    onClick={() => setAbonoModo('add')}
                    className={`rounded-md py-1 text-xs font-medium ${
                      abonoModo === 'add'
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-zinc-50'
                        : 'text-zinc-500'
                    }`}
                  >
                    Sumar abono
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbonoModo('set')}
                    className={`rounded-md py-1 text-xs font-medium ${
                      abonoModo === 'set'
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-zinc-50'
                        : 'text-zinc-500'
                    }`}
                  >
                    Fijar total
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min={abonoModo === 'add' ? '0.01' : '0'}
                    required
                    value={abonoMonto}
                    onChange={(e) => setAbonoMonto(e.target.value)}
                    placeholder="Monto USD"
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
                  />
                  <button
                    type="submit"
                    disabled={ocupado}
                    className="rounded-lg bg-[#1428A0] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0f1f80] disabled:opacity-50 dark:bg-[#3B66F5]"
                  >
                    Aplicar
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Flujo de estado
            </h2>
            {(() => {
              const transicionesVisibles = (orden.transiciones_permitidas || []).filter(
                (destino) => esAdmin || (destino !== 'entregado' && destino !== 'cancelado')
              );
              if (transicionesVisibles.length === 0) {
                return (
                  <p className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/40">
                    {bloqueado
                      ? `Esta orden está en estado terminal (${obtenerMetaEstado(orden.estado).label}) y no admite más transiciones.`
                      : 'No hay transiciones operativas disponibles para tu rol en este estado. Solicita a administración entregar o cancelar la orden.'}
                  </p>
                );
              }
              return (
                <>
                  <input
                    type="text"
                    value={notaEstado}
                    onChange={(e) => setNotaEstado(e.target.value)}
                    placeholder="Nota opcional del cambio..."
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                  <div className="flex flex-col gap-2">
                    {transicionesVisibles.map((destino) => {
                      const meta = obtenerMetaEstado(destino);
                      const esCancelar = destino === 'cancelado';
                      return (
                        <button
                          key={destino}
                          type="button"
                          disabled={ocupado}
                          onClick={() => handleCambiarEstado(destino)}
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                            esCancelar
                              ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-800 hover:border-[#1428A0]/40 hover:bg-[#1428A0]/5 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-100 dark:hover:border-[#3B66F5]/50'
                          }`}
                        >
                          <span>Pasar a {meta.label}</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              <Clock className="h-4 w-4 text-zinc-500" strokeWidth={1.75} />
              Historial de estados
            </div>
            <ol className="space-y-3 border-l border-zinc-200 pl-4 dark:border-zinc-700">
              {[...(orden.historial || [])].reverse().map((evento, idx) => {
                const meta = obtenerMetaEstado(evento.estado_nuevo);
                return (
                  <li key={`${evento.fecha}-${idx}`} className="relative text-xs">
                    <span className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-zinc-900 ${meta.dotClass}`} />
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {meta.label}
                      {evento.estado_anterior && (
                        <span className="font-normal text-zinc-500">
                          {' '}
                          (desde {obtenerMetaEstado(evento.estado_anterior).label})
                        </span>
                      )}
                    </p>
                    {evento.nota && <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">{evento.nota}</p>}
                    <p className="mt-0.5 font-mono text-[10px] text-zinc-400">
                      {formatFechaHora(evento.fecha)}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
