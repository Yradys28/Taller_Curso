import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CLAVE_TEMA = 'tema';
const ThemeContext = createContext(null);

function temaInicial() {
  if (typeof window === 'undefined') return 'dark';
  const guardado = window.localStorage.getItem(CLAVE_TEMA);
  if (guardado === 'dark' || guardado === 'light') return guardado;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }) {
  const [tema, setTema] = useState(temaInicial);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'dark');
    window.localStorage.setItem(CLAVE_TEMA, tema);
  }, [tema]);
  const alternarTema = useCallback(() => setTema((a) => (a === 'dark' ? 'light' : 'dark')), []);
  const valor = useMemo(() => ({ tema, setTema, alternarTema }), [tema, alternarTema]);
  return <ThemeContext.Provider value={valor}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme debe usarse dentro de ThemeProvider');
  return ctx;
}
