import { describe, expect, it } from 'vitest';
import { COMANDOS, type AcaoEditor, interpretar, lerSegundos } from '../motor/comandos.ts';
import { criarExemplo } from '../motor/exemplo/caneca.ts';

const v = criarExemplo().versoes[0], id = (n: number) => v.cenas[n - 1].id;
const ler = (t: string, extra = {}) => interpretar(t, { versao: v, cenaAtualId: id(2), tempoNaCena: 1.2, ...extra });
const acao = (t: string, extra = {}): AcaoEditor => { const r = ler(t, extra); if (r.tipo !== 'acao') throw new Error(`${t} → ${JSON.stringify(r)}`); return r.acao; };

describe('os quatro pedidos do documento', () => {
  it('Troque a primeira fala por uma pergunta sobre o café.', () => {
    const a = acao('Troque a primeira fala por uma pergunta sobre o café.');
    expect(a).toMatchObject({ tipo: 'trocar-fala', falaId: 'fala-1' });
    if (a.tipo !== 'trocar-fala') return;
    expect(a.texto).toMatch(/café.*\?$/); expect(a.texto).not.toBe('Posso pegar meu café?'); expect(a.alternativas!.length).toBeGreaterThanOrEqual(3);
  });
  it('Deixe meio segundo de silêncio antes da piada.', () => expect(acao('Deixe meio segundo de silêncio antes da piada.')).toEqual({ tipo: 'silencio', falaId: 'fala-5', segundos: 0.5 }));
  it('Mantenha a voz e refaça só a cena 3.', () => expect(acao('Mantenha a voz e refaça só a cena 3.')).toEqual({ tipo: 'refazer-cena', cenaId: id(3), manterVoz: true }));
  it('Faça uma cópia de 19 segundos e preserve o original.', () => expect(acao('Faça uma cópia de 19 segundos e preserve o original.')).toEqual({ tipo: 'copiar-versao', duracao: 19 }));
});

describe('tempo por extenso', () => {
  it.each([['meio segundo', 0.5], ['um segundo e meio', 1.5], ['2,5 segundos', 2.5], ['300 ms', 0.3], ['dois segundos', 2], ['19s', 19], ['um minuto', 60], ['1 minuto e 5 segundos', 65], ['três décimos de segundo', 0.3], ['quarenta e cinco segundos', 45]])('%s', (t, n) => expect(lerSegundos(t)).toBeCloseTo(n));
  it('sem tempo devolve nulo', () => expect(lerSegundos('a cena 3')).toBeNull());
});

