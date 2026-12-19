import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react';
import { api, useAuth } from '../services/api';
import BuscadorCliente from '../components/BuscadorCliente';
import { formatUsd } from '../utils/formatters';

export default function NuevaOrdenPage() {
  const navigate = useNavigate();
  const { esAdmin, esTecnico } = useAuth();
  const [tiposEquipo, setTiposEquipo] = useState([]);
  const [cargandoTipos, setCargandoTipos] = useState(true);
  const [modoCliente, setModoCliente] = useState('nuevo');
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [nuevoCliente, setNuevoCliente] = useState({ nombre: '', telefono: '', cedula: '' });

  const [equipo, setEquipo] = useState({
    equipo_tipo: '',
    marca_modelo: '',
    imei_serial: '',
    clave_bloqueo: '',
    accesorios: '',
    estado_fisico: '',
    falla_reportada: '',
    abono_usd: '',
  });

  const [items, setItems] = useState([]);
  const [itemDraft, setItemDraft] = useState({
    tipo: 'repuesto',
    descripcion: '',
    cantidad: '1',
    precio_unitario_usd: '',
  });

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  // Estado para asignación Round-Robin
  const [tecnicoSeleccionado, setTecnicoSeleccionado] = useState(null); // null = automático
  const [tecnicosActivos, setTecnicosActivos] = useState([]);
  const [cargandoTecnicos, setCargandoTecnicos] = useState(true);
  const [avisoAsignacion, setAvisoAsignacion] = useState('');

  const agregarItemDraft = () => {
    if (!itemDraft.descripcion.trim() || itemDraft.precio_unitario_usd === '') return;
    const cantidad = Number(itemDraft.cantidad);
    const precio = Number(itemDraft.precio_unitario_usd);
    if (!Number.isFinite(cantidad) || cantidad <= 0 || !Number.isFinite(precio) || precio < 0) return;
    setItems((prev) => [
      ...prev,
      {
        idLocal: crypto.randomUUID(),
        tipo: itemDraft.tipo,
        descripcion: itemDraft.descripcion.trim(),
        cantidad,
        precio_unitario_usd: precio,
      },
    ]);
    setItemDraft({ tipo: 'repuesto', descripcion: '', cantidad: '1', precio_unitario_usd: '' });
  };

  const totalEstimado = items.reduce((acc, i) => acc + i.cantidad * i.precio_unitario_usd, 0);

  // Cargar técnicos activos al montar (solo admin)
  useEffect(() => {
    let cancelado = false;
    (async () => {
      setCargandoTecnicos(true);
      try {
        if (esAdmin) {
          const rows = await api.listarTecnicosTurno();
          setTecnicosActivos(rows);
        }
      } catch (err) {
        console.error('Error cargando técnicos:', err);
      } finally {
        if (cancelado) return;
        setCargandoTecnicos(false);
      }
    })();
    return () => { cancelado = true; };
  }, [esAdmin]);

  // Mostrar aviso de asignación cuando el admin ve la página
  useEffect(() => {
    if (!esAdmin) {
      setAvisoAsignacion('');
      return;
    }
    // Si hay técnicos cargados, mostrar aviso con el próximo en turno calculado desde el cursor
    // El cálculo exacto se hará del lado del backend; aquí mostramos un aviso informativo
    setAvisoAsignacion('Asignación automática: próximo equipo en turno Round-Robin.');
  }, [esAdmin, tecnicosActivos.length]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (modoCliente === 'existente' && !clienteSeleccionado) {
      setError('Selecciona un cliente existente o cambia a "Cliente nuevo".');
      return;
    }

    const payload = {
      ...(modoCliente === 'existente'
        ? { cliente_id: clienteSeleccionado.id }
        : {
            cliente: {
              nombre: nuevoCliente.nombre.trim(),
              telefono: nuevoCliente.telefono.trim(),
              cedula: nuevoCliente.cedula.trim() || null,
            },
          }),
      equipo_tipo: equipo.equipo_tipo,
      marca_modelo: equipo.marca_modelo.trim(),
      imei_serial: equipo.imei_serial.trim() || null,
      clave_bloqueo: equipo.clave_bloqueo.trim() || null,
      accesorios: equipo.accesorios.trim() || null,
      estado_fisico: equipo.estado_fisico.trim() || null,
      falla_reportada: equipo.falla_reportada.trim(),
      abono_usd: equipo.abono_usd === '' ? 0 : Number(equipo.abono_usd),
      items: items.map(({ tipo, descripcion, cantidad, precio_unitario_usd }) => ({
        tipo,
        descripcion,
        cantidad,
        precio_unitario_usd,
      })),
      // Incluir tecnico_id solo si el admin lo seleccionó manualmente (null = automático Round-Robin)
      tecnico_id: esAdmin && tecnicoSeleccionado !== null ? tecnicoSeleccionado : null,
    };

    setGuardando(true);
    try {
      const creada = await api.crearOrden(payload);
      navigate(`/ordenes/${creada.id}`, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/ordenes"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-[#1428A0] dark:hover:text-[#3B66F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Volver a órdenes
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Recepción de equipo
          </h1>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-3 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            1. Datos del cliente
          </h2>
          <BuscadorCliente
            modo={modoCliente}
            onCambiarModo={setModoCliente}
            clienteSeleccionado={clienteSeleccionado}
            onSeleccionarCliente={setClienteSeleccionado}
            nuevoCliente={nuevoCliente}
            onChangeNuevoCliente={setNuevoCliente}
          />

          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              2. Datos del equipo y falla
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Tipo de equipo *
                </label>
                <select
                  required
                  disabled={cargandoTipos || tiposEquipo.length === 0}
                  value={equipo.equipo_tipo}
                  onChange={(e) => setEquipo({ ...equipo, equipo_tipo: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                >
                  {cargandoTipos && <option value="">Cargando tipos...</option>}
                  {!cargandoTipos && tiposEquipo.length === 0 && (
                    <option value="">Sin tipos activos</option>
                  )}
                  {!cargandoTipos &&
                    tiposEquipo.map((t) => (
                      <option key={t.id} value={t.nombre}>
                        {t.nombre}
                      </option>
                    ))}
                </select>
              </div>
              <div className="lg:col-span-2">
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Marca y modelo *
                </label>
                <input
                  type="text"
                  required
                  value={equipo.marca_modelo}
                  onChange={(e) => setEquipo({ ...equipo, marca_modelo: e.target.value })}
                  placeholder="Ej. Samsung Galaxy S24 Ultra (SM-S928B)"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  IMEI / Serial
                </label>
                <input
                  type="text"
                  value={equipo.imei_serial}
                  onChange={(e) => setEquipo({ ...equipo, imei_serial: e.target.value })}
                  placeholder="Ej. 352891104523190"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Clave / patrón (solo interno)
                </label>
                <input
                  type="text"
                  value={equipo.clave_bloqueo}
                  onChange={(e) => setEquipo({ ...equipo, clave_bloqueo: e.target.value })}
                  placeholder="No se imprime en ticket ni WhatsApp"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Abono inicial (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={equipo.abono_usd}
                  onChange={(e) => setEquipo({ ...equipo, abono_usd: e.target.value })}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Accesorios recibidos
                </label>
                <input
                  type="text"
                  value={equipo.accesorios}
                  onChange={(e) => setEquipo({ ...equipo, accesorios: e.target.value })}
                  placeholder="Ej. Funda negra, cargador, bandeja SIM..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Estado físico (opcional)
                </label>
                <textarea
                  rows={2}
                  value={equipo.estado_fisico}
                  onChange={(e) => setEquipo({ ...equipo, estado_fisico: e.target.value })}
                  placeholder="Ej. Rayones leves en tapa trasera, golpe en esquina superior derecha, pantalla intacta..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Falla reportada *
                </label>
                <textarea
                  required
                  rows={3}
                  value={equipo.falla_reportada}
                  onChange={(e) => setEquipo({ ...equipo, falla_reportada: e.target.value })}
                  placeholder="Describe detalladamente la falla indicada por el cliente..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                  3. Ítems iniciales de presupuesto (opcional)
                </h2>
                <p className="text-xs text-zinc-500">Se guardan en la misma transacción de creación.</p>
              </div>
              <span className="font-mono text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                Estimado: {formatUsd(totalEstimado)}
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-12">
              <select
                value={itemDraft.tipo}
                onChange={(e) => setItemDraft({ ...itemDraft, tipo: e.target.value })}
                className="rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs sm:col-span-2 dark:border-zinc-700 dark:bg-zinc-950"
              >
                <option value="repuesto">Repuesto</option>
                <option value="mano_obra">Mano de obra</option>
              </select>
              <input
                type="text"
                placeholder="Descripción..."
                value={itemDraft.descripcion}
                onChange={(e) => setItemDraft({ ...itemDraft, descripcion: e.target.value })}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm sm:col-span-5 dark:border-zinc-700 dark:bg-zinc-950"
              />
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={itemDraft.cantidad}
                onChange={(e) => setItemDraft({ ...itemDraft, cantidad: e.target.value })}
                className="rounded-lg border border-zinc-300 bg-white px-2.5 py-2 font-mono text-sm sm:col-span-1 dark:border-zinc-700 dark:bg-zinc-950"
              />
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="USD"
                value={itemDraft.precio_unitario_usd}
                onChange={(e) => setItemDraft({ ...itemDraft, precio_unitario_usd: e.target.value })}
                className="rounded-lg border border-zinc-300 bg-white px-2.5 py-2 font-mono text-sm sm:col-span-2 dark:border-zinc-700 dark:bg-zinc-950"
              />
              <button
                type="button"
                onClick={agregarItemDraft}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 sm:col-span-2 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                Añadir
              </button>
            </div>

            {items.length > 0 && (
              <ul className="mt-3 divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
                {items.map((item) => (
                  <li key={item.idLocal} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                    <span>
                      <strong className="uppercase text-zinc-500">
                        {item.tipo === 'repuesto' ? 'REP' : 'M.O'}
                      </strong>{' '}
                      · {item.descripcion} ({item.cantidad} x {formatUsd(item.precio_unitario_usd)})
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-semibold tabular-nums">
                        {formatUsd(item.cantidad * item.precio_unitario_usd)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((x) => x.idLocal !== item.idLocal))}
                        className="text-rose-500 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-end gap-3">
            <Link
              to="/ordenes"
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1428A0] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0f1f80] disabled:opacity-50 dark:bg-[#3B66F5] dark:hover:bg-[#2d56e0]"
            >
              <Save className="h-4 w-4" strokeWidth={1.75} />
              {guardando ? 'Registrando...' : 'Crear orden de servicio'}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
