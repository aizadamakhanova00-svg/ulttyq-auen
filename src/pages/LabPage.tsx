import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Ear, Eraser, FlaskConical, Info, Music2, Pause, Pencil, Play, RotateCcw, Save, Sliders, Trash2, Trophy, Wind } from 'lucide-react';
import { useProgress, LAB_LIMIT } from '../store/progress';
import { Guide } from '../components/Guide';
import { Confetti } from '../components/Learning';
import { pluckFreq, chime } from '../audio/engine';
import { midi } from '../audio/instruments';
import { createBowVoice, type BowVoice } from '../audio/bow';
import { LAB_GUIDE as GUIDE } from '../data/guides';
import {
  emptyComposition,
  playLoop,
  rhythmFromPreset,
  MELODY_VOICES,
  RHYTHM_PRESETS,
  RHYTHM_ROWS,
  SCALE,
  SCALE_NAMES,
  type Composition,
  type RhythmRow,
} from '../audio/sequencer';

type Tab = 'jetigen' | 'qobyz' | 'constructor' | 'works';
const TABS: { id: Tab; label: string; icon: typeof Music2 }[] = [
  { id: 'jetigen', label: 'Виртуалды жетіген', icon: Music2 },
  { id: 'qobyz', label: 'Виртуалды қобыз', icon: Wind },
  { id: 'constructor', label: 'Ырғақ пен әуен конструкторы', icon: Sliders },
  { id: 'works', label: 'Менің шығармаларым', icon: FlaskConical },
];


const SynthNote = () => <p className="text-xs text-cream-100/50">Браузерде синтезделген жуық үн — нақты аспаптың жазбасы емес.</p>;

// ---------------- Виртуалды жетіген ----------------

const JETIGEN = [62, 65, 67, 69, 72, 74, 77];
const JETIGEN_NAMES = ['ре', 'фа', 'соль', 'ля', 'до', 'ре²', 'фа²'];

function playJetigen(i: number) {
  pluckFreq(midi(JETIGEN[i]), { strength: 0.95, brightness: 0.85, gain: 0.45, pan: (i - 3) * 0.08 });
}

