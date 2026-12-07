import { forwardRef, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Brush, Check, Download, Eraser, FolderOpen, Info, Pause, Play, Printer, Save, Sparkles, Stamp, Trash2, Undo2, Volume2 } from 'lucide-react';
import { useProgress, studioCount, STUDIO_BADGE, type StudioData } from '../store/progress';
import { STUDIO_TASKS, taskById, INST_TYPES, INST_WOODS, INST_ORNAMENTS, ORCH_ROLES, DRAW_COLORS, DRAW_BGS, type StudioTaskId, type InstType } from '../data/studio';
import { instruments, instrumentById } from '../data/instruments';
import { kuis } from '../data/kui';
import { Guide } from '../components/Guide';
import { AudioSlot } from '../components/Learning';
import { playDemo, type VoiceId } from '../audio/instruments';
import { playLoop, MELODY_VOICES } from '../audio/sequencer';
import { studioGuide } from '../data/guides';
import { renderCard, downloadCanvas, svgToImage, dataUrlToImage } from '../lib/exportCard';

const DRAWING_KEY = 'ulttyq-auen:drawing';
const str = (d: StudioData | undefined, k: string) => (typeof d?.[k] === 'string' ? (d[k] as string) : '');
const arr = (d: StudioData | undefined, k: string) => (Array.isArray(d?.[k]) ? (d[k] as string[]) : []);

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-cream-100/80">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

