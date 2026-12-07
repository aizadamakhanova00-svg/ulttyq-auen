// Ырғақ пен әуен конструкторының ойнатқышы (Web Audio, алдын ала жоспарлау әдісімен).
// Бір қадам — сегіздік үлес; 2/4 өлшемдегі бір такт — 4 қадам.

import { getAudio, pluckFreq } from './engine';
import { playNote, midi, type VoiceId } from './instruments';

export type MelodyVoice = 'dombyra' | 'jetigen' | 'sybyzgy' | 'qylqobyz' | 'sazsyrnai';
export type RhythmRow = 'dauylpaz' | 'dangyra' | 'asatayaq' | 'qagys';

export interface Composition {
  id: string;
  title: string;
  idea: string;
  tempo: number;
  voice: MelodyVoice;
  steps: number;
  /** Әр қадамдағы дыбыс биіктігінің индексі (SCALE) немесе бос */
  melody: (number | null)[];
  rhythm: Record<RhythmRow, boolean[]>;
  created: number;
}

/** Ре минор пентатоникасы — қазақ әуендерінде жиі кездесетін лад негізі */
export const SCALE = [62, 65, 67, 69, 72, 74, 77, 79];
export const SCALE_NAMES = ['ре', 'фа', 'соль', 'ля', 'до', 'ре²', 'фа²', 'соль²'];

export const MELODY_VOICES: { id: MelodyVoice; name: string; sustain: boolean }[] = [
  { id: 'dombyra', name: 'Домбыра', sustain: false },
  { id: 'jetigen', name: 'Жетіген', sustain: false },
  { id: 'sybyzgy', name: 'Сыбызғы', sustain: true },
  { id: 'qylqobyz', name: 'Қылқобыз', sustain: true },
  { id: 'sazsyrnai', name: 'Сазсырнай', sustain: true },
];

export const RHYTHM_ROWS: { id: RhythmRow; name: string }[] = [
  { id: 'qagys', name: 'Домбыра қағысы' },
  { id: 'dauylpaz', name: 'Дауылпаз' },
  { id: 'dangyra', name: 'Даңғыра' },
  { id: 'asatayaq', name: 'Асатаяқ' },
];

const rep = (p: number[], n: number) => Array.from({ length: n }, (_, i) => !!p[i % p.length]);

export const RHYTHM_PRESETS: { id: string; name: string; text: string; rows: Record<RhythmRow, number[]> }[] = [
  {
    id: 'shabys',
    name: 'Ат шабысы',
    text: 'Ұзын-қысқа-қысқа: шауып бара жатқан аттың дүбіріне ұқсас ырғақ.',
    rows: { qagys: [1, 0, 1, 1, 1, 0, 1, 1], dauylpaz: [1, 0, 0, 1, 1, 0, 0, 1], dangyra: [0, 0, 0, 0, 0, 0, 0, 0], asatayaq: [0, 0, 1, 0, 0, 0, 1, 0] },
  },
  {
    id: 'birqalypty',
    name: 'Бірқалыпты',
    text: 'Тең үлестер: жүріске, көшке ұқсас сабырлы ырғақ.',
    rows: { qagys: [1, 0, 1, 0, 1, 0, 1, 0], dauylpaz: [1, 0, 0, 0, 1, 0, 0, 0], dangyra: [0, 0, 0, 0, 0, 0, 0, 0], asatayaq: [0, 0, 1, 0, 0, 0, 1, 0] },
  },
  {
    id: 'tokpe',
    name: 'Төкпе екпіні',
    text: 'Тығыз қағыс, екпінді соққы: төкпе күйлерге тән жігерлі ырғақ.',
    rows: { qagys: [1, 1, 1, 1, 1, 1, 1, 1], dauylpaz: [1, 0, 0, 1, 0, 0, 1, 0], dangyra: [1, 0, 0, 0, 0, 0, 0, 0], asatayaq: [0, 1, 0, 1, 0, 1, 0, 1] },
  },
  {
    id: 'bos',
    name: 'Бос',
    text: 'Өз ырғағыңды нөлден құрастыр.',
    rows: { qagys: [0], dauylpaz: [0], dangyra: [0], asatayaq: [0] },
  },
];

