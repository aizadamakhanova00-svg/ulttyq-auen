// Виртуалды қобызға арналған «тірі» ысқыш дыбысы: ысқыш қозғалғанша дыбыс созылады.
// Бұл — синтезделген жуық үн, нақты қылқобыздың жазбасы емес.

import { getAudio } from './engine';

export interface BowVoice {
  setFreq: (f: number) => void;
  setLevel: (l: number) => void;
  stop: () => void;
}

export function createBowVoice(): BowVoice | null {
  const a = getAudio();
  if (!a) return null;
  const { ctx } = a;
  const now = ctx.currentTime;

  const level = ctx.createGain();
  level.gain.value = 0;
  level.connect(a.master);
  const send = ctx.createGain();
  send.gain.value = 0.45;
  level.connect(send).connect(a.reverb);

  // Қылқобыздың «ызың» тембрі: екі арамен толқын, формант сүзгілері, жеңіл бұрмалау
  const o1 = ctx.createOscillator();
  o1.type = 'sawtooth';
  const o2 = ctx.createOscillator();
  o2.type = 'sawtooth';
  o2.detune.value = 7;
  const vib = ctx.createOscillator();
  vib.frequency.value = 5.2;
  const vibG = ctx.createGain();
  vibG.gain.value = 0;
  vib.connect(vibG);
  vibG.connect(o1.frequency);
  vibG.connect(o2.frequency);

  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const x = (i / 255) * 2 - 1;
    curve[i] = Math.tanh(x * 2.2);
  }
  shaper.curve = curve;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 140;
  const f1 = ctx.createBiquadFilter();
  f1.type = 'peaking';
  f1.frequency.value = 900;
  f1.Q.value = 2;
  f1.gain.value = 7;
  const f2 = ctx.createBiquadFilter();
  f2.type = 'peaking';
  f2.frequency.value = 2400;
  f2.Q.value = 3;
  f2.gain.value = 5;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 4200;

  // Ысқыштың қылының сыбдыры
  const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = ctx.createBufferSource();
  n.buffer = nb;
  n.loop = true;
  const nf = ctx.createBiquadFilter();
  nf.type = 'bandpass';
  nf.frequency.value = 2800;
  nf.Q.value = 1.2;
  const ng = ctx.createGain();
  ng.gain.value = 0.06;

  const mix = ctx.createGain();
  mix.gain.value = 0.5;
  o1.connect(mix);
  o2.connect(mix);
  mix.connect(shaper).connect(hp).connect(f1).connect(f2).connect(lp).connect(level);
  n.connect(nf).connect(ng).connect(level);

  [o1, o2, vib, n].forEach((x) => x.start(now));
  let freq = 220;

  return {
    setFreq(f) {
      freq = f;
      const t = ctx.currentTime;
      o1.frequency.setTargetAtTime(f, t, 0.025);
      o2.frequency.setTargetAtTime(f, t, 0.025);
      vibG.gain.setTargetAtTime(f * 0.007, t, 0.3);
    },
    setLevel(l) {
      const t = ctx.currentTime;
      level.gain.setTargetAtTime(Math.max(0, Math.min(1, l)) * 0.32, t, 0.06);
      // Ысқыш қатты басылғанда тембр ашығырақ
      lp.frequency.setTargetAtTime(2600 + l * 3000, t, 0.08);
      void freq;
    },
    stop() {
      const t = ctx.currentTime;
      level.gain.setTargetAtTime(0, t, 0.08);
      [o1, o2, vib, n].forEach((x) => x.stop(t + 0.6));
    },
  };
}
