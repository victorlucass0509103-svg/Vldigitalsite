import { describe, expect, it } from 'vitest';
import { criarExemplo } from '../motor/exemplo/caneca.ts';
import { instrucoesDaCena, roteiroTxt } from '../motor/instrucoes.ts';
import { adicionarFuncao, criarProduto, interpretarPedido } from '../motor/roteiro/ficha.ts';
import { FORMATOS, gerarVersoes } from '../motor/roteiro/gerar.ts';
import type { FormatoId, Produto } from '../motor/tipos.ts';
import { projetoVazio } from '../motor/padroes.ts';

const PEDIDO = 'Tenho um suporte dobrável para celular. Quero cinco histórias diferentes, com humor de família e voz natural em português. Em uma delas, o celular está apoiado numa caneca e alguém resolve pegar o café. Mostre como o suporte abre e como dá para mudar a inclinação.';
const gerar = (produto: Produto, formato: FormatoId, quantidade = 2) => gerarVersoes({ produto, formato, quantidade, modoVoz: FORMATOS[formato].modoVoz, duracao: FORMATOS[formato].duracao, legendas: true, semente: 5, midias: [] }).versoes;
function projeto(formato: FormatoId) { const pr = projetoVazio(); pr.produtos = interpretarPedido(PEDIDO).produtos; pr.versoes = gerar(pr.produtos[0], formato); return pr; }

describe('Copiar instruções da cena', () => {
  it.each(['A', 'B', 'C'] as const)('formato %s: cada cena traz tudo o que o documento pede', (f) => {
    const pr = projeto(f);
    for (const v of pr.versoes) for (const c of v.cenas) {
      const t = instrucoesDaCena(pr, v, c.id);
      for (const bloco of ['DURAÇÃO DESTA CENA', 'ENQUADRAMENTO', 'CENÁRIO', 'ILUMINAÇÃO', 'MOVIMENTOS, EM ORDEM', 'FALAS EXATAS', 'ÁUDIO', 'POSIÇÃO FINAL']) expect(t, `${c.titulo}: ${bloco}`).toContain(bloco);
      for (const fala of c.falas) if (fala.texto) expect(t).toContain(`“${fala.texto}”`);
      expect(t).not.toMatch(/undefined|null|NaN|\[object/);
      expect(t).toMatch(/1\. \S/);
    }
  });
  it('no formato C descreve olhar, mãos e a posição do objeto no primeiro e no último quadro', () => {
    const pr = projeto('C'), v = pr.versoes[0];
    for (const c of v.cenas) { const t = instrucoesDaCena(pr, v, c.id); for (const b of ['OLHAR', 'MÃOS', 'Primeiro quadro:', 'Último quadro:']) expect(t).toContain(b); }
  });
  it('quem não aparece na cena não é descrito', () => {
    const pr = criarExemplo(), v = pr.versoes[0], t = instrucoesDaCena(pr, v, v.cenas[0].id);
    expect(t).toContain('Posso pegar meu café?'); expect(t.match(/^- .*Mantenha roupa/gm)?.length).toBe(2);
  });
  it('roteiro em TXT tem todas as falas em ordem e quebras de linha do Windows', () => {
    const pr = criarExemplo(), t = roteiroTxt(pr, pr.versoes[0]); let i = -1;
    for (const c of pr.versoes[0].cenas) for (const f of c.falas) { const k = t.indexOf(f.texto, i + 1); expect(k).toBeGreaterThan(i); i = k; }
    expect(t).toContain('\r\n'); expect(t.replace(/\r\n/g, '')).not.toContain('\n');
  });
  it('só repete características informadas', () => {
    const pr = projetoVazio(), p = adicionarFuncao(criarProduto({ nome: 'garrafa térmica' }, ''), 'abre a tampa'); pr.produtos = [p]; pr.versoes = gerar(p, 'A', 1);
    const t = pr.versoes[0].cenas.map((c) => instrucoesDaCena(pr, pr.versoes[0], c.id)).join('\n');
    expect(t).toContain('Uma garrafa térmica.'); expect(t).toContain('abre a tampa'); expect(t).not.toMatch(/\d+ ?(horas|ml|litros|graus|°C)/i); expect(t).toContain('Não acrescente funções, resultados, medidas, preços');
  });
});
