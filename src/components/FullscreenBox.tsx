import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

/**
 * 3D кеңістікті толық экранға ашатын қорап.
 * Ішіндегі `.fs-scene` элементі толық экранда бүкіл биіктікті алады.
 * `overlay` — толық экранда ғана көрсетілетін ақпарат тақтасы (бет бүйіріндегі панель көрінбей қалмас үшін).
 */
export function FullscreenBox({ children, className = '', overlay }: { children: ReactNode; className?: string; overlay?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [native, setNative] = useState(false);
  const [fake, setFake] = useState(false);

  useEffect(() => {
    const on = () => setNative(document.fullscreenElement === ref.current);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

  // Fullscreen API жоқ құрылғыларда (мысалы, iPhone) — бетті толық жабатын режим
  useEffect(() => {
    if (!fake) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setFake(false);
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, [fake]);

  const full = native || fake;
  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (native) return void document.exitFullscreen().catch(() => {});
    if (fake) return setFake(false);
    if (typeof el.requestFullscreen === 'function') el.requestFullscreen().catch(() => setFake(true));
    else setFake(true);
  };

  return (
    <div ref={ref} className={`fs-box relative ${className} ${full ? 'fs-on' : ''} ${fake ? 'fixed inset-0 z-[80]' : ''}`}>
      {children}
      <button
        type="button"
        onClick={toggle}
        className="icon-btn absolute right-3 top-3 z-30 !h-10 !w-10 bg-night-950/70 backdrop-blur"
        title={full ? 'Толық экраннан шығу' : 'Толық экран'}
        aria-label={full ? 'Толық экраннан шығу' : 'Толық экран'}
      >
        {full ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
      </button>
      {full && overlay && <div className="absolute bottom-16 right-3 z-30 max-h-[65%] w-[min(92vw,380px)] overflow-y-auto">{overlay}</div>}
    </div>
  );
}
