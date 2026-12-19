import { NavLink } from 'react-router-dom';
import {
  ClipboardList,
  Home,
  PlusCircle,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const enlaces = [
  { to: '/', label: 'Inicio', Icono: Home, end: true, roles: ['administrativo', 'tecnico'] },
  { to: '/ordenes', label: 'Órdenes', Icono: ClipboardList, end: true, roles: ['administrativo', 'tecnico'] },
  { to: '/ordenes/nueva', label: 'Nueva orden', Icono: PlusCircle, roles: ['administrativo'] },
  { to: '/clientes', label: 'Clientes', Icono: Users, roles: ['administrativo'] },
  { to: '/usuarios', label: 'Usuarios', Icono: ShieldCheck, roles: ['administrativo'] },
  { to: '/configuracion', label: 'Configuración', Icono: SlidersHorizontal, roles: ['administrativo'] },
];

export default function Sidebar({ abierto, onCerrar }) {
  const { usuario } = useAuth();
  const enlacesVisibles = enlaces.filter(
    (e) => !usuario || e.roles.includes(usuario.rol)
  );

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#1428A0] text-white shadow-sm dark:bg-[#3B66F5]'
        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100'
    }`;

  return (
    <>
      {abierto && (
        <div
          onClick={onCerrar}
          className="fixed inset-0 z-40 bg-zinc-950/60 backdrop-blur-xs md:hidden print:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-zinc-200 flex flex-col transition-transform duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0 dark:bg-zinc-900 dark:border-zinc-800 print:hidden ${
          abierto ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#1428A0]/10 border border-[#1428A0]/20 flex items-center justify-center text-[#1428A0] dark:bg-[#3B66F5]/15 dark:border-[#3B66F5]/30 dark:text-[#3B66F5]">
              <Smartphone className="w-4 h-4" strokeWidth={1.75} />
            </span>
            <div className="leading-tight">
              <span className="block font-bold text-zinc-900 dark:text-zinc-100">TallerPro</span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Servicio técnico</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="md:hidden rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Menú principal
          </p>
          {enlacesVisibles.map(({ to, label, Icono, end }) => (
            <NavLink key={to} to={to} end={end} onClick={onCerrar} className={linkClass}>
              <Icono className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-zinc-200 text-[11px] text-zinc-500 dark:border-zinc-800">
          Celulares y electrónica · v1.0
        </div>
      </aside>
    </>
  );
}
