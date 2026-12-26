// Mãos em camadas: palma e dedos podem ficar atrás ou na frente do objeto segurado.
import { type Ctx, type P, type Traco, TAU, girar, p, escurecer, clarear } from './base.ts';

export type MaoId = 'aberta' | 'relaxada' | 'punho' | 'aponta' | 'pinca' | 'segura' | 'borda' | 'plana' | 'joia' | 'toque';
export type CamadaMao = 'tudo' | 'tras' | 'frente';

interface Dedo { pts: P[]; w: number }
interface Desenho {
  palma: { x: number; y: number; rx: number; ry: number };
  dedos: Dedo[];
  polegar: Dedo;
  /** O que passa na frente do objeto. */
  frente: 'dedos' | 'polegar' | 'nada';
  /** Ponto de contato: onde o objeto encosta. */
  pega: P;
}

const d = (w: number, ...n: number[]): Dedo => {
  const pts: P[] = [];
  for (let i = 0; i < n.length; i += 2) pts.push(p(n[i], n[i + 1]));
  return { pts, w };
};

// +x aponta para a frente do antebraço; o polegar fica em -y.
const MAOS: Record<MaoId, Desenho> = {
  aberta: {
    palma: { x: 24, y: 0, rx: 27, ry: 25 },
    dedos: [d(16, 38, -13, 62, -24, 84, -33), d(16, 44, -4, 72, -8, 96, -11), d(16, 43, 7, 69, 9, 91, 11), d(14, 34, 17, 54, 25, 72, 32)],
    polegar: d(17, 12, -17, 20, -38, 34, -54), frente: 'nada', pega: p(46, 0),
  },
  relaxada: {
    palma: { x: 23, y: 0, rx: 26, ry: 23 },
    dedos: [d(16, 38, -11, 60, -12, 75, -3), d(16, 42, -2, 66, 1, 79, 11), d(16, 38, 8, 59, 14, 69, 24), d(14, 30, 16, 46, 25, 53, 34)],
    polegar: d(16, 14, -15, 32, -28, 50, -27), frente: 'nada', pega: p(60, 6),
  },
  punho: {
    palma: { x: 28, y: 1, rx: 31, ry: 28 },
    dedos: [d(17, 44, -17, 54, -11), d(17, 50, -5, 58, 1), d(17, 48, 8, 55, 13), d(15, 40, 19, 46, 23)],
    polegar: d(17, 16, -20, 36, -22, 50, -10), frente: 'nada', pega: p(40, 0),
  },
  aponta: {
    palma: { x: 25, y: 2, rx: 28, ry: 25 },
    dedos: [d(16, 38, -12, 72, -16, 104, -17), d(16, 44, 0, 56, 6, 47, 12), d(16, 42, 10, 52, 17, 43, 20), d(14, 34, 19, 42, 25, 35, 27)],
    polegar: d(16, 14, -16, 34, -30, 50, -26), frente: 'nada', pega: p(110, -17),
  },
  toque: {
    palma: { x: 25, y: 2, rx: 28, ry: 25 },
    dedos: [d(16, 38, -12, 66, -12, 90, 0), d(16, 44, 0, 60, 8, 54, 18), d(16, 42, 10, 54, 19, 46, 25), d(14, 34, 19, 43, 28, 36, 31)],
    polegar: d(16, 14, -16, 34, -30, 52, -28), frente: 'nada', pega: p(96, 4),
  },
  pinca: {
    palma: { x: 24, y: 0, rx: 27, ry: 24 },
    dedos: [d(16, 38, -10, 66, -8, 84, -20), d(15, 43, 0, 68, 5, 82, 0), d(15, 40, 10, 62, 18, 74, 17), d(13, 32, 18, 50, 29, 60, 31)],
    polegar: d(17, 14, -17, 42, -36, 78, -30), frente: 'polegar', pega: p(82, -24),
  },
  segura: {
    palma: { x: 24, y: 0, rx: 27, ry: 27 },
    dedos: [d(18, 30, -21, 60, -21), d(18, 34, -6, 66, -6), d(18, 34, 9, 64, 9), d(16, 30, 23, 56, 23)],
    polegar: d(18, 14, -20, 30, -40, 52, -42), frente: 'dedos', pega: p(42, 0),
  },
  borda: {
    palma: { x: 22, y: 2, rx: 27, ry: 26 },
    dedos: [d(16, 38, -14, 66, -16, 88, -14), d(16, 43, -1, 72, 0, 94, 2), d(16, 41, 11, 68, 14, 88, 17), d(14, 34, 21, 56, 28, 72, 32)],
    polegar: d(18, 12, -16, 36, -26, 60, -18), frente: 'polegar', pega: p(46, 0),
  },
  plana: {
    palma: { x: 26, y: 2, rx: 32, ry: 19 },
    dedos: [d(15, 46, -8, 76, -11, 102, -11), d(15, 50, -1, 80, -2, 106, -1), d(15, 46, 7, 74, 8, 98, 9)],
    polegar: d(16, 16, -12, 34, -27, 52, -30), frente: 'nada', pega: p(58, -14),
  },
  joia: {
    palma: { x: 28, y: 4, rx: 30, ry: 27 },
    dedos: [d(17, 44, -12, 56, -8), d(17, 50, 1, 58, 5), d(17, 47, 13, 54, 16), d(15, 38, 23, 45, 25)],
    polegar: d(19, 18, -16, 22, -40, 24, -64), frente: 'nada', pega: p(40, 0),
  },
};

