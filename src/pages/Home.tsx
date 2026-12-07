import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookOpen, Maximize2, Minimize2, Tag, X } from 'lucide-react';
import { useProgress } from '../store/progress';
import { worlds, type World } from '../data/worlds';
import { HOME_GUIDE } from '../data/guides';
import { partById, type PartId } from '../data/dombyra';
import { pluckString, strum, startAmbient, chime, isAmbientOn, onPluck } from '../audio/engine';
import { WorldIcon } from '../components/WorldIcon';
import { ErrorBoundary, hasWebGL } from '../components/ErrorBoundary';
import { Logo } from '../components/Ornament';

const HomeScene = lazy(() => import('../scene/HomeScene'));

// Сеанс ішінде кіріспе экраны бір рет көрсетіледі (әлемнен қайтқанда қайталанбайды)
let sessionStarted = false;


function SceneFallback() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_50%_30%,#1a2d63,#050b1f_70%)] px-6 text-center text-cream-100/80">
      <div>
        <Logo className="mx-auto mb-4 h-20 w-20 opacity-80" />
        <p className="font-semibold text-gold-300">3D көрініс бұл құрылғыда ашылмады</p>
      </div>
    </div>
  );
}

function PartPanel({ id, onClose }: { id: PartId; onClose: () => void }) {
  const part = partById(id);
  return (
    <motion.div
      key={id}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      className="glass rounded-3xl p-4"
      role="region"
      aria-label={`Домбыраның бөлігі: ${part.name}`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-2xl text-gold-300">{part.name}</h3>
        <button type="button" onClick={onClose} className="icon-btn" aria-label="Жабу">
          <X size={16} />
        </button>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-cream-50/90">{part.text}</p>
    </motion.div>
  );
}

function useFullscreen() {
  const [fs, setFs] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const supported = typeof document.documentElement.requestFullscreen === 'function';
  const toggle = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => {});
  };
  return { fs, toggle, supported };
}

