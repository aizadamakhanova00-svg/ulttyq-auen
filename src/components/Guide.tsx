import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, MessageCircle, Volume2, VolumeX, X } from 'lucide-react';
import { speak, stopSpeech, setVoiceEnabled, useVoiceEnabled } from '../audio/speech';

// «Әуенші» — сценарийге негізделген интерактивті гид.
// Бұл нұсқада нақты AI API қосылмаған: барлық жауаптар алдын ала дайындалған.
// Кейін `GuideProvider` интерфейсі арқылы API-ге негізделген көмекшіге ауыстыруға болады.


/** Гид қыздың портреті: үкілі тақия, бұрым, камзол */
export function GuideAvatar({ speaking = false, size = 56 }: { speaking?: boolean; size?: number }) {
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-hidden="true">
      <span className={`absolute inset-0 rounded-full bg-gradient-to-br from-sky-300/40 to-gold-400/50 blur-md ${speaking ? 'animate-pulse' : ''}`} />
      <svg viewBox="0 0 64 64" className="relative h-full w-full">
        <defs>
          <clipPath id="ga-clip"><circle cx="32" cy="32" r="31" /></clipPath>
        </defs>
        <circle cx="32" cy="32" r="31" fill="#0d1838" stroke="#e8c264" strokeWidth="1.6" />
        <g clipPath="url(#ga-clip)">
          <path d="M8 66 C10 50 20 46 32 46 C44 46 54 50 56 66 Z" fill="#1d3270" />
          <path d="M27 46 L32 56 L37 46 Z" fill="#fbf6ea" />
          <path d="M24 47 L26 64 M40 47 L38 64" stroke="#e8c264" strokeWidth="1.4" />
          <path d="M19 30 C17 40 18 50 16 58" stroke="#24140c" strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M45 30 C47 40 46 50 48 58" stroke="#24140c" strokeWidth="5" strokeLinecap="round" fill="none" />
          <circle cx="16" cy="59" r="2.2" fill="#e8c264" />
          <circle cx="48" cy="59" r="2.2" fill="#e8c264" />
          <ellipse cx="32" cy="33" rx="12.5" ry="13.5" fill="#f0c8a0" />
          <path d="M19.5 31 C19 21 25 17 32 17 C39 17 45 21 44.5 31 C41 25 36 23.5 32 23.5 C28 23.5 23 25 19.5 31 Z" fill="#24140c" />
          <path d="M21 21 L22.5 13 L41.5 13 L43 21 Z" fill="#8a1730" />
          <rect x="20.5" y="19.5" width="23" height="2.6" rx="1.2" fill="#e8c264" />
          <g fill="#fbf6ea">
            <ellipse cx="32" cy="6" rx="2.6" ry="6.5" />
            <ellipse cx="27.5" cy="7.5" rx="2.2" ry="5.5" transform="rotate(-22 27.5 7.5)" />
            <ellipse cx="36.5" cy="7.5" rx="2.2" ry="5.5" transform="rotate(22 36.5 7.5)" />
          </g>
          <circle cx="27.3" cy="33" r="1.6" fill="#1a0f0a" />
          <circle cx="36.7" cy="33" r="1.6" fill="#1a0f0a" />
          <circle cx="24.5" cy="37.5" r="2" fill="#f08a8a" opacity=".5" />
          <circle cx="39.5" cy="37.5" r="2" fill="#f08a8a" opacity=".5" />
          <path d="M29 39.5 Q32 42 35 39.5" stroke="#b0404a" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </g>
      </svg>
      <span className="absolute -bottom-1 flex h-3 items-end gap-[2px]">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`w-[3px] rounded-sm bg-sky-300 ${speaking ? 'eq-bar' : 'h-[3px] opacity-60'}`} style={{ animationDelay: `${i * 0.12}s` }} />
        ))}
      </span>
    </div>
  );
}

export function Guide({
  lines,
  title = 'Әуенші',
  compact = false,
  defaultOpen = false,
}: {
  lines: string[];
  title?: string;
  compact?: boolean;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(0);
  const speakOn = useVoiceEnabled();
  const text = lines[i] ?? '';
  const typing = shown < text.length;

  useEffect(() => {
    setI(0);
  }, [lines]);

  useEffect(() => {
    setShown(0);
    const id = window.setInterval(() => {
      setShown((s) => {
        if (s >= text.length) {
          window.clearInterval(id);
          return s;
        }
        return s + 2;
      });
    }, 22);
    return () => window.clearInterval(id);
  }, [text]);

  // Сөйлемді қазақша дауыспен оқу (алдын ала жазылған жазба)
  useEffect(() => {
    if (!speakOn || !open) return;
    speak(text);
  }, [text, speakOn, open]);
  useEffect(() => () => stopSpeech(), []);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="glass flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm font-semibold text-gold-300 hover:shadow-glow" aria-label="Әуеншіні ашу">
        <GuideAvatar size={36} />
        <MessageCircle size={16} /> {title}
      </button>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass relative rounded-3xl p-4 ${compact ? 'max-w-md' : ''}`}
      role="dialog"
      aria-label={`${title} — гид`}
    >
      <div className="flex items-start gap-3">
        <GuideAvatar speaking={typing} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="font-display text-lg text-gold-300" title="Гидтің сөздері алдын ала дайындалған">{title}</p>
          </div>
          <div className="mt-1 min-h-[4.5rem] cursor-pointer text-[15px] leading-relaxed text-cream-50/95" onClick={() => setShown(text.length)}>
            <AnimatePresence mode="wait">
              <motion.p key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {text.slice(0, shown)}
                {typing && <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-gold-300" />}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
        <button type="button" onClick={() => {
            setOpen(false);
            stopSpeech();
          }} className="rounded-full p-1 text-cream-100/50 hover:text-cream-50" aria-label="Гидті жасыру">
          <X size={16} />
        </button>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <div className="flex gap-1" aria-hidden="true">
          {lines.map((_, k) => (
            <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-5 bg-gold-400' : 'w-1.5 bg-cream-100/25'}`} />
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setVoiceEnabled(!speakOn)}
            className="icon-btn"
            aria-pressed={speakOn}
            title={speakOn ? 'Дауысты өшіру' : 'Дауыспен оқу'}
            aria-label={speakOn ? 'Дауысты өшіру' : 'Дауыспен оқу'}
          >
            {speakOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button type="button" onClick={() => setI((k) => Math.max(0, k - 1))} disabled={i === 0} className="icon-btn" aria-label="Алдыңғы">
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => (typing ? setShown(text.length) : setI((k) => Math.min(lines.length - 1, k + 1)))}
            disabled={!typing && i === lines.length - 1}
            className="btn-gold !px-4 !py-1.5 text-sm"
          >
            {typing ? 'Өткізу' : i === lines.length - 1 ? 'Болды' : 'Әрі қарай'}
            {!typing && i < lines.length - 1 && <ChevronRight size={16} />}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
