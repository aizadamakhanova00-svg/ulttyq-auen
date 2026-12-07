import { AnimatePresence, motion } from 'framer-motion';
import { Award, Sparkles, X } from 'lucide-react';
import { useProgress } from '../store/progress';

export function Toasts() {
  const { toasts, dismissToast } = useProgress();
  return (
    <div className="no-print pointer-events-none fixed bottom-24 right-3 z-[60] flex w-[min(92vw,340px)] flex-col gap-2 sm:right-5">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: 40, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40 }}
            className={`glass pointer-events-auto flex items-start gap-3 rounded-2xl p-3 pr-2 ${t.kind === 'badge' ? 'ring-1 ring-gold-400/70 shadow-glow' : ''}`}
            role="status"
          >
            <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${t.kind === 'badge' ? 'bg-gold-500 text-night-950' : 'bg-gold-400/15 text-gold-300'}`}>
              {t.kind === 'badge' ? <Award size={18} /> : <Sparkles size={17} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-gold-300">{t.title}</p>
              <p className="text-sm text-cream-100/80">{t.text}</p>
            </div>
            <button type="button" onClick={() => dismissToast(t.id)} className="rounded-full p-1 text-cream-100/50 hover:text-cream-50" aria-label="Жабу">
              <X size={15} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