function JetigenTab() {
  const { progress, finishEcho } = useProgress();
  const [ringing, setRinging] = useState<Record<number, number>>({});
  const [game, setGame] = useState<null | { round: number; seq: number[]; input: number[]; score: number; phase: 'listen' | 'play' | 'ok' | 'fail' | 'done' }>(null);
  const len = progress.level === 'junior' ? 3 : progress.level === 'senior' ? 5 : 4;
  const timers = useRef<number[]>([]);

  const flash = useCallback((i: number) => {
    setRinging((r) => ({ ...r, [i]: (r[i] ?? 0) + 1 }));
  }, []);
  const gameRef = useRef(game);
  gameRef.current = game;

  const hit = useCallback(
    (i: number) => {
      playJetigen(i);
      flash(i);
      const g = gameRef.current;
      if (!g || g.phase !== 'play') return;
      const input = [...g.input, i];
      if (g.seq[input.length - 1] !== i) {
        chime(false);
        setGame({ ...g, input, phase: 'fail' });
        return;
      }
      if (input.length === g.seq.length) {
        window.setTimeout(() => chime(true), 350);
        setGame({ ...g, input, score: g.score + 1, phase: 'ok' });
      } else setGame({ ...g, input });
    },
    [flash],
  );

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select')) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 7) hit(n - 1);
    };
    window.addEventListener('keydown', keys);
    return () => {
      window.removeEventListener('keydown', keys);
      timers.current.forEach(clearTimeout);
    };
  }, [hit]);

  const playSeq = (seq: number[]) => {
    timers.current.forEach(clearTimeout);
    seq.forEach((n, k) =>
      timers.current.push(
        window.setTimeout(() => {
          playJetigen(n);
          flash(n);
        }, 300 + k * 520),
      ),
    );
    timers.current.push(window.setTimeout(() => setGame((g) => (g && g.phase === 'listen' ? { ...g, phase: 'play' } : g)), 300 + seq.length * 520));
  };

  const newRound = (round: number, score: number) => {
    // Әуен көрші ішектерден құралады — құлаққа жеңіл қайталанады
    const seq: number[] = [];
    let cur = Math.floor(Math.random() * 4) + 1;
    for (let k = 0; k < len; k++) {
      seq.push(cur);
      cur = Math.max(0, Math.min(6, cur + [-2, -1, 1, 2][Math.floor(Math.random() * 4)]));
    }
    setGame({ round, seq, input: [], score, phase: 'listen' });
    playSeq(seq);
  };

  const next = () => {
    if (!game) return;
    if (game.round >= 5) {
      setGame({ ...game, phase: 'done' });
      finishEcho(game.score);
    } else newRound(game.round + 1, game.score);
  };

  return (
    <div className="grid gap-6">
      <section className="glass overflow-hidden rounded-3xl p-4 sm:p-6">
        <div className="relative mx-auto max-w-4xl rounded-[28px] border-4 border-walnut-700 bg-gradient-to-b from-[#c08850] via-[#a8713f] to-[#8a5a33] px-3 py-5 shadow-2xl sm:px-6">
          <div className="pointer-events-none absolute inset-y-3 left-1/2 w-[3px] -translate-x-1/2 rounded bg-walnut-700/30" />
          <div className="grid gap-1.5">
            {JETIGEN.map((_, i) => {
              const k = ringing[i] ?? 0;
              const pos = 18 + i * 9;
              return (
                <button
                  key={i}
                  type="button"
                  onPointerDown={() => hit(i)}
                  aria-label={`${i + 1}-ішек (${JETIGEN_NAMES[i]})`}
                  className="group relative h-10 w-full rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-gold-300 sm:h-11"
                >
                  <span key={k} className={`absolute inset-x-2 top-1/2 block h-[2px] -translate-y-1/2 bg-gradient-to-r from-cream-200 via-white to-cream-200 shadow ${k ? 'string-ring' : ''}`} />
                  <span className="absolute top-1/2 h-5 w-4 -translate-y-1/2 rotate-45 rounded-sm bg-gradient-to-br from-[#f6eedd] to-[#cbbfa6] shadow-md" style={{ left: `${pos}%` }} aria-hidden="true" />
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 rounded bg-night-950/70 px-1.5 text-[11px] font-bold text-gold-300">{i + 1}</span>
                  <span className="absolute right-1 top-1/2 -translate-y-1/2 text-xs font-semibold text-night-950/70 opacity-0 transition group-hover:opacity-100">{JETIGEN_NAMES[i]}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-cream-100/70">Ішекті бас немесе пернетақтадағы <b className="text-gold-300">1–7</b> сандарын қолдан. Ромб пішінді тиектер — асықтан жасалатын жылжымалы тиектердің бейнесі.</p>
          <SynthNote />
        </div>
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="kicker">Ойын</p>
            <h2 className="h2">«Қайтала!»</h2>
            <p className="mt-1 text-sm text-cream-100/70">Мен {len} дыбыстан тұратын әуен ойнаймын — сен жетігенде дәл солай қайтала. 5 раунд. (Деңгейіңе қарай әуен ұзындығы өзгереді.)</p>
          </div>
          <p className="text-sm text-cream-100/70">Үздік нәтиже: <b className="text-gold-300">{progress.echoBest}</b>/5</p>
        </div>
        {!game && (
          <button type="button" className="btn-gold mt-4" onClick={() => newRound(1, 0)}><Play size={17} /> Бастау</button>
        )}
        {game && game.phase !== 'done' && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-white/5 px-3 py-1 text-sm text-cream-100/80">Раунд {game.round}/5 · Дұрыс: <b className="text-gold-300">{game.score}</b></span>
            <span className="flex gap-1.5">
              {game.seq.map((_, k) => (
                <span key={k} className={`h-3 w-3 rounded-full ${k < game.input.length ? (game.phase === 'fail' && k === game.input.length - 1 ? 'bg-red-400' : 'bg-emerald-400') : 'bg-white/15'}`} />
              ))}
            </span>
            {game.phase === 'listen' && <span className="flex items-center gap-1 text-sm text-sky-300"><Ear size={16} /> Тыңда…</span>}
            {game.phase === 'play' && <span className="text-sm text-gold-300">Енді сен ойна!</span>}
            {game.phase === 'play' && <button type="button" className="btn-ghost !py-1.5 text-sm" onClick={() => { setGame({ ...game, input: [], phase: 'listen' }); playSeq(game.seq); }}><RotateCcw size={14} /> Қайта тыңдау</button>}
            {(game.phase === 'ok' || game.phase === 'fail') && (
              <>
                <span className={`text-sm font-semibold ${game.phase === 'ok' ? 'text-emerald-300' : 'text-red-300'}`}>
                  {game.phase === 'ok' ? 'Дәл қайталадың!' : `Әуен мынадай еді: ${game.seq.map((n) => n + 1).join(' – ')}`}
                </span>
                <button type="button" className="btn-gold !py-1.5" onClick={next}>{game.round >= 5 ? 'Нәтиже' : 'Келесі раунд'}</button>
              </>
            )}
          </div>
        )}
        {game?.phase === 'done' && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {game.score >= 4 && <Confetti count={30} />}
            <Trophy className="text-gold-400" />
            <span className="font-display text-2xl text-cream-50">{game.score}/5</span>
            <span className="text-sm text-cream-100/70">{game.score >= 4 ? 'Керемет есту қабілеті!' : 'Жаттыға бер — құлақ та жаттығумен ашылады.'}</span>
            <button type="button" className="btn-ghost !py-1.5" onClick={() => newRound(1, 0)}><RotateCcw size={15} /> Қайта ойнау</button>
          </div>
        )}
      </section>
    </div>
  );
}

// ---------------- Виртуалды қобыз ----------------

// Үлгідегі баптау: ішектер кварта аралығында (ля және ре). Саусақ орындары — жартылай тон бойынша.
const QOBYZ_STRINGS = [{ name: 'Жуан ішек', base: 57 }, { name: 'Жіңішке ішек', base: 62 }];
const QOBYZ_POS = [0, 2, 3, 5, 7, 8, 10];
const QOBYZ_KEYS = [['z', 'x', 'c', 'v', 'b', 'n', 'm'], ['a', 's', 'd', 'f', 'g', 'h', 'j']];

function QobyzTab() {
  const { playQobyz } = useProgress();
  const [sel, setSel] = useState<{ s: number; p: number }>({ s: 0, p: 0 });
  const [level, setLevel] = useState(0);
  const voice = useRef<BowVoice | null>(null);
  const last = useRef<{ x: number; t: number } | null>(null);
  const lv = useRef(0);
  const raf = useRef(0);
  const spaceDown = useRef(false);
  const playedRef = useRef(false);
  const bowX = useRef(50);
  const [bowPos, setBowPos] = useState(50);

  const freqOf = (s: number, p: number) => midi(QOBYZ_STRINGS[s].base + QOBYZ_POS[p]);

  const ensure = () => {
    if (!voice.current) {
      voice.current = createBowVoice();
      voice.current?.setFreq(freqOf(sel.s, sel.p));
    }
    return voice.current;
  };

  useEffect(() => {
    voice.current?.setFreq(freqOf(sel.s, sel.p));
  }, [sel]);

  // Ысқыш жылдамдығы біртіндеп сөнеді
  useEffect(() => {
    const tick = () => {
      const target = spaceDown.current ? 0.75 : 0;
      lv.current = Math.max(target, lv.current * 0.9);
      voice.current?.setLevel(lv.current);
      setLevel((l) => (Math.abs(l - lv.current) > 0.02 ? lv.current : l));
      if (lv.current > 0.3 && !playedRef.current) {
        playedRef.current = true;
        playQobyz();
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select')) return;
      const k = e.key.toLowerCase();
      if (k === ' ') {
        e.preventDefault();
        ensure();
        spaceDown.current = true;
      }
      QOBYZ_KEYS.forEach((row, s) => {
        const p = row.indexOf(k);
        if (p >= 0) setSel({ s, p });
      });
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === ' ') spaceDown.current = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      cancelAnimationFrame(raf.current);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      voice.current?.stop();
      voice.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons === 0 && e.pointerType === 'mouse') {
      last.current = null;
      return;
    }
    ensure();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX;
    const now = performance.now();
    bowX.current = ((x - rect.left) / rect.width) * 100;
    setBowPos(bowX.current);
    if (last.current) {
      const v = Math.abs(x - last.current.x) / Math.max(1, now - last.current.t);
      lv.current = Math.min(1, Math.max(lv.current, v * 0.9));
    }
    last.current = { x, t: now };
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr,1.3fr]">
      <section className="glass grid place-items-center rounded-3xl p-5">
        <svg viewBox="0 0 200 420" className="h-[360px] w-auto" aria-hidden="true">
          <defs>
            <linearGradient id="qb-wood" x1="0" x2="1">
              <stop offset="0" stopColor="#5a3418" />
              <stop offset=".5" stopColor="#8a5a33" />
              <stop offset="1" stopColor="#4d3018" />
            </linearGradient>
          </defs>
          {/* Бас пен құлақ */}
          <path d="M88 20 Q100 6 112 20 L114 70 L86 70 Z" fill="url(#qb-wood)" />
          <rect x="78" y="34" width="10" height="6" rx="2" fill="#2e1a0b" />
          <rect x="112" y="46" width="10" height="6" rx="2" fill="#2e1a0b" />
          {/* Мойын */}
          <path d="M86 70 L114 70 L118 190 L82 190 Z" fill="url(#qb-wood)" />
          {/* Шанақтың ашық жоғарғы бөлігі (ожау пішінді) */}
          <path d="M60 190 Q100 170 140 190 Q156 250 136 290 L64 290 Q44 250 60 190 Z" fill="#3a2210" />
          <path d="M66 196 Q100 180 134 196 Q146 245 130 282 L70 282 Q54 245 66 196 Z" fill="#1c0f06" />
          {/* Терімен қапталған төменгі бөлігі */}
          <path d="M64 290 L136 290 Q150 350 100 400 Q50 350 64 290 Z" fill="url(#qb-wood)" />
          <path d="M72 296 L128 296 Q138 346 100 386 Q62 346 72 296 Z" fill="#e8d6b0" opacity=".9" />
          <rect x="84" y="346" width="32" height="6" rx="2" fill="#f0e6cf" />
          {/* Ішектер */}
          {[0, 1].map((s) => (
            <line key={s} x1={95 + s * 10} y1="40" x2={95 + s * 10} y2="350" stroke={sel.s === s && level > 0.05 ? '#ffe39a' : '#d9cfb8'} strokeWidth={sel.s === s && level > 0.05 ? 2.2 : 1.6} className={sel.s === s && level > 0.05 ? 'string-buzz' : ''} />
          ))}
          {/* Саусақ орны */}
          <circle cx={95 + sel.s * 10} cy={80 + sel.p * 16} r="5" fill="#e8c264" stroke="#0a1430" strokeWidth="1.5" />
          {/* Ысқыш */}
          <g style={{ transform: `translateX(${(bowPos - 50) * 0.6}px)`, transition: 'transform 60ms linear' }}>
            <path d="M20 318 Q100 290 182 318" fill="none" stroke="#6b4423" strokeWidth="5" strokeLinecap="round" />
            <line x1="24" y1="322" x2="178" y2="322" stroke="#f4efe4" strokeWidth="1.5" />
          </g>
        </svg>
        <SynthNote />
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="h2">Ойнау</h2>
        <p className="mt-1 text-sm text-cream-100/70">1) Саусақ орнын таңда (пернетақта: жуан ішек — Z…M, жіңішке ішек — A…J). 2) Ысқыш алаңын оңға-солға жүргіз немесе <b className="text-gold-300">бос орын</b> пернесін басып ұста.</p>
        <div className="mt-4 grid gap-2">
          {QOBYZ_STRINGS.map((st, s) => (
            <div key={s} className="flex flex-wrap items-center gap-1.5">
              <span className="w-28 text-sm font-semibold text-cream-100/80">{st.name}</span>
              {QOBYZ_POS.map((_, p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={sel.s === s && sel.p === p}
                  onClick={() => setSel({ s, p })}
                  className={`h-10 min-w-10 rounded-xl border px-2 text-sm font-bold transition ${sel.s === s && sel.p === p ? 'border-transparent bg-gold-400 text-night-950' : 'border-white/15 text-cream-50/85 hover:border-white/35'}`}
                >
                  {p === 0 ? 'ашық' : p}
                  <span className="sr-only"> ({QOBYZ_KEYS[s][p].toUpperCase()})</span>
                </button>
              ))}
            </div>
          ))}
        </div>
        <div
          onPointerMove={move}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            ensure();
            last.current = { x: e.clientX, t: performance.now() };
          }}
          onPointerUp={() => (last.current = null)}
          className="relative mt-5 grid h-28 touch-none select-none place-items-center overflow-hidden rounded-2xl border border-gold-400/30 bg-gradient-to-r from-walnut-700/40 via-walnut-500/30 to-walnut-700/40"
          role="application"
          aria-label="Ысқыш алаңы: тінтуірді басып тұрып оңға-солға жүргіз"
        >
          <div className="absolute inset-x-0 top-1/2 h-px bg-cream-100/40" />
          <div className="absolute top-1/2 h-16 w-1.5 -translate-y-1/2 rounded bg-gold-300 shadow-glow" style={{ left: `${bowPos}%` }} />
          <span className="pointer-events-none relative text-sm font-semibold text-cream-50/80">← ысқышты жүргіз →</span>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span className="text-sm text-cream-100/70">Дыбыс күші</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-sky-300 to-gold-400" style={{ width: `${Math.round(level * 100)}%` }} />
          </div>
        </div>
        <div className="mt-5 rounded-2xl border border-sky-300/30 bg-sky-300/5 p-3 text-sm text-cream-50/90">
          <span className="font-semibold text-sky-300">Байқап көр: </span>ысқышты баяу жүргізгенде дыбыс қалай өзгереді? Жылдам жүргізгенде ше? Қобыздың үні адамның дауысына, ыңылына неліктен ұқсайды деп ойлайсың?
        </div>
        <p className="mt-3 text-xs text-cream-100/50">Ішектердің бапталуы — оқу үлгісі (кварта аралығы); орындаушылар қобызды әртүрлі баптайды.</p>
      </section>
    </div>
  );
}

