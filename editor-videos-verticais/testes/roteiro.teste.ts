import { describe, expect, it } from 'vitest';
import { FORMATOS, flexionar, gerarVersoes, refazerCena, regerarVersao } from '../motor/roteiro/gerar.ts';
import { interpretarPedido } from '../motor/roteiro/ficha.ts';
import { DEFINICOES } from '../motor/acoes/registro.ts';
import { montagem } from '../motor/tempo.ts';
import { travarCena } from '../motor/edicao.ts';
import type { FormatoId, Midia, ModoVoz, Produto, Versao } from '../motor/tipos.ts';

const PEDIDO = 'Tenho um suporte dobrável para celular. Quero cinco histórias diferentes, com humor de família e voz natural em português. Em uma delas, o celular está apoiado numa caneca e alguém resolve pegar o café. Mostre como o suporte abre e como dá para mudar a inclinação.';
const suporte = interpretarPedido(PEDIDO).produtos[0], cadeira = interpretarPedido('Vendo uma cadeira de escritório com ajuste de altura e encosto que reclina.').produtos[0];
const gerar = (produto: Produto, formato: FormatoId, op: { quantidade?: number; modoVoz?: ModoVoz; duracao?: number; semente?: number; midias?: Midia[] } = {}) => gerarVersoes({ produto, formato, quantidade: op.quantidade ?? 5, modoVoz: op.modoVoz ?? FORMATOS[formato].modoVoz, duracao: op.duracao ?? FORMATOS[formato].duracao, legendas: true, semente: op.semente ?? 1, midias: op.midias ?? [] });
const falas = (v: Versao) => v.cenas.flatMap((c) => c.falas), unicos = (x: string[]) => new Set(x).size;

for (const formato of ['A', 'B', 'C'] as const) for (const [nome, produto] of [['suporte', suporte], ['cadeira', cadeira]] as const) describe(`formato ${formato} com ${nome}`, () => {
  const { versoes: vs } = gerar(produto, formato);
  it('gera cinco versões com começo, pessoas, contexto e desfecho diferentes', () => {
    expect(vs).toHaveLength(5);
    expect(unicos(vs.map((v) => falas(v)[0].texto))).toBe(5); expect(unicos(vs.map((v) => falas(v).at(-1)!.texto))).toBe(5);
    expect(unicos(vs.map((v) => v.resumo.quem))).toBe(5); expect(unicos(vs.map((v) => v.resumo.contexto))).toBe(5); expect(unicos(vs.map((v) => v.resumo.desfecho))).toBe(5);
  });
  it('respeita a duração sugerida do formato', () => { const [a, b] = FORMATOS[formato].faixa; for (const v of vs) { const d = montagem(v).duracao; expect(d, v.nome).toBeGreaterThanOrEqual(a); expect(d, v.nome).toBeLessThanOrEqual(b); } });
  it('toda fala cabe na cena, sem sobreposição', () => { for (const v of vs) for (const c of v.cenas) { let fim = 0; for (const f of c.falas) { expect(f.inicio, `${v.nome}: ${f.texto}`).toBeGreaterThanOrEqual(fim - 1e-6); fim = f.inicio + f.duracao; } expect(fim, `${v.nome}: ${c.titulo}`).toBeLessThanOrEqual(c.duracao + 1e-6); } });
  it('texto pronto: sem marcador esquecido, sem erro de concordância, sem começo genérico', () => {
    for (const v of vs) for (const f of falas(v)) { expect(f.texto).not.toMatch(/[{}]|undefined|\s{2,}|\.\./); expect(f.texto).not.toMatch(/^(ol[áa]|oi,? (gente|pessoal)|voc[êe] sabia)/i); expect(f.texto).toMatch(/^[“"A-ZÀ-Ú]/); expect(f.texto).toMatch(/[.!?…”":]$/); if (nome === 'cadeira') expect(f.texto).not.toMatch(/\b(o|um|meu|esse|do|no) cadeira\b/i); else expect(f.texto).not.toMatch(/\b(a|uma|minha|essa|da|na) suporte\b/i); }
  });
  it('cada cena usa uma ação que existe e tem direção completa', () => { for (const v of vs) for (const c of v.cenas) { if (c.visual.tipo === 'animacao' || c.visual.tipo === 'aguardando') expect(DEFINICOES[c.visual.acao], c.titulo).toBeTruthy(); expect(c.direcao.plano.length).toBeGreaterThan(10); expect(c.direcao.movimentos.length).toBeGreaterThan(0); expect(c.direcao.posicaoFinal.length).toBeGreaterThan(5); expect(`${c.direcao.plano}${c.direcao.movimentos.join()}`).not.toMatch(/undefined|[{}]/); } });
  it('mostra as duas funções informadas', () => { for (const v of vs) { const t = v.cenas.flatMap((c) => ('params' in c.visual ? [c.visual.params.funcaoId] : [])); for (const f of produto.funcoes) expect(t, v.nome).toContain(f.id); } });
  it('não inventa preço, promessa nem depoimento', () => { for (const v of vs) for (const f of falas(v)) expect(f.texto).not.toMatch(/R\$|\breais\b|garantia|melhor do (brasil|mercado)|100%|cura|saúde|comprovad|recomendo|uso há|semanas? usando/i); });
});

