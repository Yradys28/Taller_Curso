import { useState } from 'react';
import { CheckCircle2, RotateCcw, Save } from 'lucide-react';
import {
  CONFIG_DEFAULT,
  guardarConfigTaller,
  leerConfigTaller,
} from '../utils/configTaller';
import GestionTiposEquipo from '../components/GestionTiposEquipo';

export default function ConfiguracionPage() {
  const [form, setForm] = useState(() => leerConfigTaller());
  const [guardado, setGuardado] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    guardarConfigTaller(form);
    setGuardado(true);
    setTimeout(() => setGuardado(false), 3000);
  };

  const restaurar = () => {
    const base = guardarConfigTaller(CONFIG_DEFAULT);
    setForm(base);
    setGuardado(true);
    setTimeout(() => setGuardado(false), 3000);
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Configuración
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Datos del negocio usados en el ticket imprimible y prefijo de WhatsApp (guardado en <span className="font-mono">localStorage</span>).
        </p>
      </div>

      {guardado && (
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
          Configuración guardada correctamente.
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="max-w-2xl space-y-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Nombre comercial del taller
            </label>
            <input
              type="text"
              required
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              RIF / ID fiscal
            </label>
            <input
              type="text"
              value={form.rif}
              onChange={(e) => setForm({ ...form, rif: e.target.value })}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Teléfono del taller
            </label>
            <input
              type="text"
              value={form.telefono}
              onChange={(e) => setForm({ ...form, telefono: e.target.value })}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Dirección
            </label>
            <input
              type="text"
              value={form.direccion}
              onChange={(e) => setForm({ ...form, direccion: e.target.value })}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Prefijo país WhatsApp
            </label>
            <input
              type="text"
              value={form.prefijoPais}
              onChange={(e) => setForm({ ...form, prefijoPais: e.target.value })}
              placeholder="+58"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Formato de ticket por defecto
            </label>
            <select
              value={form.formatoTicketDefault}
              onChange={(e) => setForm({ ...form, formatoTicketDefault: e.target.value })}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            >
              <option value="80mm">Térmico 80mm</option>
              <option value="a4">A4 / Carta</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Pie de ticket / política de garantía
            </label>
            <textarea
              rows={3}
              value={form.pieTicket}
              onChange={(e) => setForm({ ...form, pieTicket: e.target.value })}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <button
            type="button"
            onClick={restaurar}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            Restaurar valores
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1428A0] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0f1f80] dark:bg-[#3B66F5]"
          >
            <Save className="h-4 w-4" strokeWidth={1.75} />
            Guardar cambios
          </button>
        </div>
      </form>

      <GestionTiposEquipo />
    </section>
  );
}
