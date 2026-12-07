// Дала бедерінің процедуралық биіктік функциясы (сыртқы кітапханасыз).

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function valueNoise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  const u = smooth(xf);
  const v = smooth(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x: number, y: number, oct = 4) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * valueNoise(x * freq, y * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return sum;
}

/** Өзен арнасының нүктелері (x, z) */
export const RIVER: [number, number][] = [
  [-210, -150],
  [-120, -95],
  [-70, -60],
  [-44, -24],
  [-34, 8],
  [-40, 40],
  [-26, 78],
  [-8, 130],
  [10, 220],
];

function distToRiver(x: number, z: number) {
  let best = Infinity;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, az] = RIVER[i];
    const [bx, bz] = RIVER[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const px = ax + dx * t;
    const pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) best = d;
  }
  return best;
}

export const WATER_LEVEL = -0.35;

export function terrainHeight(x: number, z: number) {
  const r = Math.hypot(x, z);
  // Орталық алаң тегіс, шетке қарай жайдақ қырқалар
  const flat = Math.min(1, Math.max(0, (r - 18) / 40));
  let h = (fbm(x * 0.018, z * 0.018) - 0.45) * 9 * flat;
  h += Math.max(0, r - 120) * 0.08 * fbm(x * 0.01 + 3, z * 0.01 + 7);
  // Өзен арнасы
  const d = distToRiver(x, z);
  const bank = Math.min(1, d / 9);
  h = h * bank + (1 - bank) * -1.3;
  return h;
}
