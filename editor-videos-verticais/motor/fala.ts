// Tempo da fala em português: sílabas, duração provável, palavras e movimento da boca.
import { limitar, mistura } from './desenho/base.ts';

const ACENTO = /[áéíóúâêôãõà]/;
const FORTE = new Set('aáàâãeéêoóôõíú');
const FRACA = new Set('iuü');

const UNIDADES = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const CENTENAS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
export function porExtenso(n: number): string {
  if (n < 20) return UNIDADES[n];
  if (n < 100) return DEZENAS[Math.floor(n / 10)] + (n % 10 ? ` e ${UNIDADES[n % 10]}` : '');
  if (n === 100) return 'cem';
  if (n < 1000) return CENTENAS[Math.floor(n / 100)] + (n % 100 ? ` e ${porExtenso(n % 100)}` : '');
  if (n < 1e6) return `${n < 2000 ? '' : `${porExtenso(Math.floor(n / 1000))} `}mil${n % 1000 ? ` ${porExtenso(n % 1000)}` : ''}`;
  return String(n);
}

export function contarSilabas(palavra: string): number {
  const bruto = palavra.toLowerCase().normalize('NFC');
  if (/^\D*\d+\D*$/.test(bruto)) {
    const n = Number(bruto.replace(/\D/g, ''));
    if (n < 1e6) return porExtenso(n).split(' ').reduce((s, w) => s + contarSilabas(w), 0);
  }
  // u mudo ou semivogal depois de q e g
  const w = bruto.replace(/[^a-záàâãéêíóôõúüç]/g, '').replace(/([qg])[uü](?=[aáàâãeéêiíoóôõ])/g, '$1');
  let total = 0, i = 0;
  while (i < w.length) {
    if (!FORTE.has(w[i]) && !FRACA.has(w[i])) { i++; continue; }
    let j = i;
    while (j < w.length && (FORTE.has(w[j]) || FRACA.has(w[j]))) j++;
    const grupo = w.slice(i, j), noFim = j >= w.length - (w.endsWith('s') ? 1 : 0), acentoAntes = ACENTO.test(w.slice(0, i));
    let n = 0;
    for (let k = 0; k < grupo.length; k++) {
      const c = grupo[k], ant = grupo[k - 1], prox = grupo[k + 1];
      if (FORTE.has(c)) {
        if ((ant === 'ã' && (c === 'o' || c === 'e')) || (ant === 'õ' && c === 'e') || (ant === 'a' && c === 'o' && noFim)) continue;
        n++;
      } else if (ant && FORTE.has(ant)) continue; // ditongo decrescente: ei, ai, ou
      else if (prox && FORTE.has(prox)) { if (!(noFim && acentoAntes)) n++; } // di-a, pi-a-da; mas famí-lia
      else if (!ant || !FRACA.has(ant)) n++;
    }
    total += Math.max(1, n);
    i = j;
  }
  return Math.max(total, /[a-zç]/.test(w) ? 1 : 0);
}

