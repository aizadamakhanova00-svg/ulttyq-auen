import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Ear, Heart, Lightbulb, Hand, Gift, Target, Users, Map } from 'lucide-react';
import { FIVE_K_STEPS, worlds, CURRENT_STAGE } from '../data/worlds';
import { OrnamentDivider } from '../components/Ornament';
import { WorldIcon } from '../components/WorldIcon';

const ICONS = [Ear, Heart, Lightbulb, Hand, Gift];

const ROADMAP = [
  'Басты бет, 3D қазақ даласы, интерактивті домбыра, навигация',
  'Күй әлемі: күй тыңдау және талдау',
  'Домбыра және ұлттық аспаптар музейі',
  'Халық әндері, салт-дәстүр және музыка',
  'Виртуалды музыкалық зертхана',
  'Ұлттық музыка квесті, бағалау және марапаттау',
  'Шығармашылық студия, интерактивті әдістер банкі, мобильді оңтайландыру',
];

const TASKS = [
  'Қазақтың күй өнері мен дәстүрлі музыкасын таныту',
  'Ұлттық музыкалық аспаптарды зерттеу',
  'Музыка арқылы салт-дәстүрлердің тәрбиелік мәнін түсіндіру',
  'Оқушылардың ұлттық сана-сезімін қалыптастыру',
  'Тыңдау, талдау, салыстыру, шығармашылық қабілеттерін дамыту',
  'Цифрлық технологиялар арқылы музыка сабағына қызығушылықты арттыру',
  'Ұрпақ сабақтастығы мен ұлттық мұраға құрметті қалыптастыру',
];

export default function MethodPage() {
  return (
    <div className="page">
      <p className="kicker">Мұғалімге арналған</p>
      <h1 className="font-display text-4xl text-cream-50 sm:text-5xl">«5Қ» әдістемелік моделі</h1>
      <p className="mt-3 max-w-3xl text-lg text-cream-100/85">
        Ұлттық құндылықты музыка арқылы қалыптастыру: тыңдаудан бастап ұрпаққа аманатқа дейінгі бес кезең. Платформаның әр әлемі осы модельге құрылған шағын сабақ сценарийін ұсынады.
      </p>

      <section className="mt-8 grid gap-3 md:grid-cols-5" aria-label="5Қ кезеңдері">
        {FIVE_K_STEPS.map((s, i) => {
          const I = ICONS[i];
          return (
            <motion.div key={s.key} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="glass relative rounded-3xl p-5">
              <span className="absolute right-4 top-3 font-display text-4xl text-gold-400/20">{s.n}</span>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold-400/15 text-gold-300">
                <I size={21} />
              </span>
              <p className="mt-3 text-xs font-bold uppercase tracking-wider text-sky-300">{s.name}</p>
              <p className="font-display text-xl text-cream-50">«{s.motto}»</p>
              <p className="mt-2 text-sm text-cream-100/75">{s.text}</p>
            </motion.div>
          );
        })}
      </section>

      <OrnamentDivider className="my-10" />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass rounded-3xl p-6">
          <h2 className="h2 flex items-center gap-2"><Target size={22} className="text-gold-300" /> Педагогикалық мақсат</h2>
          <p className="mt-3 leading-relaxed text-cream-100/85">
            Музыка сабағында цифрлық технологиялар мен 3D интерактивті әдістерді пайдалану арқылы оқушылардың ұлттық мәдениетке қызығушылығын арттыру, қазақтың музыкалық мұрасын таныту және ұлттық құндылықтарды тәжірибе арқылы меңгерту.
          </p>
          <h3 className="mt-5 font-semibold text-gold-300">Міндеттері</h3>
          <ul className="mt-2 grid gap-1.5 text-sm text-cream-100/85">
            {TASKS.map((t) => (
              <li key={t} className="flex gap-2"><span className="text-gold-400">◆</span>{t}</li>
            ))}
          </ul>
        </section>

        <section className="glass rounded-3xl p-6">
          <h2 className="h2 flex items-center gap-2"><Users size={22} className="text-gold-300" /> Үш деңгейлі бейімдеу</h2>
          <div className="mt-4 grid gap-3">
            {[
              ['1–4 сынып', 'Ойын, сурет, дыбыс, қарапайым тапсырмалар.'],
              ['5–7 сынып', 'Зерттеу, салыстыру, музыкалық талдау, интерактивті тапсырмалар.'],
              ['8–11 сынып', 'Тарихи-мәдени зерттеу, музыкалық талдау, шығармашылық жоба.'],
            ].map(([a, b]) => (
              <div key={a} className="rounded-2xl border border-cream-100/10 p-3">
                <p className="font-semibold text-gold-300">{a}</p>
                <p className="text-sm text-cream-100/80">{b}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-cream-100/60">Деңгей жоғарғы мәзірде таңдалады; әр әлемдегі тапсырма соған сай белгіленеді.</p>
        </section>
      </div>

      <section className="glass mt-6 rounded-3xl p-6">
        <h2 className="h2">Музыкалық әрекет → ұлттық құндылық</h2>
        <p className="mt-1 text-sm text-cream-100/65">Құндылық атау ретінде ғана емес, нақты музыкалық әрекет арқылы қалыптасады.</p>
        <div className="mt-4 grid gap-2 md:grid-cols-2">
          {worlds.map((w) => (
            <Link key={w.id} to={`/world/${w.id}`} className="flex items-center gap-3 rounded-2xl border border-cream-100/10 p-3 transition hover:border-gold-400/50">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: `${w.color}22`, color: w.color }}>
                <WorldIcon name={w.icon} size={17} />
              </span>
              <span className="text-sm text-cream-50/90">{w.valueLink}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="glass mt-6 rounded-3xl p-6">
        <h2 className="h2 flex items-center gap-2"><Map size={22} className="text-gold-300" /> Әзірлеу кезеңдері</h2>
        <ol className="mt-4 grid gap-2">
          {ROADMAP.map((r, i) => {
            const n = i + 1;
            const done = n <= CURRENT_STAGE;
            return (
              <li key={r} className={`flex items-center gap-3 rounded-2xl border p-3 ${done ? 'border-gold-400/50 bg-gold-400/5' : 'border-cream-100/10'}`}>
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${done ? 'bg-gold-400 text-night-950' : 'bg-white/5 text-cream-100/50'}`}>{n}</span>
                <span className={done ? 'text-cream-50' : 'text-cream-100/65'}>{r}</span>
                <span className={`ml-auto shrink-0 text-[11px] font-bold uppercase ${done ? 'text-gold-300' : 'text-cream-100/40'}`}>{done ? 'Дайын' : 'Жоспарда'}</span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
