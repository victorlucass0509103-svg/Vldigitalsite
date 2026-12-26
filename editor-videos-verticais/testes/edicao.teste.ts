import { describe, expect, it } from 'vitest';
import * as E from '../motor/edicao.ts';
import { criarExemplo } from '../motor/exemplo/caneca.ts';
import { definirAudio, distribuirContinuo } from '../motor/edicao.ts';
import { ganhoEm, planoDeAudio } from '../motor/mixagem.ts';
import { falasNoTempo, montagem, tempoDoEfeito } from '../motor/tempo.ts';
import type { Cena, Midia, Versao } from '../motor/tipos.ts';

const vozes = Object.fromEntries([['1', 1.5], ['2', 1.98], ['3', 1.45], ['4', 1.15], ['5', 2.0]].map(([k, d]) => [k, { arquivo: `v${k}.flac`, duracao: d as number, envelope: [1] }]));
const novo = () => { const p = criarExemplo(vozes); return { p, v: p.versoes[0] }; };
const dur = (v: Versao) => montagem(v).duracao;
const congelar = <T,>(o: T): T => { if (o && typeof o === 'object') { Object.freeze(o); Object.values(o).forEach(congelar); } return o; };

describe('nenhuma operação altera o original', () => {
  it('funciona sobre dados congelados', () => {
    const { v } = novo(); congelar(v); const c = v.cenas[1].id;
    for (const r of [E.dividirCena(v, c, 1), E.removerCena(v, c), E.duplicarCena(v, c), E.moverCena(v, c, 0), E.travarCena(v, c, true), E.definirDuracao(v, c, 4), E.apararCena(v, c, 'fim', 0.3), E.trocarTexto(v, 'fala-1', 'Cadê meu café?'), E.inserirSilencio(v, 'fala-5', 0.5)]) expect(r.versao).not.toBe(v);
  });
});

describe('dividir', () => {
  it('mantém a duração total e a continuidade do movimento', () => {
    const { v } = novo(), r = E.dividirCena(v, v.cenas[2].id, 2.5).versao;
    expect(r.cenas).toHaveLength(6); expect(dur(r)).toBeCloseTo(dur(v), 5);
    expect(r.cenas[2].trecho).toEqual({ de: 0, total: 5 }); expect(r.cenas[3].trecho).toEqual({ de: 2.5, total: 5 });
    expect(r.cenas[2].id).not.toBe(r.cenas[3].id);
  });
  it('cada som continua tocando uma única vez e no mesmo instante', () => {
    const { v } = novo(), inst = (x: Versao) => montagem(x).cenas.flatMap((c) => c.cena.efeitos.map((e) => `${e.som}@${(c.inicio + tempoDoEfeito(c.cena, e)).toFixed(3)}`)).sort();
    expect(inst(E.dividirCena(v, v.cenas[2].id, 2.5).versao)).toEqual(inst(v));
  });
  it('dividir no meio da frase não perde sílaba: os dois áudios se encostam', () => {
    const { p, v } = novo(), r = E.dividirCena(v, v.cenas[1].id, 1).versao, pl = planoDeAudio({ ...p, versoes: [r] }, r).eventos.filter((e) => e.fonte.tipo === 'midia' && e.fonte.id === 'voz-2');
    expect(pl).toHaveLength(2);
    expect(pl[0].em + pl[0].duracao).toBeCloseTo(pl[1].em, 5); expect(pl[0].corteDe + pl[0].duracao).toBeCloseTo(pl[1].corteDe, 5);
    expect(`${r.cenas[1].falas[0].texto} ${r.cenas[2].falas[0].texto}`).toBe('Se tirar a caneca, cai a receita!');
  });
  it('recusa cena travada e corte colado na borda', () => {
    const { v } = novo(), t = E.travarCena(v, v.cenas[0].id, true).versao;
    expect(E.dividirCena(t, v.cenas[0].id, 2).aviso).toMatch(/travada/); expect(E.dividirCena(t, v.cenas[0].id, 2).versao).toBe(t);
    expect(E.dividirCena(v, v.cenas[0].id, 0.02).aviso).toBeTruthy();
  });
  it('clipe dividido continua do ponto certo', () => {
    const { v } = novo(), x = E.trocarVisual(v, v.cenas[2].id, { tipo: 'clipe', midiaId: 'm', de: 1, quadro: { x: 0, y: 0, zoom: 1 }, volume: 1 }).versao, r = E.dividirCena(x, v.cenas[2].id, 2).versao;
    expect(r.cenas[3].visual).toMatchObject({ tipo: 'clipe', de: 3 }); expect(r.cenas[2].visual).toMatchObject({ de: 1 });
  });
});

