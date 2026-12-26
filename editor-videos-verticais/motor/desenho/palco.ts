// O palco reúne câmera, personagens e tempo da cena. Toda função aqui depende só do instante pedido.
import { ALTURA, ENVELOPE_HZ, LARGURA, type Cena, type Midia, type Produto, type Versao } from '../tipos.ts';
import { type Boca, bocaEm } from '../fala.ts';
import { type Ctx, type P, type Traco, acaso, faixa, limitar, mistura, ondular, p } from './base.ts';
import { type Modelo, modelo } from './elenco.ts';
import { EXPRESSOES, type Expressao, type ExpressaoId, misturarExpressao } from './expressao.ts';
import { type Esqueleto, type Pose, poseBase, resolver } from './pessoa.ts';

export type Desenhavel = CanvasImageSource & { width: number; height: number };
export interface Recursos {
  imagem(midiaId: string): Desenhavel | null;
  /** Quadro do clipe no tempo pedido (segundos dentro do arquivo). */
  clipe(midiaId: string, tempo: number): Desenhavel | null;
  tela(largura: number, altura: number): { canvas: Desenhavel; ctx: Ctx };
}

export interface Quadro {
  ctx: Ctx;
  /** Segundos dentro do movimento (continua de onde parou em cenas divididas). */
  t: number;
  /** Segundos dentro da cena: tempo das falas. */
  tl: number;
  dur: number;
  cena: Cena;
  versao: Versao;
  produto?: Produto;
  midias: Map<string, Midia>;
  recursos: Recursos;
  tr: Traco;
}

export const marca = (q: Quadro, nome: string, padrao: number) => q.cena.marcas[nome] ?? padrao;

/** Volume medido do áudio da fala; ausente quando ainda não há voz. */
export function volumeDaFala(midias: Map<string, Midia>, f: { midiaId?: string; corteDe?: number }): ((t: number) => number) | undefined {
  const env = f.midiaId ? midias.get(f.midiaId)?.envelope : undefined;
  if (!env?.length) return undefined;
  const de = f.corteDe ?? 0;
  return (t) => {
    const i = (de + t) * ENVELOPE_HZ, a = Math.floor(i);
    return mistura(env[limitar(a, 0, env.length - 1)] ?? 0, env[limitar(a + 1, 0, env.length - 1)] ?? 0, i - a);
  };
}

export interface Voz { boca: Boca | null; animo: number }
/** O que a boca de alguém faz agora e quanto o corpo acompanha a fala. */
export function vozDe(q: Quadro, quem: string): Voz {
  let boca: Boca | null = null, animo = 0;
  for (const f of q.cena.falas) {
    if (f.quem !== quem) continue;
    const t = q.tl - f.inicio;
    boca ??= bocaEm(f, t, volumeDaFala(q.midias, f));
    animo = Math.max(animo, faixa(t, -0.12, 0.08) * (1 - faixa(t, f.duracao, f.duracao + 0.2)));
  }
  return { boca, animo };
}

/** Piscadas espontâneas em intervalos irregulares. */
export function piscar(t: number, semente: number): number {
  const T = 3.1, i = Math.floor(t / T);
  let v = 0;
  for (const k of [i - 1, i]) {
    const ini = k * T + 0.5 + acaso(semente, k) * 2, d = t - ini;
    if (d > 0 && d < 0.19) v = Math.max(v, d < 0.07 ? d / 0.07 : 1 - (d - 0.07) / 0.12);
    if (acaso(semente + 7, k) > 0.72) { const e = d - 0.27; if (e > 0 && e < 0.17) v = Math.max(v, e < 0.07 ? e / 0.07 : 1 - (e - 0.07) / 0.1); }
  }
  return v;
}

/** Sequência de expressões: cada item entra no tempo indicado. */
export function rosto(t: number, ...seq: [t: number, id: ExpressaoId, transicao?: number][]): Expressao {
  let r: Expressao = EXPRESSOES[seq[0][1]];
  for (let i = 1; i < seq.length; i++) {
    const [em, id, tr] = seq[i];
    r = misturarExpressao(r, EXPRESSOES[id], faixa(t, em, em + (tr ?? 0.18)));
  }
  return r;
}

export interface Ator { s: Esqueleto; voz: Voz; m: Modelo }

