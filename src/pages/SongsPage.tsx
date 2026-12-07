import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpen, Check, Feather, Headphones, Heart, Info, Layers, RotateCcw, Save } from 'lucide-react';
import { songGenres, songs, songById, genreQuiz, LISTEN_CHOICES, LISTEN_LABELS, type ListenKey, type Song } from '../data/songs';
import { SONG_BADGE } from '../data/traditions';
import { useProgress, heartTotal, type ListenNote } from '../store/progress';
import { Guide } from '../components/Guide';
import { AudioSlot, Confetti, QuestionCard } from '../components/Learning';
import { SONGS_GUIDE as GUIDE } from '../data/guides';
import { chime } from '../audio/engine';

type Tab = 'genres' | 'cards' | 'heart' | 'listen';
const TABS: { id: Tab; label: string; icon: typeof Layers }[] = [
  { id: 'genres', label: 'Ән санаттары', icon: Layers },
  { id: 'cards', label: 'Ән карточкалары', icon: BookOpen },
  { id: 'heart', label: 'Әннің жүрегін тап!', icon: Heart },
  { id: 'listen', label: 'Тыңдау картасы', icon: Headphones },
];


// ---------------- Ән санаттары ----------------

function Wave({ color }: { color: string }) {
  return (
    <div className="flex h-12 items-end gap-1" aria-hidden="true">
      {Array.from({ length: 22 }).map((_, i) => (
        <span key={i} className="wave-bar w-1.5 rounded-full" style={{ background: color, animationDelay: `${(i * 0.13) % 1.1}s`, height: `${30 + ((i * 37) % 70)}%` }} />
      ))}
    </div>
  );
}

function GenresTab() {
  const [sel, setSel] = useState(songGenres[0].id);
  const g = songGenres.find((x) => x.id === sel)!;
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [round, setRound] = useState(0);
  const done = answered === genreQuiz.length;
  return (
    <div className="grid gap-8">
      <div className="grid gap-6 lg:grid-cols-[300px,1fr]">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none lg:flex-col lg:overflow-visible" role="tablist" aria-label="Ән санаттары">
          {songGenres.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={sel === x.id}
              onClick={() => setSel(x.id)}
              className={`flex shrink-0 items-center gap-3 rounded-2xl border px-4 py-3 text-left font-semibold transition ${sel === x.id ? 'border-transparent text-night-950' : 'border-white/10 text-cream-50/85 hover:border-white/25'}`}
              style={sel === x.id ? { background: x.color } : undefined}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: sel === x.id ? '#0a1430' : x.color }} />
              {x.name}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.section key={g.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass relative overflow-hidden rounded-3xl p-6">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full opacity-25 blur-3xl" style={{ background: g.color }} />
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-display text-3xl" style={{ color: g.color }}>{g.name}</h2>
              <Wave color={g.color} />
            </div>
            <p className="mt-3 text-cream-50/90">{g.what}</p>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              {[
                ['Қашан айтылады', g.when],
                ['Қалай орындалады', g.how],
                ['Тәрбиелік мәні', g.value],
                ['Мысал', g.example],
              ].map(([k, v]) => (
                <div key={k} className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <dt className="text-xs font-bold uppercase tracking-wider text-cream-100/50">{k}</dt>
                  <dd className="mt-1 text-sm text-cream-50/90">{v}</dd>
                </div>
              ))}
            </dl>
          </motion.section>
        </AnimatePresence>
      </div>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="kicker">Тапсырма</p>
            <h2 className="h2">«Жанрды тап!»</h2>
            <p className="mt-1 text-sm text-cream-100/70">Жағдаятты оқып, онда қай ән түрі айтылып жатқанын анықта.</p>
          </div>
          <p className="text-sm text-cream-100/70">Дұрыс: <b className="text-gold-300">{score}</b>/{genreQuiz.length}</p>
        </div>
        <div className="mt-4 grid gap-3">
          {genreQuiz.map((q, i) => (
            <QuestionCard
              key={`${round}-${i}`}
              item={q}
              number={i + 1}
              onAnswer={(ok) => {
                setAnswered((a) => a + 1);
                if (ok) setScore((s) => s + 1);
              }}
            />
          ))}
        </div>
        {done && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold-400/30 bg-gold-400/5 p-4">
            <p className="text-cream-50">{score === genreQuiz.length ? 'Керемет! Барлық жанрды дұрыс таныдың.' : `Нәтиже: ${score}/${genreQuiz.length}. Қате жауаптардың түсіндірмесін қайта оқып шық.`}</p>
            <button type="button" className="btn-ghost !py-2" onClick={() => { setRound((r) => r + 1); setScore(0); setAnswered(0); }}><RotateCcw size={16} /> Қайта бастау</button>
          </div>
        )}
      </section>
    </div>
  );
}

