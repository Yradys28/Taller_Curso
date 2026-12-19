import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, X } from 'lucide-react';
import { api } from '../services/api';
import { formatFechaCorta } from '../utils/formatters';

const FORM_VACIO = { nombre: '', telefono: '', cedula: '' };

export default function ClientesPage() {
  const [clientes, setClientes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(FORM_VACIO);
  const [guardando, setGuardando] = useState(false);

  const cargar = async (q = '') => {
    setCargando(true);
    setError('');
    try {
      const rows = await api.listarClientes(q);
      setClientes(rows);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => cargar(busqueda), 180);
    return () => clearTimeout(timer);
  }, [busqueda]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setError('');
    try {
      const payload = {
        nombre: form.nombre.trim(),
        telefono: form.telefono.trim(),
        cedula: form.cedula.trim() || null,
      };
      if (editId) {
        await api.actualizarCliente(editId, payload);
      } else {
        await api.crearCliente(payload);
      }
      setEditId(null);
      setForm(FORM_VACIO);
      await cargar(busqueda);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const iniciarEdicion = (c) => {
    setEditId(c.id);
    setForm({ nombre: c.nombre, telefono: c.telefono, cedula: c.cedula || '' });
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Clientes
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Directorio de clientes registrados para recepción y seguimiento.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            {editId ? 'Editar cliente' : 'Registrar cliente'}
          </h2>
          {editId && (
            <button
              type="button"
              onClick={() => {
                setEditId(null);
                setForm(FORM_VACIO);
              }}
              className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              Cancelar edición
            </button>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-12">
          <input
            type="text"
            required
            placeholder="Nombre completo *"
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm sm:col-span-4 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="tel"
            required
            placeholder="Teléfono *"
            value={form.telefono}
            onChange={(e) => setForm({ ...form, telefono: e.target.value })}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm sm:col-span-3 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="text"
            placeholder="Cédula (opcional)"
            value={form.cedula}
            onChange={(e) => setForm({ ...form, cedula: e.target.value })}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm sm:col-span-3 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <button
            type="submit"
            disabled={guardando}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1428A0] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0f1f80] disabled:opacity-50 sm:col-span-2 dark:bg-[#3B66F5]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            {editId ? 'Guardar' : 'Agregar'}
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" strokeWidth={1.75} />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, teléfono o cédula..."
              className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/40 dark:text-zinc-400">
                <th className="px-4 py-2.5">Nombre</th>
                <th className="px-4 py-2.5">Teléfono</th>
                <th className="px-4 py-2.5">Cédula</th>
                <th className="px-4 py-2.5 text-right">Registro</th>
                <th className="px-4 py-2.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {cargando && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-xs text-zinc-500">
                    Cargando clientes...
                  </td>
                </tr>
              )}
              {!cargando && clientes.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-xs text-zinc-500">
                    Sin clientes registrados.
                  </td>
                </tr>
              )}
              {!cargando &&
                clientes.map((c) => (
                  <tr key={c.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{c.nombre}</td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-600 dark:text-zinc-300">{c.telefono}</td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-500">{c.cedula || '—'}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-zinc-500">
                      {formatFechaCorta(c.creado_en)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => iniciarEdicion(c)}
                        className="inline-flex rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        title="Editar cliente"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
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
