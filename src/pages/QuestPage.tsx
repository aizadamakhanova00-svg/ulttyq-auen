import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Award, Check, Clock, Download, Ear, Info, Lock, RotateCcw, ShieldCheck, Star, X } from 'lucide-react';
import { useProgress, questDone, QUEST_STAGES, type QuestResult } from '../store/progress';
import { Guide } from '../components/Guide';
import { Confetti } from '../components/Learning';
import { RamHorn } from '../components/Ornament';
import { instrumentById, GUESSABLE } from '../data/instruments';
import { kuis } from '../data/kui';
import { traditions } from '../data/traditions';
import { playDemo, type VoiceId } from '../audio/instruments';
import { QUEST_STAGES as STAGES, questGuide } from '../data/guides';
import { chime } from '../audio/engine';

// ---------------- Кезеңдер мен сұрақтар ----------------

interface QItem {
  q: string;
  options: string[];
  answer: number;
  explain: string;
  /** Тыңдалым сұрағы: ойнатылатын аспап */
  sound?: VoiceId;
}



function shuffle<T>(a: T[]) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

function withOptions(correct: string, pool: string[], n: number) {
  const opts = shuffle([correct, ...shuffle(pool.filter((x) => x !== correct)).slice(0, n - 1)]);
  return { options: opts, answer: opts.indexOf(correct) };
}

function buildQuestions(stage: number, nOpt: number): QItem[] {
  if (stage === 0) {
    return shuffle(GUESSABLE).slice(0, 5).map((id) => {
      const inst = instrumentById(id)!;
      const o = withOptions(inst.name, GUESSABLE.map((x) => instrumentById(x)!.name), nOpt);
      return { q: 'Бұл қай аспаптың үні?', ...o, sound: id, explain: `Бұл — ${inst.name} (${inst.group.toLowerCase()}). ${inst.how}` };
    });
  }
  if (stage === 1) {
    const pool = kuis.flatMap((k) => k.quiz);
    return shuffle(pool).slice(0, 6).map((m) => {
      const correct = m.options[m.answer];
      const opts = shuffle([correct, ...shuffle(m.options.filter((x) => x !== correct)).slice(0, nOpt - 1)]);
      return { q: m.q, options: opts, answer: opts.indexOf(correct), explain: m.explain };
    });
  }
  if (stage === 3) {
    return shuffle(traditions).slice(0, 5).map((t) => {
      const o = withOptions(t.name, traditions.map((x) => x.name), nOpt);
      return { q: `«${t.hint}» — бұл қай дәстүрде айтылатын ән?`, ...o, explain: `${t.name}: ${t.music}` };
    });
  }
  return [];
}

/** 3-кезең: әр күйшіден бір күй */
function buildPairs() {
  const byAuthor = new Map<string, (typeof kuis)[number]>();
  shuffle(kuis).forEach((k) => {
    if (!byAuthor.has(k.author)) byAuthor.set(k.author, k);
  });
  return shuffle([...byAuthor.values()]).slice(0, 5);
}

function starsFor(score: number, total: number, inTime: boolean) {
  const r = total ? score / total : 0;
  const s = r >= 0.8 ? 3 : r >= 0.6 ? 2 : r >= 0.4 ? 1 : 0;
  return s === 3 && !inTime ? 2 : s;
}

function useTimer(limit: number, running: boolean, onEnd: () => void) {
  const [left, setLeft] = useState(limit);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    if (!running || !limit) return;
    const id = window.setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          window.clearInterval(id);
          window.setTimeout(() => end.current(), 0);
          return 0;
        }
        return l - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, limit]);
  return left;
}