// ---------------- Ән карточкалары ----------------

function SongDetail({ s, onBack }: { s: Song; onBack: () => void }) {
  return (
    <motion.article initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid gap-6 lg:grid-cols-[1.4fr,1fr]">
      <section className="glass rounded-3xl p-6">
        <button type="button" onClick={onBack} className="text-sm text-cream-100/70 hover:text-gold-300"><ArrowLeft size={14} className="mr-1 inline" />Барлық әндер</button>
        <p className="kicker mt-4">{s.genre}</p>
        <h2 className="font-display text-4xl text-cream-50">«{s.title}»</h2>
        <p className="mt-1 text-gold-300">{s.author}</p>
        <h3 className="mt-5 font-semibold text-sky-300">Дерек</h3>
        <ul className="mt-2 grid gap-1.5">
          {s.facts.map((f) => <li key={f} className="flex gap-2 text-sm text-cream-50/90"><span className="text-gold-400">◆</span><span>{f}</span></li>)}
        </ul>
        {s.legend && (
          <div className="mt-4 rounded-2xl border border-[#a58cff]/35 bg-[#a58cff]/[0.07] p-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#c5b4ff]"><Feather size={15} /> Аңыз / ауызша дерек</p>
            <p className="mt-1 text-sm text-cream-50/85">{s.legend}</p>
          </div>
        )}
        <h3 className="mt-5 font-semibold text-sky-300">Ән не туралы? <span className="text-xs font-normal text-cream-100/50">(мазмұны өз сөзімізбен)</span></h3>
        <ul className="mt-2 grid gap-1.5">
          {s.content.map((f) => <li key={f} className="flex gap-2 text-sm text-cream-50/90"><span className="text-[#e07a8b]">♪</span><span>{f}</span></li>)}
        </ul>
      </section>
      <div className="grid content-start gap-4">
        <AudioSlot id={`song:${s.id}`} title={s.title} src={s.audio} credit={s.audioCredit} kind="әнінің" />
        <section className="glass rounded-3xl p-5">
          <p className="kicker">Құндылық</p>
          <p className="mt-1 text-cream-50">{s.value}</p>
        </section>
        <section className="glass rounded-3xl p-5">
          <p className="kicker">Тыңдағанда ойлан</p>
          <ol className="mt-2 grid gap-1.5 text-sm text-cream-50/90">
            {s.listen.map((q, i) => <li key={q}><span className="text-gold-300">{i + 1}.</span> {q}</li>)}
          </ol>
        </section>
        <div className="flex flex-wrap gap-2">
          <Link to={`/songs?tab=heart&s=${s.id}`} className="btn-gold !py-2"><Heart size={16} /> Әннің жүрегін тап</Link>
          <Link to={`/songs?tab=listen&s=${s.id}`} className="btn-ghost !py-2"><Headphones size={16} /> Тыңдау картасы</Link>
        </div>
      </div>
    </motion.article>
  );
}

function CardsTab({ songId, setSong }: { songId: string | null; setSong: (id: string | null) => void }) {
  const { progress, viewSong } = useProgress();
  const s = songById(songId);
  useEffect(() => {
    if (s) viewSong(s.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s?.id]);
  if (s) return <SongDetail s={s} onBack={() => setSong(null)} />;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {songs.map((x, i) => {
        const seen = progress.songsViewed.includes(x.id);
        return (
          <motion.button
            key={x.id}
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => setSong(x.id)}
            className="glass group relative overflow-hidden rounded-3xl p-5 text-left transition hover:-translate-y-1"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#e07a8b]/20 blur-2xl transition group-hover:bg-[#e07a8b]/35" />
            <p className="text-xs font-semibold text-[#ff9fb0]">{x.genre}</p>
            <p className="mt-2 font-display text-2xl text-cream-50">«{x.title}»</p>
            <p className="mt-1 text-sm text-cream-100/70">{x.author}</p>
            <p className="mt-4 flex items-center gap-1 text-sm font-semibold text-gold-300">
              {seen ? <><Check size={15} /> Оқылды</> : <>Ашу <ArrowRight size={15} /></>}
              {progress.heart[x.id] !== undefined && <span className="ml-auto text-xs text-cream-100/60">Жүрегі: {progress.heart[x.id]}/2</span>}
            </p>
          </motion.button>
        );
      })}
    </div>
  );
}

