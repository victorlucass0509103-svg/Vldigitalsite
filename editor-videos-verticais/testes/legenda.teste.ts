import { describe, expect, it } from 'vitest';
import { agrupar, blocosDaFala, moverBorda, paraSrt, tempoSrt } from '../motor/legenda.ts';
import type { Fala } from '../motor/tipos.ts';

const fala = (texto: string, inicio = 0, duracao = 2): Fala => ({ id: 'f1', quem: 'p1', texto, inicio, duracao, origem: 'sem-voz', volume: 1 });

describe('blocos de legenda', () => {
  it('quebra na vírgula e mantém 2 a 5 palavras', () => {
    expect(agrupar('Se tirar a caneca, cai a receita!', 5)).toEqual(['Se tirar a caneca,', 'cai a receita!']);
    expect(agrupar('Agora ela só trabalha com café.', 5)).toEqual(['Agora ela só', 'trabalha com café.']);
    expect(agrupar('Posso pegar meu café?', 5)).toEqual(['Posso pegar meu café?']);
  });
  it('não deixa palavra sozinha em frases longas', () => {
    const frases = ['Pai, essa cadeira aí é minha e eu ainda estou usando.', 'Espera, deixa eu ver só mais uma vez como é que ela sobe.', 'Eu só vim avisar que o almoço está na mesa e esfriando.', 'Não. É só um teste, eu juro que devolvo antes do jantar.'];
    for (const f of frases) for (const b of agrupar(f, 5)) { const n = b.split(' ').length; expect(n, `${f} → ${b}`).toBeLessThanOrEqual(5); }
    for (const f of frases.slice(1, 3)) for (const b of agrupar(f, 5)) expect(b.split(' ').length, b).toBeGreaterThanOrEqual(2);
  });
  it('respeita o limite pedido', () => {
    for (const b of agrupar('uma frase bem comprida para caber em blocos de três palavras', 3)) expect(b.split(' ').length).toBeLessThanOrEqual(3);
  });
  it('blocos cobrem a fala em ordem', () => {
    const b = blocosDaFala(fala('Se tirar a caneca, cai a receita!', 0, 2), 5);
    expect(b[0].de).toBe(0); expect(b.at(-1)!.ate).toBeCloseTo(2, 5); expect(b[1].de).toBeGreaterThanOrEqual(b[0].ate - 1e-9);
  });
  it('blocos corrigidos à mão são usados como estão', () => {
    const f = { ...fala('a b c'), blocos: [{ id: 'x', texto: 'a b', de: 0.1, ate: 0.4 }] };
    expect(blocosDaFala(f, 5)).toEqual(f.blocos);
  });
});

describe('arrastar a borda', () => {
  const f = fala('Se tirar a caneca, cai a receita!', 0, 2);
  it('move o limite entre dois blocos sem deixar buraco nem inverter', () => {
    const b = moverBorda(blocosDaFala(f, 5), 0, 'ate', 1.5, 2);
    expect(b[0].ate).toBeCloseTo(1.5); expect(b[1].de).toBeCloseTo(1.5);
    const c = moverBorda(blocosDaFala(f, 5), 0, 'ate', 9, 2);
    expect(c[0].ate).toBeLessThan(c[1].ate); expect(c[1].ate - c[1].de).toBeGreaterThanOrEqual(0.12 - 1e-9);
  });
});

describe('SRT', () => {
  it('formata o tempo', () => { expect(tempoSrt(3661.5)).toBe('01:01:01,500'); expect(tempoSrt(0.0004)).toBe('00:00:00,000'); });
  it('numera, usa tempos absolutos e nunca sobrepõe', () => {
    const srt = paraSrt([{ inicioCena: 0, falas: [fala('Posso pegar meu café?', 0.25, 1.5)] }, { inicioCena: 4, falas: [fala('Se tirar a caneca, cai a receita!', 0.15, 1.9)] }], 5);
    expect(srt.startsWith('1\r\n00:00:00,250 --> 00:00:01,750\r\nPosso pegar meu café?\r\n\r\n2\r\n00:00:04,150 --> ')).toBe(true);
    const tempos = [...srt.matchAll(/(\d\d):(\d\d):(\d\d),(\d{3})/g)].map((m) => +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000);
    for (let i = 1; i < tempos.length; i++) expect(tempos[i]).toBeGreaterThanOrEqual(tempos[i - 1]);
  });
});