describe('comandos de edição', () => {
  it.each<[string, object]>([
    ['Divida a cena 2 ao meio', { tipo: 'dividir', em: 1.5 }], ['divide a cena 1 em 1,5 segundo', { tipo: 'dividir', em: 1.5 }], ['Divida a cena aqui', { tipo: 'dividir', em: 1.2 }],
    ['Apague a quarta cena', { tipo: 'remover-cena', cenaId: id(4) }], ['remova a última cena', { tipo: 'remover-cena', cenaId: id(5) }],
    ['Corte 1 segundo do fim da cena 3', { tipo: 'aparar', cenaId: id(3), lado: 'fim', segundos: 1 }], ['corte meio segundo do começo da cena 3', { tipo: 'aparar', lado: 'inicio', segundos: 0.5 }],
    ['Mova a cena 3 para o começo', { tipo: 'mover-cena', cenaId: id(3), para: 0 }], ['coloque a cena 1 depois da cena 4', { tipo: 'mover-cena', cenaId: id(1), para: 3 }], ['mova a cena 5 para antes da cena 2', { tipo: 'mover-cena', cenaId: id(5), para: 1 }], ['leve a cena 2 para o fim', { tipo: 'mover-cena', para: 4 }],
    ['Duplique a cena 2', { tipo: 'duplicar-cena', cenaId: id(2) }], ['Trave a cena 1', { tipo: 'travar', cenaId: id(1), sim: true }], ['destrave a cena 1', { tipo: 'travar', cenaId: id(1), sim: false }],
    ['Deixe a cena 2 com 4 segundos', { tipo: 'duracao-cena', cenaId: id(2), segundos: 4 }], ['aumente a cena 2 em 1 segundo', { tipo: 'duracao-cena', segundos: 4 }], ['encurte a cena 3 em meio segundo', { tipo: 'duracao-cena', segundos: 4.5 }],
    ['Abaixe a música', { tipo: 'volume', trilha: 'musica' }], ['Volume da voz em 80%', { tipo: 'volume', trilha: 'voz', volume: 0.8 }], ['tire a música', { tipo: 'volume', trilha: 'musica', mudo: true }], ['ligue a música', { tipo: 'volume', trilha: 'musica', mudo: false }], ['silencie os efeitos', { tipo: 'volume', trilha: 'efeitos', mudo: true }],
    ['Coloque as legendas em cima', { tipo: 'legendas', mudancas: { posicao: 'topo' } }], ['desligue as legendas', { tipo: 'legendas', mudancas: { ativas: false } }], ['legendas maiores', { tipo: 'legendas' }], ['destaque das legendas em vermelho', { tipo: 'legendas' }],
    ['Desfaça', { tipo: 'desfazer' }], ['refazer', { tipo: 'refazer' }], ['Exporte o vídeo', { tipo: 'exportar' }], ['baixe as legendas', { tipo: 'baixar', oque: 'srt' }], ['baixe o roteiro', { tipo: 'baixar', oque: 'txt' }],
    ['Aproxime a câmera na cena 2', { tipo: 'camera', cenaId: id(2) }], ['mostre a área segura', { tipo: 'guias', sim: true }], ['Troque a música para Pé ante pé', { tipo: 'musica', id: 'musica-curiosa' }],
    ['troque a última fala por “Agora ela descansa.”', { tipo: 'trocar-fala', falaId: 'fala-5', texto: 'Agora ela descansa.' }], ['tire a pausa antes da última fala', { tipo: 'silencio', falaId: 'fala-5' }], ['duplique o vídeo', { tipo: 'copiar-versao', duracao: null }],
  ])('%s', (t, esperado) => expect(acao(t)).toMatchObject(esperado));
});

describe('pedido ambíguo oferece controles', () => {
  it('“corte a cena 4” pode ser remover ou aparar', () => { const r = ler('Corte a cena 4'); expect(r.tipo).toBe('escolha'); if (r.tipo === 'escolha') expect(r.opcoes.map((o) => o.acao.tipo)).toEqual(expect.arrayContaining(['remover-cena', 'aparar'])); });
  it('“refaça a cena 3” pergunta o que manter', () => { const r = ler('Refaça a cena 3'); expect(r.tipo).toBe('escolha'); if (r.tipo === 'escolha') expect(r.opcoes.map((o) => (o.acao as { manterVoz: boolean }).manterVoz)).toEqual([true, false]); });
  it('fala de quem tem várias falas pede para escolher', () => { const r = ler('troque a fala da Lia por “Oi?”'); expect(r.tipo).toBe('escolha'); if (r.tipo === 'escolha') expect(r.opcoes).toHaveLength(3); });
  it('piada sem marcação pede para escolher a fala', () => { const x = structuredClone(v); x.cenas[4].falas[1].piada = false; const r = interpretar('deixe um segundo de silêncio antes da piada', { versao: x }); expect(r.tipo).toBe('escolha'); });
  it('cena que não existe explica o motivo', () => { const r = ler('apague a cena 9'); expect(r.tipo).toBe('nao-entendi'); if (r.tipo === 'nao-entendi') expect(r.motivo).toMatch(/5 cenas/); });
  it('pedido fora da lista não inventa: mostra o que existe', () => { const r = ler('deixe o vídeo mais cinematográfico'); expect(r.tipo).toBe('nao-entendi'); if (r.tipo === 'nao-entendi') expect(r.sugestoes.length).toBeGreaterThan(2); });
  it('texto vazio não faz nada', () => expect(ler('   ').tipo).toBe('nao-entendi'));
});

describe('lista de comandos disponíveis', () => {
  it('todos os exemplos mostrados na tela são entendidos', () => { for (const g of COMANDOS) for (const e of g.exemplos) expect(ler(e).tipo, e).not.toBe('nao-entendi'); });
});
