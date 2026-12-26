// Monta versões completas a partir da ficha: elenco, falas, tempos, marcas, sons e direção de cada cena.
import type { Cena, Efeito, Fala, FormatoId, Funcao, Integrante, Midia, ModoVoz, Produto, Versao, VozEscolhida } from '../tipos.ts';
import { type Falando, type Falas as Tempos, type Params } from '../acoes/comum.ts';
import { GESTOS } from '../acoes/camera.ts';
import { DEFINICOES } from '../acoes/registro.ts';
import { cenario } from '../desenho/cenarios/index.ts';
import { NOME_IMPROVISO } from '../desenho/aderecos.ts';
import { modelo } from '../desenho/elenco.ts';
import { copiarComDuracao, definirDuracao, type Resultado } from '../edicao.ts';
import { duracaoEstimada } from '../fala.ts';
import { cenaVazia, integrante, legendasDo, novoId, trilhasDo } from '../padroes.ts';
import { flexao, maiuscula, minuscula, normal, concordar, type Sujeito } from '../portugues.ts';
import { montagem, noQuadro } from '../tempo.ts';
import { APRESENTA, ARCOS_A, ARCOS_B, ARCOS_C, type ArcoA, type ArcoB, type ArcoC, type Falas, type Pessoa, REPETE, TESTES } from './arcos.ts';
import { type Improviso, categoria } from './categorias.ts';
import { PRECISA_MOVER } from './ficha.ts';

export const FORMATOS: Record<FormatoId, { nome: string; curto: string; descricao: string; duracao: number; faixa: [number, number]; modoVoz: ModoVoz }> = {
  A: { nome: 'A pessoa que duvidava agora quer ficar com o objeto', curto: 'Duvidou e gostou', descricao: 'Comédia desenhada: reclama, testa, se apega e some com o objeto.', duracao: 62, faixa: [60, 66], modoVoz: 'dialogo' },
  B: { nome: 'Quem veio ensinar acaba aprendendo', curto: 'Veio ensinar, aprendeu', descricao: 'Ilustração detalhada com narração: a frase do começo volta trocada no fim.', duracao: 80, faixa: [75, 85], modoVoz: 'narrador' },
  C: { nome: 'Conversa natural com a câmera', curto: 'Conversa com a câmera', descricao: 'Gravação real em três tomadas curtas, com guia ilustrado para cada uma.', duracao: 19, faixa: [18.9, 19.1], modoVoz: 'direta' },
};
export const MAX_VERSOES = 6;

// ---------- frases sobre o produto ----------
const ART = /^(?:o|a|os|as)\s/i, DA = /^dá para /i;
export function flexionar(p: Produto) {
  const f = flexao(p.genero, p.plural), curto = p.curto || 'produto';
  const sujeito = (t: string) => ART.test(t) || DA.test(t);
  const verbo = (t: string) => (DA.test(t) ? 'dá' : ART.test(t) ? t.split(' ').slice(2).join(' ') : t).split(' ')[0];
  return {
    f, curto,
    frase: (t: string) => `${maiuscula(sujeito(t) ? t : `${f.ele} ${t}`)}.`,
    fraseO: (t: string) => `${maiuscula(sujeito(t) ? t : `${f.o} ${curto} ${t}`)}.`,
    pergunta: (t: string) => `${maiuscula(t)}?`,
    nega: (t: string) => (DA.test(t) ? `não ${t}` : ART.test(t) ? `${t.split(' ').slice(0, 2).join(' ')} não ${t.split(' ').slice(2).join(' ')}` : `não ${t}`),
    confirma: (t: string) => `${maiuscula(verbo(t))} mesmo`,
  };
}

