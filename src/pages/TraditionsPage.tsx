import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Check, HeartHandshake, Info, Music, Puzzle, RotateCcw, Save, Star, Tent, Trophy, X } from 'lucide-react';
import { traditions, traditionById, TRADITION_BADGE, type Tradition } from '../data/traditions';
import { useProgress } from '../store/progress';
import { Guide } from '../components/Guide';
import { Confetti } from '../components/Learning';
import { ErrorBoundary, hasWebGL } from '../components/ErrorBoundary';
import { OrnamentDivider, RamHorn } from '../components/Ornament';
import { FullscreenBox } from '../components/FullscreenBox';
import { TRADITIONS_GUIDE as GUIDE } from '../data/guides';
import { chime } from '../audio/engine';

const VillageScene = lazy(() => import('../scene/VillageScene'));

type Tab = 'village' | 'match' | 'family';
const TABS: { id: Tab; label: string; icon: typeof Tent }[] = [
  { id: 'village', label: '3D ұлттық ауыл', icon: Tent },
  { id: 'match', label: 'Дәстүрді жалғастыр!', icon: Puzzle },
  { id: 'family', label: 'Менің отбасымның дәстүрі', icon: HeartHandshake },
];


// ---------------- 3D ауыл ----------------

function TraditionPanel({ t, onClose }: { t: Tradition; onClose: () => void }) {
  return (
    <motion.section key={t.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="glass rounded-3xl p-5 sm:p-6" aria-label={t.name}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ color: t.color, background: `${t.color}1f` }}>{t.song}</span>
          <h2 className="mt-2 font-display text-3xl text-cream-50">{t.name}</h2>
          <p className="mt-1 text-sm text-cream-100/65">{t.when}</p>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Жабу"><X size={16} /></button>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-cream-50/90">{t.text}</p>
      <h3 className="mt-4 flex items-center gap-2 font-semibold text-gold-300"><Music size={16} /> Музыканың орны</h3>
      <p className="mt-1 text-sm text-cream-50/90">{t.music}</p>
      <h3 className="mt-4 font-semibold text-gold-300">Тәрбиелік мәні</h3>
      <p className="mt-1 text-sm text-cream-50/90">{t.value}</p>
      <div className="mt-4 rounded-2xl border border-sky-300/30 bg-sky-300/5 p-3 text-sm text-cream-50/90">
        <span className="font-semibold text-sky-300">Ойлан: </span>{t.ask}
      </div>
      <p className="mt-3 text-xs text-cream-100/50">Дәстүрдің өткізілу тәртібі өңірге қарай өзгеше болуы мүмкін.</p>
    </motion.section>
  );
}