describe('história pedida', () => {
  it('uma das versões traz o celular na caneca', () => { const { versoes } = gerar(suporte, 'A'), v = versoes.find((x) => x.cenas.some((c) => 'params' in c.visual && c.visual.params.improviso === 'caneca')); expect(v).toBeTruthy(); expect(v!.cenas[0].visual).toMatchObject({ acao: 'improviso' }); });
  it('avisa quando uma ideia não tem modelo local', () => { const p = { ...suporte, ideias: [{ id: 'x', texto: 'Um astronauta perde a nave no quintal' }] }; expect(gerar(p, 'A').avisos.join()).toMatch(/astronauta/); });
});

describe('formato C', () => {
  const { versoes } = gerar(suporte, 'C');
  it('divide 19 segundos em tomadas de 6, 7 e 6', () => { for (const v of versoes) { expect(v.cenas.map((c) => c.duracao)).toEqual([6, 7, 6]); expect(v.cenas.every((c) => c.visual.tipo === 'aguardando')).toBe(true); } });
  it('começa sem legenda e sem música', () => { for (const v of versoes) { expect(v.legendas.ativas).toBe(false); expect(v.trilhas.musica.mudo).toBe(true); } });
  it('descreve mãos, olhar, objeto no primeiro e no último quadro e luz', () => { for (const v of versoes) for (const c of v.cenas) for (const k of ['maos', 'olhar', 'objetoNoInicio', 'objetoNoFim', 'luz'] as const) expect((c.direcao[k] ?? '').length, `${c.titulo}.${k}`).toBeGreaterThan(5); });
});

describe('modos de voz', () => {
  it('narrador único usa uma voz só', () => { for (const f of ['A', 'B'] as const) for (const v of gerar(suporte, f, { modoVoz: 'narrador' }).versoes) expect(new Set(falas(v).map((x) => x.quem))).toEqual(new Set(['narrador'])); });
  it('diálogo usa as vozes dos personagens', () => { for (const f of ['A', 'B'] as const) for (const v of gerar(suporte, f, { modoVoz: 'dialogo' }).versoes) expect(new Set(falas(v).map((x) => x.quem)).size).toBeGreaterThanOrEqual(2); });
  it('fala direta conta em primeira pessoa com uma voz', () => { const vs = gerar(suporte, 'A', { modoVoz: 'direta' }).versoes; for (const v of vs) expect(new Set(falas(v).map((x) => x.quem)).size).toBe(1); expect(vs.some((v) => falas(v).some((f) => /\b(meu|minha) (pai|avó|irmão|tia|marido|vizinho)\b/i.test(f.texto)))).toBe(true); });
  it('no formato B a frase do começo volta no fim', () => { for (const v of gerar(suporte, 'B', { modoVoz: 'dialogo' }).versoes) { const a = v.cenas[0].falas.at(-1)!.texto, z = falas(v).at(-1)!.texto, p = (s: string) => new Set(s.toLowerCase().match(/[a-zà-ú]{3,}/g)); const comum = [...p(z)].filter((w) => p(a).has(w)); expect(comum.length, `${a} | ${z}`).toBeGreaterThanOrEqual(2); } });
});