function Chips<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: readonly { id: T; name: string }[]; onPick: (v: T) => void }) {
  return (
    <div>
      <p className="text-sm font-semibold text-cream-100/80">{label}</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onPick(o.id)} className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${value === o.id ? 'border-transparent bg-gold-400 text-night-950' : 'border-white/15 text-cream-50/85 hover:border-white/35'}`}>
            {o.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function SaveBar({ can, hint, onSave, onPng, saved }: { can: boolean; hint: string; onSave: () => void; onPng?: () => void; saved: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="btn-gold !py-2" disabled={!can} onClick={onSave}><Save size={16} /> Сақтау</button>
      {onPng && <button type="button" className="btn-ghost !py-2" disabled={!can} onClick={onPng}><Download size={16} /> PNG жүктеу</button>}
      {!can && <span className="text-xs text-cream-100/55">{hint}</span>}
      {saved && <span className="flex items-center gap-1 text-sm text-emerald-300"><Check size={15} /> Сақталды</span>}
    </div>
  );
}

// ---------------- 1. Менің ұлттық аспабым ----------------

const ORN_PATHS: Record<string, string> = {
  qoshqar: 'M0 18 L0 -2 M0 -2 C2 -15 18 -18 20 -7 C21 2 11 4 10 -3 M0 -2 C-2 -15 -18 -18 -20 -7 C-21 2 -11 4 -10 -3',
  tumar: 'M0 -18 L16 10 L-16 10 Z M0 -8 L8 6 L-8 6 Z',
  gul: 'M0 -16 C6 -10 6 -4 0 0 C-6 -4 -6 -10 0 -16 Z M16 0 C10 6 4 6 0 0 C4 -6 10 -6 16 0 Z M0 16 C-6 10 -6 4 0 0 C6 4 6 10 0 16 Z M-16 0 C-10 -6 -4 -6 0 0 C-4 6 -10 6 -16 0 Z',
};

interface InstDesign { type: InstType; variant: string; wood: string; ornament: string; strings: string; name: string; sound: string; idea: string }

const InstrumentSvg = forwardRef<SVGSVGElement, { d: InstDesign }>(function InstrumentSvg({ d }, ref) {
  const w = INST_WOODS.find((x) => x.id === d.wood) ?? INST_WOODS[0];
  const v = Number(d.variant) || 0;
  const orn = d.ornament !== 'jok' ? ORN_PATHS[d.ornament] : null;
  const n = Number(d.strings) || 2;
  const Orn = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) =>
    orn ? <path d={orn} transform={`translate(${x} ${y}) scale(${s})`} fill={d.ornament === 'qoshqar' ? 'none' : '#e8c264'} stroke="#e8c264" strokeWidth={d.ornament === 'qoshqar' ? 3 : 0.8} strokeLinecap="round" /> : null;
  return (
    <svg ref={ref} viewBox="0 0 240 480" xmlns="http://www.w3.org/2000/svg" className="h-[400px] w-auto" aria-hidden="true">
      <defs>
        <radialGradient id="st-body" cx=".4" cy=".35" r=".8">
          <stop offset="0" stopColor={w.light} />
          <stop offset="1" stopColor={w.body} />
        </radialGradient>
      </defs>
      {d.type === 'shertpe' && (
        <g>
          <rect x="108" y="20" width="24" height="56" rx="5" fill={w.body} />
          <rect x="111" y="70" width="18" height={v === 2 ? 210 : 230} fill={w.body} />
          {[100, 130, 158, 184, 208, 230, 250].map((y) => <rect key={y} x="109" y={y} width="22" height="3" fill="#e9dfc6" />)}
          {v === 0 && <path d="M120 290 C150 300 196 360 192 410 C188 455 156 470 120 470 C84 470 52 455 48 410 C44 360 90 300 120 290 Z" fill="url(#st-body)" />}
          {v === 1 && <circle cx="120" cy="385" r="82" fill="url(#st-body)" />}
          {v === 2 && <path d="M120 270 L200 460 L40 460 Z" fill="url(#st-body)" />}
          <Orn x={120} y={410} s={1.3} />
          <rect x="102" y="438" width="36" height="6" rx="2" fill="#f0e6cf" />
          {Array.from({ length: n }).map((_, i) => {
            const x = 120 + (i - (n - 1) / 2) * 5;
            return <line key={i} x1={x} y1="76" x2={x} y2="456" stroke="#f6f0e0" strokeWidth="1.2" />;
          })}
        </g>
      )}
      {d.type === 'ysqyshty' && (
        <g>
          <path d="M108 20 Q120 8 132 20 L134 80 L106 80 Z" fill={w.body} />
          <path d="M106 80 L134 80 L138 200 L102 200 Z" fill={w.body} />
          {v === 0 && <path d="M70 200 Q120 178 170 200 Q190 270 166 310 L74 310 Q50 270 70 200 Z" fill="#2a170a" />}
          {v === 1 && <ellipse cx="120" cy="258" rx="56" ry="62" fill="#2a170a" />}
          {v === 2 && <rect x="72" y="200" width="96" height="110" rx="22" fill="#2a170a" />}
          <path d="M74 310 L166 310 Q182 390 120 452 Q58 390 74 310 Z" fill="url(#st-body)" />
          <path d="M84 318 L156 318 Q166 380 120 432 Q74 380 84 318 Z" fill="#efe3c6" opacity=".85" />
          <Orn x={120} y={262} s={1.2} />
          {Array.from({ length: n }).map((_, i) => {
            const x = 120 + (i - (n - 1) / 2) * 8;
            return <line key={i} x1={x} y1="40" x2={x} y2="400" stroke="#d9cfb8" strokeWidth="1.5" />;
          })}
          <path d="M20 360 Q120 330 222 360" fill="none" stroke="#6b4423" strokeWidth="5" strokeLinecap="round" />
          <line x1="24" y1="364" x2="218" y2="364" stroke="#f4efe4" strokeWidth="1.3" />
        </g>
      )}
      {d.type === 'urlemeli' && (
        <g>
          {v === 1 ? (
            <g>
              <ellipse cx="120" cy="260" rx="78" ry="110" fill="url(#st-body)" />
              {[0, 1, 2, 3].map((i) => <circle key={i} cx={92 + i * 18} cy={230} r="6" fill="#1c0f06" />)}
              <circle cx="120" cy="300" r="7" fill="#1c0f06" />
              <path d="M110 150 L130 150 L126 128 L114 128 Z" fill={w.body} />
              <Orn x={120} y={340} s={1.3} />
            </g>
          ) : (
            <g>
              <rect x="104" y="40" width="32" height="410" rx="14" fill="url(#st-body)" />
              {Array.from({ length: v === 2 ? 6 : 3 }).map((_, i) => <circle key={i} cx="120" cy={v === 2 ? 220 + i * 34 : 300 + i * 40} r="6.5" fill="#1c0f06" />)}
              <Orn x={120} y={120} s={0.9} />
              <rect x="104" y="40" width="32" height="10" rx="4" fill="#e8c264" opacity=".8" />
            </g>
          )}
        </g>
      )}
      {d.type === 'urmaly' && (
        <g>
          {v === 1 ? (
            <g>
              <path d="M50 200 Q120 170 190 200 L176 400 Q120 430 64 400 Z" fill="url(#st-body)" />
              <ellipse cx="120" cy="200" rx="70" ry="22" fill="#efe3c6" />
              <Orn x={120} y={310} s={1.6} />
            </g>
          ) : (
            <g>
              <circle cx="120" cy="250" r={v === 2 ? 110 : 96} fill="url(#st-body)" />
              <circle cx="120" cy="250" r={v === 2 ? 98 : 84} fill="#efe3c6" />
              <Orn x={120} y={250} s={1.8} />
              {v === 2 && Array.from({ length: 10 }).map((_, i) => {
                const a = (i / 10) * Math.PI * 2;
                return <circle key={i} cx={120 + Math.cos(a) * 104} cy={250 + Math.sin(a) * 104} r="5" fill="#e8c264" />;
              })}
            </g>
          )}
          <line x1="170" y1="400" x2="215" y2="330" stroke="#6b4423" strokeWidth="6" strokeLinecap="round" />
          <circle cx="215" cy="328" r="9" fill="#a8322a" />
        </g>
      )}
    </svg>
  );
});

const VARIANTS: Record<InstType, string[]> = {
  shertpe: ['Тамшы шанақ', 'Дөңгелек шанақ', 'Үшбұрыш шанақ'],
  ysqyshty: ['Ожау шанақ', 'Сопақ шанақ', 'Төртбұрыш шанақ'],
  urlemeli: ['Түтік (3 тесік)', 'Сазды (ыдыс пішінді)', 'Түтік (6 тесік)'],
  urmaly: ['Дөңгелек', 'Құмыра пішінді', 'Сылдырмақты'],
};

function InstrumentTask({ onSaved }: { onSaved: () => void }) {
  const { progress, saveStudio } = useProgress();
  const prev = progress.studio.instrument;
  const [d, setD] = useState<InstDesign>({
    type: (str(prev, 'type') as InstType) || 'shertpe',
    variant: str(prev, 'variant') || '0',
    wood: str(prev, 'wood') || 'jangaq',
    ornament: str(prev, 'ornament') || 'qoshqar',
    strings: str(prev, 'strings') || '2',
    name: str(prev, 'name'),
    sound: str(prev, 'sound'),
    idea: str(prev, 'idea'),
  });
  const [saved, setSaved] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const set = (k: keyof InstDesign, v: string) => {
    setD((x) => ({ ...x, [k]: v }));
    setSaved(false);
  };
  const t = INST_TYPES.find((x) => x.id === d.type)!;
  const voice: VoiceId = d.type === 'urlemeli' && d.variant === '1' ? 'sazsyrnai' : (t.voice as VoiceId);
  const can = d.name.trim().length >= 2 && d.sound.trim().length >= 5;
  const png = async () => {
    if (!svg.current) return;
    const img = await svgToImage(svg.current);
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 960;
    c.getContext('2d')!.drawImage(img, 0, 0, 480, 960);
    downloadCanvas(
      renderCard({
        kicker: 'Менің ұлттық аспабым',
        title: `«${d.name}»`,
        image: c,
        fields: [
          ['Түрі', `${t.name} · ${VARIANTS[d.type][Number(d.variant)]}`],
          ['Ағашы мен өрнегі', `${INST_WOODS.find((x) => x.id === d.wood)?.name}, ${INST_ORNAMENTS.find((x) => x.id === d.ornament)?.name.toLowerCase()}`],
          ['Үні', d.sound],
          ['Идеям', d.idea],
        ],
      }),
      'menin-aspabym.png',
    );
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px),1fr]">
      <section className="glass grid place-items-center rounded-3xl p-5">
        <p className="font-display text-2xl text-gold-300">{d.name ? `«${d.name}»` : 'Менің аспабым'}</p>
        <InstrumentSvg ref={svg} d={d} />
        <button type="button" className="btn-ghost !py-1.5 text-sm" onClick={() => playDemo(voice)}><Volume2 size={15} /> Ұқсас үнді тыңдау</button>
        <p className="mt-1 text-center text-xs text-cream-100/50">Таңдаған түрге жақын аспаптың синтезделген жуық үні.</p>
      </section>
      <section className="glass grid content-start gap-4 rounded-3xl p-5 sm:p-6">
        <Chips label="Түрі" value={d.type} options={INST_TYPES} onPick={(v) => { set('type', v); set('variant', '0'); }} />
        <Chips label="Пішіні" value={d.variant} options={VARIANTS[d.type].map((name, i) => ({ id: String(i), name }))} onPick={(v) => set('variant', v)} />
        <Chips label="Ағашы" value={d.wood} options={INST_WOODS} onPick={(v) => set('wood', v)} />
        <Chips label="Ою-өрнегі" value={d.ornament} options={INST_ORNAMENTS} onPick={(v) => set('ornament', v)} />
        {(d.type === 'shertpe' || d.type === 'ysqyshty') && <Chips label="Ішек саны" value={d.strings} options={['2', '3', '4'].map((id) => ({ id, name: id }))} onPick={(v) => set('strings', v)} />}
        <Field label="Аспаптың атауы"><input value={d.name} maxLength={30} onChange={(e) => set('name', e.target.value)} className="input-glass w-full" placeholder="Мысалы: «Самал»" /></Field>
        <Field label="Үні қандай? Қалай ойналады?"><textarea value={d.sound} rows={2} onChange={(e) => set('sound', e.target.value)} className="input-glass w-full" placeholder="Мысалы: жұмсақ, сыңғырлаған үн; саусақпен шертіп ойналады" /></Field>
        <Field label="Идеям (неге осындай?)"><textarea value={d.idea} rows={2} onChange={(e) => set('idea', e.target.value)} className="input-glass w-full" placeholder="Мысалы: домбыра мен жетігенді біріктірдім…" /></Field>
        <SaveBar can={can} hint="Атауын және үнін жаз." saved={saved} onPng={png} onSave={() => { saveStudio('instrument', { ...d }); setSaved(true); onSaved(); }} />
      </section>
    </div>
  );
}

// ---------------- 2. Күйден туған сурет ----------------

function hornPath(g: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.beginPath();
  g.moveTo(0, 18);
  g.lineTo(0, -2);
  g.bezierCurveTo(2, -15, 18, -18, 20, -7);
  g.bezierCurveTo(21, 2, 11, 4, 10, -3);
  g.moveTo(0, -2);
  g.bezierCurveTo(-2, -15, -18, -18, -20, -7);
  g.bezierCurveTo(-21, 2, -11, 4, -10, -3);
  g.strokeStyle = color;
  g.lineWidth = 3.2;
  g.lineCap = 'round';
  g.stroke();
  g.restore();
}

function DrawingTask({ onSaved }: { onSaved: () => void }) {
  const { progress, saveStudio } = useProgress();
  const prev = progress.studio.drawing;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [kuiId, setKuiId] = useState(str(prev, 'kui') || kuis[0].id);
  const [title, setTitle] = useState(str(prev, 'title'));
  const [note, setNote] = useState(str(prev, 'note'));
  const [color, setColor] = useState('#e8c264');
  const [size, setSize] = useState(10);
  const [tool, setTool] = useState<'brush' | 'eraser' | 'stamp'>('brush');
  const [bg, setBg] = useState(str(prev, 'bg') || DRAW_BGS[0].color);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const undo = useRef<ImageData[]>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const kui = kuis.find((k) => k.id === kuiId)!;

  const ctx = () => canvas.current!.getContext('2d')!;
  const fill = (c: string) => {
    const g = ctx();
    g.fillStyle = c;
    g.fillRect(0, 0, 900, 600);
  };
  useEffect(() => {
    fill(bg);
    const url = localStorage.getItem(DRAWING_KEY);
    if (url) void dataUrlToImage(url).then((img) => ctx().drawImage(img, 0, 0, 900, 600)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 900, y: ((e.clientY - r.top) / r.height) * 600 };
  };
  const snapshot = () => {
    undo.current.push(ctx().getImageData(0, 0, 900, 600));
    if (undo.current.length > 15) undo.current.shift();
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    snapshot();
    const p = pos(e);
    setDirty(true);
    setSaved(false);
    if (tool === 'stamp') {
      hornPath(ctx(), p.x, p.y, size / 5, color);
      return;
    }
    last.current = p;
    const g = ctx();
    g.fillStyle = tool === 'eraser' ? bg : color;
    g.beginPath();
    g.arc(p.x, p.y, size / 2, 0, Math.PI * 2);
    g.fill();
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!last.current) return;
    const p = pos(e);
    const g = ctx();
    g.strokeStyle = tool === 'eraser' ? bg : color;
    g.lineWidth = size;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(last.current.x, last.current.y);
    g.lineTo(p.x, p.y);
    g.stroke();
    last.current = p;
  };
  const up = () => (last.current = null);

  const can = dirty || !!prev ? title.trim().length >= 2 : false;
  const save = () => {
    try {
      localStorage.setItem(DRAWING_KEY, canvas.current!.toDataURL('image/jpeg', 0.85));
    } catch {
      /* орын жетпесе — сурет тек PNG ретінде жүктеледі */
    }
    saveStudio('drawing', { kui: kuiId, title, note, bg });
    setSaved(true);
    onSaved();
  };
  const png = () =>
    downloadCanvas(
      renderCard({ kicker: 'Күйден туған сурет', title: title ? `«${title}»` : 'Менің суретім', image: canvas.current!, fields: [['Шабыт берген күй', `«${kui.name}» — ${kui.author}`], ['Суретім туралы', note]] }),
      'kuiden-tugan-suret.png',
    );

  return (
    <div className="grid gap-6 xl:grid-cols-[1.6fr,1fr]">
      <section className="glass rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          {([['brush', Brush, 'Қылқалам'], ['eraser', Eraser, 'Өшіргіш'], ['stamp', Stamp, 'Ою мөрі']] as const).map(([id, I, name]) => (
            <button key={id} type="button" aria-pressed={tool === id} onClick={() => setTool(id)} className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold ${tool === id ? 'border-transparent bg-gold-400 text-night-950' : 'border-white/15 text-cream-50/85'}`}><I size={15} /> {name}</button>
          ))}
          <span className="mx-1 h-6 w-px bg-white/10" />
          {[4, 10, 22, 40].map((s) => (
            <button key={s} type="button" aria-label={`Қалыңдығы ${s}`} aria-pressed={size === s} onClick={() => setSize(s)} className={`grid h-9 w-9 place-items-center rounded-full border ${size === s ? 'border-gold-400' : 'border-white/15'}`}>
              <span className="rounded-full bg-cream-50" style={{ width: Math.max(4, s / 2), height: Math.max(4, s / 2) }} />
            </button>
          ))}
          <button type="button" className="icon-btn ml-auto" aria-label="Болдырмау" onClick={() => { const d = undo.current.pop(); if (d) ctx().putImageData(d, 0, 0); }}><Undo2 size={16} /></button>
          <button type="button" className="icon-btn" aria-label="Тазалау" onClick={() => { snapshot(); fill(bg); setDirty(true); }}><Trash2 size={16} /></button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {DRAW_COLORS.map((c) => (
            <button key={c} type="button" aria-label={`Түс ${c}`} aria-pressed={color === c} onClick={() => { setColor(c); if (tool === 'eraser') setTool('brush'); }} className={`h-8 w-8 rounded-full border-2 transition ${color === c ? 'scale-110 border-gold-300' : 'border-white/20'}`} style={{ background: c }} />
          ))}
          <span className="ml-auto flex flex-wrap items-center gap-1.5 text-xs text-cream-100/60">
            Фон:
            {DRAW_BGS.map((b) => (
              <button key={b.id} type="button" onClick={() => { snapshot(); setBg(b.color); fill(b.color); setDirty(true); }} className={`rounded-full border px-2 py-1 ${bg === b.color ? 'border-gold-400 text-cream-50' : 'border-white/15'}`}>{b.name}</button>
            ))}
          </span>
        </div>
        <canvas
          ref={canvas}
          width={900}
          height={600}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerLeave={up}
          className="mt-3 w-full touch-none rounded-2xl border border-white/10"
          style={{ cursor: tool === 'stamp' ? 'copy' : 'crosshair', aspectRatio: '3 / 2' }}
          aria-label="Сурет салатын алаң"
        />
      </section>
      <section className="glass grid content-start gap-4 rounded-3xl p-5 sm:p-6">
        <Field label="Шабыт беретін күй">
          <select value={kuiId} onChange={(e) => setKuiId(e.target.value)} className="select-glass w-full">
            {kuis.map((k) => <option key={k.id} value={k.id}>«{k.name}» — {k.author}</option>)}
          </select>
        </Field>
        <ul className="grid gap-1 text-sm text-cream-50/85">
          {kui.music.map((m) => <li key={m} className="flex gap-2"><span className="text-sky-300">♪</span>{m}</li>)}
        </ul>
        <AudioSlot id={`kui:${kui.id}`} title={kui.name} src={kui.audio} />
        <Field label="Суреттің атауы"><input value={title} maxLength={40} onChange={(e) => { setTitle(e.target.value); setSaved(false); }} className="input-glass w-full" placeholder="Мысалы: «Шапқан тұлпарлар»" /></Field>
        <Field label="Күйдің қай белгісін бейнеледің?"><textarea value={note} rows={3} onChange={(e) => { setNote(e.target.value); setSaved(false); }} className="input-glass w-full" placeholder="Мысалы: жылдам ырғақты — шапқан аттармен, жігерді — қызыл түспен бердім" /></Field>
        <SaveBar can={can} hint="Сурет салып, атын жаз." saved={saved} onPng={png} onSave={save} />
      </section>
    </div>
  );
}

