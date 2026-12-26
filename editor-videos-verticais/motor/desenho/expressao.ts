// Expressões faciais como números: dá para misturar uma na outra sem pulos.
import { mistura } from './base.ts';

export interface Expressao {
  /** Sobrancelhas (esquerda e direita da tela): altura -1..1 e ângulo -1..1 (positivo = brava). */
  seA: number; seG: number; sdA: number; sdG: number;
  /** Pálpebras 0 fechada, 1 normal, 1.25 arregalada. */
  pe: number; pd: number;
  /** Pálpebra de baixo subindo (sorriso com os olhos). */
  inf: number;
  /** Boca: curva -1..1, largura 0..1, abertura 0..1, canto torto -1..1. */
  curva: number; larg: number; abre: number; torta: number;
  rubor: number;
}

const base: Expressao = { seA: 0, seG: 0, sdA: 0, sdG: 0, pe: 0.92, pd: 0.92, inf: 0, curva: 0.25, larg: 0.5, abre: 0, torta: 0, rubor: 0.35 };
const ex = (o: Partial<Expressao>): Expressao => ({ ...base, ...o });

export const EXPRESSOES = {
  neutra: base,
  feliz: ex({ seA: 0.35, sdA: 0.35, seG: -0.15, sdG: -0.15, inf: 0.3, curva: 0.95, larg: 0.75, rubor: 0.75 }),
  radiante: ex({ seA: 0.75, sdA: 0.75, seG: -0.1, sdG: -0.1, pe: 1.05, pd: 1.05, inf: 0.22, curva: 1, larg: 0.95, abre: 0.55, rubor: 0.9 }),
  desconfiada: ex({ seA: -0.55, seG: 0.62, sdA: 0.95, sdG: -0.1, pe: 0.5, pd: 0.72, inf: 0.25, curva: -0.35, larg: 0.36, torta: 0.55, rubor: 0.15 }),
  brava: ex({ seA: -0.75, seG: 0.95, sdA: -0.75, sdG: 0.95, pe: 0.72, pd: 0.72, inf: 0.22, curva: -0.85, larg: 0.5, rubor: 0.55 }),
  surpresa: ex({ seA: 1, sdA: 1, seG: -0.2, sdG: -0.2, pe: 1.25, pd: 1.25, curva: -0.05, larg: 0.18, abre: 0.62, rubor: 0.2 }),
  susto: ex({ seA: 1.15, sdA: 1.15, seG: -0.55, sdG: -0.55, pe: 1.3, pd: 1.3, curva: -0.55, larg: 0.72, abre: 0.5, rubor: 0.1 }),
  preocupada: ex({ seA: 0.45, sdA: 0.45, seG: -0.85, sdG: -0.85, pe: 1.02, pd: 1.02, curva: -0.6, larg: 0.42, rubor: 0.15 }),
  triste: ex({ seA: 0.15, sdA: 0.15, seG: -0.95, sdG: -0.95, pe: 0.62, pd: 0.62, curva: -0.95, larg: 0.42, rubor: 0.1 }),
  convencida: ex({ seA: 0.7, seG: -0.05, sdA: -0.1, sdG: 0.35, pe: 0.58, pd: 0.55, inf: 0.25, curva: 0.7, larg: 0.55, torta: -0.7, rubor: 0.4 }),
  apertada: ex({ seA: -0.65, sdA: -0.65, seG: 0.4, sdG: 0.4, pe: 0.3, pd: 0.3, inf: 0.5, curva: -0.5, larg: 0.62, abre: 0.12, rubor: 0.3 }),
  satisfeita: ex({ seA: 0.5, sdA: 0.5, seG: -0.35, sdG: -0.35, pe: 0.06, pd: 0.06, inf: 0.2, curva: 0.9, larg: 0.6, rubor: 0.95 }),
  pensativa: ex({ seA: 0.55, seG: -0.2, sdA: 0.05, sdG: 0.25, pe: 0.85, pd: 0.85, curva: -0.15, larg: 0.3, torta: 0.5, rubor: 0.2 }),
  sem_graca: ex({ seA: 0.6, sdA: 0.6, seG: -0.7, sdG: -0.7, pe: 0.95, pd: 0.95, curva: 0.5, larg: 0.85, abre: 0.14, rubor: 1 }),
  concentrada: ex({ seA: -0.35, sdA: -0.35, seG: 0.3, sdG: 0.3, pe: 0.72, pd: 0.72, inf: 0.12, curva: 0, larg: 0.3, torta: 0.25, rubor: 0.25 }),
  aliviada: ex({ seA: 0.55, sdA: 0.55, seG: -0.5, sdG: -0.5, pe: 0.5, pd: 0.5, inf: 0.1, curva: 0.75, larg: 0.6, abre: 0.18, rubor: 0.5 }),
} satisfies Record<string, Expressao>;

export type ExpressaoId = keyof typeof EXPRESSOES;

export function misturarExpressao(a: Expressao, b: Expressao, t: number): Expressao {
  const r = {} as Expressao;
  for (const k of Object.keys(a) as (keyof Expressao)[]) r[k] = mistura(a[k], b[k], t);
  return r;
}
