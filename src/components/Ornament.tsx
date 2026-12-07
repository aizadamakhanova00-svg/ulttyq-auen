// Қошқар мүйіз ою-өрнегінің SVG нұсқасы (3D сахнадағы пішінмен бірдей қисықтар)

const HORN =
  'M0 55 L0 -5 M0 -5 C5 -45 55 -55 60 -20 C62 5 32 12 30 -8 C29 -20 42 -24 45 -12 M0 -5 C-5 -45 -55 -55 -60 -20 C-62 5 -32 12 -30 -8 C-29 -20 -42 -24 -45 -12';

export function RamHorn({ className = '', strokeWidth = 7 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="-72 -66 144 128" className={className} aria-hidden="true">
      <path d={HORN} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Логотип: ою шеңберіндегі қошқар мүйіз */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-80 -80 160 160" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="lg-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e2a3" />
          <stop offset="1" stopColor="#c8962e" />
        </linearGradient>
      </defs>
      <circle r="74" fill="none" stroke="url(#lg-gold)" strokeWidth="5" />
      <circle r="64" fill="none" stroke="url(#lg-gold)" strokeWidth="1.5" opacity=".6" />
      {Array.from({ length: 8 }).map((_, i) => (
        <rect key={i} x="-4" y="-73" width="8" height="8" transform={`rotate(${i * 45 + 22.5}) rotate(45 0 -69)`} fill="url(#lg-gold)" />
      ))}
      <g transform="translate(0 6) scale(.78)">
        <path d={HORN} fill="none" stroke="url(#lg-gold)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Бөлімдер арасындағы оюлы сызық */
export function OrnamentDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 text-gold-400/80 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-gold-400/60" />
      <RamHorn className="h-6 w-7" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold-400/60" />
    </div>
  );
}