describe('cortar', () => {
  it('aparar o fim para antes da última sílaba', () => {
    const { v } = novo(), r = E.apararCena(v, v.cenas[1].id, 'fim', 2.5), f = r.versao.cenas[1].falas[0];
    expect(r.versao.cenas[1].duracao).toBeGreaterThanOrEqual(f.inicio + f.duracao - 1e-6); expect(r.aviso).toMatch(/fala/);
  });
  it('aparar o começo adianta as falas e continua o movimento', () => {
    const { v } = novo(), r = E.apararCena(v, v.cenas[4].id, 'inicio', 0.03).versao.cenas[4];
    expect(r.duracao).toBeCloseTo(3.97, 1); expect(r.falas[1].inicio).toBeCloseTo(v.cenas[4].falas[1].inicio - 0.03, 1); expect(r.trecho!.de).toBeGreaterThan(0);
  });
  it('remover não deixa a versão vazia', () => {
    let { v } = novo(); while (v.cenas.length > 1) v = E.removerCena(v, v.cenas[0].id).versao;
    expect(E.removerCena(v, v.cenas[0].id).aviso).toBeTruthy(); expect(v.cenas).toHaveLength(1);
  });
});

describe('mover, duplicar e travar', () => {
  it('move para a posição pedida', () => { const { v } = novo(), ids = v.cenas.map((c) => c.id); expect(E.moverCena(v, ids[3], 0).versao.cenas.map((c) => c.id)).toEqual([ids[3], ids[0], ids[1], ids[2], ids[4]]); });
  it('duplica com identidades novas', () => {
    const { v } = novo(), r = E.duplicarCena(v, v.cenas[0].id).versao; expect(r.cenas).toHaveLength(6); expect(r.cenas[1].titulo).toContain('A mão chega');
    const ids = r.cenas.flatMap((c) => [c.id, ...c.falas.map((f) => f.id), ...c.efeitos.map((e) => e.id)]); expect(new Set(ids).size).toBe(ids.length);
  });
  it('cena travada resiste a tudo, menos a destravar', () => {
    const { v } = novo(), id = v.cenas[0].id, t = E.travarCena(v, id, true).versao;
    for (const r of [E.removerCena(t, id), E.definirDuracao(t, id, 9), E.apararCena(t, id, 'fim', 1), E.trocarTexto(t, 'fala-1', 'x'), E.inserirSilencio(t, 'fala-1', 1), E.trocarVisual(t, id, { tipo: 'foto', midiaId: 'a', de: { x: 0, y: 0, zoom: 1 }, ate: { x: 0, y: 0, zoom: 1 } })]) { expect(r.versao).toBe(t); expect(r.aviso).toMatch(/travada/); }
    expect(E.travarCena(t, id, false).versao.cenas[0].travada).toBe(false);
  });
});

describe('silêncio antes da piada', () => {
  it('abre meio segundo exato, empurra o que vem depois e não mexe no que veio antes', () => {
    const { v } = novo(), r = E.inserirSilencio(v, 'fala-5', 0.5).versao, a = v.cenas[4], b = r.cenas[4];
    expect(b.duracao).toBeCloseTo(a.duracao + 0.5, 1); expect(b.falas[0].inicio).toBe(a.falas[0].inicio); expect(b.falas[1].inicio).toBeCloseTo(a.falas[1].inicio + 0.5, 5);
    expect(b.marcas.gole).toBeCloseTo(a.marcas.gole, 5); expect(dur(r)).toBeCloseTo(dur(v) + 0.5, 1);
  });
});

describe('duração da cena', () => {
  it('estica as pausas e preserva a velocidade da fala', () => {
    const { v } = novo(), r = E.definirDuracao(v, v.cenas[4].id, 6).versao.cenas[4];
    expect(r.duracao).toBeCloseTo(6); r.falas.forEach((f, i) => expect(f.duracao).toBe(v.cenas[4].falas[i].duracao)); expect(r.falas[1].inicio).toBeGreaterThan(v.cenas[4].falas[1].inicio);
  });
  it('não encurta além do que a fala precisa', () => {
    const { v } = novo(), r = E.definirDuracao(v, v.cenas[4].id, 1); const c = r.versao.cenas[4], u = c.falas.at(-1)!;
    expect(c.duracao).toBeGreaterThanOrEqual(u.inicio + u.duracao - 1e-6); expect(c.falas[1].inicio).toBeGreaterThanOrEqual(c.falas[0].inicio + c.falas[0].duracao - 1e-6); expect(r.aviso).toBeTruthy();
  });
});

