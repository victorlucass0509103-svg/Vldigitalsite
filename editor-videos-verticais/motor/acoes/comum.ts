// Base das coreografias: onde cada um fica, como as mãos descansam e em que ordem as camadas são pintadas.
import type { Direcao, Funcao, Mecanismo } from '../tipos.ts';
import { type P, chaves, faixa, janela, limitar, p, passa, rad } from '../desenho/base.ts';
import { type Cenario, cenario, frenteFolhas } from '../desenho/cenarios/index.ts';
import { modelo } from '../desenho/elenco.ts';
import type { MaoId } from '../desenho/mao.ts';
import { cintilar } from '../desenho/objetos.ts';
import { type Ator, type Camera, type Quadro, atuar, filmar, marca } from '../desenho/palco.ts';
import { type Aparencia, type Colocado, type EstadoProduto, PRONTO, aparencia, desenharProduto, pontosDoProduto } from '../desenho/pecas.ts';
import { type Pose, desenharBraco, desenharCorpo } from '../desenho/pessoa.ts';

export type Falas = [de: number, ate: number][];
export type Params = Record<string, unknown>;
export interface Som { som: string; marca?: string; em?: number; volume?: number }
/** Informações em texto para descrever a tomada a quem vai gravar ou gerar a cena em outra ferramenta. */
export interface Falando { esq: string; dir: string; o: string; um: string; no: string; funcao: string; /** Frase inteira sobre a função: “O suporte abre”. */ frase: string; /** O que se vê acontecer: “O suporte abre”. */ movimento: string; improviso: string; grande: boolean; params: Params }
export interface AcaoDef {
  id: string;
  nome: string;
  minimo: number;
  desenhar(q: Quadro): void;
  marcas(l: Falas, dur: number, pr: Params): Record<string, number>;
  sons(pr: Params, mec: Mecanismo): Som[];
  direcao(f: Falando): Pick<Direcao, 'plano' | 'movimentos' | 'posicaoFinal'> & Partial<Direcao>;
}
export const L = (l: Falas, i: number, padrao = 0.6): [number, number] => l[i] ?? (l.length ? [l[l.length - 1][1] + 0.2, l[l.length - 1][1] + 0.8] : [padrao, padrao + 1]);

export interface Palco {
  q: Quadro; cen: Cenario; grande: boolean; ap: Aparencia; lugar: P; escProduto: number; E: P; D: P; esc: number; idE: string; idD: string; funcao?: Funcao; mec: Mecanismo; piso: number;
  m(nome: string, padrao: number): number;
  n(nome: string, padrao: number): number;
}
export const funcaoDe = (q: Quadro, i?: unknown): Funcao | undefined => { const fs = q.produto?.funcoes ?? []; return fs.find((f) => f.id === (i ?? q.cena.visual.tipo) ) ?? fs[typeof i === 'number' ? i : 0]; };

export function abrir(q: Quadro): Palco {
  const vis = q.cena.visual as { params: Params; cenario: string }, pr = vis.params ?? {}, funcao = funcaoDe(q, pr.funcaoId), porPeca = pr.funcaoId ? funcao?.demonstracao.tipo === 'peca' : !!q.produto?.peca && !q.produto?.recorteId && !q.produto.midias.some((id) => q.midias.get(id)?.tipo === 'imagem');
  const grande = q.produto?.porte === 'chao' && pr.semProduto !== true, piso = 1560;
  const idE = String(pr.esq ?? 'p1'), idD = String(pr.dir ?? 'p2'), ap = aparencia(q, { preferirPeca: porPeca });
  const esc = grande ? 0.9 : 1, yDe = (id: string) => { const k = modelo(q.versao.elenco.find((e) => e.id === id)?.modelo ?? 'lia').escala; return grande ? piso - 326 * esc * k : 1090 - (1 - k) * 70; };
  return {
    q, cen: cenario(vis.cenario), grande, ap, funcao, mec: funcao?.mecanismo ?? 'mostrar', piso, esc, idE, idD,
    lugar: grande ? p(540, piso + 6) : p(540, 1206), escProduto: grande ? (ap.tipo === 'peca' ? 1.02 : 1) : ap.tipo === 'peca' && ap.peca !== 'suporte-celular' && ap.peca !== 'garrafa' ? 0.92 : 1,
    E: p(grande ? 176 : 234, yDe(idE)), D: p(grande ? 902 : 848, yDe(idD)),
    m: (n, d) => marca(q, n, d), n: (n, d) => (typeof pr[n] === 'number' ? (pr[n] as number) : d),
  };
}