function VillageTab() {
  const { progress, viewTradition } = useProgress();
  const [sel, setSel] = useState<string | null>(null);
  const t = traditionById(sel);
  const webgl = hasWebGL();
  const select = (id: string) => {
    setSel(id);
    viewTradition(id);
    chime(true);
  };
  return (
    <div className="grid gap-6">
      <div className="grid gap-6 lg:grid-cols-[1.5fr,1fr]">
        <FullscreenBox className="overflow-hidden rounded-3xl border border-white/10" overlay={t && <TraditionPanel t={t} onClose={() => setSel(null)} />}>
          <div className="fs-scene relative h-[420px] sm:h-[560px]">
            {webgl ? (
              <ErrorBoundary fallback={<div className="grid h-full place-items-center text-cream-100/60">3D көрініс ашылмады</div>}>
                <Suspense fallback={<div className="grid h-full place-items-center text-sm tracking-widest text-gold-300/70">АУЫЛ ҚҰРЫЛУДА…</div>}>
                  <VillageScene selected={sel} seen={progress.traditionsSeen} onSelect={select} />
                </Suspense>
              </ErrorBoundary>
            ) : (
              <div className="grid h-full place-items-center p-6 text-center text-cream-100/60">3D көрініс бұл құрылғыда қолжетімсіз. Төмендегі тізімді пайдаланыңыз.</div>
            )}
            {sel && (
              <button type="button" onClick={() => setSel(null)} className="glass absolute left-3 top-3 z-20 rounded-full px-3 py-1.5 text-sm font-semibold text-cream-50 hover:text-gold-300">
                <ArrowLeft size={14} className="mr-1 inline" /> Бүкіл ауыл
              </button>
            )}
          </div>
        </FullscreenBox>
        <AnimatePresence mode="wait">
          {t ? (
            <TraditionPanel key={t.id} t={t} onClose={() => setSel(null)} />
          ) : (
            <motion.section key="intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-3xl p-5 sm:p-6">
              <p className="kicker">Дәстүр ауылы</p>
              <h2 className="h2">10 дәстүр — 10 киіз үй</h2>
              <p className="mt-2 text-sm text-cream-100/80">Киіз үйді басып, дәстүрмен таныс.</p>
              <p className="mt-4 text-sm text-cream-100/70">Зерттелді: <b className="text-gold-300">{progress.traditionsSeen.length}</b>/10 (марапатқа {TRADITION_BADGE.viewedMin} керек)</p>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {traditions.map((x, i) => {
          const seen = progress.traditionsSeen.includes(x.id);
          return (
            <button key={x.id} type="button" onClick={() => select(x.id)} className={`rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 ${sel === x.id ? 'border-gold-400' : 'border-white/10'} bg-night-900/60`}>
              <span className="text-[11px] text-cream-100/45">{i + 1} · {x.song}</span>
              <span className="mt-0.5 flex items-center gap-1.5 font-semibold text-cream-50"><span className="h-2 w-2 rounded-full" style={{ background: x.color }} />{x.name}{seen && <span className="text-xs text-gold-400">✓</span>}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------- Дәстүрді жалғастыр ----------------

function shuffle<T>(a: T[]) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

function MatchTab() {
  const { progress, finishMatch } = useProgress();
  const [game, setGame] = useState(0);
  const set = useMemo(() => shuffle(traditions).slice(0, TRADITION_BADGE.pairs), [game]);
  const right = useMemo(() => shuffle(set), [set]);
  const [left, setLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [missed, setMissed] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const score = matched.filter((id) => !missed.includes(id)).length;

  const pickRight = (id: string) => {
    if (!left || matched.includes(id)) return;
    if (id === left) {
      const m = [...matched, id];
      setMatched(m);
      setLeft(null);
      chime(true);
      if (m.length === set.length) {
        const sc = m.filter((x) => !missed.includes(x)).length;
        setDone(true);
        finishMatch(sc);
      }
    } else {
      chime(false);
      setWrong(id);
      if (!missed.includes(left)) setMissed([...missed, left]);
      window.setTimeout(() => setWrong(null), 600);
    }
  };
  const restart = () => {
    setGame((g) => g + 1);
    setLeft(null);
    setMatched([]);
    setMissed([]);
    setDone(false);
  };

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-cream-100/70">
        <span>Жұп: <b className="text-gold-300">{matched.length}</b>/{set.length} · Бірінші әрекеттен: <b className="text-gold-300">{score}</b></span>
        <span>Үздік нәтиже: {progress.matchBest}/{TRADITION_BADGE.pairs} (марапатқа {TRADITION_BADGE.matchMin})</span>
      </div>
      {done ? (
        <section className="glass mx-auto max-w-xl rounded-3xl p-6 text-center sm:p-8">
          {score >= TRADITION_BADGE.matchMin && <Confetti />}
          <Trophy size={44} className="mx-auto text-gold-400" />
          <h2 className="mt-3 font-display text-3xl text-cream-50">Нәтиже: {score}/{set.length}</h2>
          <div className="mt-3 flex justify-center gap-1">{[0, 1, 2].map((k) => <Star key={k} size={30} className={k < (score >= 6 ? 3 : score >= 4 ? 2 : score >= 2 ? 1 : 0) ? 'fill-gold-400 text-gold-400' : 'text-cream-100/25'} />)}</div>
          <p className="mt-3 text-cream-100/80">{score === set.length ? 'Керемет! Сен дәстүр мен оның әнін жақсы білесің.' : 'Жақсы! Қателескен дәстүрлерді ауылда қайта қарап шық.'}</p>
          <button type="button" className="btn-gold mt-5" onClick={restart}><RotateCcw size={17} /> Жаңа ойын</button>
        </section>
      ) : (
        <div className="grid gap-4 md:grid-cols-[1fr,1.6fr]">
          <div className="grid content-start gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-cream-100/50">Дәстүр</p>
            {set.map((x) => {
              const isM = matched.includes(x.id);
              return (
                <button
                  key={x.id}
                  type="button"
                  disabled={isM}
                  aria-pressed={left === x.id}
                  data-left={x.id}
                  onClick={() => setLeft(x.id)}
                  className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-left font-semibold transition ${
                    isM ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-100' : left === x.id ? 'border-gold-400 bg-gold-400/15 text-cream-50' : 'border-white/10 text-cream-50/90 hover:border-white/30'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: x.color }} />
                  {x.name}
                  {isM && <Check size={16} className="ml-auto text-emerald-300" />}
                </button>
              );
            })}
          </div>
          <div className="grid content-start gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-cream-100/50">Музыкалық сипаттама</p>
            {right.map((x) => {
              const isM = matched.includes(x.id);
              return (
                <motion.button
                  key={x.id}
                  type="button"
                  data-match={x.id}
                  disabled={isM}
                  onClick={() => pickRight(x.id)}
                  animate={wrong === x.id ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                  transition={{ duration: 0.4 }}
                  className={`rounded-2xl border px-4 py-3 text-left text-sm transition ${
                    isM ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-100' : wrong === x.id ? 'border-red-400/70 bg-red-400/15' : left ? 'border-white/15 text-cream-50/90 hover:border-gold-400/70 hover:bg-gold-400/5' : 'border-white/10 text-cream-50/70'
                  }`}
                >
                  {isM && <span className="mr-1 font-semibold text-emerald-300">{x.name}:</span>}
                  {x.hint}
                </motion.button>
              );
            })}
            {!left && matched.length < set.length && <p className="text-xs text-cream-100/50">Алдымен сол жақтан дәстүрді таңда.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------- Менің отбасымның дәстүрі ----------------

interface FamilyNote { name: string; how: string; why: string }

function parseFamily(raw: string): FamilyNote {
  try {
    const d = JSON.parse(raw);
    if (d && typeof d === 'object') return { name: d.name ?? '', how: d.how ?? '', why: d.why ?? '' };
  } catch {
    /* ескі пішім */
  }
  return { name: '', how: raw, why: '' };
}

function FamilyTab() {
  const { progress, saveFamily } = useProgress();
  const [f, setF] = useState<FamilyNote>(() => (progress.family ? parseFamily(progress.family) : { name: '', how: '', why: '' }));
  const [ok, setOk] = useState(false);
  const saved = progress.family ? parseFamily(progress.family) : null;
  const can = f.name.trim().length >= 2 && f.how.trim().length >= 5 && f.why.trim().length >= 5;
  const field = (k: keyof FamilyNote, label: string, ph: string, rows = 3) => (
    <label className="block">
      <span className="text-sm font-semibold text-cream-100/80">{label}</span>
      {rows === 1 ? (
        <input value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setOk(false); }} className="input-glass mt-1.5 w-full" placeholder={ph} />
      ) : (
        <textarea value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setOk(false); }} rows={rows} className="input-glass mt-1.5 w-full" placeholder={ph} />
      )}
    </label>
  );
  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr,1fr]">
      <section className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="h2">Үлкендерден сұрап біл</h2>
        <p className="mt-1 text-sm text-cream-100/65">Әжеңнен, атаңнан, ата-анаңнан сұра: біздің отбасымызда қандай дәстүр сақталған?</p>
        <div className="mt-4 grid gap-4">
          {field('name', 'Дәстүрдің атауы', 'Мысалы: тұсаукесер', 1)}
          {field('how', 'Ол қалай өтеді? Қандай ән, тілек айтылады?', 'Біздің үйде…')}
          {field('why', 'Бұл дәстүрді неге жалғастыру керек?', 'Өйткені…')}
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn-gold !py-2" disabled={!can} onClick={() => { saveFamily(JSON.stringify(f)); setOk(true); }}>
              <Save size={16} /> {saved ? 'Жаңарту' : 'Сақтау'}
            </button>
            {!can && <span className="text-xs text-cream-100/55">Үш өрісті де толтыр.</span>}
            {ok && <span className="flex items-center gap-1 text-sm text-emerald-300"><Check size={15} /> Сақталды</span>}
          </div>
        </div>
      </section>
      <section className="relative overflow-hidden rounded-3xl border border-gold-400/30 bg-gradient-to-br from-[#2a1a0c] via-night-900 to-night-950 p-6 text-center">
        <RamHorn className="mx-auto h-10 w-12 text-gold-400" strokeWidth={8} />
        <p className="mt-2 text-xs font-bold uppercase tracking-[0.25em] text-gold-300/80">Ұрпаққа аманат</p>
        {saved ? (
          <>
            <h3 className="mt-3 font-display text-3xl text-cream-50">«{saved.name}»</h3>
            <p className="mt-3 text-sm leading-relaxed text-cream-50/90">{saved.how}</p>
            <OrnamentDivider className="my-4" />
            <p className="text-sm italic text-gold-300/90">{saved.why}</p>
          </>
        ) : (
          <p className="mt-6 text-sm text-cream-100/60">Сақтаған соң мұнда сенің отбасыңның дәстүрі туралы естелік-парақ пайда болады.</p>
        )}
      </section>
    </div>
  );
}

// ---------------- Бет ----------------

export default function TraditionsPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as Tab | null;
  const tab: Tab = raw && TABS.some((t) => t.id === raw) ? raw : 'village';
  const { visitWorld, progress } = useProgress();

  useEffect(() => {
    visitWorld('traditions');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tab]);

  return (
    <div className="page">
      <Link to="/world/traditions" className="inline-flex items-center gap-1 text-sm text-cream-100/70 hover:text-gold-300">
        <ArrowLeft size={15} /> «Дәстүр дауысы» әлеміне оралу
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker" style={{ color: '#ffa66b' }}>5-әлем · дәстүр ауылы</p>
          <h1 className="font-display text-4xl text-cream-50 sm:text-5xl">Дәстүр дауысы</h1>
        </div>
      </div>
      <nav className="mt-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-night-900/60 p-1.5 scrollbar-none" role="tablist">
        {TABS.map((t) => {
          const I = t.icon;
          const on = tab === t.id;
          return (
            <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => setParams({ tab: t.id })} className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${on ? 'bg-gradient-to-br from-gold-300 to-gold-500 text-night-950' : 'text-cream-100/75 hover:bg-white/5 hover:text-cream-50'}`}>
              <I size={16} /> {t.label}
            </button>
          );
        })}
      </nav>
      <div className="mt-6 max-w-2xl">
        <Guide key={tab} lines={GUIDE[tab]} />
      </div>
      <div className="mt-6">
        {tab === 'village' && <VillageTab />}
        {tab === 'match' && <MatchTab />}
        {tab === 'family' && <FamilyTab />}
      </div>
      {!progress.badges.includes('dastur-janashyry') && (
        <p className="mt-8 flex items-start gap-2 text-sm text-cream-100/60">
          <Info size={16} className="mt-0.5 shrink-0 text-sky-300" />
          «Дәстүр жанашыры» марапаты: киіз үйлер {progress.traditionsSeen.length}/{TRADITION_BADGE.viewedMin}, «Дәстүрді жалғастыр!» {progress.matchBest}/{TRADITION_BADGE.pairs} (керегі {TRADITION_BADGE.matchMin}).
        </p>
      )}
    </div>
  );
}
