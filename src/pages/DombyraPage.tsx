import { lazy, Suspense, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  Hammer,
  Music2,
  Palette,
  Play,
  Puzzle,
  RotateCcw,
  Save,
  Star,
  Tag,
  Timer,
  Waves,
  Box,
} from 'lucide-react';
import { dombyraParts, partById, type PartId } from '../data/dombyra';
import { useProgress, type DombyraDesign } from '../store/progress';
import { Guide } from '../components/Guide';
import { Confetti } from '../components/Learning';
import { ErrorBoundary, hasWebGL } from '../components/ErrorBoundary';
import { BP_H, BP_W, DombyraBlueprint, ORNAMENT_LABELS, SHAPE_LABELS, WOODS } from '../components/DombyraBlueprint';
import { FullscreenBox } from '../components/FullscreenBox';
import { DOMBYRA_GUIDE as GUIDE } from '../data/guides';
import { FRET_SEMIS, OPEN_STRINGS, pluckString, strum, chime } from '../audio/engine';

const CompareScene = lazy(() => import('../scene/CompareScene'));

type Tab = 'build' | 'master' | 'sound' | 'craft' | 'play' | 'design';

const TABS: { id: Tab; label: string; icon: typeof Box }[] = [
  { id: 'build', label: 'Құрылысы', icon: Box },
  { id: 'master', label: 'Домбыра шебері', icon: Puzzle },
  { id: 'sound', label: 'Дыбыс қалай туады?', icon: Waves },
  { id: 'craft', label: 'Жасалу жолы', icon: Hammer },
  { id: 'play', label: 'Перне мен ырғақ', icon: Music2 },
  { id: 'design', label: 'Менің домбырам', icon: Palette },
];


// ---------------- Құрылысы ----------------

