// Ұлттық аспаптардың синтезделген жуық үндері (Web Audio API).
// Маңызды: бұл — нақты аспаптың жазбасы емес. Мақсат — аспаптардың дыбыс шығару тәсілінің
// (шерту, ысқышпен тарту, үрлеу, ұру, сілку, тілшені қағу) айырмашылығын естіп салыстыру.

import { getAudio, pluckFreq } from './engine';

export type VoiceId =
  | 'dombyra'
  | 'qobyz'
  | 'jetigen'
  | 'sybyzgy'
  | 'sherter'
  | 'sazsyrnai'
  | 'asatayaq'
  | 'dauylpaz'
  | 'shanqobyz'
  | 'qylqobyz'
  | 'narqobyz'
  | 'dangyra';

export const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

function noiseBuffer(ctx: AudioContext, seconds = 1) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const b = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
let noiseCache: AudioBuffer | null = null;
function noise(ctx: AudioContext) {
  return (noiseCache ??= noiseBuffer(ctx, 2));
}

function out(gain: number, when: number, pan = 0, wet = 0.25) {
  const a = getAudio()!;
  const g = a.ctx.createGain();
  g.gain.value = gain;
  const p = a.ctx.createStereoPanner();
  p.pan.value = pan;
  g.connect(p).connect(a.master);
  const send = a.ctx.createGain();
  send.gain.value = wet;
  p.connect(send).connect(a.reverb);
  void when;
  return g;
}

/** Ысқышпен тартылатын аспап (қобыз тектес) */
function bowed(freq: number, when: number, dur: number, vel: number, dark: number, pan: number) {
  const a = getAudio()!;
  const { ctx } = a;
  const dest = out(0.22 * vel, when, pan, 0.35);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(1, when + 0.12);
  env.gain.setValueAtTime(1, when + Math.max(0.15, dur - 0.2));
  env.gain.linearRampToValueAtTime(0, when + dur + 0.25);
  // Қобыздың «ызың» тембрі: формантты сүзгілер + жеңіл бұрмалау
  const f1 = ctx.createBiquadFilter();
  f1.type = 'bandpass';
  f1.frequency.value = 620 - dark * 200;
  f1.Q.value = 1.1;
  const f2 = ctx.createBiquadFilter();
  f2.type = 'peaking';
  f2.frequency.value = 1700 - dark * 500;
  f2.Q.value = 2;
  f2.gain.value = 8;
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const x = (i / 255) * 2 - 1;
    curve[i] = Math.tanh(x * 2.2);
  }
  shaper.curve = curve;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 5.2;
  const lfoG = ctx.createGain();
  lfoG.gain.value = freq * 0.008;
  lfo.connect(lfoG);
  const mix = ctx.createGain();
  [0, 7, -5].forEach((det, i) => {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = freq;
    o.detune.value = det;
    lfoG.connect(o.frequency);
    const g = ctx.createGain();
    g.gain.value = i === 0 ? 0.6 : 0.3;
    o.connect(g).connect(mix);
    o.start(when);
    o.stop(when + dur + 0.4);
  });
  // Қылдың сықыры: сүзгіленген шу
  const n = ctx.createBufferSource();
  n.buffer = noise(ctx);
  const nf = ctx.createBiquadFilter();
  nf.type = 'bandpass';
  nf.frequency.value = freq * 3;
  nf.Q.value = 3;
  const ng = ctx.createGain();
  ng.gain.value = 0.25;
  n.connect(nf).connect(ng).connect(mix);
  n.start(when);
  n.stop(when + dur + 0.4);
  lfo.start(when);
  lfo.stop(when + dur + 0.4);
  mix.connect(shaper).connect(f1).connect(f2).connect(env).connect(dest);
}