/** Câmera na altura certa para mesa ou piso. */
export const cam = (P: Palco, x: number, y: number, z: number): Camera => (P.grande ? { x: 540 + (x - 540) * 0.9, y: y + 262, z: z * 0.96 } : { x, y, z });

export interface Braços { e: Pose['e']; d: Pose['d'] }
export function descanso(P: Palco, b: P, k = 1): Braços {
  return P.grande
    ? { e: { alvo: p(b.x - 104 * k, b.y + 46), mao: 'relaxada', giro: rad(84) }, d: { alvo: p(b.x + 104 * k, b.y + 46), mao: 'relaxada', giro: rad(96) } }
    : { e: { alvo: p(b.x - 112, 1106), mao: 'relaxada', giro: rad(72) }, d: { alvo: p(b.x + 112, 1106), mao: 'relaxada', giro: rad(108) } };
}
const rel = (b: P, x: number, y: number, k: number) => p(b.x + x * k, b.y + y * k);
export const cruzados = (b: P, k = 1): Braços => ({ e: { alvo: rel(b, 56, -138, k), mao: 'punho', giro: rad(-12), dobra: 1, plano: 'corpo' }, d: { alvo: rel(b, -58, -118, k), mao: 'relaxada', giro: rad(186), dobra: -1, plano: 'corpo' } });
export const cintura = (b: P, k = 1): Braços => ({ e: { alvo: rel(b, -78, -40, k), mao: 'punho', giro: rad(18), dobra: 1, plano: 'corpo' }, d: { alvo: rel(b, 78, -40, k), mao: 'punho', giro: rad(162), dobra: -1, plano: 'corpo' } });
export const gesto = (b: P, x: number, y: number, mao: MaoId, giro: number, k = 1, dobra?: 1 | -1): Pose['e'] => ({ alvo: rel(b, x, y, k), mao, giro: rad(giro), dobra, plano: 'corpo' });
/** Aponta com o braço quase esticado, sem passar na frente do rosto. */
export function apontar(b: P, lado: 'e' | 'd', para: P, k = 1, alcance = 318): Pose['e'] {
  const o = p(b.x + (lado === 'd' ? 78 : -78) * k, b.y - 262 * k), d = Math.hypot(para.x - o.x, para.y - o.y) || 1, r = Math.min(alcance * k, Math.max(150, d - 46)), a = Math.atan2(para.y - o.y, para.x - o.x);
  return { alvo: p(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r), mao: 'aponta', giro: a, dobra: Math.cos(a) >= 0 ? 1 : -1, plano: 'mesa' };
}
/** Mistura dois alvos de mão ao longo do tempo. */
export const levar = (a: P, b: P, k: number, arco = 0): P => p(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - Math.sin(limitar(k) * Math.PI) * arco);
export const acena = (t: number, k: number) => Math.sin(t * 13) * 16 * k;

export function pessoa(P: Palco, id: string, o: Partial<Pose> & { x: number; y: number }, op: Parameters<typeof atuar>[3] = {}): Ator {
  return atuar(P.q, id, { escala: P.esc, ...(P.grande ? { pernas: { modo: 'pe' as const, base: P.piso } } : {}), ...o }, op);
}

/** Pessoa sentada fica um pouco menor que a cadeira: o produto continua visível dos dois lados. */
export const SENTADO = 0.84;
export const quadrilSentado = (P: Palco, assento: P, id: string): P => { const k = modelo(P.q.versao.elenco.find((e) => e.id === id)?.modelo ?? 'lia').escala; return p(assento.x - 6, assento.y + 16 * k); };
export interface Encena {
  atores: Ator[];
  /** Mão que segura um objeto: metade atrás, metade na frente. */
  segura?: [Ator, 'e' | 'd'][];
  /** Entre o fundo e as pessoas. */
  atras?: () => void;
  /** Sobre a mesa, antes das mãos. */
  mesa?: () => void;
  objetos?: () => void;
  frente?: () => void;
  tremor?: number;
  semMesa?: boolean;
}
export function encenar(P: Palco, c: Camera, o: Encena) {
  const { q, cen, grande } = P, { ctx, tr } = q;
  filmar(q, c, () => {
    if (grande) cen.chao(q, c); else cen.fundo(q, c);
    o.atras?.();
    const naMesa = (b: Pose['e']) => !grande && !o.semMesa && (b.plano ? b.plano === 'mesa' : b.alvo.y > 985);
    const seg = (a: Ator, l: 'e' | 'd') => o.segura?.some(([x, y]) => x === a && y === l);
    for (const a of o.atores) { desenharCorpo(ctx, tr, a.s); for (const l of ['e', 'd'] as const) { const b = a.s.pose[l]; if (!b.atras && !naMesa(b) && !seg(a, l)) desenharBraco(ctx, tr, a.s, l); } }
    if (!grande && !o.semMesa) cen.mesa(q);
    o.mesa?.();
    for (const a of o.atores) for (const l of ['e', 'd'] as const) { const b = a.s.pose[l]; if (!b.atras && naMesa(b) && !seg(a, l)) desenharBraco(ctx, tr, a.s, l); }
    for (const [a, l] of o.segura ?? []) if (!a.s.pose[l].atras) desenharBraco(ctx, tr, a.s, l, 'tras');
    o.objetos?.();
    for (const [a, l] of o.segura ?? []) if (!a.s.pose[l].atras) desenharBraco(ctx, tr, a.s, l, 'frente');
    o.frente?.();
    frenteFolhas(ctx, tr, c, q.t, '#2f7d5b');
  }, o.tremor ?? 0);
}

