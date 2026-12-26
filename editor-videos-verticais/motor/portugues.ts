// Concordância e números em português do Brasil.
import type { Genero } from './tipos.ts';

export const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Minúsculas, sem acento, espaços simples. */
export const normal = (s: string) => semAcento(s.toLowerCase()).replace(/[“”"«»]/g, '"').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
export const maiuscula = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const minuscula = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);

const MASC_EM_A = new Set(['dia', 'mapa', 'problema', 'sistema', 'tema', 'programa', 'clima', 'pijama', 'cinema', 'planeta', 'sofa', 'cha', 'guarda-chuva', 'porta-retrato', 'para-choque', 'idioma', 'drama', 'panorama', 'aroma', 'grama', 'telegrama', 'cha', 'ima', 'pirata']);
const FEM = new Set(['mao', 'luz', 'cruz', 'voz', 'noz', 'vez', 'colher', 'mulher', 'flor', 'cor', 'dor', 'parede', 'rede', 'sede', 'chave', 'nave', 'carne', 'fome', 'noite', 'tarde', 'gente', 'mente', 'fonte', 'ponte', 'estante', 'lente', 'corrente', 'parte', 'sorte', 'pele', 'base', 'torre', 'xicara', 'mesa', 'air fryer', 'airfryer', 'smart tv', 'tv', 'bike', 'case', 'necessaire', 'ecobag', 'bag', 'prancha']);
/** Gênero provável de um substantivo. A ficha permite corrigir. */
export function generoDe(palavra: string): Genero {
  const w = semAcento(palavra.toLowerCase()).split(' ')[0].replace(/[^a-z-]/g, '');
  const s = w.length > 4 && w.endsWith('s') && !w.endsWith('is') && !w.endsWith('us') ? w.slice(0, -1) : w;
  if (FEM.has(s) || FEM.has(w)) return 'f';
  if (MASC_EM_A.has(s) || /^(porta|guarda|para|saca|abre|quebra|tira|lava|seca|cata|toca|corta)-/.test(w)) return 'm';
  if (/(cao|sao|dade|gem|tude|ice|ez|eza|ise|ose|ite)$/.test(s) && !/(coracao|cartao|botao)$/.test(s)) return 'f';
  return s.endsWith('a') ? 'f' : 'm';
}

export interface Flexao { o: string; um: string; no: string; num: string; do: string; ao: string; pelo: string; esse: string; este: string; desse: string; nesse: string; ele: string; dele: string; nele: string; meu: string; seu: string; teu: string; novo: string; o_: string; ficou: string; sumiu: string; e: string; mesmo: string; sozinho: string; aberto: string; guardado: string }
export function flexao(g: Genero, plural = false): Flexao {
  const f = g === 'f', s = plural ? 's' : '';
  const a = (m: string, fe: string) => (f ? fe : m) + s;
  return {
    o: a('o', 'a'), um: plural ? (f ? 'umas' : 'uns') : f ? 'uma' : 'um', no: a('no', 'na'), num: plural ? (f ? 'numas' : 'nuns') : f ? 'numa' : 'num', do: a('do', 'da'), ao: plural ? (f ? 'às' : 'aos') : f ? 'à' : 'ao', pelo: a('pelo', 'pela'),
    esse: plural ? (f ? 'essas' : 'esses') : f ? 'essa' : 'esse', este: plural ? (f ? 'estas' : 'estes') : f ? 'esta' : 'este', desse: plural ? (f ? 'dessas' : 'desses') : f ? 'dessa' : 'desse', nesse: plural ? (f ? 'nessas' : 'nesses') : f ? 'nessa' : 'nesse',
    ele: plural ? (f ? 'elas' : 'eles') : f ? 'ela' : 'ele', dele: plural ? (f ? 'delas' : 'deles') : f ? 'dela' : 'dele', nele: plural ? (f ? 'nelas' : 'neles') : f ? 'nela' : 'nele',
    meu: f ? `minha${s}` : `meu${s}`, seu: f ? `sua${s}` : `seu${s}`, teu: f ? `tua${s}` : `teu${s}`, novo: a('novo', 'nova'), o_: f ? 'a' : 'o', ficou: plural ? 'ficaram' : 'ficou', sumiu: plural ? 'sumiram' : 'sumiu', e: plural ? 'são' : 'é', mesmo: a('mesmo', 'mesma'), sozinho: a('sozinho', 'sozinha'), aberto: a('aberto', 'aberta'), guardado: a('guardado', 'guardada'),
  };
}

const NUMEROS: Record<string, number> = { zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100 };
export const NUM_PALAVRA = `(?:\\d+(?:[.,]\\d+)?|(?:vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa) e (?:uma?|dois|duas|tres|quatro|cinco|seis|sete|oito|nove)|${Object.keys(NUMEROS).sort((a, b) => b.length - a.length).join('|')})`;
export function lerNumero(s: string): number | null {
  const n = normal(s);
  if (/^\d+(?:[.,]\d+)?$/.test(n)) return Number(n.replace(',', '.'));
  if (n in NUMEROS) return NUMEROS[n];
  const m = n.match(/^(\w+) e (\w+)$/);
  return m && m[1] in NUMEROS && m[2] in NUMEROS ? NUMEROS[m[1]] + NUMEROS[m[2]] : null;
}
const ORDINAIS = ['primeir', 'segund', 'terceir', 'quart', 'quint', 'sext', 'setim', 'oitav', 'non', 'decim'];
/** “terceira” → 3; “última” → total; “penúltima” → total-1. */
export function lerOrdinal(s: string, total: number): number | null {
  const n = normal(s);
  if (/^ultim[ao]s?$/.test(n)) return total;
  if (/^penultim[ao]s?$/.test(n)) return total - 1;
  const i = ORDINAIS.findIndex((o) => n === `${o}a` || n === `${o}o`);
  return i >= 0 ? i + 1 : null;
}
export const ORDINAL = '(?:primeir|segund|terceir|quart|quint|sext|setim|oitav|non|decim|ultim|penultim)[ao]';

const DE_GENTE = 'surpreso|orgulhoso|tranquilo|agarrado|paralisado|inclinado|sentado|quieto|sério|ocupado|abraçado|desconfiado|animado|encolhido', DE_TUDO = 'parado|pequeno|apoiado|guardado|aberto|fechado|encostado|coberto|escondido|centralizado|sozinho';
const RE_ADJ = new RegExp(`(?<!(?:corpo|peito|olhar|rosto|braço|tempo|lado|quadro|plano) )(?<![\\wÀ-ú])(?:(${DE_GENTE})|(${DE_TUDO}))(?![\\wÀ-ú])`, 'g');
export interface Sujeito { nome: string; genero: Genero; plural?: boolean; gente: boolean }
/** Faz o adjetivo acompanhar quem ele descreve: “Dona Cida parado” vira “Dona Cida parada”. */
export function concordar(t: string, sujeitos: Sujeito[]): string {
  return t.replace(RE_ADJ, (adj, pessoa: string | undefined, _tudo, em: number) => {
    let melhor: Sujeito | undefined, onde = -1; const antes = t.slice(0, em), corte = Math.max(antes.lastIndexOf('. '), antes.lastIndexOf('; '));
    for (const s of sujeitos) { if (pessoa && !s.gente) continue; const k = antes.toLowerCase().lastIndexOf(s.nome.toLowerCase()); if (k > corte && k > onde) { onde = k; melhor = s; } }
    return !melhor ? adj : `${melhor.genero === 'f' ? `${adj.slice(0, -1)}a` : adj}${melhor.plural ? 's' : ''}`;
  });
}