// ---------------- 3. Менің алғашқы әуенім ----------------

function MelodyTask({ onSaved }: { onSaved: () => void }) {
  const { progress, saveStudio } = useProgress();
  const prev = progress.studio.melody;
  const [cid, setCid] = useState(str(prev, 'composition') || progress.compositions[0]?.id || '');
  const [story, setStory] = useState(str(prev, 'story'));
  const [saved, setSaved] = useState(false);
  const [playing, setPlaying] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const c = progress.compositions.find((x) => x.id === cid);
  if (!progress.compositions.length)
    return (
      <section className="glass rounded-3xl p-8 text-center">
        <p className="text-cream-100/80">Бұл тапсырма үшін алдымен зертханадағы конструкторда өз әуеніңді жасап, сақта.</p>
        <Link to="/lab?tab=constructor" className="btn-gold mt-4 inline-flex">Конструкторға өту</Link>
      </section>
    );
  const can = !!c && story.trim().length >= 10;
  return (
    <section className="glass mx-auto grid max-w-3xl gap-4 rounded-3xl p-5 sm:p-6">
      <Field label="Әуенді таңда">
        <select value={cid} onChange={(e) => { setCid(e.target.value); setSaved(false); }} className="select-glass w-full">
          {progress.compositions.map((x) => <option key={x.id} value={x.id}>«{x.title}»</option>)}
        </select>
      </Field>
      {c && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 p-3">
          <button
            type="button"
            className="btn-gold !py-1.5"
            onClick={() => {
              if (playing) {
                stop.current?.();
                setPlaying(false);
              } else {
                setPlaying(true);
                stop.current = playLoop(() => c, () => {}, { once: true, onEnd: () => setPlaying(false) });
              }
            }}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />} {playing ? 'Тоқтату' : 'Тыңдау'}
          </button>
          <span className="text-sm text-cream-100/70">{MELODY_VOICES.find((v) => v.id === c.voice)?.name} · {c.tempo} BPM · {c.steps / 4} такт{c.idea ? ` · ${c.idea}` : ''}</span>
        </div>
      )}
      <Field label="Әуенімнің тарихы: неден шабыттандым, кімге арнадым?"><textarea value={story} rows={4} onChange={(e) => { setStory(e.target.value); setSaved(false); }} className="input-glass w-full" placeholder="Бұл әуенді…" /></Field>
      <SaveBar
        can={can}
        hint="Әуеніңнің тарихын жаз."
        saved={saved}
        onSave={() => { saveStudio('melody', { composition: cid, title: c?.title ?? '', story }); setSaved(true); onSaved(); }}
        onPng={() => c && downloadCanvas(renderCard({ kicker: 'Менің алғашқы әуенім', title: `«${c.title}»`, fields: [['Аспап мен қарқын', `${MELODY_VOICES.find((v) => v.id === c.voice)?.name}, ${c.tempo} BPM, ${c.steps / 4} такт (2/4)`], ['Құндылығы', c.idea], ['Әуенімнің тарихы', story]] }), 'menin-auenim.png')}
      />
    </section>
  );
}

