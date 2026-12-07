import { FlaskConical, Guitar, Landmark, Mic, Music, Palette, ShieldCheck, Tent, type LucideProps } from 'lucide-react';
import type { World } from '../data/worlds';

const map = { Music, Guitar, Landmark, Mic, Tent, FlaskConical, ShieldCheck, Palette };

export function WorldIcon({ name, ...rest }: { name: World['icon'] } & LucideProps) {
  const Cmp = map[name];
  return <Cmp {...rest} />;
}
