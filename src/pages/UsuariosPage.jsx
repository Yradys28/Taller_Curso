import { useEffect, useState } from 'react';
import { Pencil, Plus, Power, Shield, Wrench, X } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatFechaCorta } from '../utils/formatters';

const FORM_VACIO = {
  nombre: '',
  usuario: '',
  password: '',
  rol: 'tecnico',
  activo: true,
};

export default function UsuariosPage() {
  const { usuario: usuarioActual } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(FORM_VACIO);

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const rows = await api.listarUsuarios();
      setUsuarios(rows);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const notificar = (msg) => {
    setAviso(msg);
    setTimeout(() => setAviso(''), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setOcupado(true);
    setError('');
    try {
      if (editId) {
        const payload = {
          nombre: form.nombre.trim(),
          usuario: form.usuario.trim(),
          rol: form.rol,
          activo: form.activo,
          ...(form.password ? { password: form.password } : {}),
        };
        await api.actualizarUsuario(editId, payload);
        notificar('Usuario actualizado correctamente.');
      } else {
        await api.crearUsuario({
          nombre: form.nombre.trim(),
          usuario: form.usuario.trim(),
          password: form.password,
          rol: form.rol,
          activo: form.activo,
        });
        notificar('Usuario creado correctamente.');
      }
      setEditId(null);
      setForm(FORM_VACIO);
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  };

  const iniciarEdicion = (u) => {
    setEditId(u.id);
    setForm({
      nombre: u.nombre,
      usuario: u.usuario,
      password: '',
      rol: u.rol,
      activo: u.activo,
    });
  };

  const toggleActivo = async (u) => {
    setOcupado(true);
    setError('');
    try {
      await api.actualizarUsuario(u.id, { activo: !u.activo });
      await cargar();
      notificar(`Cuenta "${u.usuario}" ${u.activo ? 'desactivada' : 'activada'}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Usuarios y roles
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Gestiona cuentas con rol <strong>Administrativo</strong> o <strong>Técnico</strong>.
        </p>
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

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            {editId ? 'Editar usuario' : 'Nuevo usuario'}
          </h2>
          {editId && (
            <button
              type="button"
              onClick={() => {
                setEditId(null);
                setForm(FORM_VACIO);
              }}
              className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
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
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm sm:col-span-3 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="text"
            required
            placeholder="Usuario *"
            value={form.usuario}
            onChange={(e) => setForm({ ...form, usuario: e.target.value })}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm sm:col-span-2 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <input
            type="password"
            required={!editId}
            minLength={editId ? undefined : 6}
            placeholder={editId ? 'Nueva clave (opcional)' : 'Contraseña (mín. 6) *'}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm sm:col-span-3 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <select
            value={form.rol}
            disabled={editId === usuarioActual?.id}
            onChange={(e) => setForm({ ...form, rol: e.target.value })}
            className="rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-sm disabled:opacity-60 sm:col-span-2 dark:border-zinc-700 dark:bg-zinc-950"
          >
            <option value="tecnico">Técnico</option>
            <option value="administrativo">Administrativo</option>
          </select>
          <button
            type="submit"
            disabled={ocupado}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1428A0] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0f1f80] disabled:opacity-50 sm:col-span-2 dark:bg-[#3B66F5]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            {editId ? 'Guardar' : 'Crear'}
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/40 dark:text-zinc-400">
                <th className="px-4 py-2.5">Nombre</th>
                <th className="px-4 py-2.5">Usuario</th>
                <th className="px-4 py-2.5">Rol</th>
                <th className="px-4 py-2.5">Estado</th>
                <th className="px-4 py-2.5 text-right">Registro</th>
                <th className="px-4 py-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {cargando && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-xs text-zinc-500">
                    Cargando usuarios...
                  </td>
                </tr>
              )}
              {!cargando &&
                usuarios.map((u) => {
                  const esYo = u.id === usuarioActual?.id;
                  return (
                    <tr key={u.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                      <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                        {u.nombre}
                        {esYo && (
                          <span className="ml-2 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                            Tú
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-zinc-600 dark:text-zinc-300">
                        {u.usuario}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            u.rol === 'administrativo'
                              ? 'border-blue-200 bg-blue-50 text-[#1428A0] dark:border-blue-900/70 dark:bg-blue-950/50 dark:text-blue-300'
                              : 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900/70 dark:bg-sky-950/50 dark:text-sky-300'
                          }`}
                        >
                          {u.rol === 'administrativo' ? (
                            <Shield className="h-3 w-3" strokeWidth={1.75} />
                          ) : (
                            <Wrench className="h-3 w-3" strokeWidth={1.75} />
                          )}
                          {u.rol === 'administrativo' ? 'Administrativo' : 'Técnico'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                            u.activo
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'border-zinc-200 bg-zinc-100 text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
                          }`}
                        >
                          {u.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-zinc-500">
                        {formatFechaCorta(u.creado_en)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={ocupado}
                            onClick={() => iniciarEdicion(u)}
                            className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                            title="Editar"
                          >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            disabled={ocupado || esYo}
                            onClick={() => toggleActivo(u)}
                            className={`rounded-md p-1.5 disabled:cursor-not-allowed disabled:opacity-35 ${
                              u.activo
                                ? 'text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                                : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                            }`}
                            title={esYo ? 'No puedes desactivar tu propia cuenta' : u.activo ? 'Desactivar' : 'Activar'}
                          >
                            <Power className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