interface Contexto { p: Produto; f1: Funcao; f2: Funcao; fn: Funcao; imp: Improviso; D?: string; P?: string; T?: string }
function preencher(txt: string, c: Contexto): string {
  const x = flexionar(c.p), { f, curto } = x, im = NOME_IMPROVISO[c.imp], fi = flexao(im.g), chao = c.p.porte === 'chao', fato = c.p.fatos.find((z) => /^(É|São|Tem|Mantém|Pesa|Mede|Vem) /.test(z.texto) && !/^(É|São) para /.test(z.texto));
  const t: Record<string, string> = {
    o: `${f.o} ${curto}`, um: `${f.um} ${curto}`, no: `${f.no} ${curto}`, do: `${f.do} ${curto}`, ao: `${f.ao} ${curto}`, esse: `${f.esse} ${curto}`, desse: `${f.desse} ${curto}`, meu: `${f.meu} ${curto}`, omeu: `${f.o} ${f.meu} ${curto}`, ele: f.ele, essep: f.esse, meup: f.meu, sumiu: f.sumiu, curto,
    onde: chao ? 'bem no meio do caminho' : 'em cima da mesa', esseImp: `${fi.esse} ${im.nome}`, aImp: `${fi.o} ${im.nome}`, naImp: `${fi.no} ${im.nome}`,
    F: x.frase(c.fn.texto), Fo: x.fraseO(c.fn.texto), qmas: `Mas ${minuscula(x.pergunta(c.fn.texto))}`, qmin: minuscula(x.pergunta(c.fn.texto)), nega: x.nega(c.fn.texto), conf: x.confirma(c.fn.texto),
    F1: x.frase(c.f1.texto), Fo1: x.fraseO(c.f1.texto), E2: c.f2.id !== c.f1.id ? `E ${minuscula(x.frase(c.f2.texto))}` : fato ? `E ${minuscula(fato.texto)}.` : 'Olha de pertinho.', F2: c.f2.id !== c.f1.id ? x.frase(c.f2.texto) : fato ? `${fato.texto}.` : 'Olha de pertinho.',
    d: c.D ?? '', p: c.P ?? '', t: c.T ?? '',
  };
  const cheio = txt.replace(/\{(\w+)\}/g, (_m, k: string) => { if (k in t) return t[k]; if (k.endsWith('C') && k.slice(0, -1).toLowerCase() in t) return maiuscula(t[k.slice(0, -1).toLowerCase()]); const b = minuscula(k); return b in t ? maiuscula(t[b]) : `{${k}}`; });
  // contrações da fala: pra a caneca → pra caneca
  return cheio.replace(/\b(p)ra (?:a|as)\b(?= \w)/gi, '$1ra').replace(/\b(p)ra o(s?)\b(?= \w)/gi, '$1ro$2').replace(/\b(d)á para\b/gi, '$1á pra');
}

// ---------- vozes ----------
const VOZ_DO_MODELO: Record<string, [VozEscolhida, string]> = {
  lia: [{ id: 'kokoro:dora', velocidade: 1, tom: 1 }, 'Voz clara e rápida, com pausas para olhar.'], beto: [{ id: 'kokoro:alex', velocidade: 1, tom: 1 }, 'Voz calma, meio sonolenta, frases curtas.'],
  cida: [{ id: 'kokoro:dora', velocidade: 0.88, tom: 0.9 }, 'Voz mais grave e sem pressa; saboreia o fim da frase.'], jorge: [{ id: 'kokoro:santa', velocidade: 0.95, tom: 0.93 }, 'Voz encorpada, tom de quem já decidiu, pausa antes de ceder.'],
  nina: [{ id: 'kokoro:dora', velocidade: 1.06, tom: 1.2 }, 'Voz aguda e animada, responde na hora.'], teo: [{ id: 'kokoro:alex', velocidade: 1.05, tom: 1.08 }, 'Voz jovem, econômica, quase sem levantar o tom.'],
  rosa: [{ id: 'kokoro:dora', velocidade: 1.02, tom: 0.96 }, 'Voz expressiva, estica as vogais quando quer convencer.'], davi: [{ id: 'kokoro:santa', velocidade: 1.02, tom: 1.02 }, 'Voz cheia e educada, fala como quem pede licença.'],
};
export const VOZ_NARRADOR: VozEscolhida = { id: 'kokoro:alex', velocidade: 0.98, tom: 0.97 };
const pessoa = (id: string, x: { modelo: string; papel: string }): Integrante => { const m = modelo(x.modelo), [voz, jeito] = VOZ_DO_MODELO[m.id] ?? VOZ_DO_MODELO.lia; return integrante(id, m.id, m.nome, x.papel, jeito, { ...voz }); };

// ---------- cenas ----------
interface Esboco { papel: string; titulo: string; acao: string; cen: string; linhas: string[]; params?: Params; fn?: Funcao; alvo: number; ini?: number; fim?: number; gaps?: number }
interface Fabrica { c: Contexto; elenco: Integrante[]; semente: number; midias: Midia[] }

function lerLinha(l: string) { const [q, r] = [l.slice(0, 1), l.slice(2)], g = r.match(/^\((\d+(?:\.\d+)?)\)/), s = g ? r.slice(g[0].length) : r, piada = s.startsWith('*'); return { q, texto: piada ? s.slice(1) : s, gap: g ? +g[1] : undefined, piada }; }
const QUEM: Record<string, string> = { D: 'p1', P: 'p2', T: 'p3', N: 'narrador' };