function BuildTab() {
  const { explorePart } = useProgress();
  const [part, setPart] = useState<PartId | null>(null);
  const [labels, setLabels] = useState(true);
  const webgl = hasWebGL();
  const p = part ? partById(part) : null;
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr,1fr]">
      <FullscreenBox className="overflow-hidden rounded-3xl border border-white/10">
        <div className="fs-scene relative h-[380px] sm:h-[480px]">
          {webgl ? (
            <ErrorBoundary fallback={<div className="grid h-full place-items-center text-cream-100/60">3D көрініс ашылмады</div>}>
              <Suspense fallback={<div className="grid h-full place-items-center text-sm tracking-widest text-gold-300/70">ЖҮКТЕЛУДЕ…</div>}>
                <CompareScene
                  selected={part}
                  onSelect={(id) => {
                    setPart(id);
                    explorePart(id);
                  }}
                  showLabels={labels}
                />
              </Suspense>
            </ErrorBoundary>
          ) : (
            <div className="grid h-full place-items-center p-6 text-center text-cream-100/60">3D көрініс бұл құрылғыда қолжетімсіз.</div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 bg-night-900/70 p-2">
          <button type="button" className="play-btn !flex-row !px-3" onClick={() => pluckString(0)}>♪ Жуан ішек</button>
          <button type="button" className="play-btn !flex-row !px-3" onClick={() => pluckString(1)}>♫ Жіңішке ішек</button>
          <button type="button" className="play-btn !flex-row !px-3" onClick={() => pluckString(2)}>♬ 3-ішек (үлгі)</button>
          <button type="button" onClick={() => setLabels(!labels)} className="icon-btn ml-auto gap-1 !px-3 text-sm">
            <Tag size={14} /> {labels ? 'Атауларды жасыру' : 'Атауларды көрсету'}
          </button>
        </div>
      </FullscreenBox>
      <div className="grid content-start gap-4">
        <AnimatePresence mode="wait">
          {p ? (
            <motion.section key={p.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="glass rounded-3xl p-5">
              <p className="kicker">{p.role}</p>
              <h2 className="h2">{p.name}</h2>
              <p className="mt-2 text-cream-50/90">{p.text}</p>
              <p className="mt-3 rounded-2xl border border-gold-400/25 bg-gold-400/5 p-3 text-sm text-cream-100/85">
                <span className="font-semibold text-gold-300">Білесің бе? </span>
                {p.fact}
              </p>
            </motion.section>
          ) : (
            <motion.section key="hint" className="glass rounded-3xl p-5">
              <p className="kicker">Зертте</p>
              <h2 className="h2">Бөлікті таңда</h2>
              <p className="mt-2 text-sm text-cream-100/80">Сол жақтағы домбыраның кез келген бөлігіне бас.</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {dombyraParts.map((d) => (
                  <button key={d.id} type="button" onClick={() => { setPart(d.id); explorePart(d.id); }} className="rounded-full border border-cream-100/15 px-2.5 py-1 text-xs hover:border-gold-400/60">
                    {d.name}
                  </button>
                ))}
              </div>
            </motion.section>
          )}
        </AnimatePresence>
        <section className="glass rounded-3xl p-5">
          <h2 className="h2">Екі ішекті және үш ішекті</h2>
          <ul className="mt-3 grid gap-2 text-sm text-cream-50/90">
            <li className="flex gap-2"><span className="text-gold-400">◆</span><span>Домбыраның ең кең тараған, негізгі түрі — <b>екі ішекті</b> домбыра. Күйлердің басым бөлігі осы домбыраға арналған.</span></li>
            <li className="flex gap-2"><span className="text-gold-400">◆</span><span><b>Үш ішекті</b> домбыра да кездеседі. Үшінші ішек әуен мен сүйемелдеудің дыбыстық мүмкіндігін кеңейтеді.</span></li>
            <li className="flex gap-2"><span className="text-gold-400">◆</span><span>Екі ішек көбіне бір-біріне кварта аралығымен күйге келтіріледі.</span></li>
          </ul>
          <p className="mt-3 text-xs text-cream-100/50">Үшінші ішектің мұндағы дыбысы — синтезделген үлгі; үш ішекті домбыраның күйге келтірілуі әртүрлі болуы мүмкін.</p>
        </section>
      </div>
    </div>
  );
}

// ---------------- Домбыра шебері ----------------

const SLOTS: Record<PartId, [number, number]> = {
  qulaq: [146, 62],
  moiyn: [110, 140],
  perne: [138, 232],
  ishek: [110, 372],
  betqaqpaq: [72, 470],
  tiek: [110, 503],
  shanaq: [180, 492],
};

function MasterTab() {
  const { finishMaster, progress } = useProgress();
  const [round, setRound] = useState(0);
  const order = useMemo(() => [...dombyraParts].sort(() => Math.random() - 0.5).map((p) => p.id), [round]);
  const [placed, setPlaced] = useState<Partial<Record<PartId, PartId>>>({});
  const [picked, setPicked] = useState<PartId | null>(null);
  const [drag, setDrag] = useState<{ id: PartId; x: number; y: number } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [shake, setShake] = useState<PartId | null>(null);
  const [start, setStart] = useState(() => Date.now());
  const [now, setNow] = useState(Date.now());
  const done = Object.keys(placed).length === 7;
  const [finalTime, setFinalTime] = useState(0);

  useEffect(() => {
    if (done) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [done]);

  const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;

  const tryPlace = (part: PartId, slot: PartId) => {
    if (placed[slot]) return;
    if (part === slot) {
      const next = { ...placed, [slot]: part };
      setPlaced(next);
      setPicked(null);
      chime(true);
      setMsg({ ok: true, text: `Дұрыс! ${partById(part).name} — ${partById(part).role.toLowerCase()}.` });
      if (Object.keys(next).length === 7) {
        const t = Math.round((Date.now() - start) / 1000);
        setFinalTime(t);
        finishMaster(mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);
      }
    } else {
      setMistakes((m) => m + 1);
      setShake(part);
      window.setTimeout(() => setShake(null), 450);
      chime(false);
      setMsg({ ok: false, text: `Бұл орын «${partById(part).name}» емес. Ойлан: ${partById(slot).role.toLowerCase()} — ол қай бөлік?` });
    }
  };

  const restart = () => {
    setRound((r) => r + 1);
    setPlaced({});
    setPicked(null);
    setMistakes(0);
    setMsg(null);
    setStart(Date.now());
    setNow(Date.now());
  };

  const onPointerDown = (e: RPointerEvent, id: PartId) => {
    if (Object.values(placed).includes(id)) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    setDrag({ id, x: e.clientX, y: e.clientY });
  };
  const onPointerMove = (e: RPointerEvent) => {
    if (drag) setDrag({ ...drag, x: e.clientX, y: e.clientY });
  };
  const onPointerUp = (e: RPointerEvent) => {
    if (!drag) return;
    const moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
    const els = document.elementsFromPoint(e.clientX, e.clientY);
    const slotEl = els.find((el) => (el as HTMLElement).dataset?.slot) as HTMLElement | undefined;
    const id = drag.id;
    setDrag(null);
    if (slotEl) tryPlace(id, slotEl.dataset.slot as PartId);
    else if (moved < 6) setPicked((p) => (p === id ? null : id));
  };

  const elapsed = Math.round(((done ? start + finalTime * 1000 : now) - start) / 1000);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px),1fr]">
      <div className="glass relative mx-auto w-full max-w-[420px] rounded-3xl p-4">
        {done && stars === 3 && <Confetti />}
        <div className="relative mx-auto" style={{ aspectRatio: `${BP_W}/${BP_H}`, maxHeight: '70vh' }}>
          <DombyraBlueprint plain className="h-full w-full" />
          {(Object.keys(SLOTS) as PartId[]).map((slot, i) => {
            const [x, y] = SLOTS[slot];
            const filled = placed[slot];
            return (
              <button
                key={slot}
                type="button"
                data-slot={slot}
                onClick={() => picked && tryPlace(picked, slot)}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 text-xs font-bold transition ${
                  filled
                    ? 'border-gold-300 bg-gold-400 px-2.5 py-1 text-night-950 shadow-glow'
                    : `grid h-9 w-9 place-items-center border-dashed ${picked ? 'animate-pulse border-sky-300 bg-sky-300/20 text-sky-200' : 'border-cream-50/70 bg-night-950/70 text-cream-50'}`
                }`}
                style={{ left: `${(x / BP_W) * 100}%`, top: `${(y / BP_H) * 100}%` }}
                aria-label={filled ? partById(filled).name : `${i + 1}-орын`}
              >
                {filled ? partById(filled).name : i + 1}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid content-start gap-4">
        <section className="glass rounded-3xl p-5">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="flex items-center gap-1.5 text-cream-100/80"><Timer size={16} className="text-gold-300" /> {elapsed} с</span>
            <span className="text-cream-100/80">Орналасты: <b className="text-gold-300">{Object.keys(placed).length}</b>/7</span>
            <span className="text-cream-100/80">Қате: <b className={mistakes ? 'text-red-300' : 'text-gold-300'}>{mistakes}</b></span>
            <span className="ml-auto flex gap-0.5" aria-label={`${stars} жұлдыз`}>
              {[0, 1, 2].map((k) => <Star key={k} size={18} className={k < stars ? 'fill-gold-400 text-gold-400' : 'text-cream-100/25'} />)}
            </span>
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-cream-100/50">Бөлшектер — сүйреп апар немесе басып таңда</p>
          <div className="mt-2 flex flex-wrap gap-2" onPointerMove={onPointerMove} onPointerUp={onPointerUp}>
            {order.map((id) => {
              const used = Object.values(placed).includes(id);
              return (
                <motion.button
                  key={id}
                  type="button"
                  animate={shake === id ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
                  transition={{ duration: 0.4 }}
                  disabled={used}
                  onPointerDown={(e) => onPointerDown(e, id)}
                  className={`touch-none select-none rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                    used
                      ? 'border-transparent bg-white/5 text-cream-100/30 line-through'
                      : picked === id
                        ? 'border-sky-300 bg-sky-300/20 text-sky-100'
                        : 'cursor-grab border-gold-400/50 bg-gold-400/10 text-gold-300 hover:bg-gold-400/20'
                  }`}
                >
                  {partById(id).name}
                </motion.button>
              );
            })}
          </div>
          <AnimatePresence mode="wait">
            {msg && (
              <motion.p key={msg.text} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`mt-4 rounded-2xl p-3 text-sm ${msg.ok ? 'bg-emerald-400/10 text-emerald-100' : 'bg-red-400/10 text-red-100'}`}>
                {msg.text}
              </motion.p>
            )}
          </AnimatePresence>
        </section>
        {done && (
          <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-5 text-center">
            <p className="font-display text-2xl text-gold-300">Жарайсың, шебер!</p>
            <p className="mt-1 text-cream-100/80">Домбыра {finalTime} секундта, {mistakes} қатемен құрастырылды. Үздік нәтижең: {Math.max(progress.masterStars, stars)} жұлдыз.</p>
            <button type="button" className="btn-gold mt-4" onClick={restart}><RotateCcw size={17} /> Қайта ойнау</button>
          </motion.section>
        )}
      </div>

      {drag && (
        <div className="pointer-events-none fixed z-[80] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-gold-300 bg-gold-400 px-3.5 py-2 text-sm font-bold text-night-950 shadow-glow" style={{ left: drag.x, top: drag.y }}>
          {partById(drag.id).name}
        </div>
      )}
    </div>
  );
}

// ---------------- Дыбыс қалай туады ----------------

const CHAIN = [
  { t: 'Шерту', d: 'Саусақ ішекті шертеді немесе қағады.' },
  { t: 'Ішек дірілі', d: 'Ішек секундына жүздеген рет тербеледі.' },
  { t: 'Тиек', d: 'Тиек дірілді бет қақпаққа жеткізеді.' },
  { t: 'Бет қақпақ', d: 'Жұқа тақтай тербеліп, ауаны қозғалтады.' },
  { t: 'Шанақ', d: 'Қуыстағы ауа жаңғырып, дыбысты күшейтеді.' },
  { t: 'Құлақ', d: 'Ауа толқыны құлағымызға жетеді — біз әуенді естиміз!' },
];

function SoundTab() {
  const [step, setStep] = useState(-1);
  const [fret, setFret] = useState(0);
  const semis = fret === 0 ? 0 : FRET_SEMIS[fret - 1];
  const ratio = Math.pow(2, -semis / 12);
  const freq = OPEN_STRINGS[1] / ratio;
  const timers = useRef<number[]>([]);

  const run = () => {
    timers.current.forEach(clearTimeout);
    pluckString(1, 0, 1);
    setStep(0);
    timers.current = CHAIN.map((_, i) => window.setTimeout(() => setStep(i), i * 420));
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  return (
    <div className="grid gap-6">
      <section className="glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="h2">Дыбыстың жолы</h2>
          <button type="button" className="btn-gold" onClick={run}><Play size={17} /> Шерт</button>
        </div>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CHAIN.map((c, i) => {
            const on = step >= i;
            return (
              <li key={c.t} className={`relative rounded-2xl border p-3 transition duration-300 ${on ? 'border-gold-400/70 bg-gold-400/10 shadow-glow' : 'border-cream-100/10'}`}>
                <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${on ? 'bg-gold-400 text-night-950' : 'bg-white/5 text-cream-100/50'}`}>{i + 1}</span>
                <p className={`mt-2 font-semibold ${on ? 'text-gold-300' : 'text-cream-50'}`}>{c.t}</p>
                <p className="mt-1 text-xs text-cream-100/70">{c.d}</p>
                {step === i && <span className="absolute -right-1 -top-1 h-3 w-3 animate-ping rounded-full bg-gold-300" />}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="h2">Тәжірибе: ішектің ұзындығы мен дыбыс биіктігі</h2>
        <p className="mt-1 text-sm text-cream-100/70">Пернені таңда: ішектің дірілдейтін бөлігі қысқарады. Дыбыс қалай өзгерді?</p>
        <div className="mt-5 overflow-x-auto">
          <svg viewBox="0 0 640 90" className="min-w-[520px]" aria-hidden="true">
            <rect x="20" y="35" width="600" height="20" rx="4" fill="#5a3418" />
            {FRET_SEMIS.map((s, i) => {
              const x = 20 + 600 * (1 - Math.pow(2, -s / 12));
              return <rect key={s} x={x - 1.5} y="32" width="3" height="26" fill={fret === i + 1 ? '#ffd977' : '#d9cfb8'} />;
            })}
            <rect x="16" y="30" width="6" height="30" fill="#f0e6cf" />
            <rect x="618" y="30" width="6" height="30" fill="#f0e6cf" />
            {/* Дірілдейтін бөлік */}
            <line x1={20 + 600 * (1 - ratio)} y1="45" x2="620" y2="45" stroke="#ffd977" strokeWidth="3">
              <animate attributeName="stroke-width" values="2;5;2" dur={`${0.25 * ratio + 0.05}s`} repeatCount="indefinite" />
            </line>
            <line x1="20" y1="45" x2={20 + 600 * (1 - ratio)} y2="45" stroke="#f6f0e0" strokeWidth="1.5" opacity=".5" />
            {fret > 0 && <circle cx={20 + 600 * (1 - ratio) - 6} cy="45" r="7" fill="#9fd8f0" opacity=".85" />}
            <text x="320" y="82" textAnchor="middle" fill="#f4ead2" fontSize="13">Дірілдейтін бөлік: {Math.round(ratio * 100)}%</text>
          </svg>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {[0, ...FRET_SEMIS].map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setFret(i);
                pluckString(1, i === 0 ? 0 : FRET_SEMIS[i - 1], 0.9);
              }}
              className={`h-10 min-w-10 rounded-xl border px-2 text-sm font-semibold ${fret === i ? 'border-gold-400 bg-gold-400 text-night-950' : 'border-cream-100/15 hover:border-gold-400/60'}`}
            >
              {i === 0 ? 'Ашық' : i}
            </button>
          ))}
        </div>
        <p className="mt-4 text-cream-50/90">
          Жиілік: <b className="text-gold-300">{Math.round(freq)} Гц</b> — ішек секундына шамамен {Math.round(freq)} рет тербеледі.
        </p>
        <p className="mt-2 rounded-2xl border border-gold-400/25 bg-gold-400/5 p-3 text-sm text-cream-100/85">
          <span className="font-semibold text-gold-300">Қорытынды: </span>ішек қысқарған сайын жиі тербеледі, сондықтан дыбыс жіңішкереді (биіктейді). 12-перне ішекті дәл екі есе қысқартады — дыбыс бір октаваға биіктейді.
        </p>
      </section>
    </div>
  );
}

