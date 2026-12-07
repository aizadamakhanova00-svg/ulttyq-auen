import { forwardRef } from 'react';
import type { DombyraDesign } from '../store/progress';

// Домбыраның 2D сызбасы (viewBox 220×560). «Домбыра шебері» ойыны мен «Менің домбырам» тапсырмасында қолданылады.

export const BP_W = 220;
export const BP_H = 560;

const BODY: Record<DombyraDesign['shape'], { d: string; top: number }> = {
  tamshy: { d: 'M110 318 C140 330 185 400 182 460 C180 515 145 540 110 540 C75 540 40 515 38 460 C35 400 80 330 110 318 Z', top: 318 },
  qalaq: { d: 'M110 318 C152 334 172 384 172 452 C172 520 150 540 110 540 C70 540 48 520 48 452 C48 384 68 334 110 318 Z', top: 318 },
  dongelek: { d: 'M110 362 C160 362 186 410 186 456 C186 506 150 540 110 540 C70 540 34 506 34 456 C34 410 60 362 110 362 Z', top: 362 },
};

export const WOODS: Record<DombyraDesign['wood'], { body: string; top: string; neck: string; label: string }> = {
  qongyr: { body: '#7a4a24', top: '#d2a36a', neck: '#5a3418', label: 'Қоңыр жаңғақ' },
  ashyq: { body: '#b98552', top: '#ecd3a5', neck: '#8a5a33', label: 'Ашық үйеңкі' },
  qara: { body: '#3f230f', top: '#c08850', neck: '#2a170a', label: 'Қою өрік' },
};

const ORN: Record<DombyraDesign['ornament'], string> = {
  // Қошқар мүйіз
  qoshqar: 'M0 18 L0 -2 M0 -2 C2 -15 18 -18 20 -7 C21 2 11 4 10 -3 M0 -2 C-2 -15 -18 -18 -20 -7 C-21 2 -11 4 -10 -3',
  // Түйе табан: төрт жапырақты өрнек
  tuie: 'M0 -16 C8 -16 8 -4 0 -2 C-8 -4 -8 -16 0 -16 Z M0 16 C8 16 8 4 0 2 C-8 4 -8 16 0 16 Z M-16 0 C-16 8 -4 8 -2 0 C-4 -8 -16 -8 -16 0 Z M16 0 C16 8 4 8 2 0 C4 -8 16 -8 16 0 Z',
  // Құс қанаты
  qus: 'M0 6 C-6 -2 -14 -8 -22 -6 C-16 -2 -12 2 -10 6 C-16 4 -20 6 -22 10 C-12 12 -4 10 0 6 Z M0 6 C6 -2 14 -8 22 -6 C16 -2 12 2 10 6 C16 4 20 6 22 10 C12 12 4 10 0 6 Z',
};

export const ORNAMENT_LABELS: Record<DombyraDesign['ornament'], string> = {
  qoshqar: 'Қошқар мүйіз',
  tuie: 'Түйе табан',
  qus: 'Құс қанаты',
};

export const SHAPE_LABELS: Record<DombyraDesign['shape'], string> = {
  tamshy: 'Тамшы',
  qalaq: 'Қалақ',
  dongelek: 'Дөңгелек',
};

export const FRET_YS = [118, 150, 178, 205, 230, 253, 274, 293, 310];

interface Props {
  design?: Partial<DombyraDesign>;
  /** Ойын үшін: бөлік атаулары жасырын, тек сұлба */
  plain?: boolean;
  className?: string;
}

export const DombyraBlueprint = forwardRef<SVGSVGElement, Props>(function DombyraBlueprint({ design = {}, plain = false, className }, ref) {
  const shape = design.shape ?? 'tamshy';
  const wood = WOODS[design.wood ?? 'qongyr'];
  const strings = design.strings ?? 2;
  const body = BODY[shape];
  const xs = strings === 3 ? [103, 110, 117] : [105, 115];
  return (
    <svg ref={ref} viewBox={`0 0 ${BP_W} ${BP_H}`} className={className} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <radialGradient id="bp-body" cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor={wood.top} />
          <stop offset="1" stopColor={wood.body} />
        </radialGradient>
      </defs>
      {/* Бас пен құлақтар */}
      <rect x="96" y="18" width="28" height="64" rx="6" fill={wood.neck} />
      <g fill="#2e1a0b">
        <rect x="78" y="34" width="18" height="7" rx="3" />
        <circle cx="76" cy="37.5" r="7" />
        <rect x="124" y="58" width="18" height="7" rx="3" />
        <circle cx="144" cy="61.5" r="7" />
      </g>
      {/* Мойын */}
      <rect x="99" y="80" width="22" height={body.top - 70} fill={wood.neck} />
      {FRET_YS.map((y) => (
        <rect key={y} x="97" y={y} width="26" height="3" rx="1" fill="#e9dfc6" />
      ))}
      <rect x="98" y="82" width="24" height="4" fill="#f0e6cf" />
      {/* Шанақ пен бет қақпақ */}
      <path d={body.d} fill={wood.body} />
      <path d={body.d} fill="url(#bp-body)" transform="translate(110 440) scale(.92) translate(-110 -440)" />
      {/* Дыбыс тесіктері */}
      {Array.from({ length: 7 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return <circle key={i} cx={i === 6 ? 110 : 110 + Math.cos(a) * 9} cy={i === 6 ? 418 : 418 + Math.sin(a) * 9} r="2.6" fill="#1c0f06" />;
      })}
      {/* Өрнек */}
      {!plain && design.ornament && (
        <g transform="translate(110 466)">
          <path d={ORN[design.ornament]} fill={design.ornament === 'qoshqar' ? 'none' : '#e8c264'} stroke="#e8c264" strokeWidth={design.ornament === 'qoshqar' ? 3 : 0.8} strokeLinecap="round" />
        </g>
      )}
      {/* Тиек */}
      <rect x="94" y="500" width="32" height="7" rx="2" fill="#f0e6cf" />
      <rect x="104" y="528" width="12" height="8" rx="2" fill="#2e1a0b" />
      {/* Ішектер */}
      {xs.map((x) => (
        <line key={x} x1={x} y1="84" x2={x} y2="530" stroke="#f6f0e0" strokeWidth="1.3" />
      ))}
    </svg>
  );
});
