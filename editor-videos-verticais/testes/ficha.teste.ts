import { describe, expect, it } from 'vitest';
import { interpretarPedido, juntarMidias, normalizarFuncao, sugerirDemonstracao } from '../motor/roteiro/ficha.ts';
import { generoDe } from '../motor/portugues.ts';
import type { Midia } from '../motor/tipos.ts';

const EXEMPLO = 'Tenho um suporte dobrável para celular. Quero cinco histórias diferentes, com humor de família e voz natural em português. Em uma delas, o celular está apoiado numa caneca e alguém resolve pegar o café. Mostre como o suporte abre e como dá para mudar a inclinação.';

describe('pedido do documento', () => {
  const f = interpretarPedido(EXEMPLO), p = f.produtos[0];
  it('identifica o produto', () => { expect(p.nome).toBe('suporte dobrável para celular'); expect(p.curto).toBe('suporte'); expect(p.genero).toBe('m'); expect(p.categoria).toBe('suporte-celular'); expect(p.porte).toBe('mesa'); });
  it('lê quantidade e tom', () => { expect(f.preferencias.quantidade).toBe(5); expect(p.tom).toBe('humor de família'); });
  it('separa fato de ideia', () => {
    expect(p.fatos.map((x) => x.texto)).toEqual(['É dobrável', 'É para celular']);
    expect(p.ideias.map((x) => x.texto)).toEqual(['O celular está apoiado numa caneca e alguém resolve pegar o café']);
  });
  it('transforma o que deve ser mostrado em funções com demonstração indicada', () => {
    expect(p.funcoes.map((x) => [x.texto, x.mecanismo])).toEqual([['abre', 'abrir'], ['dá para mudar a inclinação', 'inclinar']]);
    for (const x of p.funcoes) expect(x.demonstracao).toEqual({ tipo: 'peca', peca: 'suporte-celular' });
  });
  it('guarda o texto original', () => expect(p.pedido).toBe(EXEMPLO));
});

describe('outros pedidos', () => {
  it('cadeira feminina com funções descritas no nome', () => {
    const p = interpretarPedido('Vendo uma cadeira de escritório com ajuste de altura e encosto que reclina. Quero 3 vídeos engraçados de 60 segundos.'), x = p.produtos[0];
    expect(x.nome).toBe('cadeira de escritório'); expect(x.genero).toBe('f'); expect(x.porte).toBe('chao'); expect(p.preferencias.quantidade).toBe(3); expect(p.preferencias.duracao).toBe(60);
    expect(x.funcoes.map((f) => [f.texto, f.mecanismo])).toEqual([['tem ajuste de altura', 'subir'], ['o encosto reclina', 'inclinar']]); expect(x.peca).toBe('cadeira');
  });
  it('números informados viram fatos, sem acrescentar nada', () => {
    const x = interpretarPedido('Minha garrafa térmica de 500 ml mantém a bebida gelada por 12 horas. Mostre a tampa abrindo.').produtos[0];
    expect(x.nome).toBe('garrafa térmica'); expect(x.genero).toBe('f'); expect(x.fatos.map((f) => f.texto)).toEqual(['É térmica', 'Tem 500 ml', 'Mantém a bebida gelada por 12 horas']); expect(x.funcoes[0]).toMatchObject({ texto: 'a tampa abre', mecanismo: 'abrir' });
  });
  it('produto desconhecido sem mídia pede a mídia em vez de inventar uma peça', () => {
    const x = interpretarPedido('Tenho um descascador de abacaxi. Mostre como ele corta em fatias.').produtos[0];
    expect(x.nome).toBe('descascador de abacaxi'); expect(x.peca).toBeUndefined(); expect(x.funcoes[0].texto).toBe('corta em fatias'); expect(x.funcoes[0].demonstracao.tipo).toBe('pendente');
  });
  it('sem função informada, mostra o objeto sem prometer nada', () => { const x = interpretarPedido('Tenho um vaso de cerâmica.').produtos[0]; expect(x.funcoes).toHaveLength(1); expect(x.funcoes[0].mecanismo).toBe('mostrar'); });
  it('adjetivo informado pode virar função quando nada mais foi dito', () => { const x = interpretarPedido('Vendo uma mesa dobrável.').produtos[0]; expect(x.funcoes[0]).toMatchObject({ texto: 'dobra', mecanismo: 'abrir' }); });
  it('conversa com a câmera escolhe o formato C', () => { const f = interpretarPedido('Quero dois vídeos de 19 segundos falando com a câmera sobre meu creme de mãos.'); expect(f.preferencias.formato).toBe('C'); expect(f.preferencias.modoVoz).toBe('direta'); expect(f.preferencias.duracao).toBe(19); expect(f.preferencias.quantidade).toBe(2); expect(f.produtos[0].nome).toBe('creme de mãos'); });
  it('dois produtos no mesmo pedido ficam separados', () => {
    const f = interpretarPedido('Tenho um suporte dobrável para celular e uma luminária de mesa. Quero cinco histórias de cada um.');
    expect(f.produtos.map((p) => p.nome)).toEqual(['suporte dobrável para celular', 'luminária de mesa']); expect(f.preferencias.quantidade).toBe(5); expect(f.produtos[1].fatos.some((x) => /dobrável|celular/.test(x.texto))).toBe(false);
  });
  it('texto vazio devolve ficha em branco', () => { const f = interpretarPedido('  '); expect(f.produtos).toHaveLength(1); expect(f.produtos[0].nome).toBe(''); });
});