// ---------------- Жасалу жолы ----------------

const CRAFT = [
  { t: 'Ағаш таңдау', d: 'Шебер аспапқа лайық ағашты іріктейді. Бет қақпаққа көбіне дыбысты жақсы өткізетін жеңіл ағаш (мысалы, қарағай, шырша), ал шанақ пен мойынға берік ағаш (мысалы, үйеңкі, өрік, тұт) таңдалады.' },
  { t: 'Кептіру', d: 'Ағаш ұзақ уақыт табиғи жолмен кептіріледі. Жақсы кеппеген ағаштан жасалған аспап кейін қисайып, жарылып кетуі мүмкін.' },
  { t: 'Шанақ жасау', d: 'Шанақ тұтас ағаштан ойылады немесе жұқа тақталардан құрастырылып желімделеді. Шанақтың пішіні мен көлемі аспаптың үніне әсер етеді.' },
  { t: 'Мойын мен бас', d: 'Берік ағаштан мойын мен бас жонылады, құлақтарға тесік тесіледі. Мойын түзу әрі мықты болуы шарт.' },
  { t: 'Бет қақпақ', d: 'Жұқа тақтай шанаққа желімделеді, дыбыс тесіктері жасалады. Тақтайдың қалыңдығы — шебердің құпиясы: ол үннің сапасын шешеді.' },
  { t: 'Перне байлау', d: 'Мойынға пернелер байланады немесе бекітіледі. Олардың орны дыбыстың дәлдігін анықтайды.' },
  { t: 'Ішек тағу', d: 'Тиек орнатылып, ішектер тағылады. Құлақтар арқылы ішектің керілуі реттеледі.' },
  { t: 'Күйге келтіру және сынау', d: 'Шебер домбыраны күйге келтіріп, тартып көреді. Қажет болса тиек пен пернелерді түзетеді. Осыдан кейін ғана домбыра «тіл бітеді».' },
];