const separar = (texto: string) => texto.trim().split(/\s+/).filter(Boolean);
const pausaDe = (w: string): number => (/(…|\.\.\.)["”')]*$/.test(w) ? 2.8 : /[.!?]["”')]*$/.test(w) ? 2.1 : /[;:—–]["”')]*$/.test(w) ? 1.3 : /,["”')]*$/.test(w) ? 1 : 0);

/** Medido nas vozes locais: 0,4 s de ataque e respiro mais o tempo das sílabas. */
const SILABA = 0.133, ATAQUE = 0.4;

/** Duração provável de uma fala de conversa, em segundos. */
export function duracaoEstimada(texto: string, velocidade = 1): number {
  const ws = separar(texto);
  if (!ws.length) return 0;
  let s = ATAQUE;
  ws.forEach((w, i) => { s += contarSilabas(w) * SILABA + 0.02; if (i < ws.length - 1) s += pausaDe(w) * SILABA; });
  return s / velocidade;
}

export interface PalavraNoTempo { palavra: string; de: number; ate: number }

/** Distribui as palavras na duração real da fala pelo peso das sílabas e da pontuação. */
export function temposPalavras(texto: string, duracao: number): PalavraNoTempo[] {
  const ws = separar(texto);
  if (!ws.length) return [];
  const pesos = ws.map((w) => contarSilabas(w) + 0.3), pausas = ws.map((w, i) => (i < ws.length - 1 ? pausaDe(w) : 0));
  const total = pesos.reduce((a, b) => a + b, 0) + pausas.reduce((a, b) => a + b, 0);
  let t = 0;
  return ws.map((palavra, i) => {
    const de = (t / total) * duracao;
    t += pesos[i];
    const ate = (t / total) * duracao;
    t += pausas[i];
    return { palavra, de, ate: i === ws.length - 1 ? duracao : ate };
  });
}

// ---------- boca ----------
export interface Boca { abre: number; larg: number }
const VOGAIS: Record<string, Boca> = {
  a: { abre: 0.95, larg: 0.62 }, á: { abre: 1, larg: 0.66 }, à: { abre: 1, larg: 0.66 }, â: { abre: 0.7, larg: 0.55 }, ã: { abre: 0.66, larg: 0.5 },
  e: { abre: 0.5, larg: 0.8 }, é: { abre: 0.72, larg: 0.8 }, ê: { abre: 0.45, larg: 0.8 }, i: { abre: 0.26, larg: 0.95 }, í: { abre: 0.3, larg: 1 },
  o: { abre: 0.6, larg: 0.16 }, ó: { abre: 0.8, larg: 0.28 }, ô: { abre: 0.52, larg: 0.1 }, õ: { abre: 0.5, larg: 0.12 }, u: { abre: 0.3, larg: 0 }, ú: { abre: 0.34, larg: 0 }, ü: { abre: 0.3, larg: 0 },
};
const FECHADAS = new Set('bmp');
const LABIAIS = new Set('fv');

interface ChaveBoca { t: number; b: Boca }
const memoria = new Map<string, ChaveBoca[]>();

function trilhaBoca(texto: string, duracao: number): ChaveBoca[] {
  const id = `${duracao.toFixed(3)}|${texto}`;
  const pronta = memoria.get(id);
  if (pronta) return pronta;
  const ks: ChaveBoca[] = [{ t: 0, b: { abre: 0.08, larg: 0.5 } }];
  for (const w of temposPalavras(texto, duracao)) {
    const letras = w.palavra.toLowerCase().normalize('NFC').replace(/([qg])u(?=[eiéêí])/g, '$1').replace(/[^a-záàâãéêíóôõúüç]/g, '').replace(/([lnc])h/g, '$1');
    const pesos = [...letras].map((c) => (VOGAIS[c] ? 1 : 0.42));
    const tot = pesos.reduce((a, b) => a + b, 0) || 1;
    let s = 0;
    [...letras].forEach((c, i) => {
      const t = mistura(w.de, w.ate, (s + pesos[i] / 2) / tot);
      s += pesos[i];
      ks.push({ t, b: VOGAIS[c] ?? (FECHADAS.has(c) ? { abre: 0, larg: 0.42 } : LABIAIS.has(c) ? { abre: 0.08, larg: 0.55 } : { abre: 0.2, larg: 0.52 }) });
    });
    ks.push({ t: w.ate, b: { abre: 0.06, larg: 0.5 } });
  }
  ks.push({ t: duracao, b: { abre: 0, larg: 0.5 } });
  if (memoria.size > 400) memoria.clear();
  memoria.set(id, ks);
  return ks;
}

/** Forma da boca em t segundos de fala. `volume` devolve 0–1 no mesmo instante, quando há áudio. */
export function bocaEm(f: { texto: string; duracao: number }, t: number, volume?: (t: number) => number): Boca | null {
  if (t < 0 || t > f.duracao || !f.texto.trim()) return null;
  const ks = trilhaBoca(f.texto, f.duracao);
  let i = 1;
  while (i < ks.length - 1 && ks[i].t < t) i++;
  const a = ks[i - 1], b = ks[i], k = b.t > a.t ? limitar((t - a.t) / (b.t - a.t)) : 1;
  const s = k * k * (3 - 2 * k);
  let abre = mistura(a.b.abre, b.b.abre, s);
  if (volume) abre *= mistura(0.12, 1.12, limitar(volume(t) * 1.5));
  return { abre: limitar(abre), larg: mistura(a.b.larg, b.b.larg, s) };
}

// ---------- revisão da fala ----------
const GENERICAS = [
  /^(ol[áa]|oi|fala|e a[íi]),?\s+(pessoal|galera|gente|meus amores|amigos|turma)/i, /^voc[êe] sabia que/i, /^(nesse|neste) v[íi]deo/i,
  /^hoje (eu )?(vou|vamos) (te )?(mostrar|falar|apresentar)/i, /^(gente|pessoal),? (olha|vem ver|para tudo)/i, /^(conheça|apresento|apresentamos)\b/i, /^bem[- ]vind/i,
];
export interface Revisao { cabe: boolean; precisa: number; disponivel: number; avisos: string[] }

/** Lê a fala no tempo disponível e aponta o que atrapalha a conversa. */
export function revisarFala(texto: string, disponivel: number, velocidade = 1): Revisao {
  const precisa = duracaoEstimada(texto, velocidade), avisos: string[] = [];
  if (GENERICAS.some((g) => g.test(texto.trim()))) avisos.push('Começo genérico: corte a apresentação e entre direto na situação.');
  const folego = Math.max(0, ...texto.split(/[.!?…;:]+|,\s/).map((s) => separar(s).reduce((a, w) => a + contarSilabas(w), 0)));
  if (folego > 26) avisos.push('Frase longa para uma respiração só: divida em duas.');
  const cabe = precisa <= disponivel + 0.05;
  if (!cabe) avisos.push(`Precisa de ${precisa.toFixed(1).replace('.', ',')} s e a cena tem ${Math.max(0, disponivel).toFixed(1).replace('.', ',')} s.`);
  return { cabe, precisa, disponivel, avisos };
}
