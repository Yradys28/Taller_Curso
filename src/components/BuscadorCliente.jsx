import { useEffect, useState } from 'react';
import { Check, Search, UserPlus, X } from 'lucide-react';
import { api } from '../services/api';

export default function BuscadorCliente({
  modo,
  onCambiarModo,
  clienteSeleccionado,
  onSeleccionarCliente,
  nuevoCliente,
  onChangeNuevoCliente,
}) {
  const [consulta, setConsulta] = useState('');
  const [resultados, setResultados] = useState([]);
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    if (modo !== 'existente') return undefined;
    let cancelado = false;
    const timer = setTimeout(async () => {
      setBuscando(true);
      try {
        const rows = await api.listarClientes(consulta);
        if (!cancelado) setResultados(rows);
      } catch {
        if (!cancelado) setResultados([]);
      } finally {
        if (!cancelado) setBuscando(false);
      }
    }, 200);
    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [consulta, modo]);

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-800/70">
        <button
          type="button"
          onClick={() => onCambiarModo('nuevo')}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            modo === 'nuevo'
              ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-zinc-50'
              : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
          Cliente nuevo
        </button>
        <button
          type="button"
          onClick={() => onCambiarModo('existente')}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            modo === 'existente'
              ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-zinc-50'
              : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
          }`}
        >
          <Search className="h-3.5 w-3.5" strokeWidth={1.75} />
          Buscar existente
        </button>
      </div>

      {modo === 'nuevo' ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Nombre completo *
            </label>
            <input
              type="text"
              required
              value={nuevoCliente.nombre}
              onChange={(e) => onChangeNuevoCliente({ ...nuevoCliente, nombre: e.target.value })}
              placeholder="Ej. Luis Rodríguez"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-[#3B66F5]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Teléfono (WhatsApp) *
            </label>
            <input
              type="tel"
              required
              value={nuevoCliente.telefono}
              onChange={(e) => onChangeNuevoCliente({ ...nuevoCliente, telefono: e.target.value })}
              placeholder="04141234567"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-[#3B66F5]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Cédula (opcional, única)
            </label>
            <input
              type="text"
              value={nuevoCliente.cedula}
              onChange={(e) => onChangeNuevoCliente({ ...nuevoCliente, cedula: e.target.value })}
              placeholder="V-12345678"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-[#3B66F5]"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {clienteSeleccionado ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#1428A0]/30 bg-[#1428A0]/5 p-3 dark:border-[#3B66F5]/40 dark:bg-[#3B66F5]/10">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1428A0] text-white dark:bg-[#3B66F5]">
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {clienteSeleccionado.nombre}
                  </p>
                  <p className="font-mono text-xs text-zinc-600 dark:text-zinc-300">
                    {clienteSeleccionado.telefono}
                    {clienteSeleccionado.cedula ? ` · ${clienteSeleccionado.cedula}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSeleccionarCliente(null)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-white hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                title="Cambiar cliente"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          ) : (
            <>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" strokeWidth={1.75} />
                <input
                  type="text"
                  value={consulta}
                  onChange={(e) => setConsulta(e.target.value)}
                  placeholder="Buscar por cédula, teléfono o nombre..."
                  className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-[#3B66F5]"
                />
              </div>
              <div className="max-h-52 overflow-y-auto rounded-lg border border-zinc-200 divide-y divide-zinc-200 dark:border-zinc-800 dark:divide-zinc-800">
                {buscando && (
                  <p className="p-3 text-xs text-zinc-500">Buscando clientes...</p>
                )}
                {!buscando && resultados.length === 0 && (
                  <p className="p-3 text-xs text-zinc-500">
                    No se encontraron clientes. Puedes cambiar a &quot;Cliente nuevo&quot;.
                  </p>
                )}
                {!buscando &&
                  resultados.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSeleccionarCliente(c)}
                      className="flex w-full items-center justify-between px-3 py-2.5 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                    >
                      <div>
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{c.nombre}</p>
                        <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                          {c.telefono}
                          {c.cedula ? ` · ${c.cedula}` : ' · Sin cédula'}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#1428A0] dark:text-[#3B66F5]">
                        Elegir
                      </span>
                    </button>
                  ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
