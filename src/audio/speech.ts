// Гидтің қазақша дауысы.
// Әр сөйлемнің жазбасы алдын ала жасалған (scripts/make_tts.py, дауыс: kk-KZ-AigulNeural)
// және src/assets/tts/<хэш>.mp3 файлында тұр. Жазбасы жоқ сөйлем үшін құрылғыда қазақ дауысы
// болса (мысалы, Microsoft Edge), браузердің speechSynthesis қызметі қолданылады.

import { useSyncExternalStore } from 'react';

const files = import.meta.glob('../assets/tts/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const byHash = new Map(Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]));

const enc = new TextEncoder();
/** FNV-1a (32 бит) — scripts/make_tts.py-дағы хэшпен бірдей */
export function textHash(text: string) {
  let h = 0x811c9dc5;
  for (const b of enc.encode(text)) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

function kazakhVoice() {
  if (typeof speechSynthesis === 'undefined') return null;
  return speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('kk')) ?? null;
}

export function canSpeak(text: string) {
  return byHash.has(textHash(text)) || !!kazakhVoice();
}

// ---- Қосу/өшіру күйі (құрылғыда сақталады, әдепкіде қосулы) ----

const KEY = 'ulttyq-auen:voice';
let enabled = (() => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
})();
const subs = new Set<() => void>();

export function setVoiceEnabled(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* жеке режим */
  }
  if (!on) stopSpeech();
  subs.forEach((f) => f());
}

export function useVoiceEnabled() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => enabled,
  );
}

// ---- Ойнату ----

let current: HTMLAudioElement | null = null;
let token = 0;

export function stopSpeech() {
  token++;
  if (current) {
    current.pause();
    current = null;
  }
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

/** Сөйлемді оқу. Дауыс өшірулі болса ештеңе істемейді. */
export function speak(text: string, delayMs = 0) {
  if (!enabled || !text) return;
  stopSpeech();
  const my = token;
  const run = () => {
    if (my !== token) return;
    const url = byHash.get(textHash(text));
    if (url) {
      const a = new Audio(url);
      a.volume = 1;
      current = a;
      a.play().catch(() => {
        /* браузер дыбысты әлі рұқсат етпеген — пайдаланушы басқанда қайта ойнайды */
      });
      return;
    }
    const v = kazakhVoice();
    if (v) {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = v;
      u.lang = v.lang;
      u.rate = 0.95;
      speechSynthesis.speak(u);
    }
  };
  if (delayMs) window.setTimeout(run, delayMs);
  else run();
}