// ---------------- 4. Ұлттық оркестр ----------------

function OrchestraTask({ onSaved }: { onSaved: () => void }) {
  const { progress, saveStudio } = useProgress();
  const prev = progress.studio.orchestra;
  const [roles, setRoles] = useState<Record<string, string>>(() => {
    const r: Record<string, string> = {};
    arr(prev, 'members').forEach((m) => {
      const [id, role] = m.split(':');
      r[id] = role;
    });
    return r;
  });
  const [name, setName] = useState(str(prev, 'name'));
  const [motto, setMotto] = useState(str(prev, 'motto'));
  const [saved, setSaved] = useState(false);
  const [intro, setIntro] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const members = Object.entries(roles);
  const can = members.length >= 4 && name.trim().length >= 2;
  const playIntro = () => {
    timers.current.forEach(clearTimeout);
    let t = 0;
    members.forEach(([id]) => {
      timers.current.push(window.setTimeout(() => { setIntro(id); playDemo(id as VoiceId); }, t));
      t += 2200;
    });
    timers.current.push(window.setTimeout(() => setIntro(null), t));
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr,1fr]">
      <section className="glass rounded-3xl p-5">
        <p className="text-sm text-cream-100/70">Аспапты басып оркестрге қос, содан кейін оның рөлін таңда.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {instruments.map((x) => {
            const on = !!roles[x.id];
            return (
              <div key={x.id} className={`rounded-2xl border p-3 transition ${on ? 'border-gold-400/60 bg-gold-400/10' : 'border-white/10'} ${intro === x.id ? 'ring-2 ring-sky-300' : ''}`}>
                <button type="button" aria-pressed={on} onClick={() => { setRoles((r) => { const n = { ...r }; if (on) delete n[x.id]; else n[x.id] = ORCH_ROLES[0]; return n; }); setSaved(false); }} className="flex w-full items-center justify-between text-left">
                  <span><span className="block font-semibold text-cream-50">{x.name}</span><span className="text-xs text-cream-100/55">{x.group}</span></span>
                  <span className={`grid h-6 w-6 place-items-center rounded-full border ${on ? 'border-transparent bg-gold-400 text-night-950' : 'border-white/25'}`}>{on && <Check size={14} />}</span>
                </button>
                {on && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {ORCH_ROLES.map((r) => (
                      <button key={r} type="button" onClick={() => { setRoles((o) => ({ ...o, [x.id]: r })); setSaved(false); }} className={`rounded-full px-2 py-0.5 text-xs font-semibold ${roles[x.id] === r ? 'bg-sky-300 text-night-950' : 'bg-white/5 text-cream-100/70'}`}>{r}</button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
      <section className="glass grid content-start gap-4 rounded-3xl p-5 sm:p-6">
        <p className="text-sm text-cream-100/70">Құрамы: <b className="text-gold-300">{members.length}</b> аспап (кемінде 4).</p>
        {members.length > 0 && (
          <button type="button" className="btn-ghost !py-1.5 text-sm" onClick={playIntro}><Volume2 size={15} /> Мүшелермен таныстыру (кезекпен)</button>
        )}
        <Field label="Оркестрдің атауы"><input value={name} maxLength={40} onChange={(e) => { setName(e.target.value); setSaved(false); }} className="input-glass w-full" placeholder="Мысалы: «Жас толқын»" /></Field>
        <Field label="Ұраны немесе неге осы құрам?"><textarea value={motto} rows={3} onChange={(e) => { setMotto(e.target.value); setSaved(false); }} className="input-glass w-full" placeholder="Мысалы: бірлігіміз — үнімізде!" /></Field>
        <p className="text-xs text-cream-100/50">Дыбыстар — синтезделген жуық үн, нақты аспаптың жазбасы емес.</p>
        <SaveBar
          can={can}
          hint="Кемінде 4 аспап таңдап, атын жаз."
          saved={saved}
          onSave={() => { saveStudio('orchestra', { name, motto, members: members.map(([id, r]) => `${id}:${r}`) }); setSaved(true); onSaved(); }}
          onPng={() => downloadCanvas(renderCard({ kicker: 'Менің ұлттық оркестрім', title: `«${name}»`, fields: [['Құрамы', members.map(([id, r]) => `${instrumentById(id)?.name} — ${r.toLowerCase()}`).join('; ')], ['Ұраны', motto]] }), 'menin-orkestrim.png')}
        />
      </section>
    </div>
  );
}

// ---------------- 5–6. Мәтіндік тапсырмалар ----------------

function TextTask({ task, fields, minKey, onSaved }: { task: StudioTaskId; fields: { k: string; label: string; ph: string; rows?: number }[]; minKey: string; onSaved: () => void }) {
  const { progress, saveStudio } = useProgress();
  const prev = progress.studio[task];
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.k, str(prev, f.k)])));
  const [saved, setSaved] = useState(false);
  const t = taskById(task)!;
  const can = fields.every((f) => (v[f.k] ?? '').trim().length >= (f.k === minKey ? 10 : 2));
  return (
    <section className="glass mx-auto grid max-w-3xl gap-4 rounded-3xl p-5 sm:p-6">
      {fields.map((f) => (
        <Field key={f.k} label={f.label}>
          {f.rows ? (
            <textarea value={v[f.k]} rows={f.rows} onChange={(e) => { setV({ ...v, [f.k]: e.target.value }); setSaved(false); }} className="input-glass w-full" placeholder={f.ph} />
          ) : (
            <input value={v[f.k]} maxLength={60} onChange={(e) => { setV({ ...v, [f.k]: e.target.value }); setSaved(false); }} className="input-glass w-full" placeholder={f.ph} />
          )}
        </Field>
      ))}
      <SaveBar
        can={can}
        hint="Барлық өрісті толтыр."
        saved={saved}
        onSave={() => { saveStudio(task, { ...v }); setSaved(true); onSaved(); }}
        onPng={() => downloadCanvas(renderCard({ kicker: t.title, title: v[fields[0].k] ? `«${v[fields[0].k]}»` : t.title, fields: fields.slice(1).map((f) => [f.label, v[f.k]]) }), `${task}.png`)}
      />
    </section>
  );
}

const FAMILY_FIELDS = [
  { k: 'song', label: 'Әннің атауы', ph: 'Мысалы: «Әлди-әлди» немесе «Ақ бантик»' },
  { k: 'who', label: 'Оны кім айтады? Қашан айтылады?', ph: 'Әжем мерекеде…', rows: 2 },
  { k: 'story', label: 'Бұл ән сен үшін неге қымбат? Естелік жаз', ph: 'Бұл әнді естігенде…', rows: 4 },
];
const AMANAT_FIELDS = [
  { k: 'title', label: 'Жобаның атауы', ph: 'Мысалы: «Әр үйде — бір домбыра»' },
  { k: 'goal', label: 'Мақсаты', ph: 'Жобаның мақсаты…', rows: 2 },
  { k: 'actions', label: 'Не істейміз? (қадамдар)', ph: '1) … 2) … 3) …', rows: 4 },
  { k: 'result', label: 'Күтілетін нәтиже', ph: 'Нәтижесінде…', rows: 2 },
];

// ---------------- Портфолио ----------------

function workSummary(id: StudioTaskId, d: StudioData, compTitle?: string): [string, string][] {
  switch (id) {
    case 'instrument':
      return [['Атауы', `«${str(d, 'name')}»`], ['Түрі', INST_TYPES.find((x) => x.id === str(d, 'type'))?.name ?? ''], ['Үні', str(d, 'sound')], ['Идеясы', str(d, 'idea')]];
    case 'drawing':
      return [['Атауы', `«${str(d, 'title')}»`], ['Күй', kuis.find((k) => k.id === str(d, 'kui'))?.name ?? ''], ['Сипаттамасы', str(d, 'note')]];
    case 'melody':
      return [['Әуен', `«${compTitle ?? str(d, 'title')}»`], ['Тарихы', str(d, 'story')]];
    case 'orchestra':
      return [['Атауы', `«${str(d, 'name')}»`], ['Құрамы', arr(d, 'members').map((m) => { const [i, r] = m.split(':'); return `${instrumentById(i)?.name} (${r.toLowerCase()})`; }).join(', ')], ['Ұраны', str(d, 'motto')]];
    case 'familySong':
      return [['Ән', `«${str(d, 'song')}»`], ['Кім, қашан айтады', str(d, 'who')], ['Естелік', str(d, 'story')]];
    case 'amanat':
      return [['Жоба', `«${str(d, 'title')}»`], ['Мақсаты', str(d, 'goal')], ['Қадамдар', str(d, 'actions')], ['Нәтижесі', str(d, 'result')]];
  }
}

function Portfolio() {
  const { progress } = useProgress();
  const drawing = useMemo(() => localStorage.getItem(DRAWING_KEY), []);
  const done = STUDIO_TASKS.filter((t) => progress.studio[t.id]);
  if (!done.length)
    return (
      <section className="glass rounded-3xl p-8 text-center">
        <FolderOpen size={40} className="mx-auto text-[#ffc58c]" />
        <p className="mt-3 text-cream-100/80">Портфолио әзірге бос. Кез келген тапсырманы орындап, сақта.</p>
      </section>
    );
  return (
    <div className="grid gap-5">
      <div className="no-print flex flex-wrap items-center gap-3">
        <button type="button" className="btn-gold" onClick={() => window.print()}><Printer size={17} /> Басып шығару / PDF</button>
        <p className="text-sm text-cream-100/60">Ашылған терезеде «PDF ретінде сақтау» (Save as PDF) таңдасаң, портфолио PDF файл болып сақталады.</p>
      </div>
      <div className="print-sheet grid gap-4 md:grid-cols-2">
        <div className="hidden print:block print:col-span-2">
          <h1 className="text-2xl font-bold">Шығармашылық портфолио</h1>
          <p className="text-sm">«Ұлттық әуен: құндылықтар үні» · {new Date().toLocaleDateString('kk-KZ')}</p>
        </div>
        {done.map((t) => (
          <article key={t.id} className="print-card glass break-inside-avoid rounded-3xl p-5">
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: t.color }}>{t.title}</p>
            {t.id === 'drawing' && drawing && <img src={drawing} alt="Күйден туған сурет" className="mt-3 w-full rounded-xl" />}
            {t.id === 'instrument' && <div className="mt-2 grid place-items-center"><InstrumentSvg d={{ type: str(progress.studio.instrument, 'type') as InstType, variant: str(progress.studio.instrument, 'variant'), wood: str(progress.studio.instrument, 'wood'), ornament: str(progress.studio.instrument, 'ornament'), strings: str(progress.studio.instrument, 'strings'), name: '', sound: '', idea: '' }} /></div>}
            <dl className="mt-3 grid gap-2">
              {workSummary(t.id, progress.studio[t.id], progress.compositions.find((c) => c.id === str(progress.studio[t.id], 'composition'))?.title)
                .filter(([, v]) => v && v !== '«»')
                .map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs font-semibold text-cream-100/55">{k}</dt>
                    <dd className="whitespace-pre-line text-sm text-cream-50/90">{v}</dd>
                  </div>
                ))}
            </dl>
          </article>
        ))}
      </div>
    </div>
  );
}