function CraftTab() {
  const [i, setI] = useState(0);
  const c = CRAFT[i];
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr,1.3fr]">
      <ol className="glass grid content-start gap-1 rounded-3xl p-3">
        {CRAFT.map((s, k) => (
          <li key={s.t}>
            <button type="button" onClick={() => setI(k)} className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition ${k === i ? 'bg-gold-400/15' : 'hover:bg-white/5'}`}>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${k < i ? 'bg-gold-400/30 text-gold-200' : k === i ? 'bg-gold-400 text-night-950' : 'bg-white/5 text-cream-100/50'}`}>
                {k < i ? <Check size={15} /> : k + 1}
              </span>
              <span className={k === i ? 'font-semibold text-gold-300' : 'text-cream-100/80'}>{s.t}</span>
            </button>
          </li>
        ))}
      </ol>
      <motion.section key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-6">
        <p className="kicker">{i + 1}-қадам / {CRAFT.length}</p>
        <h2 className="h2">{c.t}</h2>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
          <motion.div className="h-full bg-gradient-to-r from-walnut-400 to-gold-400" animate={{ width: `${((i + 1) / CRAFT.length) * 100}%` }} />
        </div>
        <p className="mt-5 text-lg leading-relaxed text-cream-50/90">{c.d}</p>
        <div className="mt-6 flex justify-between">
          <button type="button" className="icon-btn gap-1 !px-3" disabled={i === 0} onClick={() => setI(i - 1)}><ArrowLeft size={16} /> Алдыңғы</button>
          <button type="button" className="btn-gold !py-2" disabled={i === CRAFT.length - 1} onClick={() => setI(i + 1)}>Келесі қадам <ArrowRight size={16} /></button>
        </div>
        {i === CRAFT.length - 1 && (
          <p className="mt-6 rounded-2xl border border-gold-400/25 bg-gold-400/5 p-3 text-sm text-cream-100/85">
            <span className="font-semibold text-gold-300">Ойлан: </span>шебер өнерін шәкіртіне үйретеді. Аспап жасау дәстүрінің ұрпақтан-ұрпаққа берілуі — ұлттық мұраны сақтаудың бір жолы. Сенің ауылыңда, қалаңда аспап жасайтын шебер бар ма?
          </p>
        )}
      </motion.section>
    </div>
  );
}

