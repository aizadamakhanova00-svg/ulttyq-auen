import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ProgressProvider } from './store/progress';
import { Header } from './components/Header';
import { Toasts } from './components/Toasts';
import { ErrorBoundary } from './components/ErrorBoundary';
import Home from './pages/Home';
import WorldPage from './pages/WorldPage';
import WorldsPage from './pages/WorldsPage';
import MethodPage from './pages/MethodPage';
import ProgressPage from './pages/ProgressPage';
import NotFound from './pages/NotFound';
import KuiPage from './pages/KuiPage';
import DombyraPage from './pages/DombyraPage';
import MuseumPage from './pages/MuseumPage';
import SongsPage from './pages/SongsPage';
import TraditionsPage from './pages/TraditionsPage';
import LabPage from './pages/LabPage';
import QuestPage from './pages/QuestPage';
import StudioPage from './pages/StudioPage';

function PageError() {
  return (
    <div className="page text-center">
      <h1 className="font-display text-3xl text-cream-50">Бетте қате шықты</h1>
      <p className="mt-2 text-cream-100/70">Бетті қайта жүктеп көріңіз.</p>
      <button type="button" className="btn-gold mt-5" onClick={() => location.reload()}>Қайта жүктеу</button>
    </div>
  );
}

function AnimatedRoutes() {
  const loc = useLocation();
  // Әлем мен күй кеңістігінің ішкі ауысулары (сұрау параметрлері) бетті қайта анимацияламайды
  const key = loc.pathname.startsWith('/world/') ? 'world' : loc.pathname;
  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={key}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.35 }}
      >
        <ErrorBoundary fallback={<PageError />}>
          <Routes location={loc}>
            <Route path="/" element={<Home />} />
            <Route path="/worlds" element={<WorldsPage />} />
            <Route path="/world/:id" element={<WorldPage />} />
            <Route path="/kui" element={<KuiPage />} />
            <Route path="/dombyra" element={<DombyraPage />} />
            <Route path="/museum" element={<MuseumPage />} />
            <Route path="/songs" element={<SongsPage />} />
            <Route path="/traditions" element={<TraditionsPage />} />
            <Route path="/lab" element={<LabPage />} />
            <Route path="/quest" element={<QuestPage />} />
            <Route path="/studio" element={<StudioPage />} />
            <Route path="/method" element={<MethodPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ErrorBoundary>
      </motion.main>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ProgressProvider>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-gold-400 focus:px-3 focus:py-2 focus:text-night-950">
          Негізгі мазмұнға өту
        </a>
        <Header />
        <div id="main">
          <AnimatedRoutes />
        </div>
        <Toasts />
      </ProgressProvider>
    </HashRouter>
  );
}