export const pegaDaMao = (id: MaoId) => MAOS[id].pega;

function tracarDedo(ctx: Ctx, dd: Dedo, extra: number) {
  const [a, ...r] = dd.pts;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  if (r.length === 1) ctx.lineTo(r[0].x, r[0].y);
  else if (r.length === 2) ctx.quadraticCurveTo(r[0].x, r[0].y, r[1].x, r[1].y);
  else for (const q of r) ctx.lineTo(q.x, q.y);
  ctx.lineWidth = dd.w + extra;
  ctx.stroke();
}

export interface PartesMao { pulso: P; angulo: number; escala: number; lado: 1 | -1; id: MaoId }

/** Pinta uma passada (contorno ou cor) das partes pedidas da mão. */
export function passadaMao(ctx: Ctx, m: PartesMao, camada: CamadaMao, cor: string, extra: number) {
  const g = MAOS[m.id];
  const dedosNaFrente = g.frente === 'dedos', polegarNaFrente = g.frente === 'polegar';
  const comPalma = camada !== 'frente';
  const comDedos = camada === 'tudo' || (camada === 'frente') === dedosNaFrente;
  const comPolegar = camada === 'tudo' || (camada === 'frente') === polegarNaFrente;
  ctx.save();
  ctx.translate(m.pulso.x, m.pulso.y);
  ctx.rotate(m.angulo);
  ctx.scale(m.escala, m.escala * m.lado);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = cor;
  ctx.fillStyle = cor;
  if (comPalma) {
    ctx.beginPath();
    ctx.ellipse(g.palma.x, g.palma.y, g.palma.rx + extra / 2, g.palma.ry + extra / 2, 0, 0, TAU);
    ctx.fill();
  }
  if (comDedos) for (const dd of g.dedos) tracarDedo(ctx, dd, extra);
  if (comPolegar) tracarDedo(ctx, g.polegar, extra);
  ctx.restore();
}

/** Vincos entre os dedos e unhas (só no traço detalhado). */
export function detalhesMao(ctx: Ctx, m: PartesMao, camada: CamadaMao, pele: string, tr: Traco) {
  const g = MAOS[m.id];
  const dedosVisiveis = camada === 'tudo' || (camada === 'frente') === (g.frente === 'dedos');
  if (!dedosVisiveis) return;
  ctx.save();
  ctx.translate(m.pulso.x, m.pulso.y);
  ctx.rotate(m.angulo);
  ctx.scale(m.escala, m.escala * m.lado);
  ctx.lineCap = 'round';
  ctx.strokeStyle = tr.id === 'simples' ? tr.contorno : escurecer(pele, 0.4);
  ctx.lineWidth = tr.id === 'simples' ? 3.6 : 2;
  for (let i = 1; i < g.dedos.length; i++) {
    const a = g.dedos[i - 1].pts, b = g.dedos[i].pts;
    const m0 = p((a[0].x + b[0].x) / 2, (a[0].y + b[0].y) / 2);
    const m1 = p((a[1].x + b[1].x) / 2, (a[1].y + b[1].y) / 2);
    const afasta = Math.hypot(a[1].x - b[1].x, a[1].y - b[1].y);
    if (afasta > 19) continue; // dedos abertos já têm contorno próprio
    ctx.beginPath();
    ctx.moveTo(m0.x + 5, m0.y);
    ctx.lineTo(m1.x, m1.y);
    ctx.stroke();
  }
  if (tr.id === 'detalhado' && m.id !== 'punho' && m.id !== 'joia') {
    ctx.fillStyle = clarear(pele, 0.42);
    for (const dd of g.dedos) {
      const u = dd.pts[dd.pts.length - 1], v = dd.pts[dd.pts.length - 2];
      const a = Math.atan2(u.y - v.y, u.x - v.x);
      ctx.beginPath();
      ctx.ellipse(u.x, u.y, 5.5, 4, a, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Leva um ponto do sistema da mão para o mundo. */
export const pontoDaMao = (m: PartesMao, q: P): P => {
  const v = girar(p(q.x * m.escala, q.y * m.escala * m.lado), m.angulo);
  return p(m.pulso.x + v.x, m.pulso.y + v.y);
};
