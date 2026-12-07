import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Headphones, Trash2, Upload, X } from 'lucide-react';
import { getUserAudio, putUserAudio, deleteUserAudio, USER_AUDIO_MAX } from '../lib/userAudio';
import type { MCQ } from '../data/kui';
import { chime } from '../audio/engine';

/**
 * Аудио орны. Платформаға қосылған (құқығы анық) жазба болса — сол ойнайды.
 * Болмаса, мұғалім өзінде бар рұқсатты жазбаны осы құрылғыға қоса алады (IndexedDB, ешқайда жіберілмейді).
 */
export function AudioSlot({ id, src, title, kind = 'күйінің', credit }: { id: string; src?: string; title: string; kind?: string; credit?: string }) {
  const [own, setOwn] = useState<{ url: string; name: string } | null>(null);
  const [err, setErr] = useState('');
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (src) return;
    let url = '';
    let alive = true;
    setOwn(null);
    getUserAudio(id).then((v) => {
      if (!alive || !v) return;
      url = URL.createObjectURL(v.blob);
      setOwn({ url, name: v.name });
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, src]);

  const add = async (f: File | undefined) => {
    setErr('');
    if (!f) return;
    if (!f.type.startsWith('audio/') && !/.(mp3|m4a|ogg|oga|wav|aac|flac|opus|webm)$/i.test(f.name)) return setErr('Бұл аудио файл емес.');
    if (f.size > USER_AUDIO_MAX) return setErr('Файл тым үлкен (40 МБ-тан аспауы керек).');
    try {
      await putUserAudio(id, { blob: f, name: f.name, added: Date.now() });
      setOwn((o) => {
        if (o) URL.revokeObjectURL(o.url);
        return { url: URL.createObjectURL(f), name: f.name };
      });
    } catch {
      setErr('Файлды сақтау мүмкін болмады.');
    }
  };
  const remove = async () => {
    await deleteUserAudio(id).catch(() => {});
    setOwn((o) => {
      if (o) URL.revokeObjectURL(o.url);
      return null;
    });
  };

  if (src || own) {
    return (
      <div className="rounded-2xl border border-gold-400/30 bg-gold-400/5 p-3">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-gold-300">
          <Headphones size={16} /> «{title}» — тыңдау
        </p>
        <audio controls preload="metadata" src={src ?? own!.url} className="w-full">
          Браузеріңіз аудио ойнатуды қолдамайды.
        </audio>
        {src && credit && <p className="mt-2 text-xs text-cream-100/55">{credit}</p>}
        {!src && own && (
          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-cream-100/55">
            Өзің қосқан жазба: {own.name} (осы құрылғыда ғана)
            <button type="button" onClick={remove} className="inline-flex items-center gap-1 text-cream-100/70 underline hover:text-gold-300">
              <Trash2 size={12} /> өшіру
            </button>
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-dashed border-cream-100/20 p-3 text-sm">
      <p className="flex items-center gap-2 font-semibold text-cream-100/80">
        <Headphones size={16} className="text-cream-100/50" /> Жазба әлі қосылмаған
      </p>
      <p className="mt-1 text-cream-100/55">«{title}» {kind} ашық лицензиялы жазбасы табылмады. Өзіңде бар, пайдалануға рұқсаты бар жазбаны қос — ол осы құрылғыда сақталады.</p>
      <input ref={file} type="file" accept="audio/*" className="hidden" onChange={(e) => add(e.target.files?.[0])} />
      <button type="button" onClick={() => file.current?.click()} className="btn-ghost mt-2 !px-3 !py-1.5 text-sm">
        <Upload size={15} /> Жазба қосу
      </button>
      {err && <p className="mt-1 text-xs text-[#ff9a8a]">{err}</p>}
    </div>
  );
}

/** Бір сұрақты көп нұсқалы тапсырма: таңдаған соң түсіндірме көрсетіледі */
export function QuestionCard({
  item,
  onAnswer,
  number,
  accent = '#e8c264',
}: {
  item: MCQ;
  onAnswer?: (correct: boolean) => void;
  number?: number;
  accent?: string;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const done = picked !== null;
  const correct = picked === item.answer;

  const pick = (i: number) => {
    if (done) return;
    setPicked(i);
    const ok = i === item.answer;
    chime(ok);
    onAnswer?.(ok);
  };

  return (
    <div className="rounded-2xl border border-cream-100/10 bg-white/[0.02] p-4">
      <p className="font-semibold text-cream-50">
        {number !== undefined && <span style={{ color: accent }}>{number}. </span>}
        {item.q}
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2" role="radiogroup">
        {item.options.map((o, i) => {
          const isAns = i === item.answer;
          const isPick = i === picked;
          const state = !done ? 'idle' : isAns ? 'right' : isPick ? 'wrong' : 'dim';
          return (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={isPick}
              disabled={done}
              onClick={() => pick(i)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                state === 'idle'
                  ? 'border-cream-100/15 hover:border-gold-400/60 hover:bg-gold-400/5'
                  : state === 'right'
                    ? 'border-emerald-400/70 bg-emerald-400/15 text-emerald-100'
                    : state === 'wrong'
                      ? 'border-red-400/70 bg-red-400/15 text-red-100'
                      : 'border-cream-100/10 opacity-50'
              }`}
            >
              {state === 'right' && <Check size={16} className="shrink-0 text-emerald-300" />}
              {state === 'wrong' && <X size={16} className="shrink-0 text-red-300" />}
              {o}
            </button>
          );
        })}
      </div>
      {done && (
        <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className={`mt-3 text-sm ${correct ? 'text-emerald-200' : 'text-cream-100/85'}`}>
          <span className="font-semibold">{correct ? 'Дұрыс! ' : 'Қате. '}</span>
          {item.explain}
        </motion.p>
      )}
    </div>
  );
}

/** Жетістік сәтіндегі оюлы «конфетти» */
export function Confetti({ count = 46 }: { count?: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        dur: 2.2 + Math.random() * 1.6,
        size: 6 + Math.random() * 8,
        color: ['#e8c264', '#f3d98b', '#9fd8f0', '#e07a8b', '#7be0b6'][i % 5],
        rot: Math.random() * 360,
        diamond: i % 3 === 0,
      })),
    [count],
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          initial={{ y: -30, opacity: 1, rotate: b.rot }}
          animate={{ y: '105vh', opacity: [1, 1, 0], rotate: b.rot + 540 }}
          transition={{ duration: b.dur, delay: b.delay, ease: 'easeIn' }}
          className="absolute top-0"
          style={{
            left: `${b.left}%`,
            width: b.size,
            height: b.diamond ? b.size : b.size * 0.45,
            background: b.color,
            borderRadius: b.diamond ? 2 : 1,
            transform: b.diamond ? 'rotate(45deg)' : undefined,
          }}
        />
      ))}
    </div>
  );
}