// ---------------- Перне мен ырғақ ----------------

const PATTERNS = [
  { id: 'shabys', name: 'Ат шабысы', beats: [0, 0.5, 0.75, 1, 1.5, 1.75, 2, 2.5, 2.75, 3] },
  { id: 'qagys', name: 'Бірқалыпты қағыс', beats: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5] },
  { id: 'tokpe', name: 'Төкпе екпіні', beats: [0, 0.25, 0.5, 1, 1.25, 1.5, 2, 2.25, 2.5, 3] },
];
const BEAT = 0.5; // 120 соққы/мин

const KEYROWS = ['1234567890', 'qwertyuiop'];

function PlayTab() {
  const { saveRhythm, progress } = useProgress();
  const [pat, setPat] = useState(PATTERNS[0]);
  const [mode, setMode] = useState<'idle' | 'listen' | 'tap'>('idle');
  const [taps, setTaps] = useState<number[]>([]);
  const [result, setResult] = useState<number | null>(null);
  const [lit, setLit] = useState<string | null>(null);
  const timers = useRef<number[]>([]);

  const playCell = (s: number, i: number) => {
    pluckString(s, i === 0 ? 0 : FRET_SEMIS[i - 1], 0.9);
    const key = `${s}-${i}`;
    setLit(key);
    window.setTimeout(() => setLit((l) => (l === key ? null : l)), 220);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(el?.tagName)) return;
      if (e.repeat || e.ctrlKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      // Жоғарғы қатар — жіңішке ішек, төменгі — жуан ішек
      const r0 = KEYROWS[0].indexOf(k);
      const r1 = KEYROWS[1].indexOf(k);
      if (r0 >= 0) playCell(1, r0);
      else if (r1 >= 0) playCell(0, r1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const listen = () => {
    timers.current.forEach(clearTimeout);
    setMode('listen');
    setResult(null);
    timers.current = pat.beats.map((b, i) => window.setTimeout(() => (i % 2 ? pluckString(1, 0, 0.7) : strum()), b * BEAT * 1000));
    timers.current.push(window.setTimeout(() => setMode('idle'), (pat.beats[pat.beats.length - 1] * BEAT + 0.6) * 1000));
  };

  const tap = () => {
    if (mode !== 'tap') return;
    strum();
    const t = performance.now() / 1000;
    const next = [...taps, t];
    setTaps(next);
    if (next.length === pat.beats.length) {
      // Ұзақтығы бойынша қалыпқа келтіріп, әр соққының ауытқуын есептейміз
      const span = next[next.length - 1] - next[0] || 1;
      const ref = pat.beats[pat.beats.length - 1];
      const err = next.reduce((acc, x, i) => acc + Math.abs((x - next[0]) / span - pat.beats[i] / ref), 0) / next.length;
      const pct = Math.max(0, Math.round(100 - err * 500));
      setResult(pct);
      setMode('idle');
      saveRhythm(pct);
    }
  };

  return (
    <div className="grid gap-6">
      <section className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="h2">Пернелер тақтасы</h2>
        <p className="mt-1 text-sm text-cream-100/70">Батырманы бас немесе пернетақтаны қолдан: жоғарғы қатар 1–0 — жіңішке ішек, Q–P — жуан ішек.</p>
        <div className="mt-4 overflow-x-auto">
          <div className="grid min-w-[560px] gap-2 rounded-2xl bg-walnut-700/60 p-3">
            {[1, 0].map((s) => (
              <div key={s} className="grid grid-cols-[90px_repeat(10,1fr)] items-center gap-1.5">
                <span className="text-xs font-semibold text-cream-100/70">{s === 1 ? 'Жіңішке ішек' : 'Жуан ішек'}</span>
                {Array.from({ length: 10 }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => playCell(s, i)}
                    className={`relative h-11 rounded-lg border text-xs font-bold transition active:scale-95 ${lit === `${s}-${i}` ? 'border-gold-300 bg-gold-400 text-night-950 shadow-glow' : 'border-cream-100/20 bg-night-950/40 text-cream-100/80 hover:border-gold-400/60'}`}
                  >
                    {i === 0 ? 'ашық' : i}
                    <span className="absolute bottom-0.5 right-1 hidden text-[9px] font-normal text-cream-100/40 lg:block">{KEYROWS[s === 1 ? 0 : 1][i].toUpperCase()}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="glass rounded-3xl p-5 sm:p-6">
        <h2 className="h2">Ырғақты қайтала</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {PATTERNS.map((p) => (
            <button key={p.id} type="button" onClick={() => { setPat(p); setResult(null); setMode('idle'); }} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${pat.id === p.id ? 'border-gold-400 bg-gold-400 text-night-950' : 'border-cream-100/15 hover:border-gold-400/50'}`}>
              {p.name}
            </button>
          ))}
        </div>
        <div className="mt-4 flex h-10 items-center gap-1" aria-hidden="true">
          <div className="relative h-8 w-full max-w-lg rounded-full bg-white/5">
            {pat.beats.map((b, i) => (
              <span key={i} className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full ${i % 2 ? 'bg-sky-300' : 'bg-gold-400'} ${i < taps.length && mode === 'tap' ? 'ring-4 ring-gold-300/40' : ''}`} style={{ left: `${4 + (b / pat.beats[pat.beats.length - 1]) * 92}%` }} />
            ))}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className="btn-ghost !py-2" onClick={listen} disabled={mode === 'listen'}><Play size={16} /> Тыңда</button>
          <button type="button" className="btn-ghost !py-2" onClick={() => { setTaps([]); setResult(null); setMode('tap'); }}>Қайталауды бастау</button>
          {mode === 'tap' && (
            <button type="button" onPointerDown={tap} className="btn-gold min-w-40 select-none text-lg" autoFocus>
              Қақ! ({taps.length}/{pat.beats.length})
            </button>
          )}
        </div>
        {result !== null && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 text-cream-50/90">
            Дәлдік: <b className={result >= 70 ? 'text-emerald-300' : 'text-gold-300'}>{result}%</b>. {result >= 85 ? 'Керемет ырғақ сезімі!' : result >= 70 ? 'Жақсы! Тағы бір рет байқап көр.' : 'Үлгіні тағы тыңдап, асықпай қайтала.'}
            <span className="ml-2 text-sm text-cream-100/50">Үздігің: {Math.max(progress.rhythmBest, result)}%</span>
          </motion.p>
        )}
      </section>
    </div>
  );
}

// ---------------- Менің домбырам ----------------

function DesignTab() {
  const { progress, saveDesign } = useProgress();
  const [d, setD] = useState<DombyraDesign>(
    progress.design ?? { name: '', shape: 'tamshy', wood: 'qongyr', ornament: 'qoshqar', strings: 2, idea: '' },
  );
  const [saved, setSaved] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const set = <K extends keyof DombyraDesign>(k: K, v: DombyraDesign[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setSaved(false);
  };
  const canSave = d.name.trim().length >= 2 && d.idea.trim().length >= 10;

  const download = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const img = new Image();
    const scale = 2;
    img.onload = () => {
      const W = 720;
      const H = 1000;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d')!;
      const grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, '#11204a');
      grd.addColorStop(1, '#050b1f');
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#e8c264';
      g.lineWidth = 4;
      g.strokeRect(20, 20, W - 40, H - 40);
      const h = BP_H * scale * 0.72;
      const w = BP_W * scale * 0.72;
      g.drawImage(img, 60, 120, w, h);
      g.fillStyle = '#e8c264';
      g.font = 'bold 40px Georgia, serif';
      g.fillText(`«${d.name || 'Менің домбырам'}»`, 60, 85);
      g.fillStyle = '#f4ead2';
      g.font = '20px Segoe UI, sans-serif';
      const lines = [
        `Шанақ: ${SHAPE_LABELS[d.shape]}`,
        `Ағаш: ${WOODS[d.wood].label}`,
        `Өрнек: ${ORNAMENT_LABELS[d.ornament]}`,
        `Ішек саны: ${d.strings}`,
      ];
      lines.forEach((l, i) => g.fillText(l, 400, 200 + i * 34));
      // Идеяны жолдарға бөлу
      const words = d.idea.split(/\s+/);
      let line = '';
      let y = 380;
      g.fillStyle = '#e9d9b2';
      g.font = '18px Segoe UI, sans-serif';
      words.forEach((w2) => {
        const test = line ? `${line} ${w2}` : w2;
        if (g.measureText(test).width > 270) {
          g.fillText(line, 400, y);
          line = w2;
          y += 26;
        } else line = test;
      });
      if (line) g.fillText(line, 400, y);
      g.fillStyle = 'rgba(244,234,210,.5)';
      g.font = '16px Segoe UI, sans-serif';
      g.fillText('«Ұлттық әуен: құндылықтар үні» — шығармашылық тапсырма', 60, H - 50);
      const a = document.createElement('a');
      a.download = `menin-dombyram.png`;
      a.href = c.toDataURL('image/png');
      a.click();
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  };

  const Choice = <T extends string | number>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) => (
    <div>
      <p className="text-sm font-semibold text-cream-100/80">{label}</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <button key={String(v)} type="button" onClick={() => onPick(v)} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${value === v ? 'border-gold-400 bg-gold-400 text-night-950' : 'border-cream-100/15 hover:border-gold-400/50'}`}>
            {l}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,360px),1fr]">
      <div className="glass mx-auto w-full max-w-[360px] rounded-3xl p-4">
        <p className="text-center font-display text-xl text-gold-300">«{d.name || 'Менің домбырам'}»</p>
        <div className="mx-auto mt-2" style={{ aspectRatio: `${BP_W}/${BP_H}`, maxHeight: '62vh' }}>
          <DombyraBlueprint ref={svgRef} design={d} className="h-full w-full" />
        </div>
      </div>
      <section className="glass grid content-start gap-4 rounded-3xl p-5 sm:p-6">
        <label className="block">
          <span className="text-sm font-semibold text-cream-100/80">Домбыраңның атауы</span>
          <input value={d.name} maxLength={40} onChange={(e) => set('name', e.target.value)} className="input-glass mt-1.5" placeholder="Мысалы: «Сарыарқа үні»" />
        </label>
        <Choice label="Шанақтың пішіні" value={d.shape} options={Object.entries(SHAPE_LABELS) as [DombyraDesign['shape'], string][]} onPick={(v) => set('shape', v)} />
        <Choice label="Ағашы" value={d.wood} options={(Object.keys(WOODS) as DombyraDesign['wood'][]).map((k) => [k, WOODS[k].label])} onPick={(v) => set('wood', v)} />
        <Choice label="Ою-өрнегі" value={d.ornament} options={Object.entries(ORNAMENT_LABELS) as [DombyraDesign['ornament'], string][]} onPick={(v) => set('ornament', v)} />
        <Choice label="Ішек саны" value={d.strings} options={[[2, 'Екі'], [3, 'Үш']]} onPick={(v) => set('strings', v)} />
        <label className="block">
          <span className="text-sm font-semibold text-cream-100/80">Идеяң: бұл домбыра неге осындай? Оның үні қандай болады, кімге арналады?</span>
          <textarea value={d.idea} rows={3} maxLength={500} onChange={(e) => set('idea', e.target.value)} className="input-glass mt-1.5" placeholder="Мысалы: шанағы дөңгелек, сондықтан үні жұмсақ әрі жаңғырықты болады…" />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-gold" disabled={!canSave} onClick={() => { saveDesign({ ...d, name: d.name.trim(), idea: d.idea.trim() }); setSaved(true); }}>
            {saved ? <Check size={18} /> : <Save size={18} />} {saved ? 'Сақталды' : 'Сақтау'}
          </button>
          <button type="button" className="btn-ghost !py-2.5" onClick={download}><Download size={17} /> Суретті жүктеу (PNG)</button>
          {!canSave && <span className="text-sm text-cream-100/50">Атау мен идеяны (кемінде бір сөйлем) жаз.</span>}
        </div>
      </section>
    </div>
  );
}

// ---------------- Бет ----------------

export default function DombyraPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as Tab | null;
  const tab: Tab = raw && TABS.some((t) => t.id === raw) ? raw : 'build';
  const { visitWorld } = useProgress();

  useEffect(() => {
    visitWorld('dombyra');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tab]);

  return (
    <div className="page">
      <Link to="/world/dombyra" className="inline-flex items-center gap-1 text-sm text-cream-100/70 hover:text-gold-300">
        <ArrowLeft size={15} /> «Домбыра — ұлттың жүрегі» әлеміне оралу
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker text-[#c98a4b]">2-әлем · интерактивті шеберхана</p>
          <h1 className="font-display text-4xl text-cream-50 sm:text-5xl">Домбыра шеберханасы</h1>
        </div>
      </div>

      <nav className="mt-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-night-900/60 p-1.5 scrollbar-none" role="tablist" aria-label="Домбыра шеберханасының бөлімдері">
        {TABS.map((t) => {
          const I = t.icon;
          const on = tab === t.id;
          return (
            <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => setParams({ tab: t.id })} className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${on ? 'bg-gradient-to-br from-gold-300 to-gold-500 text-night-950' : 'text-cream-100/75 hover:bg-white/5 hover:text-cream-50'}`}>
              <I size={16} /> {t.label}
            </button>
          );
        })}
      </nav>

      <div className="mt-6 max-w-2xl">
        <Guide key={tab} lines={GUIDE[tab]} />
      </div>

      <div className="mt-6">
        {tab === 'build' && <BuildTab />}
        {tab === 'master' && <MasterTab />}
        {tab === 'sound' && <SoundTab />}
        {tab === 'craft' && <CraftTab />}
        {tab === 'play' && <PlayTab />}
        {tab === 'design' && <DesignTab />}
      </div>

    </div>
  );
}
