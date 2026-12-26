import { describe, expect, it } from 'vitest';
import { bocaEm, contarSilabas, duracaoEstimada, temposPalavras } from '../motor/fala.ts';

describe('sílabas em português', () => {
  it.each([
    ['café', 2], ['caneca', 3], ['receita', 3], ['trabalha', 3], ['pão', 1], ['água', 2], ['saída', 3], ['reflexo', 3],
    ['quero', 2], ['guarda', 2], ['lingüiça', 3], ['dia', 2], ['só', 1], ['é', 1], ['suporte', 3], ['mãe', 1], ['muito', 2], ['família', 3],
  ])('%s tem %i', (p, n) => expect(contarSilabas(p)).toBe(n));
  it('números falados contam sílabas', () => expect(contarSilabas('20')).toBeGreaterThanOrEqual(2));
});

describe('tempo de fala', () => {
  it('fica perto da duração real medida nas vozes locais', () => {
    expect(duracaoEstimada('Se tirar a caneca, cai a receita!')).toBeGreaterThan(1.6);
    expect(duracaoEstimada('Se tirar a caneca, cai a receita!')).toBeLessThan(2.6);
    expect(duracaoEstimada('E a caneca?')).toBeLessThan(1.3);
  });
  it('pontuação acrescenta pausa', () => {
    expect(duracaoEstimada('Espera. Agora vai.')).toBeGreaterThan(duracaoEstimada('Espera agora vai.'));
  });
  it('texto vazio dura zero', () => expect(duracaoEstimada('  ')).toBe(0));
});

describe('palavras no tempo', () => {
  const ps = temposPalavras('Agora ela só trabalha com café.', 2);
  it('cobre a fala inteira, em ordem e sem buracos invertidos', () => {
    expect(ps.map((p) => p.palavra)).toEqual(['Agora', 'ela', 'só', 'trabalha', 'com', 'café.']);
    expect(ps[0].de).toBe(0);
    expect(ps.at(-1)!.ate).toBeCloseTo(2, 5);
    for (let i = 1; i < ps.length; i++) expect(ps[i].de).toBeGreaterThanOrEqual(ps[i - 1].ate - 1e-9);
  });
  it('palavra longa dura mais que palavra curta', () => {
    expect(ps[3].ate - ps[3].de).toBeGreaterThan(ps[2].ate - ps[2].de);
  });
});

describe('boca', () => {
  it('abre durante a fala e fecha fora dela', () => {
    const f = { texto: 'Agora ela só trabalha com café.', duracao: 2 };
    const max = Math.max(...Array.from({ length: 40 }, (_, i) => bocaEm(f, i * 0.05)?.abre ?? 0));
    expect(max).toBeGreaterThan(0.5);
    expect(bocaEm(f, -0.1)).toBeNull();
    expect(bocaEm(f, 2.2)).toBeNull();
  });
  it('acompanha o volume real quando há áudio', () => {
    const f = { texto: 'Aaa aaa', duracao: 1 };
    const mudo = bocaEm(f, 0.3, () => 0)!, alto = bocaEm(f, 0.3, () => 1)!;
    expect(mudo.abre).toBeLessThan(alto.abre);
  });
});