function fazerCena(b: Esboco, fb: Fabrica, i: number): Cena {
  const def = DEFINICOES[b.acao], fn = b.fn, c: Contexto = { ...fb.c, fn: fn ?? fb.c.f1 }, params: Params = { esq: 'p1', dir: 'p2', ...(fn ? { funcaoId: fn.id } : {}), ...b.params }, set = cenario(b.cen), p = fb.c.p;
  let t = b.ini ?? 0.3;
  const falas: Fala[] = b.linhas.map((l, k) => {
    const x = lerLinha(l), texto = preencher(x.texto, c), voz = x.q === 'N' ? VOZ_NARRADOR : fb.elenco.find((e) => e.id === QUEM[x.q])?.voz, d = duracaoEstimada(texto, voz?.velocidade ?? 1);
    if (k) t += x.gap ?? b.gaps ?? 0.38;
    // o teste acontece entre a deixa e a reação
    if (b.acao === 'testa' && k === b.linhas.length - 1 && k > 0) t = Math.max(t, b.linhas.length > 2 ? t + 0.75 : t + 1.5);
    const f: Fala = { id: novoId('f'), quem: QUEM[x.q], texto, inicio: t, duracao: d, origem: 'sem-voz', volume: 1, ...(x.piada ? { piada: true } : {}) };
    t += d; return f;
  });
  const natural = t + (b.fim ?? 0.75), duracao = noQuadro(Math.max(def.minimo, natural)), L: Tempos = falas.map((f) => [f.inicio, f.inicio + f.duracao]), mec = (fn ?? fb.c.f1).mecanismo;
  const x = flexionar(p), nome = (id: unknown) => fb.elenco.find((e) => e.id === id)?.nome ?? 'a pessoa', o = `${x.f.o} ${x.curto}`, im = NOME_IMPROVISO[fb.c.imp];
  const info: Falando = { esq: nome(params.esq), dir: nome(params.dir), o, um: `${x.f.um} ${x.curto}`, no: `${x.f.no} ${x.curto}`, funcao: x.frase((fn ?? fb.c.f1).texto).replace(/\.$/, '').replace(/^(Ele|Ela|Eles|Elas) /, ''), frase: x.fraseO((fn ?? fb.c.f1).texto).replace(/\.$/, ''), movimento: DA.test((fn ?? fb.c.f1).texto) ? `${maiuscula(o)} se move e mostra que ${minuscula((fn ?? fb.c.f1).texto)}` : x.fraseO((fn ?? fb.c.f1).texto).replace(/\.$/, ''), improviso: `${flexao(im.g).o} ${im.nome}`, grande: p.porte === 'chao', params };
  const suj: Sujeito[] = [...fb.elenco.map((e) => ({ nome: e.nome, genero: modelo(e.modelo).genero, gente: true })), { nome: o, genero: p.genero, plural: p.plural, gente: false }], cc = (s: string) => concordar(s, suj), ou = (s?: string) => (s === undefined ? s : cc(s));
  const bruta = def.direcao(info), dir = { ...bruta, movimentos: bruta.movimentos.map((m) => maiuscula(cc(m))), olhar: ou(bruta.olhar), maos: ou(bruta.maos), objetoNoInicio: ou(bruta.objetoNoInicio), objetoNoFim: ou(bruta.objetoNoFim), posicaoFinal: cc(bruta.posicaoFinal) }, dem = fn?.demonstracao;
  const efeitos: Efeito[] = def.sons(params, mec).map((s) => ({ id: novoId('e'), som: s.som, marca: s.marca, em: s.em ?? 0, volume: s.volume ?? 0.7 }));
  let cena = cenaVazia({
    titulo: b.titulo, papel: b.papel, duracao, falas, efeitos, semente: fb.semente * 13 + i, marcas: def.marcas(L, duracao, params), ambiente: ['radial', 'pensa', 'claro'].includes(b.acao) ? undefined : set.ambiente, respiro: b.fim ?? 0.75,
    visual: { tipo: 'animacao', acao: b.acao, cenario: b.cen, params },
    direcao: { plano: dir.plano, luz: dir.luz ?? set.luz, cenario: dir.cenario ?? set.descricao, movimentos: dir.movimentos, olhar: dir.olhar, maos: dir.maos, objetoNoInicio: dir.objetoNoInicio, objetoNoFim: dir.objetoNoFim, audio: dir.audio, posicaoFinal: dir.posicaoFinal },
    simulacao: !!fn && dem?.tipo === 'peca',
  });
  if (fn && dem?.tipo === 'clipe' && dem.midiaId) { const m = fb.midias.find((z) => z.id === dem.midiaId), max = m?.duracao ?? duracao; cena = { ...cena, visual: { tipo: 'clipe', midiaId: dem.midiaId, de: 0, quadro: { x: 0, y: 0, zoom: 1 }, volume: 0 }, efeitos: [], ambiente: set.ambiente, duracao: Math.max(noQuadro(Math.min(max, duracao)), noQuadro(t + 0.2)), simulacao: false }; }
  else if (fn && (dem?.tipo === 'pendente' || !dem || (dem.tipo === 'foto' && PRECISA_MOVER.has(fn.mecanismo)))) cena = { ...cena, visual: { tipo: 'aguardando', acao: b.acao, cenario: b.cen, params, motivo: `grave ou importe um clipe mostrando que ${minuscula(info.frase)}` }, simulacao: false };
  // aproxima do tempo previsto para o momento da história
  return cena.visual.tipo === 'clipe' ? cena : definirDuracao({ cenas: [cena] } as unknown as Versao, cena.id, Math.max(duracao, Math.min(b.alvo, natural * 1.34))).versao.cenas[0];
}

