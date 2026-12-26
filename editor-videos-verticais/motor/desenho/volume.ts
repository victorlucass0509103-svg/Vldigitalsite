// Projeção ortográfica simples: objetos com dobradiça giram de verdade em torno do eixo.
import { type Ctx, type P, type Traco, alfa, clarear, contornar, escurecer, p, poligono } from './base.ts';

export interface V3 { x: number; y: number; z: number }
export const v3 = (x: number, y: number, z: number): V3 => ({ x, y, z });
export const soma3 = (...vs: V3[]): V3 => vs.reduce((a, b) => v3(a.x + b.x, a.y + b.y, a.z + b.z), v3(0, 0, 0));
export const vezes = (a: V3, k: number): V3 => v3(a.x * k, a.y * k, a.z * k);

/** x para a direita, y para cima, z na direção de quem assiste. */
export interface Vista { origem: P; giro: number; altura: number; escala: number }

export function projetar(vi: Vista, q: V3): P {
  const c = Math.cos(vi.giro), s = Math.sin(vi.giro);
  const x = q.x * c + q.z * s;
  const z = -q.x * s + q.z * c;
  return p(vi.origem.x + x * vi.escala, vi.origem.y - (q.y * Math.cos(vi.altura) - z * Math.sin(vi.altura)) * vi.escala);
}
/** Quanto o ponto está perto da câmera. */
export function profundidade(vi: Vista, q: V3) {
  const z = -q.x * Math.sin(vi.giro) + q.z * Math.cos(vi.giro);
  return z * Math.cos(vi.altura) + q.y * Math.sin(vi.altura);
}

/** Bloco com três eixos próprios; u largura, v comprimento, w espessura (v e w giram com a dobradiça). */
export interface Bloco { canto: V3; u: V3; v: V3; w: V3; cor: string; raio?: number }

const FACES: [('u' | 'v' | 'w'), 0 | 1][] = [['u', 0], ['u', 1], ['v', 0], ['v', 1], ['w', 0], ['w', 1]];

function pontosFace(b: Bloco, eixo: 'u' | 'v' | 'w', lado: 0 | 1): V3[] {
  const o = lado ? soma3(b.canto, b[eixo]) : b.canto;
  const [a, c] = (['u', 'v', 'w'] as const).filter((e) => e !== eixo).map((e) => b[e]);
  return [o, soma3(o, a), soma3(o, a, c), soma3(o, c)];
}

export function desenharBloco(ctx: Ctx, tr: Traco, vi: Vista, b: Bloco, largura = tr.largura * 0.86) {
  const centro = soma3(b.canto, vezes(b.u, 0.5), vezes(b.v, 0.5), vezes(b.w, 0.5));
  const dc = profundidade(vi, centro);
  const luz = { u: [0.14, -0.05], v: [-0.1, 0.12], w: [-0.12, 0.02] } as Record<string, number[]>;
  const faces = FACES.map(([e, l]) => {
    const pts = pontosFace(b, e, l);
    const meio = soma3(...pts.map((q) => vezes(q, 0.25)));
    return { e, l, pts: pts.map((q) => projetar(vi, q)), d: profundidade(vi, meio) - dc };
  }).filter((f) => f.d > 1e-4);
  const cc = tr.id === 'simples' ? tr.contorno : escurecer(b.cor, 0.5);
  // contorno externo primeiro, depois as faces
  for (const f of faces) contornar(ctx, tr, () => poligono(ctx, f.pts, b.raio ?? 0), largura * 2, cc);
  for (const f of faces.sort((a, z) => a.d - z.d)) {
    const k = luz[f.e][f.l];
    poligono(ctx, f.pts, b.raio ?? 0);
    ctx.fillStyle = k > 0 ? clarear(b.cor, k) : escurecer(b.cor, -k * 1.8);
    ctx.fill();
    ctx.lineWidth = largura * 0.42; ctx.lineJoin = 'round';
    ctx.strokeStyle = alfa(tr.contorno, tr.id === 'simples' ? 0.55 : 0.25); ctx.stroke();
  }
}

/** Aplica ao contexto a transformação que leva o retângulo (0,0)-(larg,alt) para uma face do objeto. */
export function naFace(ctx: Ctx, vi: Vista, topoEsq: V3, topoDir: V3, baseEsq: V3, larg: number, alt: number, f: () => void) {
  const a = projetar(vi, topoEsq), b = projetar(vi, topoDir), c = projetar(vi, baseEsq);
  ctx.save();
  ctx.transform((b.x - a.x) / larg, (b.y - a.y) / larg, (c.x - a.x) / alt, (c.y - a.y) / alt, a.x, a.y);
  f();
  ctx.restore();
}
