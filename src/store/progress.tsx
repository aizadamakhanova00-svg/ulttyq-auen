import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { WorldId } from '../data/worlds';
import type { PartId } from '../data/dombyra';
import { badges } from '../data/badges';
import { SONG_BADGE, TRADITION_BADGE } from '../data/traditions';
import type { Composition } from '../audio/sequencer';

export type Level = 'junior' | 'middle' | 'senior';

export interface Progress {
  version: 1;
  points: number;
  visited: WorldId[];
  parts: PartId[];
  plucks: number;
  reflections: Record<string, string>;
  badges: string[];
  level: Level;
  started: boolean;
  /** 2-кезең: күй әлемі */
  kuiViewed: string[];
  feel: Record<string, { scene: string; why: string }>;
  kuiTestBest: number;
  /** 3-кезең: домбыра және аспаптар музейі */
  masterStars: number;
  design: DombyraDesign | null;
  rhythmBest: number;
  exhibits: string[];
  guessBest: number;
  orchestra: boolean;
  /** 4-кезең: ән әлемі және дәстүр ауылы */
  songsViewed: string[];
  heart: Record<string, number>;
  listenNotes: Record<string, ListenNote>;
  traditionsSeen: string[];
  matchBest: number;
  family: string;
  /** 5-кезең: зертхана */
  compositions: Composition[];
  echoBest: number;
  qobyzPlayed: boolean;
  /** 6-кезең: квест (кезең индексі → нәтиже) */
  quest: Record<number, QuestResult>;
  questName: string;
  /** 7-кезең: шығармашылық студия (тапсырма → мәліметтер) */
  studio: Record<string, StudioData>;
}

export interface QuestResult {
  score: number;
  total: number;
  stars: number;
  seconds: number;
}

export type StudioData = Record<string, string | number | boolean | string[]>;

export const LAB_LIMIT = 6;
export const QUEST_STAGES = 5;
export const STUDIO_BADGE = { tasksMin: 4 } as const;

export interface ListenNote {
  mood?: string;
  tempo?: string;
  voice?: string;
  accomp?: string;
  text: string;
}

export interface DombyraDesign {
  name: string;
  shape: 'tamshy' | 'qalaq' | 'dongelek';
  wood: 'qongyr' | 'ashyq' | 'qara';
  ornament: 'qoshqar' | 'tuie' | 'qus';
  strings: 2 | 3;
  idea: string;
}

export const KUI_BADGE = { testMin: 8, feelMin: 3 } as const;
export const MUSEUM_BADGE = { exhibitsMin: 8, guessMin: 6, rounds: 8 } as const;

const KEY = 'ulttyq-auen:progress';

const initial: Progress = {
  version: 1,
  points: 0,
  visited: [],
  parts: [],
  plucks: 0,
  reflections: {},
  badges: [],
  level: 'middle',
  started: false,
  kuiViewed: [],
  feel: {},
  kuiTestBest: 0,
  masterStars: 0,
  design: null,
  rhythmBest: 0,
  exhibits: [],
  guessBest: 0,
  orchestra: false,
  songsViewed: [],
  heart: {},
  listenNotes: {},
  traditionsSeen: [],
  matchBest: 0,
  family: '',
  compositions: [],
  echoBest: 0,
  qobyzPlayed: false,
  quest: {},
  questName: '',
  studio: {},
};

/** Студия тапсырмалары (квесттің елші үндеуі бұл санға кірмейді) */
export const studioCount = (p: Progress) => Object.keys(p.studio).filter((k) => !k.startsWith('quest-')).length;

export const questDone = (p: Progress) => Array.from({ length: QUEST_STAGES }, (_, i) => p.quest[i]).filter((r) => r && r.stars > 0).length;

export const heartTotal = (p: Progress) => Object.values(p.heart).reduce((a, b) => a + b, 0);

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initial;
    const data = JSON.parse(raw);
    if (data?.version !== 1) return initial;
    return { ...initial, ...data };
  } catch {
    return initial;
  }
}

export interface Toast {
  id: number;
  title: string;
  text: string;
  kind: 'points' | 'badge';
}

