import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Guitar, Lock, Map, MessageSquareText, RotateCcw, Star } from 'lucide-react';
import { useProgress, heartTotal, questDone, studioCount, MUSEUM_BADGE, QUEST_STAGES, STUDIO_BADGE } from '../store/progress';
import { SONG_BADGE, TRADITION_BADGE } from '../data/traditions';
import { badges } from '../data/badges';
import { worlds, CURRENT_STAGE } from '../data/worlds';
import { dombyraParts } from '../data/dombyra';
import { RamHorn } from '../components/Ornament';

function Stat({ icon: Icon, label, value, sub }: { icon: typeof Star; label: string; value: string | number; sub?: string }) {
  return (
    <div className="glass rounded-3xl p-5">
      <Icon size={20} className="text-gold-300" />
      <p className="mt-3 text-3xl font-extrabold text-cream-50">{value}</p>
      <p className="text-sm text-cream-100/70">{label}</p>
      {sub && <p className="mt-1 text-xs text-cream-100/45">{sub}</p>}
    </div>
  );
}

export default function ProgressPage() {
  const { progress, reset } = useProgress();
  const [confirm, setConfirm] = useState(false);
  const answers = Object.keys(progress.reflections).length;

  return (
    <div className="page">
      <p className="kicker">Жеке прогресс</p>
      <h1 className="font-display text-4xl text-cream-50 sm:text-5xl">Менің жетістігім</h1>
      <p className="mt-2 text-cream-100/70">Прогресс осы құрылғының браузерінде сақталады.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Star} label="Жинаған ұпай" value={progress.points} />
        <Stat icon={Map} label="Ашылған әлем" value={`${progress.visited.length}/8`} />
        <Stat icon={Guitar} label="Зерттелген домбыра бөлігі" value={`${progress.parts.length}/7`} sub={`Ішек шертілді: ${progress.plucks} рет`} />
        <Stat icon={MessageSquareText} label="Рефлексия жауабы" value={answers} />
      </div>

      <section className="mt-8">
        <h2 className="h2 flex items-center gap-2"><Award size={22} className="text-gold-300" /> Марапаттар</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((b) => {
            const earned = progress.badges.includes(b.id);
            return (
              <div key={b.id} className={`glass relative overflow-hidden rounded-3xl p-5 ${earned ? 'ring-1 ring-gold-400/60' : ''}`}>
                <div className="flex items-center gap-4">
                  <div
                    className={`badge-medal ${earned ? 'is-earned' : ''}`}
                    style={{ ['--bc' as string]: b.color }}
                    aria-hidden="true"
                  >
                    {earned ? <RamHorn className="h-8 w-9 text-night-950" strokeWidth={10} /> : <Lock size={22} className="text-cream-100/40" />}
                  </div>
                  <div>
                    <p className={`font-display text-lg ${earned ? 'text-gold-300' : 'text-cream-50/80'}`}>«{b.name}»</p>
                    <p className="text-xs text-cream-100/55">{earned ? 'Алынды!' : b.stage > CURRENT_STAGE ? `${b.stage}-кезеңде ашылады` : 'Алуға болады'}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-cream-100/80">{b.text}</p>
                <p className="mt-2 text-xs text-cream-100/55"><span className="font-semibold text-sky-300">Шарты: </span>{b.how}</p>
                {b.id === 'jas-dombyrashy' && !earned && (
                  <Link to="/" className="mt-3 inline-block text-sm font-semibold text-gold-300 hover:underline">Домбыраға өту →</Link>
                )}
                {b.id === 'aspap-zertteushi' && !earned && (
                  <p className="mt-3 text-xs text-cream-100/70">
                    Қазір: экспонат — {progress.exhibits.length}/{MUSEUM_BADGE.exhibitsMin}, «Үнінен таны!» — {progress.guessBest}/{MUSEUM_BADGE.rounds}.{' '}
                    <Link to="/museum" className="font-semibold text-gold-300 hover:underline">Музейге өту →</Link>
                  </p>
                )}
                {b.id === 'an-qazynasy' && !earned && (
                  <p className="mt-3 text-xs text-cream-100/70">
                    Қазір: карточкалар — {progress.songsViewed.length}/{SONG_BADGE.cardsMin}, «Әннің жүрегі» — {heartTotal(progress)}/12.{' '}
                    <Link to="/songs?tab=cards" className="font-semibold text-gold-300 hover:underline">Ән әлеміне өту →</Link>
                  </p>
                )}
                {b.id === 'dastur-janashyry' && !earned && (
                  <p className="mt-3 text-xs text-cream-100/70">
                    Қазір: киіз үйлер — {progress.traditionsSeen.length}/{TRADITION_BADGE.viewedMin}, «Дәстүрді жалғастыр!» — {progress.matchBest}/{TRADITION_BADGE.pairs}.{' '}
                    <Link to="/traditions" className="font-semibold text-gold-300 hover:underline">Ауылға өту →</Link>
                  </p>
                )}
                {b.id === 'muzyka-sheberi' && !earned && (
                  <Link to="/lab?tab=constructor" className="mt-3 inline-block text-sm font-semibold text-gold-300 hover:underline">Зертханаға өту →</Link>
                )}
                {b.id === 'mura-saqshysy' && !earned && (
                  <p className="mt-3 text-xs text-cream-100/70">
                    Қазір: квест — {questDone(progress)}/{QUEST_STAGES} кезең.{' '}
                    <Link to="/quest" className="font-semibold text-gold-300 hover:underline">Квестке өту →</Link>
                  </p>
                )}
                {b.id === 'shygarmashyl' && !earned && (
                  <p className="mt-3 text-xs text-cream-100/70">
                    Қазір: студия — {studioCount(progress)}/{STUDIO_BADGE.tasksMin} тапсырма.{' '}
                    <Link to="/studio" className="font-semibold text-gold-300 hover:underline">Студияға өту →</Link>
                  </p>
                )}
                {b.id === 'kui-bilgiri' && !earned && (
                  <p className="mt-3 text-xs text-cream-100/70">
                    Қазір: «Күйді сезін!» — {Object.keys(progress.feel).length}/3, тест — {progress.kuiTestBest}/10.{' '}
                    <Link to="/kui?tab=feel" className="font-semibold text-gold-300 hover:underline">Күй әлеміне өту →</Link>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="glass rounded-3xl p-6">
          <h2 className="h2">Ашылған әлемдер</h2>
          <ul className="mt-3 grid gap-1.5">
            {worlds.map((w) => {
              const v = progress.visited.includes(w.id);
              return (
                <li key={w.id}>
                  <Link to={`/world/${w.id}`} className="flex items-center gap-2 rounded-xl p-2 hover:bg-white/5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: v ? w.color : 'rgba(255,255,255,.15)' }} />
                    <span className={v ? 'text-cream-50' : 'text-cream-100/50'}>{w.num}. {w.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="glass rounded-3xl p-6">
          <h2 className="h2">Домбыра бөліктері</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {dombyraParts.map((p) => {
              const ok = progress.parts.includes(p.id);
              return (
                <span key={p.id} className={`rounded-full border px-3 py-1 text-sm ${ok ? 'border-gold-400/60 bg-gold-400/10 text-gold-300' : 'border-cream-100/15 text-cream-100/45'}`}>
                  {ok ? '✓ ' : ''}{p.name}
                </span>
              );
            })}
          </div>
          <div className="mt-8 border-t border-white/10 pt-4">
            {!confirm ? (
              <button type="button" onClick={() => setConfirm(true)} className="icon-btn gap-2 !px-3 text-sm">
                <RotateCcw size={15} /> Прогресті басынан бастау
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-cream-100/80">Барлық ұпай, марапат пен жауап өшіріледі. Сенімдісің бе?</span>
                <button type="button" onClick={() => { reset(); setConfirm(false); }} className="rounded-full bg-red-500/80 px-3 py-1.5 font-semibold text-white hover:bg-red-500">Иә, өшіру</button>
                <button type="button" onClick={() => setConfirm(false)} className="icon-btn !px-3">Жоқ</button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
