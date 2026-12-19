import { useEffect, useState } from 'react';
import { Check, Pencil, Plus, Power, Trash2, X } from 'lucide-react';
import { api } from '../services/api';

export default function GestionTiposEquipo() {
  const [tipos, setTipos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const [nuevoNombre, setNuevoNombre] = useState('');
  const [editId, setEditId] = useState(null);
  const [editNombre, setEditNombre] = useState('');

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const rows = await api.listarTiposEquipo();
      setTipos(rows);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const handleCrear = async (e) => {
    e.preventDefault();
    const nombre = nuevoNombre.trim();
    if (!nombre) return;
    setOcupado(true);
    setError('');
    try {
      await api.crearTipoEquipo({ nombre, activo: true });
      setNuevoNombre('');
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  };

  const handleGuardarEdicion = async (tipo) => {
    const nombre = editNombre.trim();
    if (!nombre) return;
    setOcupado(true);
    setError('');
    try {
      await api.actualizarTipoEquipo(tipo.id, { nombre, activo: tipo.activo });
      setEditId(null);
      setEditNombre('');
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  };

  const handleToggleActivo = async (tipo) => {
    setOcupado(true);
    setError('');
    try {
      await api.actualizarTipoEquipo(tipo.id, { nombre: tipo.nombre, activo: !tipo.activo });
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  };

  const handleEliminar = async (tipo) => {
    setOcupado(true);
    setError('');
    try {
      await api.eliminarTipoEquipo(tipo.id);
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div>
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          Catálogo de tipos de equipo
        </h2>
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          Define las categorías disponibles al registrar una nueva orden (persistido en MySQL).
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={handleCrear} className="flex gap-2">
        <input
          type="text"
          required
          maxLength={50}
          value={nuevoNombre}
          onChange={(e) => setNuevoNombre(e.target.value)}
          placeholder="Nuevo tipo (ej. Smartwatch, Impresora)..."
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-[#3B66F5]"
        />
        <button
          type="submit"
          disabled={ocupado}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1428A0] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0f1f80] disabled:opacity-50 dark:bg-[#3B66F5] dark:hover:bg-[#2d56e0]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          Agregar
        </button>
      </form>

      <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/40 dark:text-zinc-400">
              <th className="px-3.5 py-2">Nombre</th>
              <th className="px-3.5 py-2">Estado</th>
              <th className="px-3.5 py-2 text-right">Órdenes</th>
              <th className="px-3.5 py-2 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {cargando && (
              <tr>
                <td colSpan={4} className="px-3.5 py-5 text-center text-xs text-zinc-500">
                  Cargando tipos de equipo...
                </td>
              </tr>
            )}
            {!cargando && tipos.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3.5 py-5 text-center text-xs text-zinc-500">
                  No hay tipos registrados.
                </td>
              </tr>
            )}
            {!cargando &&
              tipos.map((tipo) => {
                const editando = editId === tipo.id;
                const enUso = Number(tipo.total_ordenes || 0) > 0;
                return (
                  <tr key={tipo.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30">
                    <td className="px-3.5 py-2.5">
                      {editando ? (
                        <input
                          type="text"
                          maxLength={50}
                          value={editNombre}
                          onChange={(e) => setEditNombre(e.target.value)}
                          className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                        />
                      ) : (
                        <span className={`font-medium ${tipo.activo ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-400 line-through'}`}>
                          {tipo.nombre}
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          tipo.activo
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'border-zinc-200 bg-zinc-100 text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
                        }`}
                      >
                        {tipo.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-xs tabular-nums text-zinc-500">
                      {tipo.total_ordenes ?? 0}
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        {editando ? (
                          <>
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => handleGuardarEdicion(tipo)}
                              className="rounded-md bg-emerald-600 p-1.5 text-white hover:bg-emerald-700 disabled:opacity-50"
                              title="Guardar"
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditId(null);
                                setEditNombre('');
                              }}
                              className="rounded-md border border-zinc-200 p-1.5 text-zinc-500 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                              title="Cancelar"
                            >
                              <X className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => {
                                setEditId(tipo.id);
                                setEditNombre(tipo.nombre);
                              }}
                              className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                              title="Renombrar"
                            >
                              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => handleToggleActivo(tipo)}
                              className={`rounded-md p-1.5 ${
                                tipo.activo
                                  ? 'text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                                  : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                              }`}
                              title={tipo.activo ? 'Desactivar' : 'Activar'}
                            >
                              <Power className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              disabled={ocupado || enUso}
                              onClick={() => handleEliminar(tipo)}
                              className="rounded-md p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-rose-950/40"
                              title={
                                enUso
                                  ? `En uso en ${tipo.total_ordenes} orden(es); desactívalo en su lugar`
                                  : 'Eliminar'
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
