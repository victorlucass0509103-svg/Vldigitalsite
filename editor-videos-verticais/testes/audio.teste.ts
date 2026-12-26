import { describe, expect, it } from 'vitest';
import { envelope, limitar1, mudarTom, nivelarVoz, trechoDeFala } from '../motor/audio.ts';
import { type Fonte, ganhoEm, mixar, planoDeAudio } from '../motor/mixagem.ts';
import { criarExemplo } from '../motor/exemplo/caneca.ts';
import type { Midia, Projeto } from '../motor/tipos.ts';

const SR = 48000;
const sinal = (seg: number, f: (t: number) => number) => Float32Array.from({ length: Math.round(seg * SR) }, (_, i) => f(i / SR));
// meio segundo de silêncio com chiado, um segundo de voz e uma cauda que some aos poucos
const fala = sinal(2.6, (t) => 0.0008 * Math.sin(t * 91234) + (t > 0.5 && t < 1.5 ? 0.4 * Math.sin(t * 1200) : 0) + (t >= 1.5 && t < 1.9 ? 0.4 * Math.exp(-(t - 1.5) / 0.09) * Math.sin(t * 1200) : 0));

describe('trecho de fala', () => {
  it('tira o silêncio das pontas e preserva a última sílaba', () => {
    const r = trechoDeFala(fala, SR);
    expect(r.de).toBeGreaterThan(0.38); expect(r.de).toBeLessThanOrEqual(0.5);
    expect(r.ate).toBeGreaterThan(1.75); expect(r.ate).toBeLessThan(2.35);
  });
  it('silêncio total devolve o áudio inteiro em vez de sumir com ele', () => {
    expect(trechoDeFala(sinal(1, () => 0), SR)).toEqual({ de: 0, ate: 1 });
  });
  it('fala que vai até o fim do arquivo não é cortada', () => {
    expect(trechoDeFala(sinal(1, (t) => 0.3 * Math.sin(t * 900)), SR).ate).toBeCloseTo(1, 2);
  });
});

describe('nível da voz', () => {
  const nivel = (x: Float32Array) => { let s = 0, n = 0; for (const v of x) if (Math.abs(v) > 0.01) { s += v * v; n++; } return Math.sqrt(s / n); };
  it('aproxima gravação baixa e alta do mesmo volume sem estourar', () => {
    const baixa = nivelarVoz(sinal(1, (t) => 0.02 * Math.sin(t * 900)), SR), alta = nivelarVoz(sinal(1, (t) => 0.95 * Math.sin(t * 900)), SR);
    expect(nivel(baixa) / nivel(alta)).toBeGreaterThan(0.8); expect(nivel(baixa) / nivel(alta)).toBeLessThan(1.25);
    for (const x of [baixa, alta]) expect(Math.max(...x.map(Math.abs))).toBeLessThanOrEqual(0.9);
  });
  it('envelope sobe na fala e desce no silêncio', () => {
    const e = envelope(fala, SR); expect(e.length).toBeGreaterThanOrEqual(77); expect(e[5]).toBeLessThan(0.1); expect(e[30]).toBeGreaterThan(0.7);
  });
  it('mudar o tom encurta a onda na mesma proporção', () => expect(mudarTom(sinal(1, (t) => Math.sin(t * 600)), 1.25).length).toBeCloseTo(SR / 1.25, -1));
  it('limitador nunca passa de 1', () => { for (const v of [-8, -1.2, -0.4, 0, 0.4, 1.2, 8]) expect(Math.abs(limitar1(v))).toBeLessThan(1); expect(limitar1(0.3)).toBeCloseTo(0.3, 2); });
});

