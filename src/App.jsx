import { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import RutaProtegida from './components/RutaProtegida';
import LoginPage from './pages/LoginPage';
import InicioPage from './pages/InicioPage';
import OrdenesPage from './pages/OrdenesPage';
import NuevaOrdenPage from './pages/NuevaOrdenPage';
import OrdenDetallePage from './pages/OrdenDetallePage';
import TicketPage from './pages/TicketPage';
import ClientesPage from './pages/ClientesPage';
import UsuariosPage from './pages/UsuariosPage';
import ConfiguracionPage from './pages/ConfiguracionPage';

function AppShell() {
  const [menuAbierto, setMenuAbierto] = useState(false);

  return (
    <div className="min-h-screen flex bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 print:bg-white print:text-black">
      <Sidebar abierto={menuAbierto} onCerrar={() => setMenuAbierto(false)} />
      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        <Navbar onAbrirMenu={() => setMenuAbierto(true)} />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 py-6 print:max-w-none print:p-0">
          <Routes>
            <Route path="/" element={<InicioPage />} />
            <Route path="/ordenes" element={<OrdenesPage />} />
            <Route
              path="/ordenes/nueva"
              element={
                <RutaProtegida roles={['administrativo']}>
                  <NuevaOrdenPage />
                </RutaProtegida>
              }
            />
            <Route path="/ordenes/:id" element={<OrdenDetallePage />} />
            <Route
              path="/ordenes/:id/ticket"
              element={
                <RutaProtegida roles={['administrativo']}>
                  <TicketPage />
                </RutaProtegida>
              }
            />
            <Route
              path="/clientes"
              element={
                <RutaProtegida roles={['administrativo']}>
                  <ClientesPage />
                </RutaProtegida>
              }
            />
            <Route
              path="/usuarios"
              element={
                <RutaProtegida roles={['administrativo']}>
                  <UsuariosPage />
                </RutaProtegida>
              }
            />
            <Route
              path="/configuracion"
              element={
                <RutaProtegida roles={['administrativo']}>
                  <ConfiguracionPage />
                </RutaProtegida>
              }
            />
          </Routes>
        </main>
        <Footer />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/*"
              element={
                <RutaProtegida>
                  <AppShell />
                </RutaProtegida>
              }
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