/** Monta a pose com respiração, piscada e movimento de fala já aplicados. */
export function atuar(q: Quadro, quem: string, o: Partial<Pose> & { x: number; y: number }, op: { modelo?: string; piscaForcada?: number; semFala?: boolean } = {}): Ator {
  const it = q.versao.elenco.find((e) => e.id === quem);
  const m = modelo(op.modelo ?? it?.modelo ?? 'lia');
  const sem = [...quem].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) + q.cena.semente;
  const voz = op.semFala ? { boca: null, animo: 0 } : vozDe(q, quem);
  const base = poseBase(o);
  const a = voz.animo, abre = voz.boca?.abre ?? 0;
  const t = q.t;
  base.fala = voz.boca;
  base.nuque += abre * 0.16 * a + Math.sin(t * 1.9 + sem) * 0.02;
  base.tomba += Math.sin(t * 4.1 + sem) * 0.024 * a + ondular(t * 0.45, sem) * 0.012;
  base.y -= Math.sin(t * 2.2 + sem) * 1.6 * base.escala;
  base.amassa += Math.sin(t * 2.2 + sem) * 0.004 - abre * 0.012 * a;
  base.balanco += ondular(t * 0.9, sem + 3) * 0.25 + Math.sin(t * 4.1 + sem) * 0.3 * a;
  // olhos arregalados não piscam: a surpresa precisa ser lida
  base.pisca = Math.max(base.pisca, piscar(t, sem) * (1 - faixa(Math.max(base.expr.pe, base.expr.pd), 1.0, 1.12)), op.piscaForcada ?? 0);
  if (a > 0) base.expr = { ...base.expr, seA: base.expr.seA + abre * 0.22 * a, sdA: base.expr.sdA + abre * 0.22 * a };
  return { s: resolver(m, base), voz, m };
}

export interface Camera { x: number; y: number; z: number; r?: number }

export const misturaCam = (a: Camera, b: Camera, k: number): Camera => ({
  x: mistura(a.x, b.x, k), y: mistura(a.y, b.y, k), z: Math.exp(mistura(Math.log(a.z), Math.log(b.z), k)), r: mistura(a.r ?? 0, b.r ?? 0, k),
});

/** Sequência de enquadramentos com movimento contínuo. */
export function cameras(t: number, seq: [t: number, c: Camera, dur?: number][]): Camera {
  let r = seq[0][1];
  for (let i = 1; i < seq.length; i++) {
    const [em, c, d] = seq[i];
    r = misturaCam(r, c, faixa(t, em, em + (d ?? 0.7)));
  }
  return r;
}

/** Desenha o conteúdo através da câmera, com o ajuste manual da cena. */
export function filmar(q: Quadro, c: Camera, f: () => void, tremor = 0) {
  const { ctx, t } = q, aj = q.cena.camera;
  // “refazer a cena”: outro enquadramento para a mesma ação
  const vis = q.cena.visual, vr = 'params' in vis ? Number(vis.params.camera ?? 0) % 4 : 0, pr = q.t / Math.max(0.5, q.dur);
  if (vr === 1) c = { ...c, z: c.z * (1.1 + 0.1 * pr), y: c.y - 26, r: (c.r ?? 0) - 0.026 };
  else if (vr === 2) c = { ...c, z: c.z * (1.02 - 0.08 * pr), x: c.x + 34 * (pr - 0.5), y: c.y + 8 };
  else if (vr === 3) c = { ...c, z: c.z * (1.16 - 0.1 * pr), x: c.x - 30 * (pr - 0.5), r: (c.r ?? 0) + 0.024 };
  const z = c.z * (aj ? aj.aproximar : 1);
  const viva = 2.4;
  const x = c.x + (aj?.x ?? 0) + ondular(t * 0.42, 11) * viva + Math.sin(t * 71) * tremor;
  const y = c.y + (aj?.y ?? 0) + ondular(t * 0.37, 23) * viva + Math.cos(t * 83) * tremor;
  ctx.save();
  ctx.translate(LARGURA / 2, ALTURA / 2);
  ctx.scale(z, z);
  if (c.r) ctx.rotate(c.r);
  ctx.translate(-x, -y);
  f();
  ctx.restore();
}

/** Deslocamento de uma camada distante em relação à câmera. */
export const paralaxe = (c: Camera, fundo: number): P => p((c.x - LARGURA / 2) * fundo, (c.y - ALTURA / 2) * fundo);