// ---------------- Әннің жүрегін тап ----------------

function shuffleIdx(n: number, seed: number) {
  const idx = Array.from({ length: n }, (_, i) => i);
  let x = seed * 9301 + 49297;
  for (let i = n - 1; i > 0; i--) {
    x = (x * 9301 + 49297) % 233280;
    const j = Math.floor((x / 233280) * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}

function HeartTask({ s, onNext }: { s: Song; onNext: () => void }) {
  const { saveHeart } = useProgress();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [p1, setP1] = useState<number | null>(null);
  const [p2, setP2] = useState<number | null>(null);
  const seed = useMemo(() => Math.floor(Math.random() * 1000), [s.id]);
  const order1 = useMemo(() => shuffleIdx(s.heart.options.length, seed), [s, seed]);
  const order2 = useMemo(() => shuffleIdx(s.evidence.options.length, seed + 7), [s, seed]);
  const score = (p1 === s.heart.answer ? 1 : 0) + (p2 === s.evidence.answer ? 1 : 0);

  const opt = (label: string, i: number, picked: number | null, answer: number, onPick: (i: number) => void) => {
    const state = picked === null ? 'idle' : i === answer ? 'right' : i === picked ? 'wrong' : 'dim';
    return (
      <button
        key={label}
        type="button"
        disabled={picked !== null}
        onClick={() => onPick(i)}
        className={`rounded-2xl border p-3.5 text-left text-sm transition ${
          state === 'idle' ? 'border-cream-100/15 hover:border-[#e07a8b]/70 hover:bg-[#e07a8b]/5' : state === 'right' ? 'border-emerald-400/70 bg-emerald-400/15 text-emerald-50' : state === 'wrong' ? 'border-red-400/70 bg-red-400/15' : 'border-cream-100/10 opacity-45'
        }`}
      >
        {label}
      </button>
    );
  };

  return (
    <section className="glass mx-auto max-w-3xl rounded-3xl p-5 sm:p-7">
      {step === 2 && score === 2 && <Confetti count={30} />}
      <div className="flex items-center justify-between text-sm text-cream-100/65">
        <span>«{s.title}» · {s.author}</span>
        <span className="flex gap-1">{[0, 1].map((k) => <span key={k} className={`h-2 w-8 rounded-full ${step > k ? 'bg-[#e07a8b]' : 'bg-white/10'}`} />)}</span>
      </div>
      <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-cream-100/50">Ән не туралы</p>
        <ul className="mt-2 grid gap-1">
          {s.content.map((c) => <li key={c} className="flex gap-2 text-sm text-cream-50/90"><span className="text-[#e07a8b]">♪</span><span>{c}</span></li>)}
        </ul>
      </div>

      {step === 0 && (
        <div className="mt-5">
          <p className="font-semibold text-cream-50">1. Әннің жүрегі — негізгі ойы қандай?</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {order1.map((i) => opt(s.heart.options[i], i, p1, s.heart.answer, (k) => { setP1(k); chime(k === s.heart.answer); }))}
          </div>
          {p1 !== null && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3">
              <p className="text-sm text-cream-100/85"><b>{p1 === s.heart.answer ? 'Дұрыс! ' : 'Ойлан… '}</b>{s.heart.explain}</p>
              <div className="mt-3 flex justify-end"><button type="button" className="btn-gold !py-2" onClick={() => setStep(1)}>Дәлел табу <ArrowRight size={16} /></button></div>
            </motion.div>
          )}
        </div>
      )}

      {step === 1 && (
        <div className="mt-5">
          <p className="font-semibold text-cream-50">2. Осы ойды қай белгі дәлелдейді?</p>
          <p className="text-sm text-cream-100/60">Негізгі ой: <span className="text-[#ff9fb0]">{s.heart.options[s.heart.answer]}</span></p>
          <div className="mt-3 grid gap-2">
            {order2.map((i) => opt(s.evidence.options[i], i, p2, s.evidence.answer, (k) => { setP2(k); chime(k === s.evidence.answer); }))}
          </div>
          {p2 !== null && (
            <div className="mt-3 flex justify-end">
              <button type="button" className="btn-gold !py-2" onClick={() => { setStep(2); saveHeart(s.id, score); }}>Нәтиже <ArrowRight size={16} /></button>
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-5 text-center">
          <Heart size={40} className={`mx-auto ${score === 2 ? 'fill-[#e07a8b] text-[#e07a8b]' : 'text-[#e07a8b]'}`} />
          <p className="mt-2 font-display text-2xl text-cream-50">{score}/2 ұпай</p>
          <p className="mx-auto mt-2 max-w-lg text-sm text-cream-100/80"><span className="font-semibold text-gold-300">Құндылық: </span>{s.value}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" className="btn-ghost !py-2" onClick={() => { setStep(0); setP1(null); setP2(null); }}><RotateCcw size={16} /> Қайталау</button>
            <button type="button" className="btn-gold !py-2" onClick={onNext}>Келесі ән <ArrowRight size={16} /></button>
          </div>
        </motion.div>
      )}
    </section>
  );
}

function HeartTab({ songId, setSong }: { songId: string | null; setSong: (id: string | null) => void }) {
  const { progress } = useProgress();
  const s = songById(songId) ?? songs[0];
  const total = heartTotal(progress);
  const next = () => {
    const i = songs.findIndex((x) => x.id === s.id);
    setSong(songs[(i + 1) % songs.length].id);
  };
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        {songs.map((x) => {
          const sc = progress.heart[x.id];
          return (
            <button key={x.id} type="button" onClick={() => setSong(x.id)} className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${x.id === s.id ? 'border-[#e07a8b] bg-[#e07a8b]/15 text-cream-50' : 'border-white/10 text-cream-100/70 hover:border-white/25'}`}>
              {x.title} {sc !== undefined && <span className="ml-1 text-xs text-gold-300">{sc}/2</span>}
            </button>
          );
        })}
        <span className="ml-auto text-sm text-cream-100/70">Барлығы: <b className="text-gold-300">{total}</b>/12 (марапатқа {SONG_BADGE.heartMin})</span>
      </div>
      <HeartTask key={s.id} s={s} onNext={next} />
    </div>
  );
}

// ---------------- Тыңдау картасы ----------------

function ListenTab({ songId, setSong }: { songId: string | null; setSong: (id: string | null) => void }) {
  const { progress, saveListen } = useProgress();
  const s = songById(songId) ?? songs[0];
  const saved = progress.listenNotes[s.id];
  const [note, setNote] = useState<ListenNote>(saved ?? { text: '' });
  const [ok, setOk] = useState(false);
  useEffect(() => {
    setNote(progress.listenNotes[s.id] ?? { text: '' });
    setOk(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.id]);
  const filled = (Object.keys(LISTEN_CHOICES) as ListenKey[]).filter((k) => note[k]).length;
  const canSave = filled >= 2 && note.text.trim().length >= 5;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr,1.3fr]">
      <div className="grid content-start gap-4">
        <div className="flex flex-wrap gap-2">
          {songs.map((x) => (
            <button key={x.id} type="button" onClick={() => setSong(x.id)} className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${x.id === s.id ? 'border-gold-400 bg-gold-400/10 text-cream-50' : 'border-white/10 text-cream-100/70 hover:border-white/25'}`}>
              {progress.listenNotes[x.id] && <Check size={13} className="mr-1 inline text-gold-300" />}{x.title}
            </button>
          ))}
        </div>
        <section className="glass rounded-3xl p-5">
          <p className="kicker">{s.genre}</p>
          <h2 className="font-display text-3xl text-cream-50">«{s.title}»</h2>
          <p className="text-sm text-gold-300">{s.author}</p>
          <div className="mt-4"><AudioSlot id={`song:${s.id}`} title={s.title} src={s.audio} credit={s.audioCredit} kind="әнінің" /></div>
          <ol className="mt-4 grid gap-1.5 text-sm text-cream-50/90">
            {s.listen.map((q, i) => <li key={q}><span className="text-gold-300">{i + 1}.</span> {q}</li>)}
          </ol>
        </section>
      </div>
      <section className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="h2">Менің тыңдау картам</h2>
        <p className="mt-1 text-sm text-cream-100/65">Әнді тыңдаған соң белгіле. Дұрыс не бұрыс жауап жоқ — өз сезіміңе сен.</p>
        <div className="mt-4 grid gap-4">
          {(Object.keys(LISTEN_CHOICES) as ListenKey[]).map((k) => (
            <div key={k}>
              <p className="text-sm font-semibold text-cream-100/80">{LISTEN_LABELS[k]}</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {LISTEN_CHOICES[k].map((v) => (
                  <button key={v} type="button" aria-pressed={note[k] === v} onClick={() => { setNote((n) => ({ ...n, [k]: n[k] === v ? undefined : v })); setOk(false); }} className={`rounded-full border px-3 py-1.5 text-sm transition ${note[k] === v ? 'border-transparent bg-gold-400 font-semibold text-night-950' : 'border-white/15 text-cream-50/85 hover:border-white/30'}`}>
                    {v}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <label className="block">
            <span className="text-sm font-semibold text-cream-100/80">Әсерім: ән маған не айтты?</span>
            <textarea value={note.text} onChange={(e) => { setNote((n) => ({ ...n, text: e.target.value })); setOk(false); }} rows={3} className="input-glass mt-1.5 w-full" placeholder="Мысалы: ән мұңды естілді, өйткені…" />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn-gold !py-2" disabled={!canSave} onClick={() => { saveListen(s.id, note); setOk(true); }}>
              <Save size={16} /> {saved ? 'Жаңарту' : 'Сақтау'}
            </button>
            {!canSave && <span className="text-xs text-cream-100/55">Кемінде 2 белгі таңдап, әсеріңді жаз.</span>}
            {ok && <span className="flex items-center gap-1 text-sm text-emerald-300"><Check size={15} /> Сақталды</span>}
          </div>
        </div>
      </section>
    </div>
  );
}

// ---------------- Бет ----------------

export default function SongsPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as Tab | null;
  const tab: Tab = raw && TABS.some((t) => t.id === raw) ? raw : 'genres';
  const songId = params.get('s');
  const { visitWorld, progress } = useProgress();
  const setSong = (id: string | null) => setParams(id ? { tab, s: id } : { tab });

  useEffect(() => {
    visitWorld('songs');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tab, songId]);

  return (
    <div className="page">
      <Link to="/world/songs" className="inline-flex items-center gap-1 text-sm text-cream-100/70 hover:text-gold-300">
        <ArrowLeft size={15} /> «Ән — халықтың рухани қазынасы» әлеміне оралу
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker" style={{ color: '#ff9fb0' }}>4-әлем · ән қазынасы</p>
          <h1 className="font-display text-4xl text-cream-50 sm:text-5xl">Ән әлемі</h1>
        </div>
      </div>
      <nav className="mt-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-night-900/60 p-1.5 scrollbar-none" role="tablist">
        {TABS.map((t) => {
          const I = t.icon;
          const on = tab === t.id;
          return (
            <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => setParams(songId && t.id !== 'genres' ? { tab: t.id, s: songId } : { tab: t.id })} className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${on ? 'bg-gradient-to-br from-gold-300 to-gold-500 text-night-950' : 'text-cream-100/75 hover:bg-white/5 hover:text-cream-50'}`}>
              <I size={16} /> {t.label}
            </button>
          );
        })}
      </nav>
      <div className="mt-6 max-w-2xl">
        <Guide key={tab} lines={GUIDE[tab]} />
      </div>
      <div className="mt-6">
        {tab === 'genres' && <GenresTab />}
        {tab === 'cards' && <CardsTab songId={songId} setSong={setSong} />}
        {tab === 'heart' && <HeartTab songId={songId} setSong={setSong} />}
        {tab === 'listen' && <ListenTab songId={songId} setSong={setSong} />}
      </div>
      {!progress.badges.includes('an-qazynasy') && (
        <p className="mt-8 flex items-start gap-2 text-sm text-cream-100/60">
          <Info size={16} className="mt-0.5 shrink-0 text-sky-300" />
          «Ән қазынасының сақшысы» марапаты: карточкалар {progress.songsViewed.length}/{SONG_BADGE.cardsMin}, «Әннің жүрегі» {heartTotal(progress)}/12 (керегі {SONG_BADGE.heartMin}).
        </p>
      )}
    </div>
  );
}