function TimerBadge({ left, limit }: { left: number; limit: number }) {
  const low = left <= 20;
  return (
    <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${low ? 'bg-red-500/20 text-red-200' : 'bg-white/5 text-cream-100/80'}`}>
      <Clock size={15} /> {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      <span className="sr-only"> / {limit} секунд</span>
    </span>
  );
}

// ---------------- Сұрақты кезең (1, 2, 4) ----------------

function QuizStage({ stage, onFinish }: { stage: number; onFinish: (r: QuestResult) => void }) {
  const { progress } = useProgress();
  const nOpt = progress.level === 'junior' ? 3 : 4;
  const limit = STAGES[stage].limit + (progress.level === 'junior' ? 60 : 0);
  const qs = useMemo(() => buildQuestions(stage, nOpt), [stage, nOpt]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [heard, setHeard] = useState(false);
  const start = useRef(Date.now());
  const done = useRef(false);
  const finish = (sc: number, inTime: boolean) => {
    if (done.current) return;
    done.current = true;
    const seconds = Math.round((Date.now() - start.current) / 1000);
    onFinish({ score: sc, total: qs.length, stars: starsFor(sc, qs.length, inTime), seconds });
  };
  const left = useTimer(limit, true, () => finish(score, false));
  const q = qs[i];

  const pick = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    const ok = k === q.answer;
    chime(ok);
    if (ok) setScore((s) => s + 1);
  };
  const next = () => {
    if (i < qs.length - 1) {
      setI(i + 1);
      setPicked(null);
      setHeard(false);
    } else finish(score, left > 0);
  };

  return (
    <section className="glass mx-auto max-w-2xl rounded-3xl p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-cream-100/70">
        <span>Сұрақ {i + 1}/{qs.length} · Дұрыс: <b className="text-gold-300">{score}</b></span>
        <TimerBadge left={left} limit={limit} />
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full transition-all" style={{ width: `${((i + (picked !== null ? 1 : 0)) / qs.length) * 100}%`, background: STAGES[stage].color }} />
      </div>
      <p className="mt-5 text-lg font-semibold text-cream-50">{q.q}</p>
      {q.sound && (
        <div className="mt-4 flex items-center gap-3">
          <button type="button" aria-label="Дыбысты тыңдау" onClick={() => { playDemo(q.sound!); setHeard(true); }} className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-gold-300 to-gold-600 text-night-950 shadow-glow transition hover:scale-105">
            <Ear size={28} />
          </button>
          <p className="text-xs text-cream-100/55">{heard ? 'Қайта тыңдауға болады.' : 'Алдымен тыңда.'} Синтезделген жуық үн — нақты аспаптың жазбасы емес.</p>
        </div>
      )}
      <div className="mt-4 grid gap-2 sm:grid-cols-2" role="radiogroup">
        {q.options.map((o, k) => {
          const st = picked === null ? 'idle' : k === q.answer ? 'right' : k === picked ? 'wrong' : 'dim';
          return (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={picked === k}
              disabled={picked !== null || (!!q.sound && !heard)}
              onClick={() => pick(k)}
              className={`flex items-center gap-2 rounded-2xl border p-3.5 text-left text-sm transition ${
                st === 'idle' ? 'border-cream-100/15 hover:border-gold-400/60 disabled:opacity-50' : st === 'right' ? 'border-emerald-400/70 bg-emerald-400/15' : st === 'wrong' ? 'border-red-400/70 bg-red-400/15' : 'border-cream-100/10 opacity-40'
              }`}
            >
              {st === 'right' && <Check size={16} className="text-emerald-300" />}
              {st === 'wrong' && <X size={16} className="text-red-300" />}
              {o}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
          <p className={`rounded-2xl border p-3 text-sm ${picked === q.answer ? 'border-emerald-400/30 bg-emerald-400/5 text-emerald-100' : 'border-sky-300/30 bg-sky-300/5 text-cream-50/90'}`}>
            <b>{picked === q.answer ? 'Дұрыс! ' : 'Әуенші түсіндіреді: '}</b>
            {q.explain}
          </p>
          <div className="mt-3 flex justify-end">
            <button type="button" className="btn-gold !py-2" onClick={next}>{i < qs.length - 1 ? 'Келесі сұрақ' : 'Кезеңді аяқтау'} <ArrowRight size={16} /></button>
          </div>
        </motion.div>
      )}
    </section>
  );
}

// ---------------- 3-кезең: күйші мен күй ----------------

function PairsStage({ onFinish }: { onFinish: (r: QuestResult) => void }) {
  const { progress } = useProgress();
  const limit = STAGES[2].limit + (progress.level === 'junior' ? 60 : 0);
  const set = useMemo(buildPairs, []);
  const right = useMemo(() => shuffle(set), [set]);
  const [left, setLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [missed, setMissed] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const start = useRef(Date.now());
  const done = useRef(false);
  const finish = (m: string[], miss: string[], inTime: boolean) => {
    if (done.current) return;
    done.current = true;
    const sc = m.filter((x) => !miss.includes(x)).length;
    onFinish({ score: sc, total: set.length, stars: starsFor(sc, set.length, inTime), seconds: Math.round((Date.now() - start.current) / 1000) });
  };
  const tleft = useTimer(limit, true, () => finish(matched, missed, false));

  const pickRight = (id: string) => {
    if (!left || matched.includes(id)) return;
    const k = set.find((x) => x.id === left)!;
    if (id === left) {
      const m = [...matched, id];
      setMatched(m);
      setLeft(null);
      chime(true);
      setMsg({ ok: true, text: `Дұрыс! «${k.name}» — ${k.author} (${k.authorYears}) күйі.` });
      if (m.length === set.length) window.setTimeout(() => finish(m, missed, true), 900);
    } else {
      chime(false);
      if (!missed.includes(left)) setMissed([...missed, left]);
      const wrong = set.find((x) => x.id === id)!;
      setMsg({ ok: false, text: `«${wrong.name}» күйін ${wrong.author} шығарған. ${k.author} күйін басқа жерден ізде.` });
    }
  };

  return (
    <section className="glass mx-auto max-w-3xl rounded-3xl p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-cream-100/70">
        <span>Жұп: <b className="text-gold-300">{matched.length}</b>/{set.length} · Бірінші әрекеттен: <b className="text-gold-300">{matched.filter((x) => !missed.includes(x)).length}</b></span>
        <TimerBadge left={tleft} limit={limit} />
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="grid content-start gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-cream-100/50">Күйші</p>
          {set.map((k) => {
            const m = matched.includes(k.id);
            return (
              <button key={k.id} type="button" data-left={k.id} disabled={m} aria-pressed={left === k.id} onClick={() => setLeft(k.id)} className={`rounded-2xl border px-4 py-3 text-left transition ${m ? 'border-emerald-400/50 bg-emerald-400/10' : left === k.id ? 'border-gold-400 bg-gold-400/15' : 'border-white/10 hover:border-white/30'}`}>
                <span className="block font-semibold text-cream-50">{k.author}</span>
                <span className="text-xs text-cream-100/55">{k.authorYears}</span>
              </button>
            );
          })}
        </div>
        <div className="grid content-start gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-cream-100/50">Күй</p>
          {right.map((k) => {
            const m = matched.includes(k.id);
            return (
              <button key={k.id} type="button" data-match={k.id} disabled={m} onClick={() => pickRight(k.id)} className={`rounded-2xl border px-4 py-3 text-left font-display text-lg transition ${m ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-100' : left ? 'border-white/15 text-cream-50 hover:border-gold-400/70' : 'border-white/10 text-cream-50/70'}`}>
                «{k.name}»
              </button>
            );
          })}
        </div>
      </div>
      {msg && <p className={`mt-4 rounded-2xl border p-3 text-sm ${msg.ok ? 'border-emerald-400/30 bg-emerald-400/5 text-emerald-100' : 'border-sky-300/30 bg-sky-300/5 text-cream-50/90'}`}>{msg.text}</p>}
      {!left && matched.length < set.length && <p className="mt-3 text-xs text-cream-100/50">Алдымен сол жақтан күйшіні таңда.</p>}
    </section>
  );
}

