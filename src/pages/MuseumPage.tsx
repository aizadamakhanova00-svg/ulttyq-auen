import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Ear, Feather, Info, Landmark, Pause, Play, RotateCcw, Star, Trophy, Users, Volume2, X } from 'lucide-react';
import { instruments, instrumentById, GROUP_COLORS, GUESSABLE, ORCHESTRA, type Instrument } from '../data/instruments';
import { playDemo, playNote, midi, type VoiceId } from '../audio/instruments';
import { getAudio, chime } from '../audio/engine';
import { useProgress, MUSEUM_BADGE } from '../store/progress';
import { Guide } from '../components/Guide';
import { Confetti } from '../components/Learning';
import { ErrorBoundary, hasWebGL } from '../components/ErrorBoundary';
import { MUSEUM_GUIDE as GUIDE } from '../data/guides';
import { FullscreenBox } from '../components/FullscreenBox';

const MuseumScene = lazy(() => import('../scene/MuseumScene'));

type Tab = 'hall' | 'guess' | 'orchestra';
const TABS: { id: Tab; label: string; icon: typeof Landmark }[] = [
  { id: 'hall', label: '3D музей', icon: Landmark },
  { id: 'guess', label: 'Үнінен таны!', icon: Ear },
  { id: 'orchestra', label: 'Ұлттық оркестр', icon: Users },
];


function SynthNote() {
  return <p className="text-xs text-cream-100/50">Синтезделген жуық үн — нақты аспаптың жазбасы емес.</p>;
}

// ---------------- Музей залы ----------------

function InstrumentPanel({ inst, onClose }: { inst: Instrument; onClose: () => void }) {
  const [playing, setPlaying] = useState(false);
  const color = GROUP_COLORS[inst.group];
  const play = () => {
    const d = playDemo(inst.id);
    setPlaying(true);
    window.setTimeout(() => setPlaying(false), d * 1000);
  };
  return (
    <motion.section key={inst.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="glass rounded-3xl p-5 sm:p-6" aria-label={inst.name}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ color, background: `${color}1f` }}>{inst.group}</span>
          <h2 className="mt-2 font-display text-3xl text-cream-50">{inst.name}</h2>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Жабу"><X size={16} /></button>
      </div>
      <button type="button" className="btn-gold mt-4 !py-2" onClick={play} disabled={playing}>
        <Volume2 size={17} /> {playing ? 'Ойнап тұр…' : 'Үнін тыңда'}
      </button>
      <div className="mt-1.5"><SynthNote /></div>
      <h3 className="mt-4 font-semibold text-gold-300">Дыбыс шығару тәсілі</h3>
      <p className="mt-1 text-sm text-cream-50/90">{inst.how}</p>
      <h3 className="mt-4 font-semibold text-gold-300">Құрылысы</h3>
      <ul className="mt-1 grid gap-1">
        {inst.structure.map((s) => <li key={s} className="flex gap-2 text-sm text-cream-50/90"><span style={{ color }}>◆</span>{s}</li>)}
      </ul>
      <h3 className="mt-4 font-semibold text-gold-300">Мәдениеттегі орны</h3>
      <p className="mt-1 text-sm leading-relaxed text-cream-50/90">{inst.culture}</p>
      {inst.legend && (
        <div className="mt-4 rounded-2xl border border-[#a58cff]/35 bg-[#a58cff]/[0.07] p-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#c5b4ff]"><Feather size={15} /> Аңыз</p>
          <p className="mt-1 text-sm text-cream-50/85">{inst.legend}</p>
        </div>
      )}
      {inst.note && (
        <p className="mt-4 flex gap-2 rounded-2xl border border-sky-300/30 bg-sky-300/5 p-3 text-sm text-cream-100/85"><Info size={16} className="mt-0.5 shrink-0 text-sky-300" />{inst.note}</p>
      )}
    </motion.section>
  );
}

