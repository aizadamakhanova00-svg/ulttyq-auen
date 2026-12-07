// Web Audio API негізіндегі дыбыс қозғалтқышы.
// Домбыра ішегінің үні Карплус–Стронг алгоритмімен нақты уақытта синтезделеді (жазба емес).

/** string: ішектің нөмірі (0 — жуан). -1 — домбыраға қатысы жоқ дыбыс (толқын анимациясы көрсетілмейді). */
type Listener = (e: { string: number; freq: number; strength: number }) => void;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let reverbSend: GainNode | null = null;
const listeners = new Set<Listener>();
const bufferCache = new Map<string, AudioBuffer>();

/** Домбыраның дәстүрлі кварталық күйі: ре (D3) — соль (G3) */
export const OPEN_STRINGS: [number, number] = [146.83, 196.0];

export function onPluck(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function isAudioSupported() {
  return typeof window !== 'undefined' && ('AudioContext' in window || 'webkitAudioContext' in window);
}

export function getAudio(): { ctx: AudioContext; master: GainNode; reverb: GainNode } | null {
  const c = ensure();
  if (!c || !master || !reverbSend) return null;
  return { ctx: c, master, reverb: reverbSend };
}

function ensure(): AudioContext | null {
  if (!isAudioSupported()) return null;
  if (!ctx) {
    const AC: typeof AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);

    // Киіз үйдегідей жұмсақ жаңғырық
    const convolver = ctx.createConvolver();
    convolver.buffer = makeImpulse(ctx, 1.8, 2.6);
    reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.28;
    reverbSend.connect(convolver).connect(master);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function makeImpulse(c: AudioContext, seconds: number, decay: number) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

/** Карплус–Стронг: шу импульсі кешігу сызығында сүзгіленіп, ішек дірілі сияқты өшеді. */
function ksBuffer(c: AudioContext, freq: number, brightness: number) {
  const key = `${freq.toFixed(2)}:${brightness.toFixed(2)}`;
  const cached = bufferCache.get(key);
  if (cached) return cached;
  const sr = c.sampleRate;
  const dur = 2.6;
  const len = Math.floor(sr * dur);
  const buf = c.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);
  const period = sr / freq;
  // Екі көрші үлгіні орташалау жарты үлгі кешігу қосады, сондықтан ұзындықты сол шамаға түзетеміз
  const N = Math.max(2, Math.round(period - 0.5));
  const line = new Float32Array(N);
  // Қағыс: шу + аздап жоғары жиілікті сүзгі (шерту нүктесіне тән)
  let prev = 0;
  for (let i = 0; i < line.length; i++) {
    const n = Math.random() * 2 - 1;
    line[i] = n * brightness + prev * (1 - brightness);
    prev = line[i];
  }
  const damping = 0.4965 + brightness * 0.0025;
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const a = line[idx];
    const b = line[(idx + 1) % N];
    out[i] = a;
    line[idx] = (a + b) * damping;
    idx = (idx + 1) % N;
  }
  // Басындағы шертудің «шырт» еткен дыбысы
  for (let i = 0; i < Math.min(len, 220); i++) out[i] *= 1 + (1 - i / 220) * 0.6;
  bufferCache.set(key, buf);
  return buf;
}

export interface PluckOpts {
  strength?: number;
  /** AudioContext уақыты бойынша жоспарлау (оркестр үшін) */
  when?: number;
  brightness?: number;
  /** Өшу ұзақтығы, секунд (жоқ болса — ішек өзі баяу өшеді) */
  decay?: number;
  pan?: number;
  /** Толқын анимациясына жіберілетін ішек нөмірі; -1 — жібермеу */
  emit?: number;
  gain?: number;
}