const IDEIA_IMPROVISO: [RegExp, Improviso][] = [[/caneca|cafe|xicara/, 'caneca'], [/livro/, 'livros'], [/pote|arroz|vidro/, 'pote'], [/vaso|planta/, 'vaso'], [/tenis|sapato/, 'tenis'], [/almofada|travesseiro/, 'almofadas'], [/lanterna/, 'lanterna'], [/copo/, 'copo'], [/sacola|bolsa/, 'sacola'], [/fita|caixa/, 'fita']];
export function improvisoDaIdeia(p: Produto): { imp?: Improviso; ideiaId?: string } { for (const i of p.ideias) { const h = IDEIA_IMPROVISO.find(([re]) => re.test(normal(i.texto))); if (h) return { imp: h[1], ideiaId: i.id }; } return {}; }

const modoDas = (f: Falas, modo: ModoVoz, chao: boolean) => (modo === 'dialogo' ? (chao && f.dg) || f.d : (chao && f.ng) || f.n);
const nomes = (x: Pessoa | undefined, modo: ModoVoz) => (modo === 'direta' ? x?.direta : x?.narr);

function montarA(base: ArcoA, fb: Fabrica, modo: ModoVoz, fs: Funcao[], variacao = 0): Cena[] {
  const a: ArcoA = variacao % 2 ? { ...base, ...base.alt, testes: base.testes.map((x) => (x + 3 + variacao) % TESTES.length) } : base;
  const chao = fb.c.p.porte === 'chao', g = (f: Falas) => modoDas(f, modo, chao), [f1, f2] = [fb.c.f1, fb.c.f2], testes = fs.length > 1 ? fs.slice(0, 3) : [f1, f1], r: Esboco[] = [
    { papel: 'gancho', titulo: a.gancho.acao === 'improviso' ? 'A gambiarra cai' : 'Alguém interrompe', acao: a.gancho.acao, cen: a.cenario, linhas: g(a.gancho), params: a.gancho.acao === 'improviso' ? { improviso: fb.c.imp } : { variante: a.gancho.variante ?? 0 }, alvo: 7, ini: a.gancho.acao === 'improviso' ? 0.25 : 0.4 },
    ...testes.map((fn, i): Esboco => ({ papel: 'teste', titulo: `Teste ${i + 1}: ${fn.texto}`, acao: 'testa', cen: a.cenario, fn, linhas: g(!i && a.gancho.acao === 'improviso' ? APRESENTA : fs.length > 1 || !i ? TESTES[a.testes[i % a.testes.length]] : REPETE), alvo: testes.length > 2 ? 7.4 : 8.4 })),
    { papel: 'reação', titulo: 'Reclama sem soltar', acao: 'conversa', cen: a.cenario, linhas: g(a.duvida), alvo: testes.length > 2 ? 6.2 : 7.4 },
    { papel: 'acomoda', titulo: 'Só mais um teste', acao: 'toma', cen: a.cenario, linhas: g(a.acomoda), alvo: 8.2 },
    { papel: 'desculpa', titulo: 'A desculpa', acao: a.desculpa.acao, cen: a.cenario, linhas: g(a.desculpa), alvo: 8.8 },
    { papel: 'detalhe', titulo: 'Detalhe em destaque', acao: 'radial', cen: a.cenario, linhas: modo === 'dialogo' ? ['P|{Fo1}', 'P|{E2}'] : ['N|{Fo1}', 'N|{E2}'], alvo: 5.6, ini: 0.45 },
    { papel: 'volta', titulo: 'Cadê?', acao: 'sumiu', cen: a.cenario, linhas: g(a.volta), alvo: 5.4, ini: 0.85 },
    { papel: 'desfecho', titulo: a.nome, acao: a.final.acao, cen: a.cenario, linhas: g(a.final), params: { ...(a.final.placa ? { placa: a.final.placa } : {}), ...(a.final.bilhete ? { bilhete: a.final.bilhete } : {}), ...(a.final.quem ? { quem: a.final.quem } : {}) }, alvo: 5.8, ini: modo === 'dialogo' ? 1.35 : 0.6, fim: 1.3 },
  ];
  void f2;
  return r.map((b, i) => fazerCena(b, fb, i)).map((c) => (c.papel === 'detalhe' ? { ...c, simulacao: fs.some((f) => f.demonstracao.tipo === 'peca') } : c));
}
function montarB(a: ArcoB, fb: Fabrica, modo: ModoVoz, fs: Funcao[]): Cena[] {
  const chao = fb.c.p.porte === 'chao', g = (f: Falas) => modoDas(f, modo, chao), { f1, f2 } = fb.c, duas = fs.length > 1, v = modo === 'dialogo' ? 'P' : 'N', medida = fb.c.p.fatos.map((f) => f.texto.match(/\b(?:mede|tem)\s+(\d+(?:[.,]\d+)?\s?(?:cm|mm|m|centímetros|metros))\b/i)?.[1]).find(Boolean), r: Esboco[] = [
    { papel: 'gancho', titulo: 'Quem se acha especialista', acao: 'apresenta', cen: a.cenario, linhas: g(a.apresenta), alvo: 8.6, ini: 0.5, fim: 1 },
    { papel: 'problema', titulo: 'Quem escuta já sabe', acao: 'supera', cen: a.cenario, linhas: g(a.supera), alvo: 8, ini: 0.6, fim: 0.9 },
    { papel: 'imaginação', titulo: 'Três perguntas', acao: 'pensa', cen: a.cenario, linhas: g(a.pensa), params: { icones: a.icones, moldura: a.moldura }, alvo: 11, ini: 0.5, gaps: 0.9, fim: 1.3 },
    { papel: 'reação', titulo: 'Tentativa atrapalhada', acao: 'falha', cen: a.cenario, linhas: g(a.falha), params: { improviso: a.improviso }, alvo: 7.4, ini: 0.6, fim: 1.6 },
    { papel: 'demonstração', titulo: chao ? 'O pano sai' : 'A gaveta revela', acao: 'gaveta', cen: a.cenario, linhas: g(a.gaveta), alvo: 8.8, ini: 0.4, fim: 1.2 },
    { papel: 'detalhe', titulo: `Detalhe: ${f1.texto}`, acao: 'claro', cen: a.cenario, fn: f1, linhas: [`${v}|Olha de perto.`, `${v}|{Fo1}`], alvo: 7.4, ini: 0.5, fim: 1.7 },
    { papel: 'detalhe', titulo: duas ? `Detalhe: ${f2.texto}` : 'Mais de perto', acao: 'claro', cen: a.cenario, fn: f2, linhas: [`${v}|{E2}`], params: medida && !duas ? { medida } : {}, alvo: 6.4, ini: 0.5, fim: 2 },
    { papel: 'teste', titulo: 'A vez de quem ensinava', acao: 'testa', cen: a.cenario, fn: duas ? f2 : f1, linhas: g(a.testa), alvo: 8.6 },
    { papel: 'desfecho', titulo: a.nome, acao: 'troca', cen: a.cenario, linhas: g(a.troca), alvo: 9.4, ini: 0.9, fim: 2 },
  ];
  return r.map((b, i) => fazerCena(b, fb, i));
}
/** As tomadas têm tempo fixo: se as falas passam do limite, encurtam as pausas, nunca as falas. */
function apertar(falas: Fala[], limite: number): Fala[] {
  const u = falas[falas.length - 1], falta = u ? u.inicio + u.duracao - limite : 0; if (falta <= 0) return falas;
  const vaos = falas.map((f, k) => f.inicio - (k ? falas[k - 1].inicio + falas[k - 1].duracao : 0)), folgas = vaos.map((v, k) => Math.max(0, v - (k ? 0.3 : 0.4))), total = folgas.reduce((a, b) => a + b, 0), r = total ? Math.min(1, falta / total) : 0; let t = 0;
  return falas.map((f, k) => { t += vaos[k] - folgas[k] * r; const n = { ...f, inicio: t }; t += f.duracao; return n; });
}
function montarC(a: ArcoC, fb: Fabrica): Cena[] {
  const g = GESTOS[a.gesto], params = { gesto: a.gesto }, tom: [Esboco, number, string][] = [
    [{ papel: 'gancho', titulo: `Tomada 1: ${g.nome}`, acao: 'c-acao', cen: a.cenario, linhas: a.t1.map((t) => `D|${t}`), params, alvo: 6, ini: 3.3, fim: 0.2 }, 6, 'grave a tomada 1 ou importe o arquivo'],
    [{ papel: 'demonstração', titulo: 'Tomada 2: o objeto na mão', acao: 'c-produto', cen: a.cenario, linhas: [`D|${a.t2}`, 'D|{F1}'], params: { ...params, funcaoId: fb.c.f1.id }, alvo: 7, ini: 0.6, gaps: 0.7, fim: 0.3 }, 7, 'grave a tomada 2 ou importe o arquivo'],
    [{ papel: 'desfecho', titulo: 'Tomada 3: aproxima e fecha', acao: 'c-fecha', cen: a.cenario, linhas: ['D|{F2}', `D|*${a.fecho}`], params: { ...params, funcaoId: fb.c.f2.id }, alvo: 6, ini: 0.9, gaps: 1, fim: 0.3 }, 6, 'grave a tomada 3 ou importe o arquivo'],
  ];
  return tom.map(([b, dur, motivo], i) => {
    const c0 = fazerCena(b, fb, i), c = { ...c0, falas: apertar(c0.falas, dur - 0.3) }, linhas = c.falas.length, ult = c.falas[linhas - 1], sobra = Math.max(0, dur - 0.35 - (ult.inicio + ult.duracao));
    // a última fala da tomada 3 fica perto do fim, junto do gesto que retoma o começo
    const falas = c.falas.map((f, k) => ({ ...f, inicio: i === 2 && k === linhas - 1 ? f.inicio + sobra : i === 1 && k === linhas - 1 ? f.inicio + Math.min(sobra, 1.1) : f.inicio })), L: Tempos = falas.map((f) => [f.inicio, f.inicio + f.duracao]);
    return { ...c, falas, duracao: dur, marcas: DEFINICOES[c.visual.tipo === 'clipe' ? 'c-acao' : (c.visual as { acao: string }).acao].marcas(L, dur, b.params ?? {}), efeitos: [], visual: { tipo: 'aguardando' as const, acao: b.acao, cenario: b.cen, params: { esq: 'p1', dir: 'p1', ...(b.params ?? {}) }, motivo }, simulacao: false, direcao: { ...c.direcao, luz: `Luz natural de frente ou de lado; se houver janela, fique de frente para ela. No guia: ${c.direcao.luz}.` } };
  });
}