export function rhythmFromPreset(id: string, steps: number): Record<RhythmRow, boolean[]> {
  const p = RHYTHM_PRESETS.find((x) => x.id === id) ?? RHYTHM_PRESETS[0];
  return { qagys: rep(p.rows.qagys, steps), dauylpaz: rep(p.rows.dauylpaz, steps), dangyra: rep(p.rows.dangyra, steps), asatayaq: rep(p.rows.asatayaq, steps) };
}

/** Үлгі әуен (авторлық, пентатоникада) — конструкторды бастау үшін */
export const SAMPLE_MELODY: (number | null)[] = [0, null, 2, 3, 4, null, 3, 2, 3, null, 2, 0, 1, 2, 0, null];

export function emptyComposition(steps = 16): Composition {
  return {
    id: '',
    title: '',
    idea: '',
    tempo: 112,
    voice: 'dombyra',
    steps,
    melody: Array.from({ length: steps }, (_, i) => SAMPLE_MELODY[i % SAMPLE_MELODY.length] ?? null),
    rhythm: rhythmFromPreset('shabys', steps),
    created: 0,
  };
}

function playRhythm(row: RhythmRow, when: number, accent: boolean) {
  const v = accent ? 1 : 0.7;
  if (row === 'qagys') {
    pluckFreq(146.83, { when, strength: 0.75 * v, gain: 0.42, pan: -0.1 });
    pluckFreq(220, { when: when + 0.018, strength: 0.7 * v, gain: 0.42, pan: 0.1 });
  } else playNote(row as VoiceId, 0, when, 0.2, v, row === 'asatayaq' ? 0.35 : -0.25);
}

/**
 * Композицияны циклмен ойнату. getComp — әр қадамда ағымдағы күйін оқиды (ойнап жатқанда өзгертуге болады).
 * onStep — экрандағы жүгірткіні жылжыту үшін. Тоқтату функциясын қайтарады.
 */
export function playLoop(getComp: () => Composition, onStep: (s: number) => void, opts: { once?: boolean; onEnd?: () => void } = {}) {
  const a = getAudio();
  if (!a) return () => {};
  let step = 0;
  let next = a.ctx.currentTime + 0.1;
  const timers: number[] = [];
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    window.clearInterval(id);
    timers.forEach(clearTimeout);
    onStep(-1);
  };
  const id = window.setInterval(() => {
    const c = getComp();
    const stepDur = 60 / c.tempo / 2;
    while (next < a.ctx.currentTime + 0.12) {
      if (opts.once && step >= c.steps) {
        const left = Math.max(0, (next - a.ctx.currentTime) * 1000) + 600;
        timers.push(window.setTimeout(() => { stop(); opts.onEnd?.(); }, left));
        window.clearInterval(id);
        return;
      }
      const s = step % c.steps;
      const p = c.melody[s];
      const sustain = MELODY_VOICES.find((v) => v.id === c.voice)?.sustain;
      if (p !== null && p !== undefined) {
        const prevSame = sustain && s > 0 && c.melody[s - 1] === p;
        if (!prevSame) {
          let len = 1;
          if (sustain) while (s + len < c.steps && c.melody[s + len] === p) len++;
          playNote(c.voice, midi(SCALE[p]), next, len * stepDur * 0.95, s % 4 === 0 ? 1 : 0.8, 0);
        }
      }
      for (const r of RHYTHM_ROWS) if (c.rhythm[r.id]?.[s]) playRhythm(r.id, next, s % 4 === 0);
      const delay = Math.max(0, (next - a.ctx.currentTime) * 1000);
      timers.push(window.setTimeout(() => onStep(s), delay));
      if (timers.length > 300) timers.splice(0, 150);
      next += stepDur;
      step++;
    }
  }, 25);
  return stop;
}
