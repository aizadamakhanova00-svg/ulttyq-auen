import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Feather,
  Heart,
  LayoutGrid,
  ListChecks,
  Music,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { kuiCategories, kuis, kuiById, feelScenes, generalQuiz, type KuiCategoryId, type Kui, type MCQ } from '../data/kui';
import { useProgress, KUI_BADGE } from '../store/progress';
import { Guide } from '../components/Guide';
import { AudioSlot, Confetti, QuestionCard } from '../components/Learning';
import { FeelSceneArt } from '../components/FeelSceneArt';
import { ErrorBoundary, hasWebGL } from '../components/ErrorBoundary';
import { OrnamentDivider } from '../components/Ornament';
import { FullscreenBox } from '../components/FullscreenBox';
import { KUI_GUIDE as GUIDE } from '../data/guides';
import { playSketch, stopSketch } from '../audio/engine';

const KuiScene = lazy(() => import('../scene/KuiScene'));

type Tab = 'categories' | 'cards' | 'feel' | 'test';

const TABS: { id: Tab; label: string; icon: typeof Music }[] = [
  { id: 'categories', label: 'Күй санаттары', icon: LayoutGrid },
  { id: 'cards', label: 'Күй карточкалары', icon: ScrollText },
  { id: 'feel', label: 'Күйді сезін!', icon: Heart },
  { id: 'test', label: 'Қорытынды тест', icon: ListChecks },
];


function useTab(): [Tab, (t: Tab) => void, URLSearchParams, (p: URLSearchParams) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as Tab | null;
  const tab: Tab = raw && TABS.some((t) => t.id === raw) ? raw : 'categories';
  const setTab = (t: Tab) => setParams({ tab: t }, { replace: false });
  return [tab, setTab, params, setParams];
}

// ---------------- Санаттар ----------------

function SketchButton({ kind }: { kind: 'tokpe' | 'shertpe' }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => stopSketch(), []);
  return (
    <button
      type="button"
      className="btn-ghost !py-2 text-sm"
      onClick={() => {
        if (playing) {
          stopSketch();
          setPlaying(false);
        } else {
          setPlaying(true);
          playSketch(kind, () => setPlaying(false));
        }
      }}
    >
      {playing ? <Pause size={16} /> : <Play size={16} />}
      {playing ? 'Тоқтату' : `${kind === 'tokpe' ? 'Төкпе' : 'Шертпе'} мәнерін тыңда`}
    </button>
  );
}