/** Үрлемелі аспап. drone — тамақ үнімен қосарлану (сыбызғыға тән) */
function blown(freq: number, when: number, dur: number, vel: number, breath: number, drone: boolean, pan: number) {
  const { ctx } = getAudio()!;
  const dest = out(0.28 * vel, when, pan, 0.4);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(1, when + 0.07);
  env.gain.setValueAtTime(1, when + Math.max(0.1, dur - 0.1));
  env.gain.linearRampToValueAtTime(0, when + dur + 0.15);
  env.connect(dest);
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.value = freq;
  const vib = ctx.createOscillator();
  vib.frequency.value = 4.8;
  const vg = ctx.createGain();
  vg.gain.value = freq * 0.006;
  vib.connect(vg).connect(o.frequency);
  const o2 = ctx.createOscillator();
  o2.type = 'triangle';
  o2.frequency.value = freq * 2;
  const g2 = ctx.createGain();
  g2.gain.value = 0.12;
  o.connect(env);
  o2.connect(g2).connect(env);
  const n = ctx.createBufferSource();
  n.buffer = noise(ctx);
  const nf = ctx.createBiquadFilter();
  nf.type = 'bandpass';
  nf.frequency.value = freq * 1.5;
  nf.Q.value = 1.2;
  const ng = ctx.createGain();
  ng.gain.value = breath;
  n.connect(nf).connect(ng).connect(env);
  const nodes: (OscillatorNode | AudioBufferSourceNode)[] = [o, o2, vib, n];
  if (drone) {
    const d = ctx.createOscillator();
    d.type = 'sawtooth';
    d.frequency.value = freq / 3;
    const df = ctx.createBiquadFilter();
    df.type = 'lowpass';
    df.frequency.value = 500;
    const dg = ctx.createGain();
    dg.gain.value = 0.16;
    d.connect(df).connect(dg).connect(env);
    nodes.push(d);
  }
  nodes.forEach((x) => {
    x.start(when);
    x.stop(when + dur + 0.3);
  });
}

/** Ұрмалы: дауылпаз (кіші барабан) немесе даңғыра (жақтаулы дабыл + сылдырмақ) */
function drum(when: number, vel: number, low: number, jingles: boolean, pan: number) {
  const { ctx } = getAudio()!;
  const dest = out(0.7 * vel, when, pan, 0.2);
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(low * 2.2, when);
  o.frequency.exponentialRampToValueAtTime(low, when + 0.12);
  const g = ctx.createGain();
  g.gain.setValueAtTime(1, when);
  g.gain.exponentialRampToValueAtTime(0.001, when + 0.45);
  o.connect(g).connect(dest);
  o.start(when);
  o.stop(when + 0.5);
  const n = ctx.createBufferSource();
  n.buffer = noise(ctx);
  const nf = ctx.createBiquadFilter();
  nf.type = 'lowpass';
  nf.frequency.value = 1600;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.5, when);
  ng.gain.exponentialRampToValueAtTime(0.001, when + 0.08);
  n.connect(nf).connect(ng).connect(dest);
  n.start(when, Math.random());
  n.stop(when + 0.1);
  if (jingles) shake(when + 0.01, vel * 0.5, 3, pan);
}