// ---------------- Конструктор ----------------

function ConstructorTab({ initial, onSaved }: { initial: Composition | null; onSaved: (id: string) => void }) {
  const { progress, saveComposition } = useProgress();
  const defSteps = progress.level === 'senior' ? 32 : 16;
  const [comp, setComp] = useState<Composition>(() => initial ?? emptyComposition(defSteps));
  const ref = useRef(comp);
  ref.current = comp;
  const [step, setStep] = useState(-1);
  const stopRef = useRef<(() => void) | null>(null);
  const [playing, setPlaying] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => () => stopRef.current?.(), []);
  useEffect(() => {
    if (initial) setComp(initial);
  }, [initial]);

  const toggle = () => {
    if (playing) {
      stopRef.current?.();
      stopRef.current = null;
      setPlaying(false);
    } else {
      stopRef.current = playLoop(() => ref.current, setStep);
      setPlaying(true);
    }
  };
  const edit = (fn: (c: Composition) => Composition) => {
    setComp((c) => fn(c));
    setSaved(false);
  };
  const setSteps = (n: number) =>
    edit((c) => {
      const melody = Array.from({ length: n }, (_, i) => c.melody[i % c.steps] ?? null);
      const rhythm = Object.fromEntries(RHYTHM_ROWS.map((r) => [r.id, Array.from({ length: n }, (_, i) => !!c.rhythm[r.id][i % c.steps])])) as Record<RhythmRow, boolean[]>;
      return { ...c, steps: n, melody, rhythm };
    });
  const cell = (s: number) => `relative h-7 w-7 shrink-0 rounded-md border transition sm:h-8 sm:w-8 ${s % 4 === 0 ? 'ml-1.5' : ''} ${step === s ? 'ring-2 ring-gold-300/80' : ''}`;
  const canSave = comp.title.trim().length >= 2 && comp.melody.some((x) => x !== null);
  const full = progress.compositions.length >= LAB_LIMIT && !progress.compositions.some((x) => x.id === comp.id);

  return (
    <div className="grid gap-5">
      <section className="glass rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-gold" onClick={toggle}>{playing ? <Pause size={18} /> : <Play size={18} />} {playing ? 'Тоқтату' : 'Ойнату'}</button>
          <label className="flex items-center gap-2 text-sm text-cream-100/80">
            Аспап
            <select value={comp.voice} onChange={(e) => edit((c) => ({ ...c, voice: e.target.value as Composition['voice'] }))} className="select-glass">
              {MELODY_VOICES.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm text-cream-100/80">
            Қарқын
            <input type="range" min={70} max={160} value={comp.tempo} onChange={(e) => edit((c) => ({ ...c, tempo: +e.target.value }))} className="accent-gold-400" />
            <span className="w-16 font-semibold text-gold-300">{comp.tempo} BPM</span>
          </label>
          <div className="flex gap-1 rounded-full border border-white/10 p-1 text-sm">
            {[16, 32].map((n) => (
              <button key={n} type="button" onClick={() => setSteps(n)} className={`rounded-full px-3 py-1 font-semibold ${comp.steps === n ? 'bg-gold-400 text-night-950' : 'text-cream-100/70'}`}>{n / 4} такт</button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-cream-100/70">Ырғақ үлгісі:</span>
          {RHYTHM_PRESETS.map((p) => (
            <button key={p.id} type="button" title={p.text} onClick={() => edit((c) => ({ ...c, rhythm: rhythmFromPreset(p.id, c.steps) }))} className="rounded-full border border-white/15 px-3 py-1 font-semibold text-cream-50/85 hover:border-gold-400/60">{p.name}</button>
          ))}
          <button type="button" onClick={() => edit((c) => ({ ...c, melody: c.melody.map(() => null) }))} className="ml-auto flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-cream-100/75 hover:border-red-400/60"><Eraser size={14} /> Әуенді тазалау</button>
        </div>
      </section>

      <section className="glass rounded-3xl p-4 sm:p-5">
        <div className="overflow-x-auto pb-2">
          <div className="inline-grid gap-1">
            <p className="text-xs font-bold uppercase tracking-wider text-cream-100/50">Әуен</p>
            {SCALE.map((_, k) => {
              const row = SCALE.length - 1 - k;
              return (
                <div key={row} className="flex items-center gap-1">
                  <span className="w-24 shrink-0 text-xs text-cream-100/60">{SCALE_NAMES[row]}</span>
                  {comp.melody.map((v, s) => (
                    <button
                      key={s}
                      type="button"
                      aria-label={`${s + 1}-үлес, ${SCALE_NAMES[row]}`}
                      aria-pressed={v === row}
                      onClick={() => {
                        edit((c) => ({ ...c, melody: c.melody.map((x, i) => (i === s ? (x === row ? null : row) : x)) }));
                        if (comp.melody[s] !== row) pluckFreq(midi(SCALE[row]), { strength: 0.6, gain: 0.35 });
                      }}
                      className={`${cell(s)} ${v === row ? 'border-transparent bg-gradient-to-br from-[#9dffd6] to-[#3fbf8f] shadow-[0_0_12px_rgba(123,224,182,.5)]' : 'border-white/10 bg-white/[0.03] hover:border-[#7be0b6]/60'}`}
                    />
                  ))}
                </div>
              );
            })}
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-cream-100/50">Ырғақ</p>
            {RHYTHM_ROWS.map((r) => (
              <div key={r.id} className="flex items-center gap-1">
                <span className="w-24 shrink-0 text-xs text-cream-100/60">{r.name}</span>
                {comp.rhythm[r.id].map((v, s) => (
                  <button
                    key={s}
                    type="button"
                    aria-label={`${r.name}, ${s + 1}-үлес`}
                    aria-pressed={v}
                    onClick={() => edit((c) => ({ ...c, rhythm: { ...c.rhythm, [r.id]: c.rhythm[r.id].map((x, i) => (i === s ? !x : x)) } }))}
                    className={`${cell(s)} ${v ? 'border-transparent bg-gradient-to-br from-gold-300 to-gold-600' : 'border-white/10 bg-white/[0.03] hover:border-gold-400/60'}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-2 text-xs text-cream-100/50">Ойнап жатқанда да торды өзгертуге болады. Созылмалы аспаптарда (сыбызғы, қылқобыз, сазсырнай) қатар тұрған бірдей дыбыстар бір ұзын нотаға қосылады. <SynthNote /></p>
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="h2">Шығармаңды сақта</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="block">
            <span className="text-sm font-semibold text-cream-100/80">Атауы</span>
            <input value={comp.title} onChange={(e) => edit((c) => ({ ...c, title: e.target.value }))} maxLength={40} className="input-glass mt-1.5 w-full" placeholder="Мысалы: «Дала самалы»" />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-cream-100/80">Ол қандай құндылықты бейнелейді?</span>
            <input value={comp.idea} onChange={(e) => edit((c) => ({ ...c, idea: e.target.value }))} maxLength={160} className="input-glass mt-1.5 w-full" placeholder="Мысалы: туған жердің кеңдігі, еркіндік" />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn-gold !py-2"
            disabled={!canSave || full}
            onClick={() => {
              const id = saveComposition(comp);
              setComp((c) => ({ ...c, id }));
              setSaved(true);
              onSaved(id);
            }}
          >
            <Save size={16} /> {comp.id ? 'Жаңарту' : 'Сақтау'}
          </button>
          {!canSave && <span className="text-xs text-cream-100/55">Атын жазып, әуенге кемінде бір дыбыс қос.</span>}
          {full && <span className="text-xs text-red-300">Ең көбі {LAB_LIMIT} шығарма сақталады — біреуін өшіріп, орын босат.</span>}
          {saved && <span className="flex items-center gap-1 text-sm text-emerald-300"><Check size={15} /> Сақталды</span>}
        </div>
      </section>
    </div>
  );
}

// ---------------- Менің шығармаларым ----------------

function WorksTab({ onEdit }: { onEdit: (id: string) => void }) {
  const { progress, deleteComposition } = useProgress();
  const [playing, setPlaying] = useState<string | null>(null);
  const [step, setStep] = useState(-1);
  const stopRef = useRef<(() => void) | null>(null);
  useEffect(() => () => stopRef.current?.(), []);
  const play = (c: Composition) => {
    stopRef.current?.();
    if (playing === c.id) {
      setPlaying(null);
      return;
    }
    setPlaying(c.id);
    stopRef.current = playLoop(() => c, setStep, { once: true, onEnd: () => setPlaying(null) });
  };
  if (!progress.compositions.length)
    return (
      <section className="glass rounded-3xl p-8 text-center">
        <FlaskConical size={40} className="mx-auto text-[#7be0b6]" />
        <p className="mt-3 text-cream-100/80">Әзірге сақталған шығарма жоқ.</p>
        <Link to="/lab?tab=constructor" className="btn-gold mt-4 inline-flex">Конструкторға өту</Link>
      </section>
    );
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {progress.compositions.map((c) => (
        <motion.article key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-5">
          <p className="text-xs text-cream-100/50">{MELODY_VOICES.find((v) => v.id === c.voice)?.name} · {c.tempo} BPM · {c.steps / 4} такт</p>
          <h3 className="mt-1 font-display text-2xl text-cream-50">«{c.title}»</h3>
          {c.idea && <p className="mt-1 text-sm text-cream-100/75">{c.idea}</p>}
          <div className="mt-3 flex h-10 items-end gap-[2px]" aria-hidden="true">
            {c.melody.map((v, i) => (
              <span key={i} className={`flex-1 rounded-sm ${playing === c.id && step === i ? 'bg-gold-300' : v === null ? 'bg-white/5' : 'bg-[#7be0b6]/70'}`} style={{ height: v === null ? '12%' : `${20 + v * 11}%` }} />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn-gold !px-4 !py-1.5 text-sm" onClick={() => play(c)}>{playing === c.id ? <Pause size={15} /> : <Play size={15} />} {playing === c.id ? 'Тоқтату' : 'Тыңдау'}</button>
            <button type="button" className="btn-ghost !px-3 !py-1.5 text-sm" onClick={() => onEdit(c.id)}><Pencil size={14} /> Өңдеу</button>
            <button type="button" className="icon-btn ml-auto" aria-label="Өшіру" onClick={() => { if (playing === c.id) stopRef.current?.(); deleteComposition(c.id); }}><Trash2 size={15} /></button>
          </div>
        </motion.article>
      ))}
    </div>
  );
}

// ---------------- Бет ----------------

export default function LabPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as Tab | null;
  const tab: Tab = raw && TABS.some((t) => t.id === raw) ? raw : 'jetigen';
  const cid = params.get('c');
  const { visitWorld, progress } = useProgress();
  const initial = useMemo(() => progress.compositions.find((x) => x.id === cid) ?? null, [cid]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    visitWorld('lab');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tab]);

  return (
    <div className="page">
      <Link to="/world/lab" className="inline-flex items-center gap-1 text-sm text-cream-100/70 hover:text-gold-300">
        <ArrowLeft size={15} /> «Музыкалық құндылықтар зертханасы» әлеміне оралу
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker" style={{ color: '#7be0b6' }}>6-әлем · дыбыс зертханасы</p>
          <h1 className="font-display text-4xl text-cream-50 sm:text-5xl">Музыкалық зертхана</h1>
        </div>
      </div>
      <nav className="mt-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-night-900/60 p-1.5 scrollbar-none" role="tablist">
        {TABS.map((t) => {
          const I = t.icon;
          const on = tab === t.id;
          return (
            <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => setParams({ tab: t.id })} className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${on ? 'bg-gradient-to-br from-gold-300 to-gold-500 text-night-950' : 'text-cream-100/75 hover:bg-white/5 hover:text-cream-50'}`}>
              <I size={16} /> {t.label}
              {t.id === 'works' && progress.compositions.length > 0 && <span className="rounded-full bg-night-950/30 px-1.5 text-xs">{progress.compositions.length}</span>}
            </button>
          );
        })}
      </nav>
      <div className="mt-6 max-w-2xl">
        <Guide key={tab} lines={GUIDE[tab]} />
      </div>
      <div className="mt-6">
        {tab === 'jetigen' && <JetigenTab />}
        {tab === 'qobyz' && <QobyzTab />}
        {tab === 'constructor' && <ConstructorTab initial={initial} onSaved={(id) => setParams({ tab: 'constructor', c: id }, { replace: true })} />}
        {tab === 'works' && <WorksTab onEdit={(id) => setParams({ tab: 'constructor', c: id })} />}
      </div>
      {!progress.badges.includes('muzyka-sheberi') && (
        <p className="mt-8 flex items-start gap-2 text-sm text-cream-100/60">
          <Info size={16} className="mt-0.5 shrink-0 text-sky-300" />
          «Музыка шебері» марапаты: конструкторда өз шығармаңды жасап, атын қойып сақта.
        </p>
      )}
    </div>
  );
}