export interface PedidoVersoes { variacao?: number; produto: Produto; formato: FormatoId; quantidade: number; modoVoz: ModoVoz; duracao: number; legendas: boolean; semente: number; midias: Midia[]; evitar?: string[]; vozes?: boolean }
export interface Geracao { versoes: Versao[]; avisos: string[] }

function ordenar<T extends { id: string }>(arcos: T[], semente: number, evitar: string[] = [], primeiro?: string): T[] {
  const n = arcos.length, ini = ((semente - 1) % n + n) % n, giro = [...arcos.slice(ini), ...arcos.slice(0, ini)], novos = [...giro.filter((a) => !evitar.includes(a.id)), ...giro.filter((a) => evitar.includes(a.id))];
  return primeiro ? [...novos.filter((a) => a.id === primeiro), ...novos.filter((a) => a.id !== primeiro)] : novos;
}
const funcoesDe = (p: Produto): Funcao[] => (p.funcoes.length ? p.funcoes : [{ id: 'ver', texto: 'é assim de perto', mecanismo: 'mostrar', demonstracao: p.peca ? { tipo: 'peca', peca: p.peca } : { tipo: 'pendente' } }]);

export function gerarVersoes(o: PedidoVersoes): Geracao {
  const p = o.produto, fs = funcoesDe(p), cat = categoria(p.categoria), ideia = improvisoDaIdeia(p), avisos: string[] = [], n = Math.max(1, Math.min(MAX_VERSOES, Math.round(o.quantidade)));
  if (o.quantidade > MAX_VERSOES) avisos.push(`O modo local tem ${MAX_VERSOES} histórias diferentes por formato. Gere outro formato para ter mais.`);
  for (const i of p.ideias) if (i.id !== ideia.ideiaId || o.formato !== 'A') avisos.push(`A ideia “${i.texto}” ficou guardada na ficha, mas não há modelo local${o.formato === 'A' ? '' : ' neste formato'} que a encene. Use “Copiar instruções da cena” ou escreva as falas no editor.`);
  const arcos: { id: string }[] = o.formato === 'A' ? ordenar(ARCOS_A, o.semente, o.evitar, ideia.imp ? 'bilhete' : undefined) : o.formato === 'B' ? ordenar(ARCOS_B, o.semente, o.evitar) : ordenar(ARCOS_C, o.semente, o.evitar);
  const versoes = arcos.slice(0, n).map((arco, i) => montarVersao(arco.id, o, fs, ideia.imp ?? cat.improvisos[(o.semente + i) % cat.improvisos.length], o.semente * 7 + i));
  return { versoes, avisos };
}

