import { useState } from 'react';
import { Lock, Pencil, Plus, Trash2, Wrench, Cpu, Check, X } from 'lucide-react';
import { formatCantidad, formatUsd } from '../utils/formatters';

const FORM_VACIO = {
  tipo: 'repuesto',
  descripcion: '',
  cantidad: '1',
  precio_unitario_usd: '',
};

export default function TablaItemsOrden({
  items,
  totalUsd,
  bloqueado,
  estado,
  ocupado,
  onAgregar,
  onEditar,
  onEliminar,
}) {
  const [nuevo, setNuevo] = useState(FORM_VACIO);
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState(FORM_VACIO);

  const handleAgregar = async (e) => {
    e.preventDefault();
    if (!nuevo.descripcion.trim() || nuevo.precio_unitario_usd === '') return;
    const ok = await onAgregar({
      tipo: nuevo.tipo,
      descripcion: nuevo.descripcion.trim(),
      cantidad: Number(nuevo.cantidad),
      precio_unitario_usd: Number(nuevo.precio_unitario_usd),
    });
    if (ok) setNuevo(FORM_VACIO);
  };

  const iniciarEdicion = (item) => {
    setEditId(item.id);
    setEditForm({
      tipo: item.tipo,
      descripcion: item.descripcion,
      cantidad: String(item.cantidad),
      precio_unitario_usd: String(item.precio_unitario_usd),
    });
  };

  const guardarEdicion = async (itemId) => {
    const ok = await onEditar(itemId, {
      tipo: editForm.tipo,
      descripcion: editForm.descripcion.trim(),
      cantidad: Number(editForm.cantidad),
      precio_unitario_usd: Number(editForm.precio_unitario_usd),
    });
    if (ok) setEditId(null);
  };

  return (
    <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            Presupuesto (repuestos y mano de obra)
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Cada cambio recalcula <span className="font-mono">total_usd</span> dentro de una transacción MySQL.
          </p>
        </div>
        {bloqueado && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            <Lock className="h-3 w-3" strokeWidth={1.75} />
            Bloqueado ({estado})
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/40 dark:text-zinc-400">
              <th className="px-4 py-2.5">Tipo</th>
              <th className="px-4 py-2.5">Descripción</th>
              <th className="px-4 py-2.5 text-right">Cant.</th>
              <th className="px-4 py-2.5 text-right">P. Unit.</th>
              <th className="px-4 py-2.5 text-right">Subtotal</th>
              {!bloqueado && <th className="px-4 py-2.5 text-right">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {items.length === 0 && (
              <tr>
                <td colSpan={bloqueado ? 5 : 6} className="px-4 py-6 text-center text-xs text-zinc-500">
                  Sin ítems cargados aún.
                </td>
              </tr>
            )}
            {items.map((item) => {
              const editando = editId === item.id;
              return (
                <tr key={item.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30">
                  <td className="px-4 py-2.5 align-middle">
                    {editando ? (
                      <select
                        value={editForm.tipo}
                        onChange={(e) => setEditForm({ ...editForm, tipo: e.target.value })}
                        className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                      >
                        <option value="repuesto">Repuesto</option>
                        <option value="mano_obra">Mano de obra</option>
                      </select>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${
                          item.tipo === 'repuesto'
                            ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                        }`}
                      >
                        {item.tipo === 'repuesto' ? (
                          <Cpu className="h-3 w-3" strokeWidth={1.75} />
                        ) : (
                          <Wrench className="h-3 w-3" strokeWidth={1.75} />
                        )}
                        {item.tipo === 'repuesto' ? 'Repuesto' : 'Mano obra'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 align-middle">
                    {editando ? (
                      <input
                        type="text"
                        value={editForm.descripcion}
                        onChange={(e) => setEditForm({ ...editForm, descripcion: e.target.value })}
                        className="w-full min-w-44 rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    ) : (
                      <span className="text-zinc-800 dark:text-zinc-200">{item.descripcion}</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums align-middle">
                    {editando ? (
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={editForm.cantidad}
                        onChange={(e) => setEditForm({ ...editForm, cantidad: e.target.value })}
                        className="w-16 rounded-md border border-zinc-300 bg-white px-2 py-1 text-right text-xs font-mono dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    ) : (
                      formatCantidad(item.cantidad)
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums align-middle">
                    {editando ? (
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={editForm.precio_unitario_usd}
                        onChange={(e) => setEditForm({ ...editForm, precio_unitario_usd: e.target.value })}
                        className="w-24 rounded-md border border-zinc-300 bg-white px-2 py-1 text-right text-xs font-mono dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    ) : (
                      formatUsd(item.precio_unitario_usd)
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-zinc-900 dark:text-zinc-100 align-middle">
                    {formatUsd(item.subtotal_usd)}
                  </td>
                  {!bloqueado && (
                    <td className="px-4 py-2.5 text-right align-middle">
                      <div className="inline-flex items-center gap-1">
                        {editando ? (
                          <>
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => guardarEdicion(item.id)}
                              className="rounded-md bg-emerald-600 p-1.5 text-white hover:bg-emerald-700 disabled:opacity-50"
                              title="Guardar ítem"
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditId(null)}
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
                              onClick={() => iniciarEdicion(item)}
                              className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                              title="Editar"
                            >
                              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => onEliminar(item.id)}
                              className="rounded-md p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/50"
                              title="Eliminar"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-zinc-200 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-800/40">
              <td colSpan={4} className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Total presupuesto
              </td>
              <td className="px-4 py-3 text-right font-mono text-base font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                {formatUsd(totalUsd)}
              </td>
              {!bloqueado && <td />}
            </tr>
          </tfoot>
        </table>
      </div>

      {!bloqueado && (
        <form
          onSubmit={handleAgregar}
          className="grid gap-2 border-t border-zinc-200 bg-zinc-50/40 p-4 sm:grid-cols-12 dark:border-zinc-800 dark:bg-zinc-950/40"
        >
          <select
            value={nuevo.tipo}
            onChange={(e) => setNuevo({ ...nuevo, tipo: e.target.value })}
            className="rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs font-medium text-zinc-800 sm:col-span-2 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          >
            <option value="repuesto">Repuesto</option>
            <option value="mano_obra">Mano de obra</option>
          </select>
          <input
            type="text"
            required
            placeholder="Descripción del repuesto o servicio..."
            value={nuevo.descripcion}
            onChange={(e) => setNuevo({ ...nuevo, descripcion: e.target.value })}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 sm:col-span-5 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            placeholder="Cant."
            value={nuevo.cantidad}
            onChange={(e) => setNuevo({ ...nuevo, cantidad: e.target.value })}
            className="rounded-lg border border-zinc-300 bg-white px-2.5 py-2 font-mono text-sm text-zinc-900 sm:col-span-1 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
          <input
            type="number"
            step="0.01"
            min="0"
            required
            placeholder="USD"
            value={nuevo.precio_unitario_usd}
            onChange={(e) => setNuevo({ ...nuevo, precio_unitario_usd: e.target.value })}
            className="rounded-lg border border-zinc-300 bg-white px-2.5 py-2 font-mono text-sm text-zinc-900 sm:col-span-2 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
          <button
            type="submit"
            disabled={ocupado}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1428A0] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0f1f80] disabled:opacity-50 sm:col-span-2 dark:bg-[#3B66F5] dark:hover:bg-[#2d56e0]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            Agregar
          </button>
        </form>
      )}
    </div>
  );
}
