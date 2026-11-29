import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { LoginPage } from './pages/LoginPage';
import { HomePage } from './pages/HomePage';
import { PuzzlesPage } from './pages/PuzzlesPage';
import { SectionsPage } from './pages/SectionsPage';
import { ArchivePage } from './pages/ArchivePage';
import { AdminPage } from './pages/AdminPage';

const AppRoutes: React.FC = () => {
  const { user, loading, settings } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080c08] flex flex-col items-center justify-center p-6 text-center">
        <img
          src="/assets/frog-seal.jpg"
          alt="Zipfelkrötenfrosch Seal"
          className="w-20 h-20 rounded-full border-2 border-amber-400 mb-4 animate-pulse"
        />
        <span className="font-mono-classified text-xs uppercase tracking-[0.25em] text-amber-400">
          // INITIALIZING SYNDICATE TERMINAL...
        </span>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] bg-tactical-grid text-[#ecead8]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 sm:px-6">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/puzzles" element={<PuzzlesPage />} />
          <Route path="/sections" element={<SectionsPage />} />
          <Route path="/archive" element={<ArchivePage />} />
          <Route
            path="/admin"
            element={user.role === 'admin' ? <AdminPage /> : <Navigate to="/" replace />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="border-t border-[#1e2a1d] bg-[#070a07] py-5 text-center text-[11px] font-mono-classified text-[#7d8673]">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>{settings.footer_text}</span>
          <span className="text-amber-400/80">
            🐸 DER ZIPFELKRÖTENFROSCH // DIGITAL ESCAPE ROOM TERMINAL
          </span>
        </div>
      </footer>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