describe('demonstrações', () => {
  it('função sem mídia vira cena pendente e diz o que falta', () => { const p = interpretarPedido('Tenho um descascador de abacaxi. Mostre como ele corta em fatias e como ele abre.').produtos[0], v = gerar(p, 'A').versoes[0], pend = v.cenas.filter((c) => c.visual.tipo === 'aguardando'); expect(pend.length).toBeGreaterThan(0); expect((pend[0].visual as { motivo: string }).motivo).toMatch(/corta em fatias|abre/); });
  it('peça animada é identificada como simulação', () => { for (const v of gerar(suporte, 'A').versoes) for (const c of v.cenas) if ('params' in c.visual && c.visual.params.funcaoId) expect(c.simulacao).toBe(true); });
  it('clipe indicado na ficha entra no lugar do desenho', () => { const m: Midia = { id: 'clip', tipo: 'video', nome: 'abre.mp4', arquivo: 'x', duracao: 9, origem: 'enviada', estado: 'pronta' }, p = { ...suporte, funcoes: suporte.funcoes.map((f, i) => (i ? f : { ...f, demonstracao: { tipo: 'clipe' as const, midiaId: 'clip' } })) }; expect(gerar(p, 'A', { midias: [m] }).versoes[0].cenas.some((c) => c.visual.tipo === 'clipe' && c.visual.midiaId === 'clip')).toBe(true); });
});

describe('refazer e regerar', () => {
  const v = gerar(suporte, 'A').versoes[1];
  it('refazer mantendo a voz muda a imagem e não toca nas falas nem nas outras cenas', () => { for (const c of v.cenas) { const r = refazerCena(v, c.id, true, suporte).versao, n = r.cenas.find((x) => x.id === c.id)!; expect(n.falas).toEqual(c.falas); expect(n.duracao).toBe(c.duracao); expect(n.visual).not.toEqual(c.visual); expect(r.cenas.filter((x) => x.id !== c.id)).toEqual(v.cenas.filter((x) => x.id !== c.id)); } });
  it('regerar preserva a cena travada', () => { const alvo = v.cenas[2], t = travarCena(v, alvo.id, true).versao, r = regerarVersao(t, suporte, { semente: 77, midias: [] }).versao; expect(r.cenas.find((c) => c.id === alvo.id)).toEqual({ ...alvo, travada: true }); expect(r.cenas.map((c) => c.falas[0]?.texto).join()).not.toBe(v.cenas.map((c) => c.falas[0]?.texto).join()); });
  it('com gente na cena travada, o elenco continua o mesmo e muda o começo e o fim', () => { const t = travarCena(v, v.cenas[1].id, true).versao, r = regerarVersao(t, suporte, { semente: 5, midias: [] }).versao; expect(r.elenco.map((e) => e.modelo)).toEqual(v.elenco.map((e) => e.modelo)); expect(r.cenas[0].falas[0].texto).not.toBe(v.cenas[0].falas[0].texto); expect(r.cenas.at(-1)!.falas.at(-1)!.texto).not.toBe(v.cenas.at(-1)!.falas.at(-1)!.texto); });
  it('todas as pessoas citadas nas cenas existem no elenco', () => { for (const f of ['A', 'B'] as const) for (const x of gerar(cadeira, f).versoes) { const t = travarCena(x, x.cenas[1].id, true).versao, r = regerarVersao(t, cadeira, { semente: 9, midias: [] }).versao, ids = new Set(['narrador', ...r.elenco.map((e) => e.id)]); for (const c of r.cenas) { for (const z of c.falas) expect(ids).toContain(z.quem); if ('params' in c.visual) for (const k of ['esq', 'dir', 'quem']) if (c.visual.params[k]) expect(ids, `${c.titulo} ${k}`).toContain(c.visual.params[k]); } } });
  it('refazer sem manter a voz troca a fala do começo e do fim', () => { const a = refazerCena(v, v.cenas[0].id, false, suporte).versao.cenas[0], z = refazerCena(v, v.cenas.at(-1)!.id, false, suporte).versao.cenas.at(-1)!; expect(a.falas[0].texto).not.toBe(v.cenas[0].falas[0].texto); expect(z.falas.at(-1)!.texto).not.toBe(v.cenas.at(-1)!.falas.at(-1)!.texto); });
  it('duração menor remove cenas de apoio e mantém começo, demonstração e fim', () => { for (const x of gerar(suporte, 'A', { duracao: 30 }).versoes) { expect(montagem(x).duracao).toBeLessThan(33); expect(x.cenas[0].papel).toBe('gancho'); expect(x.cenas.at(-1)!.papel).toBe('desfecho'); } });
});

