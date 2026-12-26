// Onde cada cena e cada fala acontecem no vídeo. Prévia, exportação, SRT e trilhas usam estas funções.
import { QPS, type Cena, type Efeito, type Fala, type Versao } from './tipos.ts';

export interface CenaNoTempo { cena: Cena; indice: number; inicio: number; fim: number }

/** Arredonda para o quadro mais próximo: nenhuma cena termina no meio de um quadro. */
export const noQuadro = (s: number) => Math.round(s * QPS) / QPS;

export function montagem(v: Pick<Versao, 'cenas'>): { cenas: CenaNoTempo[]; duracao: number } {
  let t = 0;
  const cenas = v.cenas.map((cena, indice) => { const inicio = t; t = noQuadro(t + cena.duracao); return { cena, indice, inicio, fim: t }; });
  return { cenas, duracao: t };
}

export function cenaEm(m: { cenas: CenaNoTempo[]; duracao: number }, t: number): CenaNoTempo | undefined {
  if (!m.cenas.length) return undefined;
  for (const c of m.cenas) if (t < c.fim - 1e-6) return c;
  return m.cenas[m.cenas.length - 1];
}

/** Marcas vivem no tempo do movimento; o resultado é o tempo dentro da cena. */
export const tempoDoEfeito = (c: Cena, e: Efeito) => (e.marca !== undefined ? Math.max(0, (c.marcas[e.marca] ?? 0) + e.em) - (c.trecho?.de ?? 0) : Math.max(0, e.em));

export interface FalaNoTempo { fala: Fala; cena: CenaNoTempo; de: number; ate: number }
export function falasNoTempo(v: Pick<Versao, 'cenas'>): FalaNoTempo[] {
  return montagem(v).cenas.flatMap((c) => c.cena.falas.map((fala) => ({ fala, cena: c, de: c.inicio + fala.inicio, ate: c.inicio + fala.inicio + fala.duracao })));
}

export const relogio = (s: number, casas = 1) => {
  const m = Math.floor(s / 60), r = s - m * 60;
  return `${m}:${r.toFixed(casas).padStart(casas ? 3 + casas : 2, '0').replace('.', ',')}`;
};
