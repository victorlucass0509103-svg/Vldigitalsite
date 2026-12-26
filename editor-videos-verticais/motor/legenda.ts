// Legendas: blocos curtos sincronizados com a fala, correção manual e exportação SRT.
import type { BlocoLegenda, Fala } from './tipos.ts';
import { limitar } from './desenho/base.ts';
import { contarSilabas, temposPalavras } from './fala.ts';

const FIM = /[.!?…;:]["”')]*$/, VIRGULA = /,["”')]*$/;
const LIGA = new Set(['a', 'o', 'as', 'os', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das', 'no', 'na', 'nos', 'nas', 'em', 'e', 'que', 'com', 'por', 'pra', 'para', 'meu', 'minha', 'seu', 'sua', 'ao', 'se', 'esse', 'essa', 'este', 'esta', 'é']);
const LETRAS_MAX = 27;

/** Divide a frase em blocos de até `max` palavras, quebrando onde a respiração quebra. */
export function agrupar(texto: string, max = 5): string[] {
  const ws = texto.trim().split(/\s+/).filter(Boolean);
  const grupos: string[][] = [];
  let atual: string[] = [];
  for (const w of ws) { atual.push(w); if (FIM.test(w) || (VIRGULA.test(w) && atual.length >= 2)) { grupos.push(atual); atual = []; } }
  if (atual.length) grupos.push(atual);
  const juntos: string[][] = [];
  // trechos de uma palavra se juntam ao vizinho quando cabem
  for (const g of grupos) {
    const ant = juntos[juntos.length - 1];
    const cabe = ant && ant.length + g.length <= max && [...ant, ...g].join(' ').length <= LETRAS_MAX;
    if (ant && cabe && (g.length === 1 || ant.length === 1) && !FIM.test(ant[ant.length - 1])) ant.push(...g);
    else juntos.push([...g]);
  }
  const saida: string[] = [];
  for (const g of juntos) {
    const letras = g.join(' ').length;
    const n = Math.max(Math.ceil(g.length / max), Math.ceil(letras / LETRAS_MAX));
    if (n <= 1) { saida.push(g.join(' ')); continue; }
    // melhor divisão em n partes: equilibrada e sem terminar em palavra de ligação
    let melhor: number[] = [], custoMin = Infinity;
    const alvo = letras / n;
    const tentar = (cortes: number[], de: number, resta: number) => {
      if (resta === 0) {
        const limites = [...cortes, g.length];
        let ini = 0, custo = 0;
        for (const f of limites) {
          const parte = g.slice(ini, f);
          if (!parte.length || parte.length > max) return;
          const l = parte.join(' ').length;
          custo += Math.abs(l - alvo) + (l > LETRAS_MAX ? 40 : 0) + (parte.length < 2 ? 30 : 0) + (f < g.length && LIGA.has(parte[parte.length - 1].toLowerCase()) ? 9 : 0);
          ini = f;
        }
        if (custo < custoMin) { custoMin = custo; melhor = limites; }
        return;
      }
      for (let c = de + 1; c < g.length && c <= de + max; c++) tentar([...cortes, c], c, resta - 1);
    };
    tentar([], 0, n - 1);
    if (!melhor.length) for (let i = max; i < g.length + max; i += max) melhor.push(Math.min(i, g.length));
    let ini = 0;
    for (const f of melhor) { saida.push(g.slice(ini, f).join(' ')); ini = f; }
  }
  return saida;
}

const memoria = new Map<string, BlocoLegenda[]>();
/** Tempos relativos ao começo da fala. */
export function blocosDaFala(f: Fala, max = 5): BlocoLegenda[] {
  if (f.blocos?.length) return f.blocos;
  const k = `${f.id}|${f.duracao.toFixed(3)}|${max}|${f.texto}`;
  const pronto = memoria.get(k);
  if (pronto) return pronto;
  const ps = temposPalavras(f.texto, f.duracao);
  let i = 0;
  const r = agrupar(f.texto, max).map((texto, b): BlocoLegenda => {
    const n = texto.split(' ').length, parte = ps.slice(i, i + n);
    i += n;
    return { id: `${f.id}-b${b}`, texto, de: parte[0].de, ate: ps[i]?.de ?? parte[n - 1].ate };
  });
  if (r.length) r[r.length - 1].ate = f.duracao;
  if (memoria.size > 500) memoria.clear();
  memoria.set(k, r);
  return r;
}

export const BLOCO_MINIMO = 0.12;
/** Move uma borda; o bloco vizinho acompanha para não abrir buraco. */
export function moverBorda(blocos: BlocoLegenda[], i: number, lado: 'de' | 'ate', valor: number, duracao: number): BlocoLegenda[] {
  const r = blocos.map((b) => ({ ...b }));
  if (lado === 'ate') {
    const prox = r[i + 1], colado = prox && Math.abs(prox.de - r[i].ate) < 0.02;
    const max = prox ? (colado ? prox.ate - BLOCO_MINIMO : prox.de) : duracao;
    r[i].ate = limitar(valor, r[i].de + BLOCO_MINIMO, max);
    if (colado) prox.de = r[i].ate;
  } else {
    const ant = r[i - 1], colado = ant && Math.abs(ant.ate - r[i].de) < 0.02;
    const min = ant ? (colado ? ant.de + BLOCO_MINIMO : ant.ate) : 0;
    r[i].de = limitar(valor, min, r[i].ate - BLOCO_MINIMO);
    if (colado) ant.ate = r[i].de;
  }
  return r;
}

/** Índice da palavra dita em t (relativo ao começo da fala). */
export function palavraAtiva(b: BlocoLegenda, t: number): number {
  const ws = b.texto.split(' '), pesos = ws.map((w) => contarSilabas(w) + 0.3), tot = pesos.reduce((a, c) => a + c, 0);
  let s = 0;
  const k = limitar((t - b.de) / Math.max(0.01, b.ate - b.de)) * tot;
  for (let i = 0; i < ws.length; i++) { s += pesos[i]; if (k <= s) return i; }
  return ws.length - 1;
}

export function tempoSrt(s: number): string {
  const ms = Math.max(0, Math.round(s * 1000));
  const d = (n: number, c = 2) => String(n).padStart(c, '0');
  return `${d(Math.floor(ms / 3600000))}:${d(Math.floor(ms / 60000) % 60)}:${d(Math.floor(ms / 1000) % 60)},${d(ms % 1000, 3)}`;
}

export function paraSrt(cenas: { inicioCena: number; falas: Fala[] }[], max = 5): string {
  const itens = cenas.flatMap((c) => c.falas.filter((f) => f.texto.trim()).flatMap((f) => blocosDaFala(f, max).map((b) => ({ de: c.inicioCena + f.inicio + b.de, ate: c.inicioCena + f.inicio + b.ate, texto: b.texto }))));
  itens.sort((a, b) => a.de - b.de);
  for (let i = 1; i < itens.length; i++) if (itens[i - 1].ate > itens[i].de) itens[i - 1].ate = itens[i].de;
  return itens.map((x, i) => `${i + 1}\r\n${tempoSrt(x.de)} --> ${tempoSrt(x.ate)}\r\n${x.texto}\r\n`).join('\r\n');
}
