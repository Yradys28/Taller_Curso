import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RutaProtegida({ roles, children }) {
  const { usuario, cargando } = useAuth();
  const location = useLocation();

  if (cargando) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-zinc-500">
        Verificando sesión...
      </div>
    );
  }

  if (!usuario) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && roles.length > 0 && !roles.includes(usuario.rol)) {
    return (
      <section className="mx-auto max-w-lg rounded-xl border border-amber-200 bg-amber-50/70 p-6 text-center dark:border-amber-900/70 dark:bg-amber-950/30">
        <span className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
          <ShieldAlert className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
          Acceso restringido (403)
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Tu rol actual (<strong>{usuario.rol === 'administrativo' ? 'Administrativo' : 'Técnico'}</strong>) no tiene permiso para acceder a esta sección.
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex rounded-lg bg-[#1428A0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f1f80] dark:bg-[#3B66F5]"
        >
          Volver al inicio
        </Link>
      </section>
    );
  }

  return children;
}
