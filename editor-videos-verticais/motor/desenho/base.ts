// Ferramentas de animação e pintura. Sem DOM e sem Node: funciona nos dois lados.

export type Ctx = CanvasRenderingContext2D;
export interface P { x: number; y: number }
export type Ease = (t: number) => number;

export const TAU = Math.PI * 2;
export const rad = (g: number) => (g * Math.PI) / 180;
export const p = (x: number, y: number): P => ({ x, y });
export const limitar = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mistura = (a: number, b: number, t: number) => a + (b - a) * t;
export const misturaP = (a: P, b: P, t: number): P => ({ x: mistura(a.x, b.x, t), y: mistura(a.y, b.y, t) });
export const soma = (a: P, b: P): P => ({ x: a.x + b.x, y: a.y + b.y });
export const girar = (v: P, a: number): P => ({
  x: v.x * Math.cos(a) - v.y * Math.sin(a),
  y: v.x * Math.sin(a) + v.y * Math.cos(a),
});
export const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
export const angulo = (a: P, b: P) => Math.atan2(b.y - a.y, b.x - a.x);

// ---------- curvas de tempo ----------
export const linear: Ease = (t) => t;
export const suave: Ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
export const entra: Ease = (t) => t * t * t;
export const sai: Ease = (t) => 1 - Math.pow(1 - t, 3);
export const saiForte: Ease = (t) => 1 - Math.pow(1 - t, 5);
export const passa: Ease = (t) => {
  const c = 1.55;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
export const antecipa: Ease = (t) => {
  const c = 1.4;
  return (c + 1) * t * t * t - c * t * t;
};
export const elastico: Ease = (t) =>
  t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 9 - 0.75) * (TAU / 3)) + 1;
export const quica: Ease = (t) => {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};

/** Progresso 0–1 de t dentro de [de, ate]. */
export const faixa = (t: number, de: number, ate: number, e: Ease = suave) =>
  ate <= de ? (t >= ate ? 1 : 0) : e(limitar((t - de) / (ate - de)));

/** Sobe entre de e ate, segura, e desce entre volta e fim. */
export const janela = (t: number, de: number, ate: number, volta: number, fim: number, e: Ease = suave) =>
  faixa(t, de, ate, e) * (1 - faixa(t, volta, fim, e));

export type Chave = [t: number, v: number, e?: Ease];
/** Valor em t numa sequência de chaves; a curva pertence ao trecho que chega à chave. */
export function chaves(t: number, ks: Chave[]): number {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i][0]) {
      const [t0, v0] = ks[i - 1];
      const [t1, v1, e] = ks[i];
      return mistura(v0, v1, faixa(t, t0, t1, e ?? suave));
    }
  }
  return ks[ks.length - 1][1];
}

export type ChaveP = [t: number, v: P, e?: Ease];
/** Caminho entre pontos; arco opcional levanta o meio do trajeto. */
export function chavesP(t: number, ks: ChaveP[], arco = 0): P {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i][0]) {
      const [t0, v0] = ks[i - 1];
      const [t1, v1, e] = ks[i];
      const k = faixa(t, t0, t1, e ?? suave);
      const q = misturaP(v0, v1, k);
      if (arco) q.y -= Math.sin(limitar(k) * Math.PI) * arco * limitar(dist(v0, v1) / 220);
      return q;
    }
  }
  return ks[ks.length - 1][1];
}

// ---------- acaso repetível ----------
export function sorteador(semente: number) {
  let s = (semente >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function acaso(semente: number, i = 0) {
  let t = (semente * 374761393 + i * 668265263) >>> 0;
  t = Math.imul(t ^ (t >>> 13), 1274126177);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}
/** Ruído suave entre -1 e 1. */
export function ondular(x: number, semente = 1) {
  const i = Math.floor(x), f = x - i;
  return mistura(acaso(semente, i) * 2 - 1, acaso(semente, i + 1) * 2 - 1, suave(f));
}

// ---------- cor ----------
function partes(c: string): [number, number, number] {
  if (c[0] === '#') {
    const h = c.length === 4 ? c.slice(1).split('').map((x) => x + x).join('') : c.slice(1);
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const m = c.match(/[\d.]+/g)!;
  return [+m[0], +m[1], +m[2]];
}
const memoCor = new Map<string, string>();
export function misturarCor(a: string, b: string, t: number) {
  const k = `${a}|${b}|${t.toFixed(3)}`;
  let r = memoCor.get(k);
  if (!r) {
    const x = partes(a), y = partes(b);
    r = `rgb(${x.map((v, i) => Math.round(mistura(v, y[i], t))).join(',')})`;
    if (memoCor.size > 6000) memoCor.clear();
    memoCor.set(k, r);
  }
  return r;
}
export const clarear = (c: string, t: number) => misturarCor(c, '#ffffff', t);
export const escurecer = (c: string, t: number) => misturarCor(c, '#1b1026', t);
export function alfa(c: string, a: number) {
  const [r, g, b] = partes(c);
  return `rgba(${r},${g},${b},${a})`;
}

// ---------- formas ----------
export function comEstado(ctx: Ctx, f: () => void) {
  ctx.save();
  try { f(); } finally { ctx.restore(); }
}

export function retangulo(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[] = 0) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
export function elipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0, a0 = 0, a1 = TAU) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, a0, a1);
}
export function poligono(ctx: Ctx, pts: P[], raio = 0) {
  ctx.beginPath();
  if (!raio) {
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath();
    return;
  }
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], ant = pts[(i + n - 1) % n];
    const d0 = dist(ant, a) || 1, d1 = dist(a, b) || 1;
    const q0 = misturaP(a, ant, Math.min(raio, d0 / 2) / d0), q1 = misturaP(a, b, Math.min(raio, d1 / 2) / d1);
    if (i) ctx.lineTo(q0.x, q0.y); else ctx.moveTo(q0.x, q0.y);
    ctx.quadraticCurveTo(a.x, a.y, q1.x, q1.y);
  }
  ctx.closePath();
}
/** Membro em dois ossos com a junta macia, em qualquer dobra. */
export function membro(ctx: Ctx, a: P, junta: P, b: P, macio: number) {
  const d0 = dist(a, junta) || 1, d1 = dist(junta, b) || 1, t = Math.min(macio, d0 * 0.7, d1 * 0.7);
  const q0 = misturaP(junta, a, t / d0), q1 = misturaP(junta, b, t / d1);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(q0.x, q0.y);
  ctx.quadraticCurveTo(junta.x, junta.y, q1.x, q1.y);
  ctx.lineTo(b.x, b.y);
}
/** Curva suave que passa por todos os pontos. */
export function curvaPor(ctx: Ctx, pts: P[], fechada = false, tensao = 0.5) {
  const n = pts.length;
  const em = (i: number) => (fechada ? pts[(i + n) % n] : pts[limitar(i, 0, n - 1)]);
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  const fim = fechada ? n : n - 1;
  for (let i = 0; i < fim; i++) {
    const a = em(i - 1), b = em(i), c = em(i + 1), d = em(i + 2);
    const k = tensao / 3 * 2;
    ctx.bezierCurveTo(b.x + (c.x - a.x) * k / 2, b.y + (c.y - a.y) * k / 2, c.x - (d.x - b.x) * k / 2, c.y - (d.y - b.y) * k / 2, c.x, c.y);
  }
  if (fechada) ctx.closePath();
}