/** Кез келген жиіліктегі шертпелі ішек (домбыра, шертер, жетіген). */
export function pluckFreq(freq: number, o: PluckOpts = {}) {
  const c = ensure();
  if (!c || !master || !reverbSend) return;
  const strength = o.strength ?? 1;
  const when = o.when ?? c.currentTime;
  const src = c.createBufferSource();
  src.buffer = ksBuffer(c, freq, o.brightness ?? 0.55 + 0.35 * Math.min(1, strength));

  // Шанақтың резонансы: екі жұмсақ формантты сүзгі
  const body1 = c.createBiquadFilter();
  body1.type = 'peaking';
  body1.frequency.value = 220;
  body1.Q.value = 1.2;
  body1.gain.value = 5;
  const body2 = c.createBiquadFilter();
  body2.type = 'peaking';
  body2.frequency.value = 1100;
  body2.Q.value = 1.5;
  body2.gain.value = 3;
  const g = c.createGain();
  g.gain.setValueAtTime((o.gain ?? 0.55) * strength, when);
  if (o.decay) g.gain.setTargetAtTime(0, when + o.decay * 0.3, o.decay / 3);
  const pan = c.createStereoPanner ? c.createStereoPanner() : null;
  src.connect(body1).connect(body2).connect(g);
  if (pan) {
    pan.pan.value = o.pan ?? 0;
    g.connect(pan).connect(master);
    pan.connect(reverbSend);
  } else {
    g.connect(master);
    g.connect(reverbSend);
  }
  src.start(when);
  const emit = o.emit ?? -1;
  if (emit >= 0) listeners.forEach((fn) => fn({ string: emit, freq, strength }));
}

/** Домбыраның бір ішегін шерту. semis — перне бойынша жартылай тон саны. */
export function pluckString(string: number, semis = 0, strength = 1) {
  const base = OPEN_STRINGS[Math.min(1, string)] * (string === 2 ? 1.5 : 1);
  pluckFreq(base * Math.pow(2, semis / 12), { strength, emit: string, pan: (string - 0.5) * 0.24 });
}

/** Екі ішекті бірге қағу (домбырадағы «қағыс»). */
export function strum(semisHigh = 0) {
  pluckString(0, 0, 0.8);
  window.setTimeout(() => pluckString(1, semisHigh, 0.8), 18);
}

// ---------- Фондық генеративті әуен ----------

let ambient: { stop: () => void } | null = null;

/** Пернелер бойынша диатоникалық қатар (жоғарғы ішекке қатысты жартылай тондар). */
export const FRET_SEMIS = [2, 4, 5, 7, 9, 10, 12, 14, 16];

export function isAmbientOn() {
  return ambient !== null;
}

export function startAmbient() {
  const c = ensure();
  if (!c || !master || ambient) return;
  const out = c.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(0.5, c.currentTime + 2.5);
  out.connect(master);

  // Жұмсақ бурдон (D және A), желдей тербелетін сүзгі
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 520;
  lp.connect(out);
  const lfo = c.createOscillator();
  const lfoGain = c.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 200;
  lfo.connect(lfoGain).connect(lp.frequency);
  lfo.start();
  const oscs = [73.42, 110, 146.83].map((f, i) => {
    const o = c.createOscillator();
    o.type = i === 2 ? 'sine' : 'triangle';
    o.frequency.value = f;
    o.detune.value = (i - 1) * 4;
    const g = c.createGain();
    g.gain.value = i === 2 ? 0.05 : 0.08;
    o.connect(g).connect(lp);
    o.start();
    return o;
  });

  // Анда-санда естілетін домбыра әуені (пентатоника)
  const phrase = [0, 3, 5, 7, 5, 3, 0, -2, 0, 5, 7, 10, 7, 5];
  let step = 0;
  let timer = 0;
  const tick = () => {
    const s = phrase[step % phrase.length];
    step++;
    if (s >= 0) pluckString(1, s, 0.32);
    else pluckString(0, s + 5, 0.32);
    if (step % 4 === 0) window.setTimeout(() => pluckString(0, 0, 0.22), 160);
    timer = window.setTimeout(tick, step % 7 === 0 ? 2400 : 620 + Math.random() * 260);
  };
  timer = window.setTimeout(tick, 1600);

  ambient = {
    stop: () => {
      window.clearTimeout(timer);
      const t = c.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.linearRampToValueAtTime(0, t + 1.2);
      window.setTimeout(() => {
        oscs.forEach((o) => o.stop());
        lfo.stop();
        out.disconnect();
      }, 1400);
    },
  };
}