function HallTab() {
  const { viewExhibit, progress } = useProgress();
  const [sel, setSel] = useState<VoiceId | null>(null);
  const inst = instrumentById(sel);
  const webgl = hasWebGL();
  const select = (id: VoiceId) => {
    setSel(id);
    viewExhibit(id);
    chime(true);
  };
  return (
    <div className="grid gap-6">
      <div className="grid gap-6 lg:grid-cols-[1.5fr,1fr]">
        <FullscreenBox className="overflow-hidden rounded-3xl border border-white/10" overlay={inst && <InstrumentPanel inst={inst} onClose={() => setSel(null)} />}>
          <div className="fs-scene relative h-[400px] sm:h-[540px]">
            {webgl ? (
              <ErrorBoundary fallback={<div className="grid h-full place-items-center text-cream-100/60">3D көрініс ашылмады</div>}>
                <Suspense fallback={<div className="grid h-full place-items-center text-sm tracking-widest text-gold-300/70">МУЗЕЙ АШЫЛУДА…</div>}>
                  <MuseumScene selected={sel} onSelect={select} />
                </Suspense>
              </ErrorBoundary>
            ) : (
              <div className="grid h-full place-items-center p-6 text-center text-cream-100/60">3D көрініс бұл құрылғыда қолжетімсіз. Төмендегі тізімді пайдаланыңыз.</div>
            )}
            {sel && (
              <button type="button" onClick={() => setSel(null)} className="glass absolute left-3 top-3 z-20 rounded-full px-3 py-1.5 text-sm font-semibold text-cream-50 hover:text-gold-300">
                <ArrowLeft size={14} className="mr-1 inline" /> Бүкіл зал
              </button>
            )}
          </div>
        </FullscreenBox>
        <AnimatePresence mode="wait">
          {inst ? (
            <InstrumentPanel key={inst.id} inst={inst} onClose={() => setSel(null)} />
          ) : (
            <motion.section key="intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-3xl p-5 sm:p-6">
              <p className="kicker">Экспозиция</p>
              <h2 className="h2">12 ұлттық аспап</h2>
              <p className="mt-2 text-sm text-cream-100/80">Аспаптар дыбыс шығару тәсіліне қарай түстермен белгіленген:</p>
              <ul className="mt-3 grid gap-1.5">
                {Object.entries(GROUP_COLORS).map(([g, c]) => (
                  <li key={g} className="flex items-center gap-2 text-sm text-cream-50/90"><span className="h-3 w-3 rounded-full" style={{ background: c }} /> {g}</li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-cream-100/70">Зерттелді: <b className="text-gold-300">{progress.exhibits.length}</b>/12 (марапатқа {MUSEUM_BADGE.exhibitsMin} керек)</p>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {instruments.map((x, i) => {
          const seen = progress.exhibits.includes(x.id);
          const c = GROUP_COLORS[x.group];
          return (
            <button key={x.id} type="button" onClick={() => select(x.id)} className={`rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 ${sel === x.id ? 'border-gold-400' : 'border-white/10'} bg-night-900/60`}>
              <span className="text-[11px] text-cream-100/45">{i + 1} · {x.group}</span>
              <span className="mt-0.5 flex items-center gap-1.5 font-semibold text-cream-50"><span className="h-2 w-2 rounded-full" style={{ background: c }} />{x.name}{seen && <span className="text-xs text-gold-400">✓</span>}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------- Үнінен таны ----------------

function shuffle<T>(a: T[]) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

function GuessTab() {
  const { finishGuess, progress } = useProgress();
  const [game, setGame] = useState(0);
  const rounds = useMemo(() => {
    const answers = shuffle(GUESSABLE).slice(0, MUSEUM_BADGE.rounds);
    return answers.map((a) => ({ a, options: shuffle([a, ...shuffle(GUESSABLE.filter((x) => x !== a)).slice(0, 3)]) }));
  }, [game]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<VoiceId | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [heard, setHeard] = useState(false);
  const r = rounds[i];

  const listen = () => {
    playDemo(r.a);
    setHeard(true);
  };
  const pick = (id: VoiceId) => {
    if (picked) return;
    setPicked(id);
    const ok = id === r.a;
    chime(ok);
    if (ok) setScore((s) => s + 1);
  };
  const next = () => {
    if (i < rounds.length - 1) {
      setI(i + 1);
      setPicked(null);
      setHeard(false);
    } else {
      setDone(true);
      finishGuess(score);
    }
  };
  const restart = () => {
    setGame((g) => g + 1);
    setI(0);
    setPicked(null);
    setScore(0);
    setDone(false);
    setHeard(false);
  };

  if (done) {
    const stars = score >= 7 ? 3 : score >= 5 ? 2 : score >= 3 ? 1 : 0;
    return (
      <section className="glass mx-auto max-w-xl rounded-3xl p-6 text-center sm:p-8">
        {score >= MUSEUM_BADGE.guessMin && <Confetti />}
        <Trophy size={44} className="mx-auto text-gold-400" />
        <h2 className="mt-3 font-display text-3xl text-cream-50">Нәтиже: {score}/{rounds.length}</h2>
        <div className="mt-3 flex justify-center gap-1">{[0, 1, 2].map((k) => <Star key={k} size={30} className={k < stars ? 'fill-gold-400 text-gold-400' : 'text-cream-100/25'} />)}</div>
        <p className="mt-3 text-cream-100/80">Үздік нәтижең: {Math.max(progress.guessBest, score)}/{rounds.length}</p>
        <button type="button" className="btn-gold mt-5" onClick={restart}><RotateCcw size={17} /> Қайта ойнау</button>
      </section>
    );
  }

  const ans = instrumentById(r.a)!;
  return (
    <section className="glass mx-auto max-w-2xl rounded-3xl p-5 sm:p-7">
      <div className="flex justify-between text-sm text-cream-100/65">
        <span>Раунд {i + 1}/{rounds.length}</span>
        <span>Дұрыс: <b className="text-gold-300">{score}</b></span>
      </div>
      <div className="mt-5 grid place-items-center">
        <button type="button" onClick={listen} className="group grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-gold-300 to-gold-600 text-night-950 shadow-glow transition hover:scale-105 active:scale-95" aria-label="Дыбысты тыңдау">
          <Ear size={44} className="transition group-hover:scale-110" />
        </button>
        <p className="mt-3 text-sm text-cream-100/70">{heard ? 'Қайта тыңдауға болады' : 'Тыңдау үшін бас'}</p>
        <SynthNote />
      </div>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        {r.options.map((id) => {
          const x = instrumentById(id)!;
          const state = !picked ? 'idle' : id === r.a ? 'right' : id === picked ? 'wrong' : 'dim';
          return (
            <button
              key={id}
              type="button"
              disabled={!!picked || !heard}
              onClick={() => pick(id)}
              className={`rounded-2xl border p-3 text-left transition ${
                state === 'idle' ? 'border-cream-100/15 hover:border-gold-400/60 disabled:opacity-50' : state === 'right' ? 'border-emerald-400/70 bg-emerald-400/15' : state === 'wrong' ? 'border-red-400/70 bg-red-400/15' : 'border-cream-100/10 opacity-40'
              }`}
            >
              <span className="block font-semibold text-cream-50">{x.name}</span>
              <span className="text-xs text-cream-100/55">{x.group}</span>
            </button>
          );
        })}
      </div>
      {picked && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
          <p className={`text-sm ${picked === r.a ? 'text-emerald-200' : 'text-cream-100/85'}`}>
            <b>{picked === r.a ? 'Дұрыс! ' : `Бұл — ${ans.name}. `}</b>
            {ans.how}
          </p>
          <div className="mt-3 flex justify-end">
            <button type="button" className="btn-gold !py-2" onClick={next}>{i < rounds.length - 1 ? 'Келесі раунд' : 'Нәтиже'} <ArrowRight size={16} /></button>
          </div>
        </motion.div>
      )}
    </section>
  );
}

// ---------------- Ұлттық оркестр ----------------

type Part = { step: number; n: number; len?: number; vel?: number }[];

// D минор пентатоникасындағы авторлық шағын пьеса (16 сегіздік үлес, 2 такт)
const SCORE: Record<string, Part> = {
  dombyra: [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15].map((s) => ({ step: s, n: s % 4 === 0 ? 50 : s % 2 ? 57 : 62, vel: s % 4 === 0 ? 1 : 0.6 })),
  qylqobyz: [{ step: 0, n: 62, len: 7 }, { step: 8, n: 60, len: 4 }, { step: 12, n: 57, len: 4 }],
  jetigen: [62, 65, 69, 72, 74, 72, 69, 65].map((n, k) => ({ step: k * 2, n, vel: 0.8 })),
  sybyzgy: [{ step: 0, n: 74, len: 3 }, { step: 3, n: 72, len: 1 }, { step: 4, n: 69, len: 4 }, { step: 8, n: 67, len: 2 }, { step: 10, n: 69, len: 2 }, { step: 12, n: 65, len: 2 }, { step: 14, n: 62, len: 2 }],
  sazsyrnai: [{ step: 4, n: 81, len: 2 }, { step: 6, n: 79, len: 2 }, { step: 12, n: 77, len: 2 }, { step: 14, n: 74, len: 2 }],
  shanqobyz: [{ step: 0, n: 38, len: 16 }],
  dauylpaz: [0, 3, 8, 11].map((s) => ({ step: s, n: 1, vel: s % 8 === 0 ? 1 : 0.65 })),
  asatayaq: [2, 6, 10, 14].map((s) => ({ step: s, n: 1, vel: 0.7 })),
};

function OrchestraTab() {
  const { playOrchestra } = useProgress();
  const [on, setOn] = useState<Record<string, boolean>>({ dombyra: true, dauylpaz: true, sybyzgy: true });
  const [tempo, setTempo] = useState(112);
  const [playing, setPlaying] = useState(false);
  const onRef = useRef(on);
  onRef.current = on;
  const tempoRef = useRef(tempo);
  tempoRef.current = tempo;
  const tiles = useRef<Record<string, HTMLElement | null>>({});
  const [beat, setBeat] = useState(-1);

  useEffect(() => {
    if (!playing) return;
    const a = getAudio();
    if (!a) return;
    let step = 0;
    let next = a.ctx.currentTime + 0.1;
    const flashes: number[] = [];
    const id = window.setInterval(() => {
      const stepDur = 60 / tempoRef.current / 2;
      while (next < a.ctx.currentTime + 0.12) {
        const s = step % 16;
        const delay = Math.max(0, (next - a.ctx.currentTime) * 1000);
        for (const [inst, part] of Object.entries(SCORE)) {
          if (!onRef.current[inst]) continue;
          for (const ev of part) {
            if (ev.step !== s) continue;
            playNote(inst as VoiceId, midi(ev.n), next, (ev.len ?? 1) * stepDur, ev.vel ?? 1, ORCHESTRA.indexOf(inst as VoiceId) / 3.5 - 1);
            flashes.push(
              window.setTimeout(() => {
                const el = tiles.current[inst];
                if (!el) return;
                el.classList.remove('is-sounding');
                void el.offsetWidth;
                el.classList.add('is-sounding');
              }, delay),
            );
          }
        }
        flashes.push(window.setTimeout(() => setBeat(s), delay));
        next += stepDur;
        step++;
      }
      if (flashes.length > 400) flashes.splice(0, 200);
    }, 25);
    return () => {
      window.clearInterval(id);
      flashes.forEach(clearTimeout);
      setBeat(-1);
    };
  }, [playing]);

  const count = Object.values(on).filter(Boolean).length;

  return (
    <div className="grid gap-6">
      <section className="glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn-gold"
            onClick={() => {
              if (!playing && count >= 3) playOrchestra();
              setPlaying(!playing);
            }}
          >
            {playing ? <Pause size={18} /> : <Play size={18} />} {playing ? 'Тоқтату' : 'Оркестрді бастау'}
          </button>
          <label className="flex items-center gap-2 text-sm text-cream-100/80">
            Қарқын
            <input type="range" min={84} max={150} value={tempo} onChange={(e) => setTempo(+e.target.value)} className="accent-gold-400" />
            <span className="w-16 font-semibold text-gold-300">{tempo} BPM</span>
          </label>
          <div className="ml-auto flex gap-1" aria-hidden="true">
            {Array.from({ length: 16 }).map((_, k) => (
              <span key={k} className={`h-2 w-2 rounded-full ${beat === k ? 'bg-gold-300' : k % 4 === 0 ? 'bg-cream-100/30' : 'bg-white/10'}`} />
            ))}
          </div>
        </div>
        <p className="mt-2 text-sm text-cream-100/60">Ойнап жатқанда да аспаптарды қосып-өшіруге болады. Алғашқы рет кемінде 3 аспаппен ойнатсаң, +10 ұпай. Дыбыстар — синтезделген жуық үн, нақты аспаптың жазбасы емес.</p>
      </section>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {ORCHESTRA.map((id) => {
          const x = instrumentById(id)!;
          const c = GROUP_COLORS[x.group];
          const active = !!on[id];
          return (
            <button
              key={id}
              type="button"
              ref={(el) => (tiles.current[id] = el)}
              aria-pressed={active}
              onClick={() => setOn((o) => ({ ...o, [id]: !o[id] }))}
              className={`orch-tile relative overflow-hidden rounded-3xl border p-4 text-left transition ${active ? 'border-transparent' : 'border-white/10 opacity-60 hover:opacity-90'}`}
              style={{ ['--c' as string]: c, background: active ? `linear-gradient(160deg, ${c}40, #11204a)` : '#0a1430' }}
            >
              <span className="text-[11px] text-cream-100/55">{x.group}</span>
              <span className="mt-1 block font-display text-xl text-cream-50">{x.name}</span>
              <span className={`mt-3 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${active ? 'bg-gold-400 text-night-950' : 'bg-white/5 text-cream-100/50'}`}>{active ? 'Қосулы' : 'Өшірулі'}</span>
            </button>
          );
        })}
      </div>
      <section className="glass rounded-3xl p-5 text-sm text-cream-100/85">
        <span className="font-semibold text-gold-300">Ойлан: </span>әр аспаптың өз міндеті бар — біреуі ырғақ ұстайды, біреуі әуен жүргізеді, біреуі бурдонмен негіз береді. Біреуі ғана қатты шықса, үйлесім бұзылады. Бұл адамдардың бірлігіне қалай ұқсайды?
      </section>
    </div>
  );
}

// ---------------- Бет ----------------

export default function MuseumPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as Tab | null;
  const tab: Tab = raw && TABS.some((t) => t.id === raw) ? raw : 'hall';
  const { visitWorld } = useProgress();

  useEffect(() => {
    visitWorld('museum');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tab]);

  return (
    <div className="page">
      <Link to="/world/museum" className="inline-flex items-center gap-1 text-sm text-cream-100/70 hover:text-gold-300">
        <ArrowLeft size={15} /> «Ұлттық аспаптар музейі» әлеміне оралу
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker">3-әлем · виртуалды музей</p>
          <h1 className="font-display text-4xl text-cream-50 sm:text-5xl">Ұлттық аспаптар музейі</h1>
        </div>
      </div>
      <nav className="mt-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-night-900/60 p-1.5 scrollbar-none" role="tablist">
        {TABS.map((t) => {
          const I = t.icon;
          const onT = tab === t.id;
          return (
            <button key={t.id} type="button" role="tab" aria-selected={onT} onClick={() => setParams({ tab: t.id })} className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${onT ? 'bg-gradient-to-br from-gold-300 to-gold-500 text-night-950' : 'text-cream-100/75 hover:bg-white/5 hover:text-cream-50'}`}>
              <I size={16} /> {t.label}
            </button>
          );
        })}
      </nav>
      <div className="mt-6 max-w-2xl">
        <Guide key={tab} lines={GUIDE[tab]} />
      </div>
      <div className="mt-6">
        {tab === 'hall' && <HallTab />}
        {tab === 'guess' && <GuessTab />}
        {tab === 'orchestra' && <OrchestraTab />}
      </div>
    </div>
  );
}