export default function Home() {
  const navigate = useNavigate();
  const { progress, explorePart, pluck, visitWorld, start } = useProgress();
  const [started, setStarted] = useState(sessionStarted);
  const [part, setPart] = useState<PartId | null>(null);
  const [showLabels, setShowLabels] = useState(false);
  const [flying, setFlying] = useState<World | null>(null);
  const [ready, setReady] = useState(false);
  const webgl = hasWebGL();
  const full = useFullscreen();

  const begin = () => {
    sessionStarted = true;
    setStarted(true);
    start();
    chime(true);
    if (!isAmbientOn()) startAmbient();
  };

  const selectPart = useCallback(
    (id: PartId) => {
      setPart(id);
      explorePart(id);
    },
    [explorePart],
  );

  // Ішек шертілген сайын санау (марапат шарты). Фондық әуеннің жұмсақ шертулері есептелмейді.
  useEffect(() => onPluck(({ strength }) => strength >= 0.5 && pluck()), [pluck]);

  // Пернетақта: A — жуан ішек, S — жіңішке ішек, D — қағыс
  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'a' || k === 'ф') pluckString(0);
      else if (k === 's' || k === 'ы') pluckString(1);
      else if (k === 'd' || k === 'в') strum();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started]);

  const enterWorld = (w: World) => {
    if (flying) return;
    chime(true);
    if (webgl && ready) setFlying(w);
    else {
      visitWorld(w.id);
      navigate(`/world/${w.id}`);
    }
  };

  const arrive = useCallback(() => {
    if (!flying) return;
    visitWorld(flying.id);
    navigate(`/world/${flying.id}`);
  }, [flying, navigate, visitWorld]);

  useEffect(
    () => () => {
      document.body.style.cursor = '';
    },
    [],
  );

  return (
    <div className="fixed inset-0 overflow-hidden bg-night-950">
      <div className="absolute inset-0">
        {webgl ? (
          <ErrorBoundary fallback={<SceneFallback />}>
            <Suspense fallback={null}>
              <SceneReady onReady={() => setReady(true)} />
              <HomeScene
                started={started}
                selectedPart={part}
                onSelectPart={selectPart}
                showLabels={showLabels}
                visited={progress.visited}
                flying={flying}
                onPortal={enterWorld}
                onArrive={arrive}
                guideLines={HOME_GUIDE}
              />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <SceneFallback />
        )}
      </div>

      {/* Жүктелу */}
      <AnimatePresence>
        {webgl && !ready && (
          <motion.div exit={{ opacity: 0 }} transition={{ duration: 0.8 }} className="absolute inset-0 z-40 grid place-items-center bg-night-950">
            <Logo className="h-20 w-20 animate-spin-slow" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Кіріспе */}
      <AnimatePresence>
        {!started && (
          <motion.section
            key="welcome"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.04, filter: 'blur(6px)' }}
            transition={{ duration: 0.9 }}
            className="absolute inset-0 z-30 flex items-center justify-center bg-gradient-to-b from-night-950/60 via-transparent to-night-950/70 px-5"
          >
            <div className="text-center">
              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="font-display text-4xl leading-tight text-cream-50 drop-shadow-[0_4px_30px_rgba(0,0,0,.6)] sm:text-6xl"
              >
                Қош келдің, <span className="text-gradient-gold">жас зерттеуші!</span>
              </motion.h1>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="mt-4 font-display text-lg italic text-gold-300/95 sm:text-xl">
                «Әуенмен тәрбиелен, күймен тарихты таны!»
              </motion.p>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <button type="button" onClick={begin} className="btn-gold text-lg">
                  Бастау <ArrowRight size={18} />
                </button>
                <Link to="/method" className="btn-ghost">
                  <BookOpen size={17} /> Мұғалімге
                </Link>
              </motion.div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {started && (
        <>
          {/* Домбыра бөлігі */}
          <AnimatePresence>
            {part && (
              <div className="absolute inset-x-3 bottom-[5.6rem] z-30 max-h-[40dvh] overflow-y-auto md:inset-x-auto md:right-4 md:top-24 md:bottom-auto md:w-[340px]">
                <PartPanel id={part} onClose={() => setPart(null)} />
              </div>
            )}
          </AnimatePresence>

          {/* Шағын басқару батырмалары */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.4 }}
            className={`absolute right-3 z-20 flex flex-col gap-2 ${part ? 'max-md:hidden' : ''} bottom-[5.6rem] md:bottom-24`}
          >
            <button type="button" className="icon-btn glass !h-11 !w-11 text-lg" onClick={() => pluckString(0)} title="Жуан ішек (A)" aria-label="Жуан ішек">♪</button>
            <button type="button" className="icon-btn glass !h-11 !w-11 text-lg" onClick={() => pluckString(1)} title="Жіңішке ішек (S)" aria-label="Жіңішке ішек">♫</button>
            <button type="button" className="icon-btn glass !h-11 !w-11 text-lg" onClick={() => strum()} title="Қағыс (D)" aria-label="Қағыс">≋</button>
            <button
              type="button"
              className={`icon-btn glass !h-11 !w-11 ${showLabels ? '!text-gold-300' : ''}`}
              onClick={() => setShowLabels(!showLabels)}
              aria-pressed={showLabels}
              title="Бөліктердің атаулары"
              aria-label="Бөліктердің атаулары"
            >
              <Tag size={17} />
            </button>
            {full.supported && (
              <button type="button" className="icon-btn glass !h-11 !w-11" onClick={full.toggle} title={full.fs ? 'Толық экраннан шығу' : 'Толық экран'} aria-label={full.fs ? 'Толық экраннан шығу' : 'Толық экран'}>
                {full.fs ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
              </button>
            )}
          </motion.div>

          {/* Порталдар тақтасы */}
          <motion.nav initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }} className="absolute inset-x-0 bottom-3 z-20 px-3" aria-label="Музыкалық әлемдер">
            <div className="glass mx-auto flex w-fit max-w-full gap-1 overflow-x-auto rounded-2xl p-1.5 scrollbar-none">
              {worlds.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => enterWorld(w)}
                  className="group flex shrink-0 items-center gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-white/5"
                  title={w.title}
                >
                  <span className="relative grid h-9 w-9 place-items-center rounded-lg" style={{ background: `${w.color}22`, color: w.color }}>
                    <WorldIcon name={w.icon} size={18} />
                    {progress.visited.includes(w.id) && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-gold-400" />}
                  </span>
                  <span className="whitespace-nowrap text-[13px] font-semibold text-cream-50 group-hover:text-gold-300">{w.short}</span>
                </button>
              ))}
            </div>
          </motion.nav>
        </>
      )}

      {/* Порталға кіру сәті */}
      <AnimatePresence>
        {flying && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.1, ease: 'easeIn' }}
            className="pointer-events-none absolute inset-0 z-50"
            style={{ background: `radial-gradient(circle at 50% 50%, #fffbe8 0%, ${flying.color} 35%, #050b1f 100%)` }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/** Canvas бірінші рет көрсетілгенде жүктелу экранын жасыру */
function SceneReady({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onReady, 900);
    return () => window.clearTimeout(id);
  }, [onReady]);
  return null;
}