/** Сілкімелі: металл сылдырмақтар (асатаяқ, даңғыраның шығыршықтары) */
function shake(when: number, vel: number, hits = 4, pan = 0) {
  const { ctx } = getAudio()!;
  const dest = out(0.35 * vel, when, pan, 0.3);
  for (let i = 0; i < hits; i++) {
    const t = when + i * 0.028 + Math.random() * 0.012;
    const n = ctx.createBufferSource();
    n.buffer = noise(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 5200 + Math.random() * 2500;
    bp.Q.value = 6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.9 / (i + 1), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    n.connect(bp).connect(g).connect(dest);
    n.start(t, Math.random());
    n.stop(t + 0.16);
  }
}

/** Тілшелі: шаңқобыз — тұрақты бурдон, ауыз қуысы өзгерген сайын обертон «ән салады» */
function jawHarp(freq: number, when: number, dur: number, vel: number, pan: number, formant?: number[]) {
  const { ctx } = getAudio()!;
  const dest = out(0.3 * vel, when, pan, 0.2);
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.value = freq;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 9;
  const steps = formant ?? [6, 8, 9, 8, 6, 5];
  const stepDur = dur / steps.length;
  steps.forEach((h, i) => bp.frequency.setTargetAtTime(freq * h, when + i * stepDur, stepDur / 3));
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(1, when + 0.01);
  env.gain.setTargetAtTime(0.55, when + 0.03, 0.08);
  env.gain.setValueAtTime(0.55, when + dur);
  env.gain.linearRampToValueAtTime(0, when + dur + 0.2);
  const dry = ctx.createGain();
  dry.gain.value = 0.15;
  o.connect(bp).connect(env);
  o.connect(dry).connect(env);
  env.connect(dest);
  o.start(when);
  o.stop(when + dur + 0.3);
}

/** Бір нота. freq — Гц (ұрмалы/сілкімелі аспаптарда ескерілмейді) */
export function playNote(id: VoiceId, freq: number, when?: number, dur = 0.5, vel = 1, pan = 0) {
  const a = getAudio();
  if (!a) return;
  const t = when ?? a.ctx.currentTime + 0.01;
  switch (id) {
    case 'dombyra':
      return pluckFreq(freq, { when: t, strength: vel, pan, gain: 0.5 });
    case 'sherter':
      return pluckFreq(freq, { when: t, strength: vel, pan, brightness: 0.35, decay: 0.45, gain: 0.7 });
    case 'jetigen':
      return pluckFreq(freq, { when: t, strength: vel, pan, brightness: 0.85, gain: 0.42 });
    case 'qobyz':
    case 'qylqobyz':
      return bowed(freq, t, dur, vel, id === 'qylqobyz' ? 0.3 : 0, pan);
    case 'narqobyz':
      return bowed(freq / 2, t, dur, vel, 0.8, pan);
    case 'sybyzgy':
      return blown(freq, t, dur, vel, 0.5, true, pan);
    case 'sazsyrnai':
      return blown(freq, t, dur, vel * 0.9, 0.18, false, pan);
    case 'dauylpaz':
      return drum(t, vel, 70, false, pan);
    case 'dangyra':
      return drum(t, vel, 55, true, pan);
    case 'asatayaq':
      return shake(t, vel, 5, pan);
    case 'shanqobyz':
      return jawHarp(freq, t, dur, vel, pan);
  }
}

/** Аспаптың сипатты қысқа үлгісі (музей мен «Үнінен таны!» ойыны үшін). Ұзақтығын (сек) қайтарады. */
export function playDemo(id: VoiceId): number {
  const a = getAudio();
  if (!a) return 0;
  const t0 = a.ctx.currentTime + 0.05;
  const D = 62; // D4
  const seq = (notes: [number, number, number?][], voice: VoiceId, beat = 0.3) => {
    let t = t0;
    notes.forEach(([n, len, vel]) => {
      if (n > 0) playNote(voice, midi(n), t, len * beat * 0.95, vel ?? 1);
      t += len * beat;
    });
    return t - t0 + 0.6;
  };
  switch (id) {
    case 'dombyra':
      return seq([[50, 1], [57, 0.5], [50, 0.5], [57, 1], [55, 0.5], [57, 0.5], [59, 1], [57, 1.5]], 'dombyra', 0.24);
    case 'sherter':
      return seq([[57, 1], [55, 1], [57, 0.5], [60, 0.5], [57, 1], [55, 1], [52, 2]], 'sherter', 0.26);
    case 'jetigen':
      return seq([[D, 0.5], [D + 3, 0.5], [D + 5, 0.5], [D + 7, 0.5], [D + 10, 0.5], [D + 12, 0.5], [D + 10, 0.5], [D + 7, 1.5]], 'jetigen', 0.3);
    case 'qobyz':
      return seq([[57, 2], [55, 1], [53, 1], [50, 3]], 'qobyz', 0.42);
    case 'qylqobyz':
      return seq([[50, 1.5], [53, 1], [55, 1.5], [53, 1], [50, 3]], 'qylqobyz', 0.4);
    case 'narqobyz':
      return seq([[57, 2], [60, 2], [57, 3]], 'narqobyz', 0.45);
    case 'sybyzgy':
      return seq([[D + 7, 1.5], [D + 10, 1], [D + 12, 2], [D + 10, 1], [D + 7, 2.5]], 'sybyzgy', 0.36);
    case 'sazsyrnai':
      return seq([[D + 12, 1], [D + 10, 1], [D + 7, 1.5], [D + 5, 0.5], [D + 7, 2.5]], 'sazsyrnai', 0.36);
    case 'dauylpaz':
      return seq([[1, 1, 1], [1, 0.5, 0.6], [1, 0.5, 0.6], [1, 1, 1], [1, 1, 0.8], [1, 0.5, 1], [1, 0.5, 0.6], [1, 1, 1]], 'dauylpaz', 0.25);
    case 'dangyra':
      return seq([[1, 1.5, 1], [1, 1.5, 0.8], [1, 1, 1], [1, 1, 0.7], [1, 1, 1]], 'dangyra', 0.32);
    case 'asatayaq':
      return seq([[1, 1, 1], [1, 0.5, 0.6], [1, 0.5, 0.8], [1, 1, 1], [1, 0.5, 0.5], [1, 0.5, 0.8], [1, 1, 1]], 'asatayaq', 0.28);
    case 'shanqobyz': {
      jawHarp(midi(45), t0, 2.4, 1, 0, [5, 7, 9, 10, 9, 7, 8, 10, 12, 10, 8, 6]);
      return 2.8;
    }
  }
}
