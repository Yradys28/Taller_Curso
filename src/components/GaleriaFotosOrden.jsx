import { useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2, X } from 'lucide-react';
import { redimensionarImagenAJpeg } from '../utils/imagen';
import { formatFechaHora } from '../utils/formatters';

export default function GaleriaFotosOrden({ fotos = [], onSubir, onEliminar }) {
  const inputRef = useRef(null);
  const [subiendo, setSubiendo] = useState(false);
  const [eliminandoId, setEliminandoId] = useState(null);
  const [errorLocal, setErrorLocal] = useState('');
  const [fotoActiva, setFotoActiva] = useState(null);

  const handleSeleccion = async (e) => {
    const archivos = Array.from(e.target.files || []);
    e.target.value = '';
    if (archivos.length === 0) return;

    setSubiendo(true);
    setErrorLocal('');
    try {
      for (const file of archivos) {
        const { dataUrl } = await redimensionarImagenAJpeg(file, {
          maxLado: 1280,
          calidad: 0.78,
        });
        await onSubir(dataUrl);
      }
    } catch (err) {
      setErrorLocal(err.message || 'No se pudo procesar o subir la foto.');
    } finally {
      setSubiendo(false);
    }
  };

  const handleEliminar = async (foto) => {
    setEliminandoId(foto.id);
    setErrorLocal('');
    try {
      await onEliminar(foto.id);
      if (fotoActiva?.id === foto.id) setFotoActiva(null);
    } catch (err) {
      setErrorLocal(err.message || 'No se pudo eliminar la foto.');
    } finally {
      setEliminandoId(null);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            <Camera className="h-4 w-4 text-[#1428A0] dark:text-[#3B66F5]" strokeWidth={1.75} />
            Fotos del equipo ({fotos.length})
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Se redimensionan automáticamente a JPEG ligero (máx. 1280px) antes de subir.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleSeleccion}
          className="hidden"
        />
        <button
          type="button"
          disabled={subiendo}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1428A0] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0f1f80] disabled:opacity-50 dark:bg-[#3B66F5] dark:hover:bg-[#2d56e0]"
        >
          <ImagePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
          {subiendo ? 'Subiendo...' : 'Subir foto'}
        </button>
      </div>

      <div className="p-4">
        {errorLocal && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
            {errorLocal}
          </div>
        )}

        {fotos.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 py-8 text-center dark:border-zinc-700">
            <Camera className="mb-2 h-6 w-6 text-zinc-400" strokeWidth={1.5} />
            <p className="text-xs text-zinc-500">
              No hay fotos registradas para esta orden.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {fotos.map((foto) => (
              <div
                key={foto.id}
                className="group relative overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <button
                  type="button"
                  onClick={() => setFotoActiva(foto)}
                  className="block aspect-square w-full overflow-hidden focus:outline-none"
                >
                  <img
                    src={foto.ruta}
                    alt={`Foto de orden #${foto.id}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                </button>
                <button
                  type="button"
                  disabled={eliminandoId === foto.id}
                  onClick={() => handleEliminar(foto)}
                  className="absolute right-1.5 top-1.5 rounded-md bg-zinc-950/75 p-1.5 text-white transition-colors hover:bg-rose-600 disabled:opacity-50"
                  title="Eliminar foto"
                  aria-label="Eliminar foto"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
                <div className="truncate bg-white/95 px-2 py-1 font-mono text-[10px] text-zinc-500 dark:bg-zinc-900/95 dark:text-zinc-400">
                  {formatFechaHora(foto.creado_en)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {fotoActiva && (
        <div
          onClick={() => setFotoActiva(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/85 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setFotoActiva(null)}
              className="absolute right-3 top-3 rounded-lg bg-zinc-950/80 p-1.5 text-zinc-100 hover:bg-zinc-800"
              aria-label="Cerrar vista ampliada"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
            <img
              src={fotoActiva.ruta}
              alt={`Vista ampliada foto #${fotoActiva.id}`}
              className="max-h-[80vh] w-auto object-contain"
            />
            <div className="flex items-center justify-between gap-4 border-t border-zinc-800 px-4 py-2.5 text-xs text-zinc-300">
              <span className="font-mono">{formatFechaHora(fotoActiva.creado_en)}</span>
              <button
                type="button"
                disabled={eliminandoId === fotoActiva.id}
                onClick={() => handleEliminar(fotoActiva)}
                className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
