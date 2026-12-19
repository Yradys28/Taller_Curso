export default function KpiCard({ label, valor, subtitulo, Icono, acento = 'default', mono = true }) {
  const tonos = {
    default: 'text-zinc-900 dark:text-zinc-50',
    primary: 'text-[#1428A0] dark:text-[#3B66F5]',
    amber: 'text-amber-600 dark:text-amber-400',
    emerald: 'text-emerald-600 dark:text-emerald-400',
    sky: 'text-sky-600 dark:text-sky-400',
    rose: 'text-rose-600 dark:text-rose-400',
  };

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</span>
        {Icono && (
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            <Icono className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
        )}
      </div>
      <p className={`mt-2 text-2xl font-bold tracking-tight ${mono ? 'font-mono tabular-nums' : ''} ${tonos[acento] || tonos.default}`}>
        {valor}
      </p>
      {subtitulo && (
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{subtitulo}</p>
      )}
    </div>
  );
}