interface Ctx {
  progress: Progress;
  toasts: Toast[];
  visitWorld: (id: WorldId) => void;
  explorePart: (id: PartId) => void;
  pluck: () => void;
  saveReflection: (key: string, text: string) => void;
  setLevel: (l: Level) => void;
  start: () => void;
  viewKui: (id: string) => void;
  saveFeel: (kuiId: string, scene: string, why: string) => void;
  finishKuiTest: (score: number) => void;
  finishMaster: (stars: number) => void;
  saveDesign: (d: DombyraDesign) => void;
  saveRhythm: (percent: number) => void;
  viewExhibit: (id: string) => void;
  finishGuess: (score: number) => void;
  playOrchestra: () => void;
  viewSong: (id: string) => void;
  saveHeart: (id: string, score: number) => void;
  saveListen: (id: string, note: ListenNote) => void;
  viewTradition: (id: string) => void;
  finishMatch: (score: number) => void;
  saveFamily: (text: string) => void;
  saveComposition: (c: Composition) => string;
  deleteComposition: (id: string) => void;
  finishEcho: (score: number) => void;
  playQobyz: () => void;
  finishQuestStage: (i: number, r: QuestResult) => void;
  setQuestName: (name: string) => void;
  saveStudio: (task: string, data: StudioData) => void;
  reset: () => void;
  dismissToast: (id: number) => void;
}

const ProgressContext = createContext<Ctx | null>(null);

const POINTS = { world: 10, part: 5, reflection: 15, kuiCard: 3, feel: 10, testPerAnswer: 3, star: 7, design: 15, exhibit: 3, guessPerAnswer: 3, orchestra: 10, song: 3, heart: 4, listen: 5, tradition: 3, matchPerAnswer: 3, family: 15, composition: 20, echoPerRound: 3, qobyz: 5, questPerStar: 6, studio: 15 } as const;