describe('voz real manda no tempo', () => {
  const m = (d: number): Midia => ({ id: `g${d}`, tipo: 'audio', nome: 'g', arquivo: 'g.wav', duracao: d, falaDe: 0.1, falaAte: d, origem: 'gravada', estado: 'pronta' });
  it('fala gravada mais longa aumenta a cena e mantém a pausa depois dela', () => {
    const { v } = novo(), r = E.definirAudio(v, 'fala-4', m(2.6), 'gravada').versao, a = v.cenas[4], b = r.cenas[4];
    expect(b.falas[0].duracao).toBeCloseTo(2.5); const pausa = (c: typeof a) => c.falas[1].inicio - c.falas[0].inicio - c.falas[0].duracao;
    expect(pausa(b)).toBeCloseTo(pausa(a), 5); expect(b.duracao).toBeCloseTo(a.duracao + 1.35, 1); expect(b.falas[0].corteDe).toBeCloseTo(0.1);
  });
  it('as marcas depois da fala acompanham', () => { const { v } = novo(), r = E.definirAudio(v, 'fala-4', m(2.6), 'gravada').versao; expect(r.cenas[4].marcas.brinde).toBeCloseTo(v.cenas[4].marcas.brinde + 1.35, 1); });
  it('nenhuma fala termina depois da cena', () => { const { v } = novo(), r = E.definirAudio(v, 'fala-5', m(5), 'gravada').versao; for (const f of falasNoTempo(r)) expect(f.ate).toBeLessThanOrEqual(f.cena.fim + 1e-6); });
  it('trocar o texto solta o áudio antigo', () => { const { v } = novo(), f = E.trocarTexto(v, 'fala-1', 'Cadê meu café?').versao.cenas[0].falas[0]; expect(f.texto).toBe('Cadê meu café?'); expect(f.origem).toBe('sem-voz'); expect(f.midiaId).toBeUndefined(); });
  it('mudar só pontuação ou maiúscula mantém a gravação', () => { const { v } = novo(), f = E.trocarTexto(v, 'fala-1', 'Posso pegar MEU café?!').versao.cenas[0].falas[0]; expect(f.origem).toBe('sintese'); expect(f.midiaId).toBe('voz-1'); });
});

describe('cópia com outra duração', () => {
  it('preserva o original e chega perto do tempo pedido sem cortar falas', () => {
    const { v } = novo(), antes = structuredClone(v), c = E.copiarComDuracao(v, 19).versao;
    expect(v).toEqual(antes); expect(c.id).not.toBe(v.id); expect(c.copiaDe).toBe(v.id); expect(dur(c)).toBeCloseTo(19, 1);
    for (const f of falasNoTempo(c)) expect(f.ate).toBeLessThanOrEqual(f.cena.fim + 1e-6);
  });
  it('quando precisa cortar cenas, guarda o começo, a demonstração e o desfecho', () => {
    const { v } = novo(), c = E.copiarComDuracao(v, 12).versao; expect(dur(c)).toBeLessThanOrEqual(13);
    expect(c.cenas[0].papel).toBe('gancho'); expect(c.cenas.at(-1)!.papel).toBe('desfecho'); expect(c.cenas.some((x) => x.papel === 'demonstração')).toBe(true);
  });
  it('também estica', () => { const { v } = novo(); expect(dur(E.copiarComDuracao(v, 26).versao)).toBeCloseTo(26, 1); });
});