// ---------------- Бет ----------------

type Tab = StudioTaskId | 'portfolio';

export default function StudioPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as Tab | null;
  const tab: Tab = raw === 'portfolio' || taskById(raw) ? (raw as Tab) : 'instrument';
  const { visitWorld, progress } = useProgress();
  const [, force] = useState(0);
  const count = studioCount(progress);

  useEffect(() => {
    visitWorld('studio');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tab]);

  const task = taskById(tab);
  const onSaved = () => force((x) => x + 1);
  const guide = studioGuide(task, progress.level);

  return (
    <div className="page">
      <Link to="/world/studio" className="no-print inline-flex items-center gap-1 text-sm text-cream-100/70 hover:text-gold-300">
        <ArrowLeft size={15} /> «Жас шығармашыл ұрпақ» әлеміне оралу
      </Link>
      <div className="no-print mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker" style={{ color: '#ffc58c' }}>8-әлем · шығармашылық студия</p>
          <h1 className="font-display text-4xl text-cream-50 sm:text-5xl">Жас шығармашыл ұрпақ</h1>
        </div>
      </div>
      <nav className="no-print mt-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-night-900/60 p-1.5 scrollbar-none" role="tablist">
        {STUDIO_TASKS.map((t, i) => {
          const on = tab === t.id;
          const done = !!progress.studio[t.id];
          return (
            <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => setParams({ tab: t.id })} className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${on ? 'bg-gradient-to-br from-gold-300 to-gold-500 text-night-950' : 'text-cream-100/75 hover:bg-white/5 hover:text-cream-50'}`}>
              <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${on ? 'bg-night-950/20' : 'bg-white/10'}`}>{done ? <Check size={12} /> : i + 1}</span>
              {t.short}
            </button>
          );
        })}
        <button type="button" role="tab" aria-selected={tab === 'portfolio'} onClick={() => setParams({ tab: 'portfolio' })} className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${tab === 'portfolio' ? 'bg-gradient-to-br from-gold-300 to-gold-500 text-night-950' : 'text-cream-100/75 hover:bg-white/5'}`}>
          <FolderOpen size={16} /> Портфолио ({count})
        </button>
      </nav>
      <div className="no-print mt-6 max-w-2xl">
        <Guide key={tab} lines={guide} title={task?.title} />
      </div>
      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
        {tab === 'instrument' && <InstrumentTask onSaved={onSaved} />}
        {tab === 'drawing' && <DrawingTask onSaved={onSaved} />}
        {tab === 'melody' && <MelodyTask onSaved={onSaved} />}
        {tab === 'orchestra' && <OrchestraTask onSaved={onSaved} />}
        {tab === 'familySong' && <TextTask task="familySong" fields={FAMILY_FIELDS} minKey="story" onSaved={onSaved} />}
        {tab === 'amanat' && <TextTask task="amanat" fields={AMANAT_FIELDS} minKey="actions" onSaved={onSaved} />}
        {tab === 'portfolio' && <Portfolio />}
      </motion.div>
      {!progress.badges.includes('shygarmashyl') && (
        <p className="no-print mt-8 flex items-start gap-2 text-sm text-cream-100/60">
          <Info size={16} className="mt-0.5 shrink-0 text-sky-300" />
          «Жас шығармашыл» марапаты: орындалған тапсырма {count}/{STUDIO_BADGE.tasksMin}.
        </p>
      )}
      {progress.badges.includes('shygarmashyl') && (
        <p className="no-print mt-8 flex items-center gap-2 text-sm text-gold-300"><Sparkles size={16} /> «Жас шығармашыл» марапаты алынды!</p>
      )}
    </div>
  );
}