function withBadges(p: Progress, notify: (t: Omit<Toast, 'id'>) => void): Progress {
  const earned = new Set(p.badges);
  if (!earned.has('jas-dombyrashy') && p.parts.length >= 7 && p.plucks >= 10) {
    earned.add('jas-dombyrashy');
    const b = badges.find((x) => x.id === 'jas-dombyrashy')!;
    notify({ kind: 'badge', title: `Жаңа марапат: «${b.name}»`, text: b.text });
  }
  if (!earned.has('kui-bilgiri') && p.kuiTestBest >= KUI_BADGE.testMin && Object.keys(p.feel).length >= KUI_BADGE.feelMin) {
    earned.add('kui-bilgiri');
    const b = badges.find((x) => x.id === 'kui-bilgiri')!;
    notify({ kind: 'badge', title: `Жаңа марапат: «${b.name}»`, text: b.text });
  }
  if (!earned.has('aspap-zertteushi') && p.exhibits.length >= MUSEUM_BADGE.exhibitsMin && p.guessBest >= MUSEUM_BADGE.guessMin) {
    earned.add('aspap-zertteushi');
    const b = badges.find((x) => x.id === 'aspap-zertteushi')!;
    notify({ kind: 'badge', title: `Жаңа марапат: «${b.name}»`, text: b.text });
  }
  if (!earned.has('an-qazynasy') && p.songsViewed.length >= SONG_BADGE.cardsMin && heartTotal(p) >= SONG_BADGE.heartMin) {
    earned.add('an-qazynasy');
    const b = badges.find((x) => x.id === 'an-qazynasy')!;
    notify({ kind: 'badge', title: `Жаңа марапат: «${b.name}»`, text: b.text });
  }
  if (!earned.has('dastur-janashyry') && p.traditionsSeen.length >= TRADITION_BADGE.viewedMin && p.matchBest >= TRADITION_BADGE.matchMin) {
    earned.add('dastur-janashyry');
    const b = badges.find((x) => x.id === 'dastur-janashyry')!;
    notify({ kind: 'badge', title: `Жаңа марапат: «${b.name}»`, text: b.text });
  }
  const give = (id: string, cond: boolean) => {
    if (earned.has(id) || !cond) return;
    earned.add(id);
    const b = badges.find((x) => x.id === id)!;
    notify({ kind: 'badge', title: `Жаңа марапат: «${b.name}»`, text: b.text });
  };
  give('muzyka-sheberi', p.compositions.length >= 1);
  give('mura-saqshysy', questDone(p) >= QUEST_STAGES);
  give('shygarmashyl', studioCount(p) >= STUDIO_BADGE.tasksMin);
  return earned.size === p.badges.length ? p : { ...p, badges: [...earned] };
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(load);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress));
    } catch {
      /* жеке режимде сақтау мүмкін болмауы ықтимал — прогресс тек осы сеанста қалады */
    }
  }, [progress]);

  const notify = useCallback((t: Omit<Toast, 'id'>) => {
    const id = nextId.current++;
    setToasts((ts) => [...ts.slice(-2), { ...t, id }]);
    window.setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 4200);
  }, []);

  // Ағымдағы күй ref-те сақталады: 3D сахна оқиғалары мен DOM оқиғалары бірдей, ретімен өңделеді,
  // ал хабарламалар state жаңартуынан тыс бір рет шығарылады.
  const ref = useRef(progress);
  const update = useCallback(
    (fn: (p: Progress) => { next: Progress; toasts: Omit<Toast, 'id'>[] }) => {
      const out = fn(ref.current);
      const collected: Omit<Toast, 'id'>[] = [...out.toasts];
      const next = withBadges(out.next, (t) => collected.push(t));
      if (next !== ref.current) {
        ref.current = next;
        setProgress(next);
      }
      collected.forEach(notify);
    },
    [notify],
  );

  const value = useMemo<Ctx>(
    () => ({
      progress,
      toasts,
      visitWorld: (id) =>
        update((p) =>
          p.visited.includes(id)
            ? { next: p, toasts: [] }
            : {
                next: { ...p, visited: [...p.visited, id], points: p.points + POINTS.world },
                toasts: [{ kind: 'points', title: `+${POINTS.world} ұпай`, text: 'Жаңа музыкалық әлем ашылды!' }],
              },
        ),
      explorePart: (id) =>
        update((p) =>
          p.parts.includes(id)
            ? { next: p, toasts: [] }
            : {
                next: { ...p, parts: [...p.parts, id], points: p.points + POINTS.part },
                toasts: [{ kind: 'points', title: `+${POINTS.part} ұпай`, text: `Домбыраның ${p.parts.length + 1}/7 бөлігі зерттелді` }],
              },
        ),
      pluck: () => update((p) => ({ next: { ...p, plucks: p.plucks + 1 }, toasts: [] })),
      saveReflection: (key, text) =>
        update((p) => {
          const first = !p.reflections[key] && text.trim().length > 0;
          return {
            next: {
              ...p,
              reflections: { ...p.reflections, [key]: text },
              points: p.points + (first ? POINTS.reflection : 0),
            },
            toasts: first ? [{ kind: 'points', title: `+${POINTS.reflection} ұпай`, text: 'Рефлексия сақталды. Жарайсың!' }] : [],
          };
        }),
      setLevel: (level) => update((p) => ({ next: { ...p, level }, toasts: [] })),
      start: () => update((p) => ({ next: { ...p, started: true }, toasts: [] })),
      viewKui: (id) =>
        update((p) =>
          p.kuiViewed.includes(id)
            ? { next: p, toasts: [] }
            : {
                next: { ...p, kuiViewed: [...p.kuiViewed, id], points: p.points + POINTS.kuiCard },
                toasts: [{ kind: 'points', title: `+${POINTS.kuiCard} ұпай`, text: 'Жаңа күй карточкасы ашылды' }],
              },
        ),
      saveFeel: (kuiId, scene, why) =>
        update((p) => {
          const first = !p.feel[kuiId];
          return {
            next: { ...p, feel: { ...p.feel, [kuiId]: { scene, why } }, points: p.points + (first ? POINTS.feel : 0) },
            toasts: first ? [{ kind: 'points', title: `+${POINTS.feel} ұпай`, text: 'Күйді жүрегіңмен сезіндің!' }] : [],
          };
        }),
      finishMaster: (stars) =>
        update((p) => {
          const gain = Math.max(0, stars - p.masterStars) * POINTS.star;
          return {
            next: { ...p, masterStars: Math.max(p.masterStars, stars) },
            toasts: gain ? [{ kind: 'points', title: `+${gain} ұпай`, text: `«Домбыра шебері»: ${stars} жұлдыз` }] : [],
          };
        }),
      saveDesign: (d) =>
        update((p) => ({
          next: { ...p, design: d, points: p.points + (p.design ? 0 : POINTS.design) },
          toasts: p.design ? [] : [{ kind: 'points', title: `+${POINTS.design} ұпай`, text: 'Сенің домбыраң шеберханада сақталды!' }],
        })),
      saveRhythm: (percent) =>
        update((p) => {
          const first = p.rhythmBest < 70 && percent >= 70;
          return {
            next: { ...p, rhythmBest: Math.max(p.rhythmBest, percent), points: p.points + (first ? 10 : 0) },
            toasts: first ? [{ kind: 'points', title: '+10 ұпай', text: 'Ырғақты дәл қайталадың!' }] : [],
          };
        }),
      viewExhibit: (id) =>
        update((p) =>
          p.exhibits.includes(id)
            ? { next: p, toasts: [] }
            : {
                next: { ...p, exhibits: [...p.exhibits, id], points: p.points + POINTS.exhibit },
                toasts: [{ kind: 'points', title: `+${POINTS.exhibit} ұпай`, text: `Экспонат зерттелді: ${p.exhibits.length + 1}/12` }],
              },
        ),
      finishGuess: (score) =>
        update((p) => {
          const gain = Math.max(0, score - p.guessBest) * POINTS.guessPerAnswer;
          return {
            next: { ...p, guessBest: Math.max(p.guessBest, score), points: p.points + gain },
            toasts: gain ? [{ kind: 'points', title: `+${gain} ұпай`, text: `«Үнінен таны!»: ${score}/${MUSEUM_BADGE.rounds}` }] : [],
          };
        }),
      playOrchestra: () =>
        update((p) =>
          p.orchestra
            ? { next: p, toasts: [] }
            : {
                next: { ...p, orchestra: true, points: p.points + POINTS.orchestra },
                toasts: [{ kind: 'points', title: `+${POINTS.orchestra} ұпай`, text: 'Алғашқы ұлттық оркестрің ойнады!' }],
              },
        ),
      viewSong: (id) =>
        update((p) =>
          p.songsViewed.includes(id)
            ? { next: p, toasts: [] }
            : {
                next: { ...p, songsViewed: [...p.songsViewed, id], points: p.points + POINTS.song },
                toasts: [{ kind: 'points', title: `+${POINTS.song} ұпай`, text: `Ән карточкасы ашылды: ${p.songsViewed.length + 1}/6` }],
              },
        ),
      saveHeart: (id, score) =>
        update((p) => {
          const prev = p.heart[id] ?? 0;
          const gain = Math.max(0, score - prev) * POINTS.heart;
          return {
            next: { ...p, heart: { ...p.heart, [id]: Math.max(prev, score) }, points: p.points + gain },
            toasts: gain ? [{ kind: 'points', title: `+${gain} ұпай`, text: 'Әннің жүрегін таптың!' }] : [],
          };
        }),
      saveListen: (id, note) =>
        update((p) => {
          const first = !p.listenNotes[id];
          return {
            next: { ...p, listenNotes: { ...p.listenNotes, [id]: note }, points: p.points + (first ? POINTS.listen : 0) },
            toasts: first ? [{ kind: 'points', title: `+${POINTS.listen} ұпай`, text: 'Тыңдау картасы сақталды' }] : [],
          };
        }),
      viewTradition: (id) =>
        update((p) =>
          p.traditionsSeen.includes(id)
            ? { next: p, toasts: [] }
            : {
                next: { ...p, traditionsSeen: [...p.traditionsSeen, id], points: p.points + POINTS.tradition },
                toasts: [{ kind: 'points', title: `+${POINTS.tradition} ұпай`, text: `Дәстүр зерттелді: ${p.traditionsSeen.length + 1}/10` }],
              },
        ),
      finishMatch: (score) =>
        update((p) => {
          const gain = Math.max(0, score - p.matchBest) * POINTS.matchPerAnswer;
          return {
            next: { ...p, matchBest: Math.max(p.matchBest, score), points: p.points + gain },
            toasts: gain ? [{ kind: 'points', title: `+${gain} ұпай`, text: `«Дәстүрді жалғастыр!»: ${score}/${TRADITION_BADGE.pairs}` }] : [],
          };
        }),
      saveFamily: (text) =>
        update((p) => {
          const first = !p.family.trim() && text.trim().length > 0;
          return {
            next: { ...p, family: text, points: p.points + (first ? POINTS.family : 0) },
            toasts: first ? [{ kind: 'points', title: `+${POINTS.family} ұпай`, text: 'Отбасылық дәстүрің сақталды. Рахмет!' }] : [],
          };
        }),
      saveComposition: (c) => {
        const id = c.id || `c${Date.now().toString(36)}`;
        update((p) => {
          const exists = p.compositions.some((x) => x.id === id);
          const first = p.compositions.length === 0;
          const item = { ...c, id, created: c.created || Date.now() };
          const list = exists ? p.compositions.map((x) => (x.id === id ? item : x)) : [item, ...p.compositions].slice(0, LAB_LIMIT);
          return {
            next: { ...p, compositions: list, points: p.points + (first ? POINTS.composition : 0) },
            toasts: first ? [{ kind: 'points', title: `+${POINTS.composition} ұпай`, text: 'Алғашқы шығармаң сақталды!' }] : [{ kind: 'points', title: 'Сақталды', text: `«${item.title}» зертханада сақталды` }],
          };
        });
        return id;
      },
      deleteComposition: (id) => update((p) => ({ next: { ...p, compositions: p.compositions.filter((x) => x.id !== id) }, toasts: [] })),
      finishEcho: (score) =>
        update((p) => {
          const gain = Math.max(0, score - p.echoBest) * POINTS.echoPerRound;
          return {
            next: { ...p, echoBest: Math.max(p.echoBest, score), points: p.points + gain },
            toasts: gain ? [{ kind: 'points', title: `+${gain} ұпай`, text: `«Қайтала!»: ${score}/5` }] : [],
          };
        }),
      playQobyz: () =>
        update((p) =>
          p.qobyzPlayed
            ? { next: p, toasts: [] }
            : { next: { ...p, qobyzPlayed: true, points: p.points + POINTS.qobyz }, toasts: [{ kind: 'points', title: `+${POINTS.qobyz} ұпай`, text: 'Қобыздың үнін ысқышпен шығардың!' }] },
        ),
      finishQuestStage: (i, r) =>
        update((p) => {
          const prev = p.quest[i];
          const better = !prev || r.stars > prev.stars || (r.stars === prev.stars && r.score > prev.score);
          const gain = Math.max(0, r.stars - (prev?.stars ?? 0)) * POINTS.questPerStar;
          return {
            next: { ...p, quest: better ? { ...p.quest, [i]: r } : p.quest, points: p.points + gain },
            toasts: gain ? [{ kind: 'points', title: `+${gain} ұпай`, text: `Квест: ${i + 1}-кезең, ${r.stars} жұлдыз` }] : [],
          };
        }),
      setQuestName: (name) => update((p) => ({ next: { ...p, questName: name }, toasts: [] })),
      saveStudio: (task, data) =>
        update((p) => {
          const first = !p.studio[task] && !task.startsWith('quest-');
          return {
            next: { ...p, studio: { ...p.studio, [task]: data }, points: p.points + (first ? POINTS.studio : 0) },
            toasts: task.startsWith('quest-') ? [] : first ? [{ kind: 'points', title: `+${POINTS.studio} ұпай`, text: 'Шығармашылық жұмысың сақталды!' }] : [{ kind: 'points', title: 'Сақталды', text: 'Жұмысың жаңартылды' }],
          };
        }),
      finishKuiTest: (score) =>
        update((p) => {
          // Ұпай тек жаңа рекорд үшін (айырмасы) беріледі — тестті қайталап ұпай жинауға болмайды
          const gain = Math.max(0, score - p.kuiTestBest) * POINTS.testPerAnswer;
          return {
            next: { ...p, kuiTestBest: Math.max(p.kuiTestBest, score), points: p.points + gain },
            toasts: gain ? [{ kind: 'points', title: `+${gain} ұпай`, text: `Тест нәтижесі: ${score}/10` }] : [],
          };
        }),
      reset: () => {
        ref.current = initial;
        setProgress(initial);
      },
      dismissToast: (id) => setToasts((ts) => ts.filter((x) => x.id !== id)),
    }),
    [progress, toasts, update],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider');
  return ctx;
}