/** Estilo do traço: simples (contorno a nanquim) ou detalhado (volume e luz). */
export interface Traco {
  id: 'simples' | 'detalhado';
  contorno: string;
  largura: number;
}
export const TRACO_SIMPLES: Traco = { id: 'simples', contorno: '#2a1a2e', largura: 7 };
export const TRACO_DETALHADO: Traco = { id: 'detalhado', contorno: '#3a2434', largura: 3.2 };

export interface OpcoesPintura {
  /** Pintura extra recortada pela forma (sombra, luz, estampa). */
  dentro?: () => void;
  contorno?: boolean;
  largura?: number;
  corContorno?: string;
}

/** Preenche o caminho, aplica a pintura interna e contorna. `caminho` recria o contorno a cada chamada. */
export function pintar(ctx: Ctx, tr: Traco, caminho: () => void, cor: string | CanvasGradient, o: OpcoesPintura = {}) {
  caminho();
  ctx.fillStyle = cor;
  ctx.fill();
  if (o.dentro) {
    ctx.save();
    caminho();
    ctx.clip();
    o.dentro();
    ctx.restore();
  }
  if (o.contorno !== false) contornar(ctx, tr, caminho, o.largura, o.corContorno);
}

export function contornar(ctx: Ctx, tr: Traco, caminho: () => void, largura?: number, cor?: string) {
  caminho();
  ctx.lineWidth = largura ?? tr.largura;
  ctx.strokeStyle = cor ?? tr.contorno;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** Sombra em lua para formas arredondadas: usar dentro de um recorte. */
export function sombraLua(ctx: Ctx, tr: Traco, cx: number, cy: number, r: number, dx: number, dy: number, cor: string, forca = 0.3) {
  const g = ctx.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, r);
  const macio = tr.id === 'detalhado' ? 0.55 : 0.93;
  g.addColorStop(0, alfa(cor, 0));
  g.addColorStop(macio, alfa(cor, 0));
  g.addColorStop(tr.id === 'detalhado' ? 1 : 0.95, alfa(cor, forca));
  g.addColorStop(1, alfa(cor, forca));
  ctx.fillStyle = g;
  ctx.fillRect(cx - r * 4, cy - r * 4, r * 8, r * 8);
}

/** Faixa de sombra reta (dura no traço simples, macia no detalhado). */
export function sombraReta(ctx: Ctx, tr: Traco, de: P, ate: P, cor: string, forca = 0.25, area = 3000) {
  const g = ctx.createLinearGradient(de.x, de.y, ate.x, ate.y);
  if (tr.id === 'detalhado') {
    g.addColorStop(0, alfa(cor, 0));
    g.addColorStop(1, alfa(cor, forca));
  } else {
    g.addColorStop(0, alfa(cor, 0));
    g.addColorStop(0.5, alfa(cor, 0));
    g.addColorStop(0.505, alfa(cor, forca));
    g.addColorStop(1, alfa(cor, forca));
  }
  ctx.fillStyle = g;
  ctx.fillRect(-area, -area, area * 2, area * 2);
}

/** Sombra de contato: elipse macia sobre a superfície. */
export function sombraChao(ctx: Ctx, x: number, y: number, rx: number, ry: number, forca = 0.35, cor = '#3a1d2b') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, Math.max(0.02, ry / rx));
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, alfa(cor, forca));
  g.addColorStop(0.55, alfa(cor, forca * 0.55));
  g.addColorStop(1, alfa(cor, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

/** Luz macia circular. */
export function brilho(ctx: Ctx, x: number, y: number, r: number, cor: string, forca = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alfa(cor, forca));
  g.addColorStop(0.5, alfa(cor, forca * 0.35));
  g.addColorStop(1, alfa(cor, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
