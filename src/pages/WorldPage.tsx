import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Ear, Heart, Lightbulb, Hand, Gift, Save, Sparkles } from 'lucide-react';
import { worldById, worlds, COMMON_REFLECTION, FIVE_K_STEPS, CURRENT_STAGE, type World } from '../data/worlds';
import { useProgress } from '../store/progress';
import { Guide } from '../components/Guide';
import { WorldIcon } from '../components/WorldIcon';
import { OrnamentDivider, RamHorn } from '../components/Ornament';
import { LEVELS } from '../components/Header';
import NotFound from './NotFound';

const STEP_ICONS = [Ear, Heart, Lightbulb, Hand, Gift];

function FiveKLesson({ world }: { world: World }) {
  const [step, setStep] = useState(0);
  const s = FIVE_K_STEPS[step];
  const Icon = STEP_ICONS[step];
  return (
    <section aria-labelledby="fivek">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="fivek" className="sr-only">5Қ сабақ сценарийі</h2>
        <Link to="/method" className="text-sm font-semibold text-sky-300 hover:text-gold-300">
          5Қ моделі туралы толығырақ →
        </Link>
      </div>
      <ol className="mt-5 grid grid-cols-5 gap-1.5 sm:gap-3" role="tablist">
        {FIVE_K_STEPS.map((k, i) => {
          const I = STEP_ICONS[i];
          const active = i === step;
          return (
            <li key={k.key}>
              <button
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStep(i)}
                className={`flex w-full flex-col items-center gap-1 rounded-2xl border p-2 text-center transition sm:p-3 ${active ? 'border-transparent text-night-950' : 'border-cream-100/10 text-cream-100/70 hover:border-cream-100/30'}`}
                style={active ? { background: `linear-gradient(135deg, ${world.glow}, ${world.color})` } : undefined}
              >
                <I size={20} />
                <span className="text-[10px] font-bold uppercase tracking-wide sm:text-xs">{k.n}. {k.name}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <motion.div key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 grid gap-4 sm:grid-cols-[auto,1fr]">
        <div className="grid h-14 w-14 place-items-center rounded-2xl" style={{ background: `${world.color}22`, color: world.color }}>
          <Icon size={26} />
        </div>
        <div>
          <p className="font-display text-2xl text-cream-50">«{s.motto}»</p>
          <p className="mt-1 text-sm text-cream-100/60">{s.text}</p>
          <p className="mt-3 text-lg leading-relaxed text-cream-50/95">{world.fiveK[s.key]}</p>
        </div>
      </motion.div>
      <div className="mt-5 flex justify-between">
        <button type="button" className="icon-btn gap-1 !px-3" disabled={step === 0} onClick={() => setStep(step - 1)}>
          <ArrowLeft size={16} /> Алдыңғы кезең
        </button>
        <button type="button" className="icon-btn gap-1 !px-3" disabled={step === 4} onClick={() => setStep(step + 1)}>
          Келесі кезең <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}

function Reflection({ world }: { world: World }) {
  const { progress, saveReflection } = useProgress();
  const questions = useMemo(() => [world.reflection, ...COMMON_REFLECTION], [world]);
  const keyOf = (i: number) => `${world.id}:${i}`;
  const [draft, setDraft] = useState<string[]>(() => questions.map((_, i) => progress.reflections[keyOf(i)] ?? ''));
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraft(questions.map((_, i) => progress.reflections[`${world.id}:${i}`] ?? ''));
    setSaved(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world.id]);

  const save = () => {
    draft.forEach((t, i) => {
      if (t.trim() && t !== progress.reflections[keyOf(i)]) saveReflection(keyOf(i), t.trim());
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  const filled = draft.filter((d) => d.trim()).length;

  return (
    <section aria-labelledby="refl">
      <h2 id="refl" className="sr-only">Рефлексия</h2>
      <div className="grid gap-4">
        {questions.map((q, i) => (
          <label key={q} className="block">
            <span className="flex items-start gap-2 font-semibold text-cream-50">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs text-night-950" style={{ background: world.color }}>
                {i + 1}
              </span>
              {q}
            </span>
            <textarea
              value={draft[i]}
              onChange={(e) => setDraft((d) => d.map((x, k) => (k === i ? e.target.value : x)))}
              rows={2}
              maxLength={800}
              className="input-glass mt-2"
              placeholder="Өз ойыңды жаз…"
            />
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className="btn-gold" onClick={save} disabled={filled === 0}>
          {saved ? <Check size={18} /> : <Save size={18} />} {saved ? 'Сақталды' : 'Жауаптарды сақтау'}
        </button>
        <span className="text-sm text-cream-100/60">{filled}/{questions.length} сұраққа жауап жазылды</span>
      </div>
    </section>
  );
}

function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="glass group rounded-2xl">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold text-cream-50 hover:text-gold-300">
        {title}
        <ChevronDown size={18} className="shrink-0 text-gold-300 transition group-open:rotate-180" />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}

export default function WorldPage() {
  const { id } = useParams();
  const world = worldById(id);
  const { progress, visitWorld } = useProgress();

  // Тек әлем ауысқанда ғана: прогресс жаңарғанда бет жоғары секірмеуі керек
  useEffect(() => {
    if (world) visitWorld(world.id);
    window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world?.id]);

  if (!world) return <NotFound />;

  const idx = worlds.indexOf(world);
  const prev = worlds[(idx + worlds.length - 1) % worlds.length];
  const next = worlds[(idx + 1) % worlds.length];
  const level = LEVELS.find((l) => l.id === progress.level)!;

  return (
    <div className="page" style={{ ['--wc' as string]: world.color }}>
      {/* Тақырып */}
      <section className="relative overflow-hidden rounded-[2rem] border border-white/10 p-6 sm:p-10" style={{ background: `radial-gradient(ellipse at 85% 10%, ${world.color}33, transparent 55%), linear-gradient(160deg, #11204a, #050b1f)` }}>
        <RamHorn className="pointer-events-none absolute -right-10 -top-6 h-72 w-72 opacity-[0.07]" strokeWidth={3} />
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="relative">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-cream-100/70 hover:text-gold-300">
            <ArrowLeft size={15} /> 3D далаға оралу
          </Link>
          <div className="mt-5 flex items-center gap-4">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border" style={{ borderColor: `${world.color}88`, color: world.color, background: `${world.color}18`, boxShadow: `0 0 40px -10px ${world.color}` }}>
              <WorldIcon name={world.icon} size={30} />
            </span>
            <div>
              <p className="kicker" style={{ color: world.color }}>{world.num}-әлем</p>
              <h1 className="font-display text-3xl leading-tight text-cream-50 sm:text-5xl">«{world.title}»</h1>
            </div>
          </div>
          <p className="mt-4 max-w-2xl text-lg text-cream-100/85">{world.tagline}</p>
          {(() => {
            const ready = world.modules.filter((m) => m.stage <= CURRENT_STAGE && m.to);
            const entry = ready.find((m) => m.to !== '/') ?? ready[0];
            if (!entry) return null;
            const isHome = entry.to === '/';
            return (
              <Link to={entry.to!} className="btn-gold mt-6">
                {isHome ? '3D домбыраға өту' : 'Интерактивті кеңістікке кіру'} <ArrowRight size={18} />
              </Link>
            );
          })()}
          <div className="mt-5 flex flex-wrap gap-2">
            {world.values.map((v) => (
              <span key={v} className="rounded-full border px-3 py-1 text-sm font-semibold" style={{ borderColor: `${world.color}66`, color: world.glow, background: `${world.color}12` }}>
                {v}
              </span>
            ))}
          </div>
        </motion.div>
      </section>

      <div className="mt-6">
        <Guide lines={world.guide} />
      </div>

      <section className="mt-6" aria-label="Әлемнің интерактивті модульдері">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {world.modules
            .filter((m) => m.stage <= CURRENT_STAGE)
            .map((m) => (
              <li key={m.title}>
                {m.to ? (
                  <Link to={m.to} className="glass group flex h-full items-center gap-3 rounded-2xl p-4 transition hover:shadow-glow">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: `${world.color}22`, color: world.color }}>
                      <WorldIcon name={world.icon} size={20} />
                    </span>
                    <span className="min-w-0 flex-1 font-semibold text-cream-50 group-hover:text-gold-300">{m.title}</span>
                    <ArrowRight size={17} className="shrink-0 text-gold-300 transition group-hover:translate-x-1" />
                  </Link>
                ) : (
                  <div className="glass flex h-full items-center gap-3 rounded-2xl p-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: `${world.color}22`, color: world.color }}>
                      <WorldIcon name={world.icon} size={20} />
                    </span>
                    <span className="font-semibold text-cream-50">{m.title}</span>
                  </div>
                )}
              </li>
            ))}
        </ul>
      </section>

      <div className="mt-6 grid gap-3">
        <Fold title="Әлем туралы">
          <p className="leading-relaxed text-cream-100/90">{world.overview}</p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {world.highlights.map((h) => (
              <li key={h} className="flex items-start gap-2 rounded-xl bg-white/[0.03] p-3 text-sm text-cream-50/90">
                <Sparkles size={15} className="mt-0.5 shrink-0" style={{ color: world.color }} /> {h}
              </li>
            ))}
          </ul>
        </Fold>
        <Fold title={`Тапсырма · ${level.label}`}>
          <p className="text-cream-50">{world.levels[progress.level]}</p>
          <p className="mt-2 text-xs text-cream-100/50">Деңгейді жоғарғы мәзірден ауыстыруға болады.</p>
        </Fold>
        <Fold title="Мұғалімге: 5Қ сабақ сценарийі">
          <FiveKLesson world={world} />
        </Fold>
        <Fold title="Рефлексия">
          <Reflection world={world} />
        </Fold>
      </div>

      <OrnamentDivider className="my-10" />

      <nav className="grid gap-3 sm:grid-cols-2" aria-label="Әлемдер арасында ауысу">
        <Link to={`/world/${prev.id}`} className="glass group flex items-center gap-3 rounded-2xl p-4 hover:shadow-glow">
          <ArrowLeft className="text-gold-300 transition group-hover:-translate-x-1" />
          <span>
            <span className="block text-xs text-cream-100/50">{prev.num}-әлем</span>
            <span className="font-semibold text-cream-50">{prev.title}</span>
          </span>
        </Link>
        <Link to={`/world/${next.id}`} className="glass group flex items-center justify-end gap-3 rounded-2xl p-4 text-right hover:shadow-glow">
          <span>
            <span className="block text-xs text-cream-100/50">{next.num}-әлем</span>
            <span className="font-semibold text-cream-50">{next.title}</span>
          </span>
          <ArrowRight className="text-gold-300 transition group-hover:translate-x-1" />
        </Link>
      </nav>
    </div>
  );
}