function montarVersao(arcoId: string, o: PedidoVersoes, fs: Funcao[], imp: Improviso, semente: number): Versao {
  const p = o.produto, a = [...(o.formato === 'A' ? ARCOS_A : o.formato === 'B' ? ARCOS_B : ARCOS_C)].find((x) => x.id === arcoId) as ArcoA | ArcoB | ArcoC, modo = o.formato === 'C' ? 'direta' : o.modoVoz;
  const D = 'D' in a ? a.D : { modelo: (a as ArcoC).modelo, papel: 'apresentação', narr: '', direta: '' }, P = 'P' in a ? a.P : undefined, T = 'T' in a ? (a as ArcoA).T : undefined;
  const elenco = [pessoa('p1', D), ...(P ? [pessoa('p2', P)] : []), ...(T ? [pessoa('p3', T)] : [])], c: Contexto = { p, f1: fs[0], f2: fs[1] ?? fs[0], fn: fs[0], imp, D: nomes(D as Pessoa, modo), P: nomes(P, modo), T: nomes(T, modo) }, fb: Fabrica = { c, elenco, semente, midias: o.midias };
  const cenas = o.formato === 'A' ? montarA(a as ArcoA, fb, modo, fs, o.variacao) : o.formato === 'B' ? montarB(a as ArcoB, fb, modo, fs) : montarC(a as ArcoC, fb), x = flexionar(p);
  let v: Versao = {
    id: novoId('v'), produtoId: p.id, nome: o.formato === 'A' && (o.variacao ?? 0) % 2 ? (a as ArcoA).alt.nome : a.nome, variacao: o.variacao ?? 0, formato: o.formato, modoVoz: modo, arco: a.id, semente, elenco, narrador: { ...VOZ_NARRADOR }, cenas, legendas: { ...legendasDo(o.formato), ...(o.formato === 'C' ? {} : { ativas: o.legendas }) }, trilhas: trilhasDo(o.formato), musica: 'musica' in a ? a.musica : 'musica-leve',
    resumo: { quem: a.quem, contexto: a.contexto, acao: fs.slice(0, 3).map((f, i) => (i ? minuscula(x.frase(f.texto)) : x.fraseO(f.texto)).replace(/\.$/, '')).join('; '), desfecho: preencher(o.formato === 'A' && (o.variacao ?? 0) % 2 ? (a as ArcoA).alt.desfecho : a.desfecho, c) }, mostrarAvisoSimulacao: true, duracaoAlvo: o.duracao,
  };
  if (o.formato === 'C') { if (Math.abs(o.duracao - 19) > 0.5) v = ajustarTotal(v, o.duracao); return v; }
  return ajustarTotal(v, o.duracao);
}
/** Leva o total ao tempo pedido sem mexer na velocidade das falas. */
function ajustarTotal(v: Versao, alvo: number): Versao { const c = copiarComDuracao(v, alvo).versao; return { ...c, id: v.id, nome: v.nome, copiaDe: undefined, duracaoAlvo: alvo }; }

