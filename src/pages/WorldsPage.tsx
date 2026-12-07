import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { worlds } from '../data/worlds';
import { useProgress } from '../store/progress';
import { WorldIcon } from '../components/WorldIcon';
import { Guide } from '../components/Guide';
import { WORLDS_GUIDE } from '../data/guides';

export default function WorldsPage() {
  const { progress } = useProgress();
  return (
    <div className="page">
      <p className="kicker">Барлық бөлімдер</p>
      <h1 className="font-display text-4xl text-cream-50 sm:text-5xl">Сегіз музыкалық әлем</h1>
      <div className="mt-6 max-w-2xl">
        <Guide
          defaultOpen={false}
          lines={WORLDS_GUIDE}
        />
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {worlds.map((w, i) => {
          const visited = progress.visited.includes(w.id);
          return (
            <motion.div key={w.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Link
                to={`/world/${w.id}`}
                className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 p-5 transition hover:-translate-y-1"
                style={{ background: `radial-gradient(circle at 100% 0%, ${w.color}30, transparent 60%), linear-gradient(170deg, #11204a, #0a1430)` }}
              >
                <span className="absolute right-4 top-4 font-display text-5xl text-white/[0.06]">{w.num}</span>
                <span className="grid h-12 w-12 place-items-center rounded-xl border" style={{ borderColor: `${w.color}77`, color: w.color, background: `${w.color}15` }}>
                  <WorldIcon name={w.icon} size={22} />
                </span>
                <h2 className="mt-4 font-display text-xl leading-snug text-cream-50">{w.title}</h2>
                <p className="mt-2 flex-1 text-sm text-cream-100/70">{w.tagline}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {w.values.slice(0, 3).map((v) => (
                    <span key={v} className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ color: w.glow, background: `${w.color}18` }}>
                      {v}
                    </span>
                  ))}
                </div>
                <span className="mt-4 flex items-center justify-between text-sm font-semibold">
                  <span className={visited ? 'text-gold-300' : 'text-cream-100/50'}>{visited ? <><Check size={14} className="inline" /> Ашылған</> : 'Әлі ашылмаған'}</span>
                  <span className="flex items-center gap-1 text-cream-50 group-hover:text-gold-300">
                    Кіру <ArrowRight size={15} className="transition group-hover:translate-x-1" />
                  </span>
                </span>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
