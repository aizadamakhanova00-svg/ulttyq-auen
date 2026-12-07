import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Menu, Music2, Star, X, Waves } from 'lucide-react';
import { Logo } from './Ornament';
import { WorldIcon } from './WorldIcon';
import { worlds } from '../data/worlds';
import { useProgress, type Level } from '../store/progress';
import { isAmbientOn, startAmbient, stopAmbient, isAudioSupported } from '../audio/engine';

export const LEVELS: { id: Level; label: string }[] = [
  { id: 'junior', label: '1–4 сынып' },
  { id: 'middle', label: '5–7 сынып' },
  { id: 'senior', label: '8–11 сынып' },
];

export function AmbientToggle({ className = '' }: { className?: string }) {
  const [on, setOn] = useState(isAmbientOn());
  if (!isAudioSupported()) return null;
  return (
    <button
      type="button"
      onClick={() => {
        if (on) stopAmbient();
        else startAmbient();
        setOn(!on);
      }}
      className={`icon-btn gap-1.5 !px-3 ${on ? '!border-gold-400/70 !text-gold-300' : ''} ${className}`}
      aria-pressed={on}
      title="Фондық әуен: браузерде нақты уақытта синтезделетін домбыра үні"
    >
      {on ? <Waves size={16} className="animate-pulse" /> : <Music2 size={16} />}
      <span className="text-xs font-semibold">{on ? 'Әуен қосулы' : 'Әуен'}</span>
    </button>
  );
}

function WorldsMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { progress } = useProgress();
  return (
    <div className="grid gap-1 sm:grid-cols-2">
      {worlds.map((w) => (
        <Link
          key={w.id}
          to={`/world/${w.id}`}
          onClick={onNavigate}
          className="group flex items-center gap-3 rounded-xl p-2 transition hover:bg-white/5"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border" style={{ borderColor: `${w.color}66`, color: w.color, background: `${w.color}14` }}>
            <WorldIcon name={w.icon} size={18} />
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] text-cream-100/50">{w.num}-әлем {progress.visited.includes(w.id) && '· ✓'}</span>
            <span className="block truncate text-sm font-semibold text-cream-50 group-hover:text-gold-300">{w.title}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

export function Header() {
  const { progress, setLevel } = useProgress();
  const [menu, setMenu] = useState(false);
  const [drop, setDrop] = useState(false);
  const loc = useLocation();
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenu(false);
    setDrop(false);
  }, [loc.pathname]);

  useEffect(() => {
    if (!drop) return;
    const close = (e: MouseEvent) => {
      if (!dropRef.current?.contains(e.target as Node)) setDrop(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setDrop(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [drop]);

  const link = ({ isActive }: { isActive: boolean }) => `nav-link ${isActive ? 'is-active' : ''}`;

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <div className="glass mx-auto flex max-w-7xl items-center gap-2 rounded-2xl px-3 py-2 sm:gap-4 sm:px-4">
        <Link to="/" className="flex min-w-0 items-center gap-2.5" aria-label="Басты бет">
          <Logo className="h-9 w-9 shrink-0" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-display text-[15px] text-gold-300 sm:text-base">Ұлттық әуен</span>
            <span className="block truncate text-[10px] uppercase tracking-[0.18em] text-cream-100/60">құндылықтар үні</span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Негізгі мәзір">
          <NavLink to="/" end className={link}>
            Басты бет
          </NavLink>
          <div className="relative" ref={dropRef}>
            <button type="button" className={`nav-link ${loc.pathname.startsWith('/world') ? 'is-active' : ''}`} onClick={() => setDrop((d) => !d)} aria-expanded={drop}>
              Әлемдер <ChevronDown size={15} className={`transition ${drop ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {drop && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="glass-strong absolute left-0 top-full mt-2 w-[620px] rounded-2xl p-3"
                >
                  <WorldsMenu />
                  <Link to="/worlds" className="mt-2 block rounded-xl p-2 text-center text-sm font-semibold text-gold-300 hover:bg-white/5">
                    Барлық әлемдер картасы →
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <NavLink to="/method" className={link}>
            5Қ әдістемесі
          </NavLink>
          <NavLink to="/progress" className={link}>
            Менің жетістігім
          </NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <label className="hidden items-center md:flex">
            <span className="sr-only">Сынып деңгейі</span>
            <select value={progress.level} onChange={(e) => setLevel(e.target.value as Level)} className="select-glass" title="Тапсырмалар деңгейі">
              {LEVELS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          <AmbientToggle className="hidden sm:inline-flex" />
          <Link to="/progress" className="flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-gold-400/10 px-3 py-1.5 text-sm font-bold text-gold-300" title="Жинаған ұпайың">
            <Star size={15} className="fill-gold-400 text-gold-400" /> {progress.points}
          </Link>
          <button type="button" className="icon-btn lg:hidden" onClick={() => setMenu((m) => !m)} aria-label="Мәзір" aria-expanded={menu}>
            {menu ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menu && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-strong mx-auto mt-2 max-h-[calc(100dvh-6rem)] max-w-7xl overflow-y-auto rounded-2xl p-3 lg:hidden"
          >
            <nav className="mb-2 grid grid-cols-3 gap-1" aria-label="Мобильді мәзір">
              <NavLink to="/" end className={link}>
                Басты бет
              </NavLink>
              <NavLink to="/method" className={link}>
                5Қ әдістеме
              </NavLink>
              <NavLink to="/progress" className={link}>
                Жетістік
              </NavLink>
            </nav>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <select value={progress.level} onChange={(e) => setLevel(e.target.value as Level)} className="select-glass" aria-label="Сынып деңгейі">
                {LEVELS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
              <AmbientToggle />
            </div>
            <WorldsMenu onNavigate={() => setMenu(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