describe('normalização', () => {
  it.each([['como o suporte abre', 'abre'], ['como dá para mudar a inclinação', 'dá para mudar a inclinação'], ['a tampa abrindo', 'a tampa abre'], ['que ele gira', 'gira'], ['abrir e fechar', 'abre e fecha'], ['o jeito que ela encaixa na parede', 'encaixa na parede'], ['ele subindo', 'sobe'], ['a luz acendendo', 'a luz acende'], ['ajustar a altura', 'ajusta a altura']])('%s → %s', (a, b) => expect(normalizarFuncao(a, 'suporte')).toBe(b));
  it.each([['cadeira', 'f'], ['suporte', 'm'], ['luminária', 'f'], ['organizador', 'm'], ['luz', 'f'], ['sofá', 'm'], ['iluminação', 'f'], ['botão', 'm'], ['garrafa', 'f'], ['mop', 'm'], ['porta-retrato', 'm'], ['escova', 'f'], ['sistema', 'm'], ['colher', 'f']])('gênero de %s', (a, g) => expect(generoDe(a)).toBe(g));
});

describe('arquivos de cada produto', () => {
  const m = (id: string, tipo: Midia['tipo']): Midia => ({ id, tipo, nome: id, arquivo: id, origem: 'enviada', estado: 'pronta' });
  it('dois clipes atendem as duas funções, na ordem', () => { const p = interpretarPedido('Tenho um suporte dobrável para celular. Mostre como o suporte abre e como dá para mudar a inclinação.', [m('v1', 'video'), m('v2', 'video')]).produtos[0]; expect(p.funcoes.map((f) => f.demonstracao.midiaId)).toEqual(['v1', 'v2']); });
  it('arquivo novo entra só no produto certo e preenche o que faltava', () => {
    const p = interpretarPedido('Tenho uma garrafa térmica. Mostre como a tampa abre e o rótulo dela.', [m('f0', 'imagem')]).produtos[0]; expect(p.funcoes.map((f) => f.demonstracao.tipo)).toEqual(['pendente', 'foto']);
    const q = juntarMidias(p, [m('v9', 'video')]); expect(q.funcoes[0].demonstracao).toEqual({ tipo: 'clipe', midiaId: 'v9' }); expect(q.funcoes[1]).toEqual(p.funcoes[1]); expect(q.midias).toEqual(['f0', 'v9']); expect(p.midias).toEqual(['f0']);
  });
});

describe('demonstração', () => {
  const m = (id: string, tipo: Midia['tipo']): Midia => ({ id, tipo, nome: id, arquivo: id, origem: 'enviada', estado: 'pronta' });
  it('clipe real vem antes da peça animada; foto não demonstra mecanismo que se move', () => {
    expect(sugerirDemonstracao('abrir', 'suporte-celular', [m('v', 'video')])).toEqual({ tipo: 'clipe', midiaId: 'v' });
    expect(sugerirDemonstracao('abrir', undefined, [m('f', 'imagem')])).toEqual({ tipo: 'pendente' });
    expect(sugerirDemonstracao('mostrar', undefined, [m('f', 'imagem')])).toEqual({ tipo: 'foto', midiaId: 'f' });
    // com a foto real, o desenho genérico não substitui o produto
    expect(sugerirDemonstracao('abrir', 'garrafa', [m('f', 'imagem')])).toEqual({ tipo: 'pendente' });
    expect(sugerirDemonstracao('girar', 'suporte-celular', [])).toEqual({ tipo: 'pendente' });
  });
});