describe('dois produtos', () => {
  it('cinco versões de cada um, sem misturar', () => { const a = gerar(suporte, 'A').versoes, b = gerar(cadeira, 'A', { semente: 2 }).versoes; expect(a).toHaveLength(5); expect(b).toHaveLength(5); for (const v of a) { expect(v.produtoId).toBe(suporte.id); expect(falas(v).some((f) => /cadeira/i.test(f.texto))).toBe(false); } for (const v of b) { expect(v.produtoId).toBe(cadeira.id); expect(falas(v).some((f) => /suporte|celular/i.test(f.texto))).toBe(false); } expect(a[0].arco).not.toBe(b[0].arco); });
});

describe('português falado', () => {
  it('sem “pra a”, “pra o” ou “dá para”', () => { for (const f of ['A', 'B', 'C'] as const) for (const m of ['dialogo', 'narrador'] as const) for (const p of [suporte, cadeira]) for (const v of gerar(p, f, { modoVoz: m, quantidade: 6 }).versoes) for (const x of falas(v)) expect(x.texto).not.toMatch(/\bpra (a|o|as|os) \w|\bdá para\b/i); });
  it('depois da gambiarra o produto é apresentado pelo nome', () => { const v = gerar(suporte, 'A').versoes[0]; expect(v.cenas[1].falas.map((x) => x.texto).join(' ')).toMatch(/um suporte/); });
});

describe('frases do produto', () => {
  const fs = (p: Produto) => flexionar(p);
  it('monta sujeito, pergunta, negação e confirmação', () => {
    const s = fs(suporte), c = fs(cadeira);
    expect(s.frase('abre')).toBe('Ele abre.'); expect(s.pergunta('abre')).toBe('Abre?'); expect(s.nega('abre')).toBe('não abre'); expect(s.confirma('abre')).toBe('Abre mesmo');
    expect(s.frase('dá para mudar a inclinação')).toBe('Dá para mudar a inclinação.'); expect(s.nega('dá para mudar a inclinação')).toBe('não dá para mudar a inclinação'); expect(s.confirma('dá para mudar a inclinação')).toBe('Dá mesmo');
    expect(c.frase('tem ajuste de altura')).toBe('Ela tem ajuste de altura.'); expect(c.frase('o encosto reclina')).toBe('O encosto reclina.'); expect(c.nega('o encosto reclina')).toBe('o encosto não reclina'); expect(c.confirma('o encosto reclina')).toBe('Reclina mesmo');
  });
});