// ---------- refazer ----------
const ALTERNATIVAS: Record<string, [string, Params][]> = {
  entra: [['entra', { variante: 1 }], ['entra', { variante: 0 }]], conversa: [['conversa', {}]], radial: [['claro', {}], ['radial', {}]], claro: [['radial', {}], ['claro', {}]], esconde: [['disputa', {}], ['esconde', {}]], disputa: [['esconde', {}], ['disputa', {}]],
};
/** Muda a encenação da cena. Com `manterVoz`, falas, tempos e duração ficam idênticos. */
export function refazerCena(v: Versao, cenaId: string, manterVoz: boolean, p?: Produto): Resultado {
  const i = v.cenas.findIndex((c) => c.id === cenaId), c = v.cenas[i];
  if (!c) return { versao: v, aviso: 'Cena não encontrada.' };
  if (c.travada) return { versao: v, aviso: `A cena ${i + 1} está travada. Destrave para refazer.` };
  if (c.visual.tipo === 'clipe' || c.visual.tipo === 'foto') return { versao: v, aviso: 'Esta cena usa uma mídia sua. Troque a mídia ou grave outra tomada para refazer.' };
  const vis = c.visual, vez = Number(vis.params.refeita ?? 0) + 1, alt = ALTERNATIVAS[vis.acao], so = c.papel === 'desfecho' || c.papel === 'gancho';
  let acao = vis.acao, extra: Params = {};
  if (alt) { [acao, extra] = alt[(vez - 1) % alt.length]; if (so && acao !== vis.acao) acao = vis.acao; }
  const params: Params = { ...vis.params, ...extra, camera: vez % 4 === 0 ? 1 : vez % 4, refeita: vez, ...(acao === 'claro' || acao === 'radial' ? { funcaoId: vis.params.funcaoId ?? p?.funcoes[0]?.id } : {}) };
  let falas = c.falas, aviso: string | undefined, dur = c.duracao;
  if (!manterVoz) {
    const f = p?.funcoes.find((x) => x.id === vis.params.funcaoId);
    if (c.papel === 'teste' && f && p && v.formato === 'A') {
      const atual = falas[0]?.texto, modo = v.modoVoz, ctx: Contexto = { p, f1: p.funcoes[0], f2: p.funcoes[1] ?? p.funcoes[0], fn: f, imp: 'livros' }, ops = TESTES.map((t) => modoDas(t, modo, p.porte === 'chao')).filter((t) => preencher(lerLinha(t[0]).texto, ctx) !== atual);
      const nova = fazerCena({ papel: c.papel, titulo: c.titulo, acao: 'testa', cen: vis.cenario, linhas: ops[vez % ops.length], fn: f, alvo: c.duracao }, { c: ctx, elenco: v.elenco, semente: c.semente + vez, midias: [] }, i);
      return { versao: { ...v, cenas: v.cenas.map((x) => (x.id === cenaId ? { ...nova, id: c.id, visual: { ...nova.visual, params } as Cena['visual'] } : x)) }, cenaId };
    }
    const arco = v.formato === 'A' ? ARCOS_A.find((a) => a.id === v.arco) : undefined;
    if (arco && p && (c.papel === 'gancho' || c.papel === 'desfecho')) {
      const outro = vez % 2 ? 1 : 0, fonte = (v.variacao ?? 0) % 2 === outro ? 0 : outro, T: Partial<ArcoA> = fonte ? arco.alt : arco, gan = T.gancho!, fin = T.final!, fs = funcoesDe(p), ctx: Contexto = { p, f1: fs[0], f2: fs[1] ?? fs[0], fn: fs[0], imp: (vis.params.improviso as Improviso) ?? improvisoDaIdeia(p).imp ?? categoria(p.categoria).improvisos[0], D: nomes(arco.D, v.modoVoz), P: nomes(arco.P, v.modoVoz), T: nomes(arco.T, v.modoVoz) }, fb: Fabrica = { c: ctx, elenco: v.elenco, semente: c.semente + vez, midias: [] }, h = c.papel === 'gancho';
      const nova = fazerCena({ papel: c.papel, titulo: c.titulo, acao: h ? gan.acao : fin.acao, cen: vis.cenario, linhas: modoDas(h ? gan : fin, v.modoVoz, p.porte === 'chao'), params: h ? (gan.acao === 'improviso' ? { improviso: ctx.imp } : { variante: gan.variante ?? 0 }) : { ...(fin.placa ? { placa: fin.placa } : {}), ...(fin.bilhete ? { bilhete: fin.bilhete } : {}), ...(fin.quem ? { quem: fin.quem } : {}) }, alvo: c.duracao, ini: h ? 0.4 : v.modoVoz === 'dialogo' ? 1.35 : 0.6, fim: h ? 0.75 : 1.3 }, fb, i);
      return { versao: { ...v, cenas: v.cenas.map((x) => (x.id === cenaId ? { ...nova, id: c.id, visual: { ...nova.visual, params: { ...(nova.visual as { params: Params }).params, refeita: vez, camera: params.camera } } as Cena['visual'] } : x)) }, cenaId };
    }
    aviso = 'Mudei a imagem. No modo local, esta cena não tem outra fala pronta; escreva a nova fala ao lado.';
  }
  const def = DEFINICOES[acao], L: Tempos = falas.map((x) => [x.inicio, x.inicio + x.duracao]), mudou = acao !== vis.acao && def;
  const marcas = mudou ? def.marcas(L, dur, params) : c.marcas, efeitos = mudou ? def.sons(params, p?.funcoes.find((x) => x.id === params.funcaoId)?.mecanismo ?? 'mostrar').map((s): Efeito => ({ id: novoId('e'), som: s.som, marca: s.marca, em: s.em ?? 0, volume: s.volume ?? 0.7 })) : c.efeitos;
  return { versao: { ...v, cenas: v.cenas.map((x) => (x.id === cenaId ? { ...x, falas, visual: { ...vis, acao, params }, marcas, efeitos, semente: x.semente + 1 } : x)) }, aviso, cenaId };
}