// ---------------- 5-кезең: мұра елшісі ----------------

const PLEDGES = [
  'Отбасымдағы үлкендерден бір күй не ән үйренемін',
  'Домбыра немесе басқа ұлттық аспапта ойнауды үйренемін',
  'Сыныптастарыма бір күйдің тарихын айтып беремін',
  'Отбасымыздың дәстүрін жазып, сақтап қоямын',
  'Ұлттық аспаптар музейіне немесе концертке барамын',
  'Інілерім мен сіңлілеріме бесік жырын, халық әнін үйретемін',
  'Ұлттық музыка туралы шағын жоба немесе бейне жасаймын',
];

function EnvoyStage({ onFinish }: { onFinish: (r: QuestResult) => void }) {
  const { progress, saveStudio } = useProgress();
  const min = progress.level === 'junior' ? 40 : progress.level === 'senior' ? 160 : 80;
  const prev = progress.studio['quest-elshi'];
  const [picked, setPicked] = useState<string[]>(Array.isArray(prev?.pledges) ? (prev!.pledges as string[]) : []);
  const [text, setText] = useState(typeof prev?.text === 'string' ? (prev.text as string) : '');
  const start = useRef(Date.now());
  const ok = picked.length >= 3 && text.trim().length >= min;
  return (
    <section className="glass mx-auto max-w-3xl rounded-3xl p-5 sm:p-7">
      <h3 className="font-display text-2xl text-cream-50">Мен мұраны қалай сақтаймын?</h3>
      <p className="mt-1 text-sm text-cream-100/70">Кемінде 3 уәде таңда және өз үндеуіңді жаз ({progress.level === 'senior' ? '«Ұлттық мұра елшісі» ретінде құрдастарыңа арнап' : 'өз сөзіңмен'}).</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {PLEDGES.map((p) => {
          const on = picked.includes(p);
          return (
            <button key={p} type="button" aria-pressed={on} onClick={() => setPicked(on ? picked.filter((x) => x !== p) : [...picked, p])} className={`flex items-start gap-2 rounded-2xl border p-3 text-left text-sm transition ${on ? 'border-[#a58cff] bg-[#a58cff]/15 text-cream-50' : 'border-white/10 text-cream-50/85 hover:border-white/30'}`}>
              <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border ${on ? 'border-transparent bg-[#a58cff]' : 'border-white/30'}`}>{on && <Check size={12} className="text-night-950" />}</span>
              {p}
            </button>
          );
        })}
      </div>
      <label className="mt-4 block">
        <span className="text-sm font-semibold text-cream-100/80">Менің үндеуім</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} className="input-glass mt-1.5 w-full" placeholder="Құрдастарым! Күй мен ән — біздің мұрамыз…" />
        <span className={`mt-1 block text-xs ${text.trim().length >= min ? 'text-emerald-300' : 'text-cream-100/50'}`}>{text.trim().length}/{min} таңба</span>
      </label>
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          className="btn-gold"
          disabled={!ok}
          onClick={() => {
            saveStudio('quest-elshi', { pledges: picked, text });
            onFinish({ score: 1, total: 1, stars: 3, seconds: Math.round((Date.now() - start.current) / 1000) });
          }}
        >
          <ShieldCheck size={18} /> Елші болуға ант етемін
        </button>
      </div>
    </section>
  );
}

// ---------------- Сертификат ----------------

function drawCertificate(name: string, stars: number, total: number) {
  const W = 1600;
  const H = 1130;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0a1430');
  bg.addColorStop(0.55, '#14245a');
  bg.addColorStop(1, '#0a1430');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  // Жиек
  g.strokeStyle = '#e8c264';
  g.lineWidth = 6;
  g.strokeRect(40, 40, W - 80, H - 80);
  g.lineWidth = 2;
  g.strokeRect(62, 62, W - 124, H - 124);
  // Бұрыштағы қошқар мүйіз
  const horn = (x: number, y: number, s: number, rot: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.scale(s, s);
    g.beginPath();
    g.moveTo(0, 18);
    g.lineTo(0, -2);
    g.bezierCurveTo(2, -15, 18, -18, 20, -7);
    g.bezierCurveTo(21, 2, 11, 4, 10, -3);
    g.moveTo(0, -2);
    g.bezierCurveTo(-2, -15, -18, -18, -20, -7);
    g.bezierCurveTo(-21, 2, -11, 4, -10, -3);
    g.strokeStyle = '#e8c264';
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.stroke();
    g.restore();
  };
  horn(120, 125, 2.2, Math.PI * 0.75);
  horn(W - 120, 125, 2.2, -Math.PI * 0.75);
  horn(120, H - 125, 2.2, Math.PI * 0.25);
  horn(W - 120, H - 125, 2.2, -Math.PI * 0.25);
  horn(W / 2, 180, 3.4, 0);
  g.textAlign = 'center';
  g.fillStyle = '#f3d98b';
  g.font = '600 30px Montserrat, "Segoe UI", sans-serif';
  g.fillText('С Е Р Т И Ф И К А Т', W / 2, 290);
  g.fillStyle = '#fbf6ea';
  g.font = '700 84px "Playfair Display", Georgia, serif';
  g.fillText('Ұлттық мұра сақшысы', W / 2, 400);
  g.fillStyle = 'rgba(244,234,210,.8)';
  g.font = '400 30px Montserrat, "Segoe UI", sans-serif';
  g.fillText('Осы сертификат', W / 2, 490);
  g.fillStyle = '#e8c264';
  g.font = 'italic 700 76px "Playfair Display", Georgia, serif';
  g.fillText(name, W / 2, 590);
  g.strokeStyle = 'rgba(232,194,100,.6)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(W / 2 - 380, 620);
  g.lineTo(W / 2 + 380, 620);
  g.stroke();
  g.fillStyle = 'rgba(244,234,210,.88)';
  g.font = '400 30px Montserrat, "Segoe UI", sans-serif';
  g.fillText('«Ұлттық мұра сақшысы» квестінің бес кезеңінен сәтті өтіп,', W / 2, 690);
  g.fillText('ұлттық музыкалық мұраны сақтауға ант бергені үшін берілді.', W / 2, 735);
  // Жұлдыздар
  const sy = 820;
  g.font = '400 54px "Segoe UI Symbol", sans-serif';
  g.fillStyle = '#e8c264';
  g.fillText('★'.repeat(Math.min(15, stars)) + '☆'.repeat(Math.max(0, total - stars)), W / 2, sy);
  g.font = '600 26px Montserrat, "Segoe UI", sans-serif';
  g.fillStyle = 'rgba(244,234,210,.75)';
  g.fillText(`${stars}/${total} жұлдыз`, W / 2, sy + 46);
  g.font = '400 24px Montserrat, "Segoe UI", sans-serif';
  g.fillStyle = 'rgba(244,234,210,.6)';
  const d = new Date();
  g.fillText(`${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`, W / 2, 970);
  g.fillText('«Ұлттық әуен: құндылықтар үні» оқу платформасының виртуалды сертификаты', W / 2, 1010);
  return c;
}

function Certificate({ onBack }: { onBack: () => void }) {
  const { progress, setQuestName } = useProgress();
  const [name, setName] = useState(progress.questName);
  const total = QUEST_STAGES * 3;
  const stars = Array.from({ length: QUEST_STAGES }, (_, i) => progress.quest[i]?.stars ?? 0).reduce((a, b) => a + b, 0);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!name.trim()) {
      setUrl(null);
      return;
    }
    const t = window.setTimeout(() => {
      // Шрифттер жүктелген соң сызу
      void (document.fonts?.ready ?? Promise.resolve()).then(() => setUrl(drawCertificate(name.trim(), stars, total).toDataURL('image/png')));
    }, 250);
    return () => window.clearTimeout(t);
  }, [name, stars, total]);
  return (
    <section className="glass mx-auto max-w-4xl rounded-3xl p-5 sm:p-7">
      <Confetti count={40} />
      <button type="button" onClick={onBack} className="text-sm text-cream-100/70 hover:text-gold-300"><ArrowLeft size={14} className="mr-1 inline" />Кезеңдерге оралу</button>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="block flex-1">
          <span className="text-sm font-semibold text-cream-100/80">Сертификатқа жазылатын аты-жөнің</span>
          <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} onBlur={() => setQuestName(name.trim())} className="input-glass mt-1.5 w-full" placeholder="Аты-жөні" />
        </label>
        {url ? (
          <a href={url} download="ulttyq-mura-saqshysy.png" onClick={() => setQuestName(name.trim())} className="btn-gold"><Download size={17} /> PNG жүктеу</a>
        ) : (
          <button type="button" className="btn-gold" disabled><Download size={17} /> PNG жүктеу</button>
        )}
      </div>
      <div className="mt-5 overflow-hidden rounded-2xl border border-gold-400/30 bg-night-950">
        {url ? <img src={url} alt={`«Ұлттық мұра сақшысы» сертификаты: ${name}`} className="w-full" /> : <p className="grid aspect-[1600/1130] place-items-center text-sm text-cream-100/55">Сертификатты көру үшін атыңды жаз.</p>}
      </div>
      <p className="mt-3 text-xs text-cream-100/50">Бұл — оқу платформасының ішіндегі виртуалды марапат, ресми құжат емес. Сурет тек осы құрылғыда жасалады, ешқайда жіберілмейді.</p>
    </section>
  );
}

// ---------------- Бет ----------------

export default function QuestPage() {
  const { progress, visitWorld, finishQuestStage } = useProgress();
  const [active, setActive] = useState<number | null>(null);
  const [result, setResult] = useState<{ stage: number; r: QuestResult } | null>(null);
  const [cert, setCert] = useState(false);
  const [run, setRun] = useState(0);
  const doneCount = questDone(progress);
  const unlocked = (i: number) => i === 0 || (progress.quest[i - 1]?.stars ?? 0) > 0;

  useEffect(() => {
    visitWorld('quest');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [active, result, cert]);

  const finish = (stage: number, r: QuestResult) => {
    finishQuestStage(stage, r);
    setResult({ stage, r });
    setActive(null);
  };

  const guide = questGuide(active);

  return (
    <div className="page">
      <Link to="/world/quest" className="inline-flex items-center gap-1 text-sm text-cream-100/70 hover:text-gold-300">
        <ArrowLeft size={15} /> «Ұлттық мұра сақшысы» әлеміне оралу
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker" style={{ color: '#c5b4ff' }}>7-әлем · мұра квесті</p>
          <h1 className="font-display text-4xl text-cream-50 sm:text-5xl">Ұлттық мұра сақшысы</h1>
        </div>
      </div>
      <div className="mt-6 max-w-2xl">
        <Guide key={active ?? 'map'} lines={guide} />
      </div>

      <div className="mt-6">
        <AnimatePresence mode="wait">
          {cert ? (
            <motion.div key="cert" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Certificate onBack={() => setCert(false)} />
            </motion.div>
          ) : active !== null ? (
            <motion.div key={`s${active}-${run}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-2xl" style={{ color: STAGES[active].color }}>{active + 1}. {STAGES[active].name}</h2>
                <button type="button" className="btn-ghost !py-1.5 text-sm" onClick={() => setActive(null)}><X size={15} /> Шығу</button>
              </div>
              {active === 2 ? <PairsStage onFinish={(r) => finish(2, r)} /> : active === 4 ? <EnvoyStage onFinish={(r) => finish(4, r)} /> : <QuizStage stage={active} onFinish={(r) => finish(active, r)} />}
            </motion.div>
          ) : result ? (
            <motion.section key="res" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="glass mx-auto max-w-xl rounded-3xl p-6 text-center sm:p-8">
              {result.r.stars >= 2 && <Confetti count={36} />}
              <p className="kicker">{result.stage + 1}-кезең аяқталды</p>
              <h2 className="mt-1 font-display text-3xl text-cream-50">«{STAGES[result.stage].name}»</h2>
              <div className="mt-4 flex justify-center gap-1">{[0, 1, 2].map((k) => <Star key={k} size={36} className={k < result.r.stars ? 'fill-gold-400 text-gold-400' : 'text-cream-100/25'} />)}</div>
              <p className="mt-3 text-cream-100/85">
                {result.stage === 4 ? 'Сен енді — ұлттық мұра елшісісің!' : `Дұрыс: ${result.r.score}/${result.r.total} · Уақыт: ${result.r.seconds} с`}
              </p>
              <p className="mt-1 text-sm text-cream-100/60">
                {result.r.stars === 0 ? 'Бұл жолы жұлдыз жоқ — қатемен танысып, қайта көр. Келесі кезең кемінде 1 жұлдызбен ашылады.' : result.r.stars === 3 ? 'Тамаша нәтиже!' : '3 жұлдыз үшін: 80%-дан көп дұрыс жауап және уақытқа үлгеру.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button type="button" className="btn-ghost !py-2" onClick={() => { setRun((r) => r + 1); setActive(result.stage); setResult(null); }}><RotateCcw size={16} /> Қайта өту</button>
                {doneCount >= QUEST_STAGES ? (
                  <button type="button" className="btn-gold !py-2" onClick={() => { setResult(null); setCert(true); }}><Award size={16} /> Сертификат алу</button>
                ) : result.stage < 4 && result.r.stars > 0 ? (
                  <button type="button" className="btn-gold !py-2" onClick={() => { setActive(result.stage + 1); setResult(null); }}>Келесі кезең <ArrowRight size={16} /></button>
                ) : (
                  <button type="button" className="btn-gold !py-2" onClick={() => setResult(null)}>Квест картасы</button>
                )}
              </div>
            </motion.section>
          ) : (
            <motion.div key="map" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-6">
              <ol className="relative grid gap-4 md:grid-cols-5">
                {STAGES.map((s, i) => {
                  const r = progress.quest[i];
                  const open = unlocked(i);
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        disabled={!open}
                        onClick={() => { setRun((x) => x + 1); setActive(i); }}
                        className={`glass group relative flex h-full w-full flex-col rounded-3xl p-5 text-left transition ${open ? 'hover:-translate-y-1' : 'opacity-50'}`}
                        style={open ? { boxShadow: `inset 0 0 0 1px ${s.color}55` } : undefined}
                      >
                        <span className="grid h-11 w-11 place-items-center rounded-full font-display text-xl font-bold text-night-950" style={{ background: open ? s.color : 'rgba(255,255,255,.15)' }}>
                          {open ? i + 1 : <Lock size={18} className="text-cream-100/60" />}
                        </span>
                        <span className="mt-3 font-display text-xl text-cream-50">{s.name}</span>
                        <span className="mt-1 flex-1 text-xs text-cream-100/65">{s.text}</span>
                        <span className="mt-3 flex gap-0.5">{[0, 1, 2].map((k) => <Star key={k} size={16} className={r && k < r.stars ? 'fill-gold-400 text-gold-400' : 'text-cream-100/25'} />)}</span>
                        {s.limit > 0 && <span className="mt-1 text-[11px] text-cream-100/45">Уақыт: {Math.round((s.limit + (progress.level === 'junior' ? 60 : 0)) / 60 * 10) / 10} мин</span>}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <section className="glass flex flex-wrap items-center gap-4 rounded-3xl p-5">
                <RamHorn className="h-10 w-12 text-gold-400" strokeWidth={8} />
                <div className="flex-1">
                  <p className="font-display text-xl text-cream-50">Сертификат</p>
                  <p className="text-sm text-cream-100/70">Өтілген кезең: <b className="text-gold-300">{doneCount}</b>/{QUEST_STAGES}. {doneCount < QUEST_STAGES ? 'Бес кезеңнің бәрінен өткенде ашылады.' : 'Дайын! Атыңды жазып, жүктеп ал.'}</p>
                </div>
                <button type="button" className="btn-gold" disabled={doneCount < QUEST_STAGES} onClick={() => setCert(true)}><Award size={17} /> Сертификат</button>
              </section>
              <p className="flex items-start gap-2 text-sm text-cream-100/60"><Info size={16} className="mt-0.5 shrink-0 text-sky-300" /> Сұрақтар платформаның басқа әлемдеріндегі мазмұннан алынады — квест алдында аспаптар музейін, күй әлемін және дәстүр ауылын аралап шыққан жөн. Кіші сыныптарға нұсқа саны аз, уақыты ұзағырақ.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

