import type { SceneId } from '../data/kui';

// «Күйді сезін!» әдісіне арналған 6 стильдендірілген табиғат көрінісі (SVG).

const HORSE =
  'M10 30 C14 22 24 20 34 22 L52 22 C58 16 62 10 68 8 L73 6 L75 9 L71 12 C73 15 74 18 72 22 L66 22 C64 26 64 30 62 34 L67 46 L63 47 L56 36 C50 38 42 38 36 36 L29 46 L25 45 L28 34 C22 35 17 37 13 43 L9 41 C11 36 10 33 10 30 Z M10 30 C5 30 2 34 0 38 C4 36 7 34 10 33 Z';

function Yurt({ x, y, s = 1, glow = false }: { x: number; y: number; s?: number; glow?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-14 0 L-14 -9 Q0 -22 14 -9 L14 0 Z" fill="#f4ead2" />
      <rect x="-14" y="-10" width="28" height="2.4" fill="#a8322a" />
      <rect x="-3.5" y="-7" width="7" height="7" fill={glow ? '#ffd977' : '#9c4a1d'} />
    </g>
  );
}

export function FeelSceneArt({ id, className = '' }: { id: SceneId; className?: string }) {
  const common = { viewBox: '0 0 240 150', className, preserveAspectRatio: 'xMidYMid slice' as const, 'aria-hidden': true };
  switch (id) {
    case 'dala':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id="fs-dala" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3b82c4" />
              <stop offset="0.7" stopColor="#bfe0f0" />
              <stop offset="1" stopColor="#f3d98b" />
            </linearGradient>
          </defs>
          <rect width="240" height="150" fill="url(#fs-dala)" />
          <circle cx="185" cy="45" r="16" fill="#fff4c9" />
          <circle cx="185" cy="45" r="28" fill="#fff4c9" opacity=".25" />
          <path d="M0 108 Q60 98 120 104 T240 100 L240 150 L0 150 Z" fill="#c9b26a" />
          <path d="M0 118 Q80 110 160 118 T240 114 L240 150 L0 150 Z" fill="#a8994f" />
          {Array.from({ length: 28 }).map((_, i) => (
            <path key={i} d={`M${i * 9 + 3} 150 q2 -12 5 -16`} stroke="#e9d9b2" strokeWidth="1.2" fill="none" opacity=".7" />
          ))}
          <path d="M70 40 l8 4 l8 -4" stroke="#1a2d63" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'jailau':
      return (
        <svg {...common}>
          <rect width="240" height="150" fill="#8fd0ef" />
          <path d="M0 90 L40 40 L70 75 L110 25 L150 70 L185 35 L240 85 L240 150 L0 150 Z" fill="#7d8fa8" />
          <path d="M100 37 L110 25 L120 37 L113 34 L107 38 Z M175 45 L185 35 L195 46 L188 43 Z" fill="#f4f7fb" />
          <path d="M0 100 Q60 80 120 96 T240 92 L240 150 L0 150 Z" fill="#6fa04a" />
          <path d="M0 118 Q70 104 140 116 T240 112 L240 150 L0 150 Z" fill="#5e8a3a" />
          <Yurt x={72} y={110} s={1.1} />
          <Yurt x={104} y={113} s={0.8} />
          {[[30, 130, '#f4d35e'], [150, 128, '#e9724c'], [190, 136, '#f7f3e3'], [60, 140, '#c05570'], [210, 124, '#f4d35e']].map(([x, y, c], i) => (
            <circle key={i} cx={x as number} cy={y as number} r="2.4" fill={c as string} />
          ))}
        </svg>
      );
    case 'tulpar':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id="fs-tul" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f0a35e" />
              <stop offset="1" stopColor="#f8dca0" />
            </linearGradient>
          </defs>
          <rect width="240" height="150" fill="url(#fs-tul)" />
          <path d="M0 110 Q80 96 160 108 T240 104 L240 150 L0 150 Z" fill="#b07a3a" />
          {[[40, 70, 0.9], [100, 62, 1.05], [165, 74, 0.85]].map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
              <path d={HORSE} fill="#3a2410" />
            </g>
          ))}
          {Array.from({ length: 10 }).map((_, i) => (
            <circle key={i} cx={20 + i * 22} cy={118 + (i % 3) * 3} r={6 + (i % 4) * 2} fill="#e9d9b2" opacity=".55" />
          ))}
          {[30, 50, 70].map((y, i) => (
            <path key={i} d={`M0 ${y} h${30 + i * 10}`} stroke="#fff4c9" strokeWidth="1.5" opacity=".6" strokeLinecap="round" />
          ))}
        </svg>
      );
    case 'koldi':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id="fs-kol" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f6c9d1" />
              <stop offset="1" stopColor="#cfe6f2" />
            </linearGradient>
          </defs>
          <rect width="240" height="150" fill="url(#fs-kol)" />
          <path d="M0 80 Q60 66 120 76 T240 72 L240 88 L0 88 Z" fill="#8aa5b8" />
          <rect y="86" width="240" height="64" fill="#9cc8de" />
          <ellipse cx="120" cy="96" rx="30" ry="3" fill="#fff" opacity=".6" />
          {[0, 1, 2].map((i) => (
            <ellipse key={i} cx="120" cy={112 + i * 10} rx={40 + i * 22} ry={3 + i} fill="none" stroke="#fff" opacity={0.5 - i * 0.12} />
          ))}
          {Array.from({ length: 9 }).map((_, i) => (
            <path key={i} d={`M${12 + i * 5} 150 q${i % 2 ? 3 : -2} -26 ${i % 2 ? 6 : 1} -${34 + (i % 3) * 8}`} stroke="#4d6b3a" strokeWidth="1.6" fill="none" />
          ))}
          <path d="M170 60 q8 -6 16 0 q8 -6 16 0" stroke="#fff" strokeWidth="2" fill="none" />
        </svg>
      );
    case 'tun':
      return (
        <svg {...common}>
          <rect width="240" height="150" fill="#0a1430" />
          {Array.from({ length: 34 }).map((_, i) => (
            <circle key={i} cx={(i * 53) % 240} cy={(i * 29) % 90} r={i % 5 ? 0.8 : 1.4} fill="#fff" opacity={0.5 + (i % 3) * 0.2} />
          ))}
          <circle cx="180" cy="40" r="18" fill="#f4ead2" />
          <circle cx="188" cy="34" r="16" fill="#0a1430" />
          <path d="M0 100 Q50 80 110 96 T240 90 L240 150 L0 150 Z" fill="#11204a" />
          <path d="M0 120 Q80 108 160 120 T240 116 L240 150 L0 150 Z" fill="#050b1f" />
          <Yurt x={70} y={118} s={1.2} glow />
          <circle cx="70" cy="112" r="16" fill="#ffd977" opacity=".12" />
        </svg>
      );
    case 'anyz':
      return (
        <svg {...common}>
          <defs>
            <radialGradient id="fs-any" cx="0.5" cy="0.45" r="0.6">
              <stop offset="0" stopColor="#5b4aa0" />
              <stop offset="1" stopColor="#140f33" />
            </radialGradient>
          </defs>
          <rect width="240" height="150" fill="url(#fs-any)" />
          <path d="M0 105 L50 60 L85 90 L130 45 L175 88 L210 62 L240 85 L240 150 L0 150 Z" fill="#241a52" />
          <path d="M0 125 Q80 112 160 124 T240 120 L240 150 L0 150 Z" fill="#0e0a26" />
          <g transform="translate(92 70) scale(0.8)">
            <circle cx="40" cy="25" r="34" fill="#ffd977" opacity=".15" />
            <path d={HORSE} fill="#e8c264" />
            <path d="M70 8 q-2 -10 3 -16 M73 8 q2 -9 8 -13" stroke="#e8c264" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </g>
          {Array.from({ length: 16 }).map((_, i) => (
            <circle key={i} cx={30 + ((i * 37) % 190)} cy={20 + ((i * 23) % 70)} r="1.3" fill="#c5b4ff" opacity=".7" />
          ))}
        </svg>
      );
  }
}
