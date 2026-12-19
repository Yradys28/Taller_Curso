import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  PlusCircle,
  Search,
  Wrench,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ESTADOS_LISTA, ESTADOS_META } from '../utils/estados';
import { formatFechaCorta, formatUsd } from '../utils/formatters';
import EstadoBadge from '../components/EstadoBadge';
import KpiCard from '../components/KpiCard';

export default function InicioPage() {
  const { esAdmin } = useAuth();
  const [resumen, setResumen] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState(null);
  const [buscando, setBuscando] = useState(false);

  const cargarResumen = async () => {
    setCargando(true);
    setError('');
    try {
      const data = await api.obtenerResumen();
      setResumen(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarResumen();
  }, []);

  useEffect(() => {
    const q = busqueda.trim();
    if (!q) {
      setResultados(null);
      setBuscando(false);
      return undefined;
    }

    let cancelado = false;
    const timer = setTimeout(async () => {
      setBuscando(true);
      try {
        const rows = await api.listarOrdenes({ q });
        if (!cancelado) setResultados(rows);
      } catch {
        if (!cancelado) setResultados([]);
      } finally {
        if (!cancelado) setBuscando(false);
      }
    }, 220);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [busqueda]);

  const ordenesMostradas = resultados !== null ? resultados : resumen?.ultimas_ordenes || [];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Resumen del taller
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Seguimiento operativo, KPIs por estado y búsqueda rápida por código o IMEI.
          </p>
        </div>
        {esAdmin && (
          <Link
            to="/ordenes/nueva"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1428A0] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0f1f80] dark:bg-[#3B66F5] dark:hover:bg-[#2d56e0]"
          >
            <PlusCircle className="h-4 w-4" strokeWidth={1.75} />
            Nueva orden
          </Link>
        )}
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
          <span>{error}</span>
          <button
            type="button"
            onClick={cargarResumen}
            className="rounded-md border border-rose-300 px-2.5 py-1 text-xs font-medium hover:bg-rose-100 dark:border-rose-800 dark:hover:bg-rose-900/40"
          >
            Reintentar
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Órdenes activas"
          valor={cargando ? '—' : resumen?.ordenes_activas ?? 0}
          subtitulo={`Total registradas: ${resumen?.total_ordenes ?? 0}`}
          Icono={Activity}
          acento="primary"
        />
        <KpiCard
          label="En reparación"
          valor={cargando ? '—' : resumen?.por_estado?.en_reparacion ?? 0}
          subtitulo={`Diagnóstico: ${resumen?.por_estado?.diagnostico ?? 0}`}
          Icono={Wrench}
          acento="sky"
        />
        <KpiCard
          label="Listos para retiro"
          valor={cargando ? '—' : resumen?.por_estado?.listo ?? 0}
          subtitulo={`Entregadas: ${resumen?.por_estado?.entregado ?? 0}`}
          Icono={CheckCircle2}
          acento="emerald"
        />
        {esAdmin ? (
          <KpiCard
            label="Saldo pendiente"
            valor={cargando ? '—' : formatUsd(resumen?.saldo_pendiente_total ?? 0)}
            subtitulo={`Cobrado: ${formatUsd(resumen?.cobrado_total ?? 0)}`}
            Icono={DollarSign}
            acento="amber"
          />
        ) : (
          <KpiCard
            label="Recibidos hoy"
            valor={cargando ? '—' : resumen?.ordenes_hoy ?? 0}
            subtitulo={`En espera: ${resumen?.por_estado?.recibido ?? 0}`}
            Icono={ClipboardList}
            acento="amber"
          />
        )}
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Distribución por estado
        </p>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {ESTADOS_LISTA.map((estado) => {
            const meta = ESTADOS_META[estado];
            const cantidad = resumen?.por_estado?.[estado] ?? 0;
            return (
              <Link
                key={estado}
                to={`/ordenes?estado=${estado}`}
                className={`rounded-lg border border-zinc-200 border-t-2 bg-zinc-50/70 p-2.5 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-800/40 dark:hover:bg-zinc-800 ${meta.headerBorder}`}
              >
                <p className="truncate text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  {meta.label}
                </p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                  {cargando ? '—' : cantidad}
                </p>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" strokeWidth={1.75} />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar rápido por código (ORD-0001), IMEI o cliente..."
              className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-[#3B66F5]"
            />
          </div>
          <Link
            to="/ordenes"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1428A0] hover:underline dark:text-[#3B66F5]"
          >
            <ClipboardList className="h-3.5 w-3.5" strokeWidth={1.75} />
            Ver todas las órdenes
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/40 dark:text-zinc-400">
                <th className="px-4 py-2.5">Código</th>
                <th className="px-4 py-2.5">Cliente</th>
                <th className="px-4 py-2.5">Equipo / IMEI</th>
                <th className="px-4 py-2.5">Estado</th>
                <th className="px-4 py-2.5 text-right">Saldo</th>
                <th className="px-4 py-2.5 text-right">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {(cargando || buscando) && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-zinc-500">
                    {buscando ? 'Buscando órdenes...' : 'Cargando resumen...'}
                  </td>
                </tr>
              )}
              {!cargando && !buscando && ordenesMostradas.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-zinc-500">
                    {resultados !== null
                      ? 'No se encontraron órdenes para esa búsqueda.'
                      : 'Aún no hay órdenes registradas.'}
                  </td>
                </tr>
              )}
              {!cargando &&
                !buscando &&
                ordenesMostradas.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="px-4 py-3">
                      <Link
                        to={`/ordenes/${o.id}`}
                        className="font-mono text-sm font-semibold tabular-nums text-[#1428A0] hover:underline dark:text-[#3B66F5]"
                      >
                        {o.codigo}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{o.cliente?.nombre}</p>
                      <p className="font-mono text-xs text-zinc-500">{o.cliente?.telefono}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-zinc-800 dark:text-zinc-200">{o.marca_modelo}</p>
                      {o.imei_serial && (
                        <p className="font-mono text-[11px] text-zinc-500">{o.imei_serial}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <EstadoBadge estado={o.estado} />
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                      {formatUsd(o.saldo_usd)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-zinc-500">
                      {formatFechaCorta(o.actualizado_en || o.creado_en)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