export const colocar = (P: Palco, e: EstadoProduto = PRONTO, pos: P = P.lugar, giro = 0, escala = P.escProduto): Colocado => ({ x: pos.x, y: pos.y, escala, giro, e });
export const pontos = (P: Palco, c: Colocado) => pontosDoProduto(P.q, c, P.ap);
export const produto = (P: Palco, c: Colocado, sombra = 1) => desenharProduto(P.q, c, P.ap, { sombra });

/** Mão adequada para operar cada mecanismo. */
export const MAO_DO: Record<Mecanismo, MaoId> = { abrir: 'pinca', inclinar: 'pinca', subir: 'pinca', girar: 'borda', ligar: 'toque', encaixar: 'borda', guardar: 'pinca', apertar: 'toque', mostrar: 'plana' };
export const SOM_DO: Record<Mecanismo, [string, string]> = { abrir: ['dobradica', 'trava'], inclinar: ['dobradica-curta', 'brilho'], subir: ['ar', 'trava'], girar: ['rodinhas', 'pop'], ligar: ['interruptor', 'brilho'], encaixar: ['vupt-curto', 'clique'], guardar: ['pop', 'gaveta-fecha'], apertar: ['ar', 'pop'], mostrar: ['vupt-curto', 'brilho'] };
export const ONOMATOPEIA: Record<Mecanismo, string> = { abrir: 'CLIQUE!', inclinar: 'NHEC!', subir: 'PSSSH!', girar: 'VRRR!', ligar: 'CLIC!', encaixar: 'CLIQUE!', guardar: 'TUM!', apertar: 'PSSST!', mostrar: 'HI HI!' };

export function coracoes(q: Quadro, x: number, y: number, de: number, n = 3) {
  for (let i = 0; i < n; i++) { const g = (q.t - de - i * 0.28) / 1.2; if (g <= 0 || g >= 1) continue; const { ctx } = q, X = x + Math.sin(g * 5 + i * 2) * 26 + (i - 1) * 54, Y = y - g * 150, k = 1.1 * passa(limitar(g * 4)) * (1 - g * 0.3); ctx.save(); ctx.translate(X, Y); ctx.scale(k, k); ctx.globalAlpha *= 1 - g * g; ctx.beginPath(); ctx.moveTo(0, 20); ctx.bezierCurveTo(-40, -8, -22, -40, 0, -18); ctx.bezierCurveTo(22, -40, 40, -8, 0, 20); ctx.closePath(); ctx.fillStyle = '#ff5b78'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = q.tr.contorno; ctx.stroke(); ctx.restore(); }
}
export function brilhos(q: Quadro, cx: number, cy: number, rx: number, ry: number, de: number) {
  [[-1, -0.8, 34], [0.95, -0.55, 26], [0.75, 0.35, 30], [-0.8, 0.45, 22]].forEach(([a, b, r], i) => cintilar(q.ctx, cx + a * rx, cy + b * ry, r, janela(q.t, de + i * 0.09, de + 0.14 + i * 0.09, de + 0.4 + i * 0.09, de + 0.72 + i * 0.09)));
}
/** Sinal gráfico acima da cabeça. */
export function sinal(q: Quadro, txt: string, x: number, y: number, k: number, cor = '#ffd23f') {
  if (k <= 0) return; const { ctx, tr } = q; ctx.save(); ctx.translate(x, y); ctx.scale(passa(limitar(k)), passa(limitar(k))); ctx.rotate(Math.sin(q.t * 6) * 0.08); ctx.font = '900 118px Rubik'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 26; ctx.strokeStyle = tr.contorno; ctx.strokeText(txt, 0, 0); ctx.fillStyle = cor; ctx.fillText(txt, 0, 0); ctx.restore();
}
export const respira = (t: number, a = 0.012) => Math.sin(t * 2.1) * a;
export { chaves, faixa, janela };
