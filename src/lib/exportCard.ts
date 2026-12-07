// Шығармашылық жұмысты PNG карточка ретінде сызу және жүктеу (бәрі құрылғыда, ешқайда жіберілмейді).

export function svgToImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const xml = new XMLSerializer().serializeToString(svg);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  });
}

export function dataUrlToImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number) {
  const out: string[] = [];
  for (const para of text.split(/\n+/)) {
    let line = '';
    for (const w of para.split(/\s+/).filter(Boolean)) {
      const t = line ? `${line} ${w}` : w;
      if (g.measureText(t).width > maxW && line) {
        out.push(line);
        line = w;
      } else line = t;
    }
    if (line) out.push(line);
  }
  return out;
}

export interface CardSpec {
  kicker: string;
  title: string;
  fields: [string, string][];
  image?: CanvasImageSource & { width: number; height: number };
  author?: string;
}

/** 1200 px енді, мазмұнға қарай биіктігі өзгеретін карточка */
export function renderCard(spec: CardSpec) {
  const W = 1200;
  const pad = 80;
  const measure = document.createElement('canvas').getContext('2d')!;
  const imgW = spec.image ? 440 : 0;
  const textX = spec.image ? pad + imgW + 50 : pad;
  const textW = W - textX - pad;
  // Алдымен биіктікті есептеу
  let h = 250;
  const blocks = spec.fields
    .filter(([, v]) => v && v.trim())
    .map(([k, v]) => {
      measure.font = '400 26px Montserrat, "Segoe UI", sans-serif';
      const lines = wrap(measure, v, textW);
      const bh = 40 + lines.length * 36 + 22;
      h += bh;
      return { k, lines, bh };
    });
  const imgH = spec.image ? Math.min(760, (spec.image.height / spec.image.width) * imgW) : 0;
  const H = Math.max(h + 120, 250 + imgH + 140, 620);

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0a1430');
  bg.addColorStop(1, '#14245a');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#e8c264';
  g.lineWidth = 4;
  g.strokeRect(28, 28, W - 56, H - 56);
  g.lineWidth = 1.5;
  g.strokeRect(44, 44, W - 88, H - 88);

  g.fillStyle = '#9fd8f0';
  g.font = '700 22px Montserrat, "Segoe UI", sans-serif';
  g.fillText(spec.kicker.toUpperCase(), pad, 120);
  g.fillStyle = '#fbf6ea';
  g.font = '700 54px "Playfair Display", Georgia, serif';
  const tl = wrap(g, spec.title, W - pad * 2);
  tl.slice(0, 2).forEach((l, i) => g.fillText(l, pad, 185 + i * 60));
  let y = 250 + (tl.length > 1 ? 60 : 0);

  if (spec.image) {
    g.save();
    g.fillStyle = 'rgba(255,255,255,.04)';
    g.fillRect(pad - 10, y - 10, imgW + 20, imgH + 20);
    g.drawImage(spec.image, pad, y, imgW, imgH);
    g.restore();
  }
  for (const b of blocks) {
    g.fillStyle = '#e8c264';
    g.font = '700 24px Montserrat, "Segoe UI", sans-serif';
    g.fillText(b.k, textX, y + 28);
    g.fillStyle = '#f4ead2';
    g.font = '400 26px Montserrat, "Segoe UI", sans-serif';
    b.lines.forEach((l, i) => g.fillText(l, textX, y + 66 + i * 36));
    y += b.bh;
  }
  g.fillStyle = 'rgba(244,234,210,.55)';
  g.font = '400 20px Montserrat, "Segoe UI", sans-serif';
  const d = new Date();
  const foot = `${spec.author ? spec.author + ' · ' : ''}${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()} · «Ұлттық әуен: құндылықтар үні» шығармашылық студиясы`;
  g.fillText(foot, pad, H - 70);
  return c;
}

export function downloadCanvas(c: HTMLCanvasElement, name: string) {
  const a = document.createElement('a');
  a.download = name;
  a.href = c.toDataURL('image/png');
  a.click();
}