describe('clipes com voz própria', () => {
  const clipe = (duracao: number, extra: Partial<Midia> = {}): Midia => ({ id: 'clipe', tipo: 'video', nome: 'x.mp4', arquivo: 'midias/x.mp4', origem: 'enviada', estado: 'pronta', temAudio: true, duracao, ...extra });
  const base = () => { const v = criarExemplo().versoes[0]; return { ...v, cenas: v.cenas.slice(0, 3).map((c, i): Cena => ({ ...c, duracao: [6, 7, 6][i], falas: [{ ...v.cenas[0].falas[0], id: `fala-c${i}`, inicio: 1, origem: 'sem-voz', midiaId: undefined }], visual: { tipo: 'aguardando', acao: 'c-acao', cenario: 'cozinha', params: {}, motivo: 'x' } })) }; };
  it('vídeo contínuo de 19 s vira 6, 7 e 6 s, com a voz e as legendas no lugar', () => {
    const v = base(), r = distribuirContinuo(v, clipe(19, { trechosFala: [[1, 3], [8, 10], [14.5, 16]] }), v.cenas.map((c) => c.id)).versao;
    expect(r.cenas.map((c) => c.duracao)).toEqual([6, 7, 6]); expect(r.cenas.map((c) => c.visual.tipo === 'clipe' && c.visual.de)).toEqual([0, 6, 13]);
    expect(r.cenas[1].falas[0]).toMatchObject({ origem: 'clipe', inicio: 2, duracao: 2 }); expect(r.cenas[2].falas[0].inicio).toBeCloseTo(1.5); expect(montagem(r).duracao).toBeCloseTo(19);
  });
  it('vídeo contínuo mais curto é dividido na mesma proporção', () => { const v = base(), r = distribuirContinuo(v, clipe(9.5), v.cenas.map((c) => c.id)); expect(montagem(r.versao).duracao).toBeCloseTo(9.5, 1); expect(r.aviso).toContain('proporção'); });
  it('gravações enviadas antes da montagem ocupam as tomadas em ordem, e a cena travada fica de fora', () => {
    const v = base(), m = (id: string, nome: string, duracao: number) => ({ ...clipe(duracao), id, nome }), tres = [m('c', 'IMG_0110.MOV', 6), m('a', 'IMG_0098.MOV', 6), m('b', 'IMG_0099.MOV', 7)], r = E.preencherTomadas(v, tres);
    expect(r.usados).toBe(3); expect(r.versao.cenas.map((c) => c.visual.tipo === 'clipe' && c.visual.midiaId)).toEqual(['a', 'b', 'c']); expect(montagem(r.versao).duracao).toBeCloseTo(19);
    const t = E.preencherTomadas({ ...v, cenas: v.cenas.map((c, i) => ({ ...c, travada: i === 0 })) }, tres); expect(t.usados).toBe(2); expect(t.versao.cenas[0]).toEqual({ ...v.cenas[0], travada: true });
  });
  it('uma gravação só: a longa é dividida entre as tomadas e a curta vai para a demonstração', () => {
    const v = { ...base(), cenas: base().cenas.map((c, i): Cena => ({ ...c, papel: (['gancho', 'demonstração', 'desfecho'] as const)[i] })) }; expect(E.preencherTomadas(v, [clipe(19)]).versao.cenas.map((c) => c.visual.tipo === 'clipe' && c.visual.de)).toEqual([0, 6, 13]);
    expect(E.preencherTomadas(v, [clipe(5)]).versao.cenas.map((c) => c.visual.tipo)).toEqual(['aguardando', 'clipe', 'aguardando']);
  });
  it('sem gravação pronta, nada muda', () => { const v = base(); expect(E.preencherTomadas(v, [])).toEqual({ versao: v, usados: 0 }); expect(E.preencherTomadas(v, [{ ...clipe(6), estado: 'processando' }, { ...clipe(6), tipo: 'imagem' }]).usados).toBe(0); });
  it('regravar uma fala do clipe cala só aquele trecho e não mexe no resto', () => {
    let v = base(); v = distribuirContinuo(v, clipe(19, { trechosFala: [[1, 3], [8, 10], [14.5, 16]] }), v.cenas.map((c) => c.id)).versao;
    const c0 = { ...v.cenas[0], falas: [v.cenas[0].falas[0], { ...v.cenas[0].falas[0], id: 'f2', inicio: 4, duracao: 1 }] }; v = { ...v, cenas: [c0, ...v.cenas.slice(1)] };
    const voz: Midia = { id: 'nova', tipo: 'audio', nome: 'v', arquivo: 'midias/v.wav', audio: 'midias/v.wav', origem: 'gravada', estado: 'pronta', duracao: 1.6, falaDe: 0, falaAte: 1.6 }, r = definirAudio(v, c0.falas[0].id, voz, 'gravada').versao;
    expect(r.cenas[0].falas[1]).toEqual(c0.falas[1]); expect(r.cenas[0].duracao).toBe(6);
    const pr = { ...criarExemplo(), midias: [clipe(19), voz], versoes: [r] }, ev = planoDeAudio(pr, r).eventos.filter((e) => e.trilha === 'voz'), cl = ev.find((e) => e.fonte.id === 'clipe' && e.em === 0)!;
    expect(ganhoEm(cl, 0.5)).toBeGreaterThan(0.9); expect(ganhoEm(cl, 1.5)).toBe(0); expect(ganhoEm(cl, 4.5)).toBeGreaterThan(0.9); expect(ev.some((e) => e.fonte.id === 'nova' && Math.abs(e.em - 1) < 1e-6)).toBe(true);
  });
});