const SEM_GENTE = new Set(['radial', 'claro']);
/** Outra história para a mesma versão. Cenas travadas voltam exatamente como estavam, no mesmo lugar. */
export function regerarVersao(v: Versao, p: Produto, o: { semente: number; midias: Midia[]; evitar?: string[] }): Resultado {
  const presas = v.cenas.filter((c) => c.travada), comGente = presas.some((c) => c.visual.tipo !== 'foto' && c.visual.tipo !== 'clipe' && !SEM_GENTE.has(c.visual.acao));
  const ped: PedidoVersoes = { produto: p, formato: v.formato, quantidade: 1, modoVoz: v.modoVoz, duracao: v.duracaoAlvo || montagem(v).duracao, legendas: v.legendas.ativas, semente: o.semente, midias: o.midias, evitar: [v.arco, ...(o.evitar ?? [])] };
  // com gente na cena travada, as mesmas pessoas ganham outro começo e outro fim
  const mesmo = comGente && v.formato === 'A' && ARCOS_A.some((a) => a.id === v.arco);
  let n = mesmo ? montarVersao(v.arco, { ...ped, variacao: (v.variacao ?? 0) + 1 }, funcoesDe(p), improvisoDaIdeia(p).imp ?? categoria(p.categoria).improvisos[o.semente % 5], o.semente * 7) : gerarVersoes(ped).versoes[0], aviso: string | undefined;
  if (comGente && !mesmo) {
    // elenco novo com outra identidade; a cena travada mantém o dela
    const troca = (id: unknown) => (typeof id === 'string' && /^p\d$/.test(id) ? `n${id.slice(1)}` : id) as string;
    n = { ...n, elenco: [...v.elenco, ...n.elenco.map((e) => ({ ...e, id: troca(e.id) }))], cenas: n.cenas.map((c) => ({ ...c, falas: c.falas.map((f) => ({ ...f, quem: troca(f.quem) })), visual: 'params' in c.visual ? { ...c.visual, params: Object.fromEntries(Object.entries(c.visual.params).map(([k, x]) => [k, ['esq', 'dir', 'quem'].includes(k) ? troca(x) : x])) } : c.visual })) };
    aviso = 'A cena travada continua com as pessoas de antes; as novas cenas têm outro elenco.';
  } else if (mesmo) aviso = 'Mantive as pessoas da cena travada e mudei o começo, os testes e o fim.';
  const cenas = [...n.cenas];
  v.cenas.forEach((c, i) => { if (!c.travada) return; const k = cenas.findIndex((x, j) => j >= 0 && x.papel === c.papel && !x.travada && (c.papel !== 'teste' || j === i)); if (k >= 0) cenas[k] = c; else cenas.splice(Math.min(i, cenas.length), 0, c); });
  return { versao: { ...n, id: v.id, cenas, legendas: v.legendas, trilhas: v.trilhas }, aviso };
}
