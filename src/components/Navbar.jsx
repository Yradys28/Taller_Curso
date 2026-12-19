import { LogOut, Menu, Moon, Shield, Sun, Wrench } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onAbrirMenu }) {
  const { tema, alternarTema } = useTheme();
  const { usuario, esAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const esOscuro = tema === 'dark';

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90 print:hidden">
      <div className="h-full px-4 md:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onAbrirMenu}
            className="md:hidden p-2 rounded-lg border border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-300"
            aria-label="Abrir menú"
          >
            <Menu className="w-4 h-4" strokeWidth={1.75} />
          </button>
          <span className="truncate text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            Órdenes de servicio
          </span>
        </div>

        <div className="flex items-center gap-2">
          {usuario && (
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-900">
              <span className="max-w-36 truncate font-medium text-zinc-800 dark:text-zinc-200">
                {usuario.nombre}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  esAdmin
                    ? 'bg-blue-100 text-[#1428A0] dark:bg-blue-950/70 dark:text-blue-300'
                    : 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'
                }`}
              >
                {esAdmin ? (
                  <Shield className="h-2.5 w-2.5" strokeWidth={2} />
                ) : (
                  <Wrench className="h-2.5 w-2.5" strokeWidth={2} />
                )}
                {esAdmin ? 'Admin' : 'Técnico'}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={alternarTema}
            aria-pressed={esOscuro}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-[#1428A0]/40 hover:text-[#1428A0] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-[#3B66F5]/50 dark:hover:text-[#3B66F5]"
          >
            {esOscuro ? <Sun className="w-3.5 h-3.5" strokeWidth={1.75} /> : <Moon className="w-3.5 h-3.5" strokeWidth={1.75} />}
            <span className="hidden sm:inline">{esOscuro ? 'Claro' : 'Oscuro'}</span>
          </button>

          {usuario && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-rose-300 hover:text-rose-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-rose-800 dark:hover:text-rose-400"
              title="Cerrar sesión"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Salir</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