describe('plano de áudio', () => {
  const vozes = Object.fromEntries([['1', 1.4], ['2', 1.9], ['3', 1.2], ['4', 1.1], ['5', 1.8]].map(([k, d]) => [k, { arquivo: `midias/voz-${k}.flac`, duracao: d as number, envelope: [0, 1, 0] }]));
  const pr: Projeto = criarExemplo(vozes), v = pr.versoes[0], plano = planoDeAudio(pr, v);
  const da = (t: string) => plano.eventos.filter((e) => e.trilha === t);
  it('o clique do encaixe toca no quadro em que o celular encaixa', () => {
    const c = da('efeitos').find((e) => e.fonte.tipo === 'som' && e.fonte.id === 'clique')!;
    expect(c.em).toBeCloseTo(4 + 3 + v.cenas[2].marcas.encaixa, 5);
  });
  it('mover a marca move o som junto', () => {
    const outro = structuredClone(v); outro.cenas[2].marcas.encaixa = 4.1;
    const c = planoDeAudio(pr, outro).eventos.find((e) => e.fonte.tipo === 'som' && e.fonte.id === 'clique')!;
    expect(c.em).toBeCloseTo(11.1, 5);
  });
  it('todas as falas entram no tempo da cena', () => {
    const voz = da('voz'); expect(voz).toHaveLength(5);
    expect(voz[0].em).toBeCloseTo(0.22); expect(voz[4].em).toBeCloseTo(16 + v.cenas[4].falas[1].inicio); expect(voz[0].duracao).toBeGreaterThanOrEqual(1.4);
  });
  it('ambiente igual em cenas vizinhas vira um som contínuo e a música cobre o vídeo inteiro', () => {
    expect(da('ambiente')).toHaveLength(1); expect(da('ambiente')[0].duracao).toBeCloseTo(20);
    expect(da('musica')).toHaveLength(1); expect(da('musica')[0].laco).toBe(true); expect(da('musica')[0].duracao).toBeCloseTo(20);
  });
  it('a música abaixa durante a fala', () => {
    const m = da('musica')[0]; expect(ganhoEm(m, 0.9)).toBeLessThan(ganhoEm(m, 9.5) * 0.7);
  });
  it('trilha muda não gera eventos', () => {
    const x = structuredClone(v); x.trilhas.musica.mudo = true; x.trilhas.voz.mudo = true;
    const p = planoDeAudio(pr, x); expect(p.eventos.some((e) => e.trilha === 'musica' || e.trilha === 'voz')).toBe(false);
  });
  it('a voz do clipe é preservada na montagem', () => {
    const m: Midia = { id: 'clipe', tipo: 'video', nome: 'a.mp4', arquivo: 'a', audio: 'a.wav', temAudio: true, duracao: 8, origem: 'enviada', estado: 'pronta' };
    const p2: Projeto = { ...pr, midias: [...pr.midias, m] }, x = structuredClone(v);
    x.cenas[1].visual = { tipo: 'clipe', midiaId: 'clipe', de: 1.5, quadro: { x: 0, y: 0, zoom: 1 }, volume: 1 };
    const e = planoDeAudio(p2, x).eventos.find((k) => k.fonte.tipo === 'midia' && k.fonte.id === 'clipe')!;
    expect(e.em).toBeCloseTo(4); expect(e.corteDe).toBeCloseTo(1.5); expect(e.trilha).toBe('voz');
  });
});

describe('mixagem', () => {
  it('coloca cada evento na amostra certa e devolve a duração exata', () => {
    const pulso = new Float32Array(480).fill(0.5);
    const carregar = (_: Fonte) => [pulso];
    const [L, R] = mixar({ duracao: 1, eventos: [{ fonte: { tipo: 'som', id: 'x' }, trilha: 'efeitos', em: 0.25, corteDe: 0, duracao: 0.01, laco: false, pontos: [[0, 1]], entrada: 0, saida: 0 }] }, carregar, SR);
    expect(L.length).toBe(SR); expect(R.length).toBe(SR);
    expect(Math.abs(L[Math.round(0.25 * SR) - 2])).toBe(0); expect(L[Math.round(0.25 * SR) + 5]).toBeGreaterThan(0.3); expect(L[Math.round(0.26 * SR) + 2]).toBe(0);
  });
  it('repete laços sem silêncio', () => {
    const x = Float32Array.from({ length: 4800 }, () => 0.4);
    const [L] = mixar({ duracao: 1, eventos: [{ fonte: { tipo: 'som', id: 'm' }, trilha: 'musica', em: 0, corteDe: 0, duracao: 1, laco: true, pontos: [[0, 1]], entrada: 0, saida: 0 }] }, () => [x], SR);
    expect(L[100]).toBeGreaterThan(0.3); expect(L[40000]).toBeGreaterThan(0.3);
  });
});