function CategoriesTab({ openKui }: { openKui: (id: string) => void }) {
  const [active, setActive] = useState<KuiCategoryId>('tokpe');
  const cat = kuiCategories.find((c) => c.id === active)!;
  const list = kuis.filter((k) => k.categories.includes(active));
  const webgl = hasWebGL();

  return (
    <div className="grid gap-6 lg:grid-cols-[1.25fr,1fr]">
      <FullscreenBox className="overflow-hidden rounded-3xl border border-white/10">
        <div className="fs-scene relative h-[340px] sm:h-[440px]">
          {webgl ? (
            <ErrorBoundary fallback={<div className="grid h-full place-items-center text-cream-100/60">3D көрініс ашылмады</div>}>
              <Suspense fallback={<div className="grid h-full place-items-center text-sm tracking-widest text-gold-300/70">ЖҮКТЕЛУДЕ…</div>}>
                <KuiScene active={active} onSelect={(id) => setActive(id)} />
              </Suspense>
            </ErrorBoundary>
          ) : (
            <div className="grid h-full place-items-center bg-night-900 p-6 text-center text-cream-100/60">3D көрініс бұл құрылғыда қолжетімсіз. Төмендегі батырмаларды пайдаланыңыз.</div>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 border-t border-white/10 bg-night-900/70 p-2" role="tablist" aria-label="Күй санаттары">
          {kuiCategories.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={active === c.id}
              onClick={() => setActive(c.id)}
              className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${active === c.id ? 'text-night-950' : 'text-cream-100/80 hover:text-cream-50'}`}
              style={active === c.id ? { background: c.color, borderColor: c.color } : { borderColor: `${c.color}55` }}
            >
              {c.short}
            </button>
          ))}
        </div>
      </FullscreenBox>

      <AnimatePresence mode="wait">
        <motion.section key={cat.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="glass rounded-3xl p-5 sm:p-6">
          <p className="kicker" style={{ color: cat.color }}>Күй санаты</p>
          <h2 className="h2">{cat.name}</h2>
          <p className="mt-3 leading-relaxed text-cream-100/90">{cat.text}</p>
          <ul className="mt-4 grid gap-2">
            {cat.signs.map((s) => (
              <li key={s} className="flex items-start gap-2 text-sm text-cream-50/90">
                <span style={{ color: cat.color }}>◆</span> {s}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-cream-100/75">{cat.examples}</p>
          {cat.sketch && (
            <div className="mt-4 rounded-2xl border border-cream-100/10 p-3">
              <SketchButton kind={cat.sketch} />
              <p className="mt-2 text-xs text-cream-100/55">Синтезделген оқу үлгісі: мәнердің ырғағы мен қарқынын көрсетеді, бұл — нақты күйдің жазбасы емес.</p>
            </div>
          )}
          {list.length > 0 && (
            <>
              <p className="mt-5 text-xs font-bold uppercase tracking-wider text-cream-100/50">Платформадағы күйлер</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {list.map((k) => (
                  <button key={k.id} type="button" onClick={() => openKui(k.id)} className="rounded-xl border border-gold-400/30 px-3 py-2 text-left text-sm hover:border-gold-400/70 hover:bg-gold-400/5">
                    <span className="block font-semibold text-gold-300">«{k.name}»</span>
                    <span className="block text-xs text-cream-100/60">{k.author}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </motion.section>
      </AnimatePresence>
    </div>
  );
}

// ---------------- Карточкалар ----------------

function KuiCardDetail({ kui, onClose, onFeel }: { kui: Kui; onClose: () => void; onFeel: () => void }) {
  const { viewKui } = useProgress();
  useEffect(() => {
    viewKui(kui.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kui.id]);
  const cats = kui.categories.map((id) => kuiCategories.find((c) => c.id === id)!);

  return (
    <motion.article
      key={kui.id}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass relative overflow-hidden rounded-3xl p-5 sm:p-7"
      aria-labelledby="kui-title"
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full blur-3xl" style={{ background: `${kui.color}30` }} />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="kicker" style={{ color: kui.color }}>Күй карточкасы</p>
          <h2 id="kui-title" className="font-display text-4xl text-cream-50">«{kui.name}»</h2>
          <p className="mt-1 text-cream-100/80">
            {kui.author} <span className="text-cream-100/50">({kui.authorYears})</span> · {kui.instrument}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {cats.map((c) => (
              <span key={c.id} className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ color: c.color, background: `${c.color}1f` }}>
                {c.short}
              </span>
            ))}
          </div>
        </div>
        <button type="button" onClick={onClose} className="icon-btn" aria-label="Карточканы жабу">
          <X size={16} />
        </button>
      </div>

      <div className="relative mt-6 grid gap-5 lg:grid-cols-2">
        <div className="grid content-start gap-4">
          <section>
            <h3 className="flex items-center gap-2 font-semibold text-gold-300"><BookOpen size={17} /> Дерек</h3>
            <p className="mt-1.5 leading-relaxed text-cream-50/90">{kui.facts}</p>
          </section>
          <section className="rounded-2xl border border-[#a58cff]/35 bg-[#a58cff]/[0.07] p-4">
            <h3 className="flex items-center gap-2 font-semibold text-[#c5b4ff]"><Feather size={17} /> Аңыз / ауызша дерек</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-cream-50/85">{kui.legend}</p>
            <p className="mt-2 text-[11px] uppercase tracking-wider text-cream-100/45">Тарихи факт ретінде қабылданбайды</p>
          </section>
          <section>
            <h3 className="flex items-center gap-2 font-semibold text-gold-300"><Music size={17} /> Музыкалық ерекшелігі</h3>
            <ul className="mt-1.5 grid gap-1.5">
              {kui.music.map((m) => (
                <li key={m} className="flex gap-2 text-sm text-cream-50/90"><span style={{ color: kui.color }}>◆</span>{m}</li>
              ))}
            </ul>
          </section>
        </div>
        <div className="grid content-start gap-4">
          <AudioSlot id={`kui:${kui.id}`} src={kui.audio} title={kui.name} />
          <section>
            <h3 className="font-semibold text-gold-300">Тыңдалым сұрақтары</h3>
            <ol className="mt-1.5 grid gap-1.5">
              {kui.listen.map((q, i) => (
                <li key={q} className="flex gap-2 rounded-xl bg-white/[0.03] p-2.5 text-sm text-cream-50/90">
                  <span className="font-bold" style={{ color: kui.color }}>{i + 1}.</span> {q}
                </li>
              ))}
            </ol>
          </section>
          <section>
            <h3 className="font-semibold text-gold-300">Шағын тест</h3>
            <div className="mt-2 grid gap-3">
              {kui.quiz.map((q, i) => (
                <QuestionCard key={`${kui.id}-${i}`} item={q} number={i + 1} accent={kui.color} />
              ))}
            </div>
          </section>
          <button type="button" onClick={onFeel} className="btn-gold">
            <Heart size={18} /> Бұл күйді сезін!
          </button>
        </div>
      </div>
    </motion.article>
  );
}

function CardsTab({ selected, open, close, toFeel }: { selected?: Kui; open: (id: string) => void; close: () => void; toFeel: (id: string) => void }) {
  const { progress } = useProgress();
  return (
    <div className="grid gap-6">
      {selected && <KuiCardDetail kui={selected} onClose={close} onFeel={() => toFeel(selected.id)} />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kuis.map((k, i) => {
          const seen = progress.kuiViewed.includes(k.id);
          return (
            <motion.button
              key={k.id}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              onClick={() => open(k.id)}
              className={`group relative overflow-hidden rounded-3xl border p-5 text-left transition hover:-translate-y-1 ${selected?.id === k.id ? 'border-gold-400/70' : 'border-white/10'}`}
              style={{ background: `radial-gradient(circle at 100% 0%, ${k.color}2a, transparent 60%), linear-gradient(170deg, #11204a, #0a1430)` }}
            >
              <p className="text-xs text-cream-100/50">{k.instrument}</p>
              <p className="mt-1 font-display text-2xl text-cream-50 group-hover:text-gold-300">«{k.name}»</p>
              <p className="mt-1 text-sm text-cream-100/75">{k.author}</p>
              <p className="text-xs text-cream-100/45">{k.authorYears}</p>
              <span className="mt-4 flex items-center justify-between text-sm">
                <span className={seen ? 'text-gold-300' : 'text-cream-100/45'}>{seen ? '✓ Ашылған' : 'Жаңа'}</span>
                <span className="flex items-center gap-1 font-semibold text-cream-50 group-hover:text-gold-300">Ашу <ArrowRight size={15} /></span>
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------- Күйді сезін! ----------------

function FeelTab({ initial }: { initial?: string }) {
  const { progress, saveFeel } = useProgress();
  const [kuiId, setKuiId] = useState(initial ?? kuis[0].id);
  const kui = kuiById(kuiId)!;
  const prev = progress.feel[kuiId];
  const [scene, setScene] = useState<string | null>(prev?.scene ?? null);
  const [why, setWhy] = useState(prev?.why ?? '');
  const [saved, setSaved] = useState(!!prev);

  useEffect(() => {
    if (initial) setKuiId(initial);
  }, [initial]);

  useEffect(() => {
    const p = progress.feel[kuiId];
    setScene(p?.scene ?? null);
    setWhy(p?.why ?? '');
    setSaved(!!p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kuiId]);

  const hint = feelScenes.find((s) => s.id === kui.feelHint)!;
  const done = Object.keys(progress.feel).length;
  const canSave = scene && why.trim().length >= 10;

  return (
    <div className="grid gap-6">
      <section className="glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="h2">1. Күйді таңда және тыңда</h2>
          <span className="text-sm text-cream-100/60">
            Орындалды: <b className="text-gold-300">{done}</b>/{kuis.length} (марапатқа {KUI_BADGE.feelMin} керек)
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {kuis.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setKuiId(k.id)}
              className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${kuiId === k.id ? 'border-gold-400 bg-gold-400 text-night-950' : 'border-cream-100/15 text-cream-100/80 hover:border-gold-400/50'}`}
            >
              {progress.feel[k.id] && kuiId !== k.id && <Check size={13} className="mr-1 inline text-gold-300" />}«{k.name}»
            </button>
          ))}
        </div>
        <div className="mt-4">
          <AudioSlot id={`kui:${kui.id}`} src={kui.audio} title={kui.name} />
        </div>
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="h2">2. «{kui.name}» күйінің көңіл күйіне сай көріністі таңда</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
          {feelScenes.map((s) => {
            const on = scene === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setScene(s.id);
                  setSaved(false);
                }}
                className={`group overflow-hidden rounded-2xl border-2 text-left transition ${on ? 'border-gold-400 shadow-glow' : 'border-transparent hover:border-cream-100/30'}`}
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <FeelSceneArt id={s.id} className="h-full w-full transition duration-500 group-hover:scale-105" />
                  {on && (
                    <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-gold-400 text-night-950">
                      <Check size={16} />
                    </span>
                  )}
                </div>
                <div className="bg-night-900/80 p-2.5">
                  <p className="font-semibold text-cream-50">{s.name}</p>
                  <p className="text-xs text-cream-100/60">{s.mood}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="h2">3. Таңдауыңды түсіндір</h2>
        <label className="mt-3 block">
          <span className="text-sm text-cream-100/75">Неге дәл осы көріністі таңдадың? Күйдің қай ерекшелігі (қарқыны, ырғағы, үні) соған жетеледі?</span>
          <textarea
            value={why}
            onChange={(e) => {
              setWhy(e.target.value);
              setSaved(false);
            }}
            rows={3}
            maxLength={600}
            className="input-glass mt-2"
            placeholder="Мысалы: күйдің ырғағы жылдам, ат дүбіріне ұқсайды, сондықтан…"
          />
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!canSave}
            className="btn-gold"
            onClick={() => {
              saveFeel(kuiId, scene!, why.trim());
              setSaved(true);
            }}
          >
            {saved ? <Check size={18} /> : <Heart size={18} />} {saved ? 'Сақталды' : 'Жауапты сақтау'}
          </button>
          {!canSave && <span className="text-sm text-cream-100/50">Көріністі таңдап, кемінде бір сөйлем жаз.</span>}
        </div>

        <AnimatePresence>
          {saved && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 grid gap-3 rounded-2xl border border-gold-400/30 bg-gold-400/5 p-4">
              <p className="text-sm text-cream-50/90">
                <span className="font-semibold text-gold-300">Салыстырып көр: </span>
                «{kui.name}» күйін тыңдаушылар көбіне <b>«{hint.name}»</b> бейнесімен байланыстырады ({hint.mood}).
                {scene === hint.id ? ' Сенің сезімің де осыған сай келді!' : ' Сенің таңдауың басқаша — бұл да дұрыс болуы мүмкін, өйткені музыканы әр адам өзінше сезінеді. Ең бастысы — дәлеліңде.'}
              </p>
              <p className="text-sm text-cream-50/90">
                <span className="font-semibold text-gold-300">Рефлексия: </span>Бұл күй саған қандай ұлттық құндылықты сезіндірді?{' '}
                <Link to="/world/kui" className="text-sky-300 hover:underline">Жауабыңды әлем бетінде жаз →</Link>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}

// ---------------- Тест ----------------

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildTest(): MCQ[] {
  const pool = [...kuis.flatMap((k) => k.quiz), ...generalQuiz];
  // Жауап нұсқаларын араластыру (дұрыс жауаптың индексін сақтай отырып)
  return shuffle(pool)
    .slice(0, 10)
    .map((q) => {
      const order = shuffle(q.options.map((_, i) => i));
      return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
    });
}

function TestTab() {
  const { progress, finishKuiTest } = useProgress();
  const [round, setRound] = useState(0);
  const questions = useMemo(() => buildTest(), [round]);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [finished, setFinished] = useState(false);

  const restart = () => {
    setRound((r) => r + 1);
    setI(0);
    setScore(0);
    setAnswered(false);
    setFinished(false);
  };

  const next = () => {
    if (i < questions.length - 1) {
      setI(i + 1);
      setAnswered(false);
    } else {
      setFinished(true);
      finishKuiTest(score);
    }
  };

  if (finished) {
    const stars = score >= 9 ? 3 : score >= 7 ? 2 : score >= 5 ? 1 : 0;
    return (
      <section className="glass relative mx-auto max-w-xl rounded-3xl p-6 text-center sm:p-8">
        {score >= KUI_BADGE.testMin && <Confetti />}
        <Trophy size={44} className="mx-auto text-gold-400" />
        <h2 className="mt-3 font-display text-3xl text-cream-50">Нәтиже: {score}/10</h2>
        <div className="mt-3 flex justify-center gap-1" aria-label={`${stars} жұлдыз`}>
          {[0, 1, 2].map((k) => (
            <Star key={k} size={30} className={k < stars ? 'fill-gold-400 text-gold-400' : 'text-cream-100/25'} />
          ))}
        </div>
        <p className="mt-4 text-cream-100/85">
          {score >= KUI_BADGE.testMin
            ? 'Керемет! Сен күй әлемін жақсы білесің.'
            : score >= 5
              ? 'Жақсы нәтиже! Карточкаларды қайта қарап, тағы байқап көр.'
              : 'Карточкаларды мұқият оқып шық та, қайта байқап көр — сен міндетті түрде үйренесің!'}
        </p>
        <p className="mt-2 text-sm text-cream-100/55">Үздік нәтижең: {Math.max(progress.kuiTestBest, score)}/10</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={restart} className="btn-gold">
            <RotateCcw size={17} /> Қайта тапсыру
          </button>
          <Link to="/progress" className="btn-ghost">Жетістіктерім</Link>
        </div>
      </section>
    );
  }

  const q = questions[i];
  return (
    <section className="glass mx-auto max-w-2xl rounded-3xl p-5 sm:p-7">
      <div className="flex items-center justify-between text-sm text-cream-100/65">
        <span>Сұрақ {i + 1}/10</span>
        <span>Дұрыс: <b className="text-gold-300">{score}</b></span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
        <motion.div className="h-full bg-gradient-to-r from-gold-300 to-gold-500" animate={{ width: `${((i + (answered ? 1 : 0)) / 10) * 100}%` }} />
      </div>
      <div className="mt-5">
        <QuestionCard
          key={`${round}-${i}`}
          item={q}
          onAnswer={(ok) => {
            setAnswered(true);
            if (ok) setScore((s) => s + 1);
          }}
        />
      </div>
      <div className="mt-4 flex justify-end">
        <button type="button" className="btn-gold" disabled={!answered} onClick={next}>
          {i < 9 ? 'Келесі сұрақ' : 'Нәтижені көру'} <ArrowRight size={17} />
        </button>
      </div>
    </section>
  );
}

// ---------------- Бет ----------------

export default function KuiPage() {
  const [tab, setTab, params, setParams] = useTab();
  const { visitWorld } = useProgress();
  const selected = kuiById(params.get('k'));

  useEffect(() => {
    visitWorld('kui');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tab, selected?.id]);

  const openKui = (id: string) => setParams(new URLSearchParams({ tab: 'cards', k: id }));
  const toFeel = (id: string) => setParams(new URLSearchParams({ tab: 'feel', k: id }));

  return (
    <div className="page">
      <Link to="/world/kui" className="inline-flex items-center gap-1 text-sm text-cream-100/70 hover:text-gold-300">
        <ArrowLeft size={15} /> «Күй — халықтың жан дауысы» әлеміне оралу
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker text-gold-400">1-әлем · интерактивті кеңістік</p>
          <h1 className="font-display text-4xl text-cream-50 sm:text-5xl">Күй әлемі</h1>
        </div>
      </div>

      <nav className="mt-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-night-900/60 p-1.5 scrollbar-none" role="tablist" aria-label="Күй әлемінің бөлімдері">
        {TABS.map((t) => {
          const I = t.icon;
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${on ? 'bg-gradient-to-br from-gold-300 to-gold-500 text-night-950' : 'text-cream-100/75 hover:bg-white/5 hover:text-cream-50'}`}
            >
              <I size={16} /> {t.label}
            </button>
          );
        })}
      </nav>

      <div className="mt-6 max-w-2xl">
        <Guide key={tab} lines={GUIDE[tab]} />
      </div>

      <div className="mt-6">
        {tab === 'categories' && <CategoriesTab openKui={openKui} />}
        {tab === 'cards' && <CardsTab selected={selected} open={openKui} close={() => setParams(new URLSearchParams({ tab: 'cards' }))} toFeel={toFeel} />}
        {tab === 'feel' && <FeelTab initial={selected?.id} />}
        {tab === 'test' && <TestTab />}
      </div>

      <OrnamentDivider className="my-10" />
      <p className="text-center text-sm text-cream-100/55">
        Тарихи мәліметтер жалпы танымал деректермен шектелген; ауызша аңыздар әр карточкада бөлек белгіленген.
      </p>
    </div>
  );
}
