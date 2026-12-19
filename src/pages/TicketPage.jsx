import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Printer } from 'lucide-react';
import { api } from '../services/api';
import { leerConfigTaller } from '../utils/configTaller';
import { construirUrlWhatsApp, mensajeEquipoListo } from '../utils/whatsapp';
import TicketImprimible from '../components/TicketImprimible';

export default function TicketPage() {
  const { id } = useParams();
  const taller = leerConfigTaller();
  const [formato, setFormato] = useState(taller.formatoTicketDefault || '80mm');
  const [orden, setOrden] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelado = false;
    (async () => {
      setCargando(true);
      setError('');
      try {
        const data = await api.obtenerOrden(id);
        if (!cancelado) setOrden(data);
      } catch (err) {
        if (!cancelado) setError(err.message);
      } finally {
        if (!cancelado) setCargando(false);
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [id]);

  if (cargando) {
    return <p className="py-10 text-center text-sm text-zinc-500">Cargando ticket...</p>;
  }

  if (error || !orden) {
    return (
      <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
        <p>{error || 'Orden no encontrada.'}</p>
        <Link to="/ordenes" className="underline">
          Volver a órdenes
        </Link>
      </div>
    );
  }

  const waUrl = construirUrlWhatsApp({
    telefono: orden.cliente?.telefono,
    prefijoPais: taller.prefijoPais,
    mensaje: mensajeEquipoListo(orden, taller),
  });

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 print:hidden">
        <Link
          to={`/ordenes/${orden.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 hover:text-[#1428A0] dark:text-zinc-300 dark:hover:text-[#3B66F5]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Volver a <span className="font-mono">{orden.codigo}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-800/70">
            <button
              type="button"
              onClick={() => setFormato('80mm')}
              className={`rounded-md px-3 py-1 text-xs font-medium ${
                formato === '80mm'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-zinc-50'
                  : 'text-zinc-500'
              }`}
            >
              Térmico 80mm
            </button>
            <button
              type="button"
              onClick={() => setFormato('a4')}
              className={`rounded-md px-3 py-1 text-xs font-medium ${
                formato === 'a4'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-900 dark:text-zinc-50'
                  : 'text-zinc-500'
              }`}
            >
              A4 / Carta
            </button>
          </div>

          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
              Equipo listo
            </a>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1428A0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f1f80] dark:bg-[#3B66F5]"
          >
            <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
            Imprimir
          </button>
        </div>
      </div>

      <TicketImprimible orden={orden} taller={taller} formato={formato} />
    </section>
  );
}