export function stopAmbient() {
  ambient?.stop();
  ambient = null;
}

// ---------- Орындаушылық мәнердің синтезделген үлгілері ----------
// Бұл — нақты күйдің жазбасы немесе нотасы ЕМЕС. Төкпе мен шертпенің айырмашылығын
// (қағыс жиілігі, қарқын, әуен сызығы) естіп салыстыруға арналған қысқа оқу үлгісі.

type Ev = [time: number, string: 0 | 1, semis: number, strength: number];

function tokpeSketch(): Ev[] {
  const ev: Ev[] = [];
  const beat = 0.2; // ~150 соққы/мин
  // Жоғарғы ішектегі әуен (перне), төменгі ішек әр қағыста бірге дыбысталады
  const melody = [0, 0, 2, 4, 5, 4, 2, 0, 5, 7, 9, 7, 5, 4, 2, 0, 0, 2, 4, 2, 0, -2, 0, 0];
  melody.forEach((m, i) => {
    const t = i * beat * 2;
    // «Ат шабысы» ырғағы: ұзын — қысқа — қысқа, екпін бірінші соққыда
    [0, 0.5, 0.75].forEach((off, k) => {
      const s = k === 0 ? 1 : 0.6;
      ev.push([t + off * beat * 2, 0, 0, s * 0.85]);
      ev.push([t + off * beat * 2 + 0.012, 1, Math.max(0, m), s]);
    });
  });
  return ev;
}

function shertpeSketch(): Ev[] {
  const ev: Ev[] = [];
  // Баяу, еркін әуен: әр дыбыс жеке шертіледі, арасында тыныс бар
  const line: [number, number][] = [
    [0, 0.6], [2, 0.45], [4, 0.9], [2, 0.45], [5, 1.2],
    [4, 0.5], [2, 0.5], [0, 1.0], [-1, 0.3],
    [7, 0.7], [5, 0.45], [4, 0.45], [5, 0.9], [4, 0.5], [2, 0.5], [0, 1.6],
  ];
  let t = 0;
  line.forEach(([m, d], i) => {
    if (m >= 0) ev.push([t, 1, m, 0.75]);
    if (i % 4 === 0) ev.push([t + 0.02, 0, 0, 0.45]);
    t += d * 1.15;
  });
  return ev;
}

let sketchTimers: number[] = [];
export function stopSketch() {
  sketchTimers.forEach((id) => window.clearTimeout(id));
  sketchTimers = [];
}

/** Үлгіні ойнату. Аяқталғанда `onEnd` шақырылады. Тоқтату функциясын қайтарады. */
export function playSketch(kind: 'tokpe' | 'shertpe', onEnd?: () => void) {
  stopSketch();
  if (!ensure()) return () => {};
  const ev = kind === 'tokpe' ? tokpeSketch() : shertpeSketch();
  let last = 0;
  ev.forEach(([t, s, m, k]) => {
    last = Math.max(last, t);
    sketchTimers.push(window.setTimeout(() => pluckString(s, m, k), t * 1000));
  });
  sketchTimers.push(window.setTimeout(() => onEnd?.(), (last + 1.2) * 1000));
  return stopSketch;
}

/** Батырмаларға арналған жұмсақ қоңырау дыбысы */
export function chime(high = false) {
  const c = ensure();
  if (!c || !master) return;
  const t = c.currentTime;
  [1, 1.5].forEach((m, i) => {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = (high ? 880 : 660) * m;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t + i * 0.07);
    g.gain.linearRampToValueAtTime(0.08, t + i * 0.07 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.9);
    o.connect(g).connect(master!);
    if (reverbSend) g.connect(reverbSend);
    o.start(t + i * 0.07);
    o.stop(t + i * 0.07 + 1);
  });
}
