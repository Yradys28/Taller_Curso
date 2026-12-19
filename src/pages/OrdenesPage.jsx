import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, PlusCircle, Printer, Search } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ESTADOS_LISTA, ESTADOS_META, ESTADOS_TABLERO } from '../utils/estados';
import { formatFechaCorta, formatUsd } from '../utils/formatters';
import EstadoBadge from '../components/EstadoBadge';

export default function OrdenesPage() {
  const { esAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [vista, setVista] = useState('listado');
  const [estadoFiltro, setEstadoFiltro] = useState(searchParams.get('estado') || '');
  const [busqueda, setBusqueda] = useState('');
  const [ordenes, setOrdenes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const paramEstado = searchParams.get('estado') || '';
    setEstadoFiltro(paramEstado);
  }, [searchParams]);

  useEffect(() => {
    let cancelado = false;
    const timer = setTimeout(async () => {
      setCargando(true);
      setError('');
      try {
        const rows = await api.listarOrdenes({ q: busqueda, estado: vista === 'listado' ? estadoFiltro : '' });
        if (!cancelado) setOrdenes(rows);
      } catch (err) {
        if (!cancelado) setError(err.message);
      } finally {
        if (!cancelado) setCargando(false);
      }
    }, 180);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [busqueda, estadoFiltro, vista]);

  const seleccionarEstado = (estado) => {
    setEstadoFiltro(estado);
    if (estado) {
      setSearchParams({ estado });
    } else {
      setSearchParams({});
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Órdenes de servicio
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Consulta por listado o tablero de estados y gestiona cada reparación.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-800/70">
            <button
              type="button"
              onClick={() => setVista('listado')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                vista === 'listado'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
              }`}
            >
              <List className="h-3.5 w-3.5" strokeWidth={1.75} />
              Listado
            </button>
            <button
              type="button"
              onClick={() => setVista('tablero')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                vista === 'tablero'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
              Tablero
            </button>
          </div>
          {esAdmin && (
            <Link
              to="/ordenes/nueva"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1428A0] px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0f1f80] dark:bg-[#3B66F5] dark:hover:bg-[#2d56e0]"
            >
              <PlusCircle className="h-4 w-4" strokeWidth={1.75} />
              Nueva
            </Link>
          )}
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" strokeWidth={1.75} />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por código, IMEI, modelo, cliente o cédula..."
            className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-[#3B66F5]"
          />
        </div>

        {vista === 'listado' && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => seleccionarEstado('')}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                estadoFiltro === ''
                  ? 'border-[#1428A0] bg-[#1428A0] text-white dark:border-[#3B66F5] dark:bg-[#3B66F5]'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-300'
              }`}
            >
              Todos
            </button>
            {ESTADOS_LISTA.map((estado) => (
              <button
                key={estado}
                type="button"
                onClick={() => seleccionarEstado(estado)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  estadoFiltro === estado
                    ? 'border-[#1428A0] bg-[#1428A0] text-white dark:border-[#3B66F5] dark:bg-[#3B66F5]'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-300'
                }`}
              >
                {ESTADOS_META[estado].label}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {vista === 'listado' ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/40 dark:text-zinc-400">
                  <th className="px-4 py-2.5">Código</th>
                  <th className="px-4 py-2.5">Cliente</th>
                  <th className="px-4 py-2.5">Equipo / IMEI</th>
                  <th className="px-4 py-2.5">Estado</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                  <th className="px-4 py-2.5 text-right">Saldo</th>
                  <th className="px-4 py-2.5 text-right">Ingreso</th>
                  {esAdmin && <th className="px-4 py-2.5 text-right">Ticket</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {cargando && (
                  <tr>
                    <td colSpan={esAdmin ? 8 : 7} className="px-4 py-8 text-center text-xs text-zinc-500">
                      Cargando órdenes...
                    </td>
                  </tr>
                )}
                {!cargando && ordenes.length === 0 && (
                  <tr>
                    <td colSpan={esAdmin ? 8 : 7} className="px-4 py-8 text-center text-xs text-zinc-500">
                      No hay órdenes que coincidan con los filtros.
                    </td>
                  </tr>
                )}
                {!cargando &&
                  ordenes.map((o) => (
                    <tr key={o.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                      <td className="px-4 py-3">
                        <Link
                          to={`/ordenes/${o.id}`}
                          className="font-mono font-semibold tabular-nums text-[#1428A0] hover:underline dark:text-[#3B66F5]"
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
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                        {formatUsd(o.total_usd)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                        {formatUsd(o.saldo_usd)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-zinc-500">
                        {formatFechaCorta(o.creado_en)}
                      </td>
                      {esAdmin && (
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/ordenes/${o.id}/ticket`}
                            className="inline-flex rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:border-[#1428A0]/40 hover:text-[#1428A0] dark:border-zinc-700 dark:text-zinc-300 dark:hover:text-[#3B66F5]"
                            title="Imprimir ticket"
                          >
                            <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </Link>
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-2 xl:grid-cols-3">
          {ESTADOS_TABLERO.map((estado) => {
            const meta = ESTADOS_META[estado];
            const columna = ordenes.filter((o) => o.estado === estado);
            return (
              <div
                key={estado}
                className={`flex min-h-48 flex-col rounded-xl border border-zinc-200 border-t-4 bg-white dark:border-zinc-800 dark:bg-zinc-900 ${meta.headerBorder}`}
              >
                <div className="flex items-center justify-between border-b border-zinc-200 px-3.5 py-2.5 dark:border-zinc-800">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {meta.label}
                  </span>
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    {columna.length}
                  </span>
                </div>
                <div className="flex-1 space-y-2.5 p-3">
                  {cargando && <p className="text-xs text-zinc-500">Cargando...</p>}
                  {!cargando && columna.length === 0 && (
                    <p className="py-4 text-center text-xs text-zinc-400">Sin órdenes</p>
                  )}
                  {!cargando &&
                    columna.map((o) => (
                      <Link
                        key={o.id}
                        to={`/ordenes/${o.id}`}
                        className="block rounded-lg border border-zinc-200 bg-zinc-50/70 p-3 transition-colors hover:border-[#1428A0]/40 hover:bg-white dark:border-zinc-800 dark:bg-zinc-800/40 dark:hover:border-[#3B66F5]/50 dark:hover:bg-zinc-800"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold tabular-nums text-[#1428A0] dark:text-[#3B66F5]">
                            {o.codigo}
                          </span>
                          <span className="font-mono text-xs font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                            {formatUsd(o.saldo_usd)}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {o.marca_modelo}
                        </p>
                        <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                          {o.cliente?.nombre}
                        </p>
                      </Link>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
