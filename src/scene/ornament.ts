import * as THREE from 'three';

// «Қошқар мүйіз» — қазақ ою-өрнегінің негізгі элементі.
// Пішін бір орталық сабақтан екі жаққа бұралған мүйіздерден тұрады.

/** 2D канвасқа бір қошқар мүйіз мотивін салу (центрі 0,0, өлшемі ~ s). */
export function drawRamHorn(g: CanvasRenderingContext2D, s: number) {
  g.beginPath();
  g.moveTo(0, s * 0.55);
  g.lineTo(0, -s * 0.05);
  for (const dir of [-1, 1]) {
    g.moveTo(0, -s * 0.05);
    g.bezierCurveTo(dir * s * 0.05, -s * 0.45, dir * s * 0.55, -s * 0.55, dir * s * 0.6, -s * 0.2);
    g.bezierCurveTo(dir * s * 0.62, s * 0.05, dir * s * 0.32, s * 0.12, dir * s * 0.3, -s * 0.08);
    g.bezierCurveTo(dir * s * 0.29, -s * 0.2, dir * s * 0.42, -s * 0.24, dir * s * 0.45, -s * 0.12);
  }
  g.stroke();
}

/** Жерге төселетін жарқыраған оюлы шеңбер текстурасы */
export function makeOrnamentRingTexture(color = '#f3d98b', size = 1024) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const R = size / 2;
  g.translate(R, R);
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.shadowColor = color;
  g.shadowBlur = size * 0.012;

  const ring = (r: number, w: number, a = 1) => {
    g.globalAlpha = a;
    g.lineWidth = w;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  };
  ring(R * 0.96, size * 0.006);
  ring(R * 0.9, size * 0.003, 0.7);
  ring(R * 0.56, size * 0.005);
  ring(R * 0.5, size * 0.0025, 0.6);

  const n = 12;
  g.lineWidth = size * 0.006;
  for (let i = 0; i < n; i++) {
    g.save();
    g.rotate((i / n) * Math.PI * 2);
    g.translate(0, -R * 0.73);
    g.globalAlpha = 1;
    drawRamHorn(g, R * 0.24);
    g.restore();
    // Шеңбер арасындағы кішкене ромбылар
    g.save();
    g.rotate(((i + 0.5) / n) * Math.PI * 2);
    g.translate(0, -R * 0.93);
    g.globalAlpha = 0.9;
    g.beginPath();
    g.moveTo(0, -R * 0.025);
    g.lineTo(R * 0.02, 0);
    g.lineTo(0, R * 0.025);
    g.lineTo(-R * 0.02, 0);
    g.closePath();
    g.stroke();
    g.restore();
  }
  // Ішкі шеңбердегі кішірек өрнек
  g.lineWidth = size * 0.004;
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((i / 8) * Math.PI * 2);
    g.translate(0, -R * 0.36);
    g.globalAlpha = 0.75;
    drawRamHorn(g, R * 0.13);
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Порталдың ішіндегі жұмсақ радиалды жарық */
export function makeGlowTexture(hex: string, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const col = new THREE.Color(hex);
  const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, `rgba(255,255,255,0.95)`);
  grd.addColorStop(0.25, `rgba(${rgb},0.8)`);
  grd.addColorStop(0.7, `rgba(${rgb},0.25)`);
  grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Қошқар мүйіздің 3D пішіні (ExtrudeGeometry үшін), биіктігі ~1 */
export function ramHornShape(): THREE.Shape[] {
  const shapes: THREE.Shape[] = [];
  const w = 0.07;
  for (const dir of [-1, 1]) {
    const pts: THREE.Vector2[] = [];
    const curve = new THREE.CubicBezierCurve(
      new THREE.Vector2(0, 0),
      new THREE.Vector2(dir * 0.05, 0.45),
      new THREE.Vector2(dir * 0.55, 0.55),
      new THREE.Vector2(dir * 0.6, 0.2),
    );
    const curve2 = new THREE.CubicBezierCurve(
      new THREE.Vector2(dir * 0.6, 0.2),
      new THREE.Vector2(dir * 0.62, -0.05),
      new THREE.Vector2(dir * 0.32, -0.12),
      new THREE.Vector2(dir * 0.3, 0.08),
    );
    pts.push(...curve.getPoints(20), ...curve2.getPoints(14).slice(1));
    // Сызықты жуандату: нормаль бойынша екі жаққа ығыстыру
    const left: THREE.Vector2[] = [];
    const right: THREE.Vector2[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const t = new THREE.Vector2().subVectors(b, a).normalize();
      const n = new THREE.Vector2(-t.y, t.x).multiplyScalar(w * (1 - (i / pts.length) * 0.55));
      left.push(pts[i].clone().add(n));
      right.push(pts[i].clone().sub(n));
    }
    const shape = new THREE.Shape([...left, ...right.reverse()]);
    shapes.push(shape);
  }
  // Орталық сабақ
  const stem = new THREE.Shape();
  stem.moveTo(-w * 0.8, -0.55);
  stem.lineTo(w * 0.8, -0.55);
  stem.lineTo(w * 0.8, 0.02);
  stem.lineTo(-w * 0.8, 0.02);
  stem.closePath();
  shapes.push(stem);
  return shapes;
}
