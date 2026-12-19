import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, Moon, ShieldCheck, Smartphone, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function LoginPage() {
  const { usuario, cargando, login } = useAuth();
  const { tema, alternarTema } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = location.state?.from || '/';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  if (!cargando && usuario) {
    return <Navigate to={destino} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await login(username.trim(), password);
      navigate(destino, { replace: true });
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión.');
    } finally {
      setEnviando(false);
    }
  };

  const esOscuro = tema === 'dark';

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-zinc-950">
      <button
        type="button"
        onClick={alternarTema}
        aria-pressed={esOscuro}
        className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-[#1428A0]/40 hover:text-[#1428A0] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-[#3B66F5]/50 dark:hover:text-[#3B66F5]"
      >
        {esOscuro ? <Sun className="h-3.5 w-3.5" strokeWidth={1.75} /> : <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />}
        <span>{esOscuro ? 'Claro' : 'Oscuro'}</span>
      </button>

      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-7 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1428A0]/20 bg-[#1428A0]/10 text-[#1428A0] dark:border-[#3B66F5]/30 dark:bg-[#3B66F5]/15 dark:text-[#3B66F5]">
            <Smartphone className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              TallerPro
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Control de acceso por roles · Servicio técnico
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Usuario
            </label>
            <input
              type="text"
              autoComplete="username"
              required
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ej. admin o tecnico"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-[#3B66F5]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Contraseña
            </label>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 focus:border-[#1428A0] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-[#3B66F5]"
            />
          </div>

          <button
            type="submit"
            disabled={enviando}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1428A0] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0f1f80] disabled:opacity-60 dark:bg-[#3B66F5] dark:hover:bg-[#2d56e0]"
          >
            <LogIn className="h-4 w-4" strokeWidth={1.75} />
            {enviando ? 'Ingresando...' : 'Iniciar sesión'}
          </button>
        </form>

        <div className="mt-6 flex items-start gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-[11px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/40 dark:text-zinc-400">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1428A0] dark:text-[#3B66F5]" strokeWidth={1.75} />
          <span>
            Sesiones verificadas en servidor con cookies <span className="font-mono">HttpOnly</span> y roles <strong className="text-zinc-700 dark:text-zinc-200">Administrativo</strong> / <strong className="text-zinc-700 dark:text-zinc-200">Técnico</strong>.
          </span>
        </div>
      </div>
    </div>
  );
}
