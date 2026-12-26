// Lê o pedido escrito e monta a ficha: o que foi informado sobre o objeto de um lado, as ideias de história do outro.
import type { Demonstracao, Funcao, Mecanismo, Midia, Preferencias, Produto } from '../tipos.ts';
import { lerSegundos } from '../comandos.ts';
import { novoId, preferenciasPadrao } from '../padroes.ts';
import { NUM_PALAVRA, generoDe, lerNumero, maiuscula, minuscula, normal, semAcento } from '../portugues.ts';
import { CATEGORIAS, GERAL, pecaInfo } from './categorias.ts';

const MECANISMOS: [Mecanismo, RegExp][] = [
  ['inclinar', /\b(?:inclin|reclin|angul|deit)/], ['subir', /\b(?:altura|sob|sub|desc|ergue|levant|estend|telescop)/], ['girar', /\b(?:gir|rod|360|vir)/], ['ligar', /\b(?:lig|acend|luz|ilumin|led|brilh)/],
  ['guardar', /\b(?:guard|organiz|cabe|cabem|compart|arrum|empilh|separ)/], ['encaixar', /\b(?:encaix|prend|trav|grud|ima|magnet|segur|fix)/], ['apertar', /\b(?:apert|borrif|esguich|press|bomb)/], ['abrir', /\b(?:abr|dobr|fech|desdobr|mont|desmont|tampa)/], ['subir', /\b(?:regul|ajust)/],
];
export const mecanismoDe = (t: string): Mecanismo => MECANISMOS.find(([, re]) => re.test(normal(t)))?.[0] ?? 'mostrar';
/** Funções que só fazem sentido em movimento: foto parada não serve de prova. */
export const PRECISA_MOVER = new Set<Mecanismo>(['abrir', 'inclinar', 'subir', 'girar', 'ligar', 'encaixar', 'guardar', 'apertar']);

export function sugerirDemonstracao(m: Mecanismo, peca: string | undefined, midias: Midia[]): Demonstracao {
  const v = midias.find((x) => x.tipo === 'video'), f = midias.find((x) => x.tipo === 'imagem' && x.origem !== 'recorte');
  if (v) return { tipo: 'clipe', midiaId: v.id };
  // com a foto do produto em mãos, o desenho genérico não o representa: o que se move precisa de gravação
  if (f) return PRECISA_MOVER.has(m) ? { tipo: 'pendente' } : { tipo: 'foto', midiaId: f.id };
  if (peca && (pecaInfo(peca)?.mecanismos.includes(m) || m === 'mostrar')) return { tipo: 'peca', peca };
  return { tipo: 'pendente' };
}

// ---------- verbos ----------
const IRREGULAR: Record<string, string> = { subir: 'sobe', sair: 'sai', cair: 'cai', por: 'põe', medir: 'mede', servir: 'serve', vestir: 'veste', cobrir: 'cobre', dormir: 'dorme', ter: 'tem', ser: 'é', poder: 'pode', fazer: 'faz', trazer: 'traz', reduzir: 'reduz', produzir: 'produz', manter: 'mantém', conter: 'contém', ir: 'vai', vir: 'vem', dar: 'dá', caber: 'cabe', seguir: 'segue', ver: 'vê' };
const conjugar = (inf: string): string => { const k = semAcento(inf.toLowerCase()); return IRREGULAR[k] ?? (/ar$/.test(k) ? inf.slice(0, -1) : /[ei]r$/.test(k) ? `${inf.slice(0, -2)}e` : inf); };
const doGerundio = (g: string): string => { const k = g.toLowerCase(), r = k.slice(0, -4), inf = /ando$/.test(k) ? `${r}ar` : /endo$/.test(k) ? `${r}er` : `${r}ir`; return conjugar(inf); };

/** “como o suporte abre” → “abre”; “a tampa abrindo” → “a tampa abre”. */
export function normalizarFuncao(bruto: string, curto: string): string {
  let t = bruto.replace(/["“”.!?]+/g, '').replace(/\s+/g, ' ').trim();
  t = t.replace(/^(?:como|que|quando|onde|o jeito (?:que|como)|a forma (?:que|como)|a maneira (?:que|como)|ver)\s+/i, '').replace(/^(?:é|e)\s+(?=que\s)/i, '');
  t = t.replace(new RegExp(`^(?:(?:o|a|os|as|esse|essa|este|esta|meu|minha)\\s+)?(?:ele|ela|eles|elas|produto|objeto|peça${curto ? `|${curto.replace(/[.*+?^$()|[\]{}\\]/g, '')}s?` : ''})\\s+`, 'i'), '');
  t = t.replace(/\b([a-zà-ú]+(?:ando|endo|indo))\b/i, (g) => doGerundio(g));
  t = t.replace(/^([a-zà-ú]{2,}(?:ar|er|ir))\b/i, (v) => conjugar(v)).replace(/\be ([a-zà-ú]{3,}(?:ar|er|ir))\b(?! (?:o|a)s?\b.*\b(?:ar|er|ir)\b)/i, (_m, v) => (/^(?:lugar|celular|bar|mar|ar|par|lar|colher|mulher)$/i.test(v) ? `e ${v}` : `e ${conjugar(v)}`));
  t = t.replace(/\b(?:dá|da) pra\b/i, 'dá para');
  return minuscula(t);
}

// ---------- produto ----------
const ADJETIVO = /^(?:dobr[áa]ve[li]s?|ajust[áa]ve[li]s?|port[áa]t(?:il|eis)|t[ée]rmic[oa]s?|inclin[áa]ve[li]s?|magn[ée]tic[oa]s?|girat[óo]ri[oa]s?|el[ée]tric[oa]s?|recarreg[áa]ve[li]s?|articulad[oa]s?|compact[oa]s?|flex[íi]ve[li]s?|retr[áa]t(?:il|eis)|multiuso|digita[li]s?|manua[li]s?|automátic[oa]s?|automatic[oa]s?|infanti[ls]?|antiderrapantes?|imperme[áa]ve[li]s?|reutiliz[áa]ve[li]s?|sem fio)$/i;
const DO_ADJETIVO: [RegExp, string][] = [[/^dobr/, 'dobra'], [/^inclin/, 'inclina'], [/^girat/, 'gira'], [/^recarreg/, 'recarrega'], [/^ajust/, 'tem ajuste'], [/^retrat/, 'recolhe'], [/^articul/, 'é articulado'], [/^magnet/, 'prende com ímã']];
const PARADA = /\s+(?:e (?:quero|preciso|queria|gostaria|uma?|a|o)\b|que\b|quero\b|mant[ée]m\b|tem\b|[ée]\b|serve\b|com\b|vem\b|custa\b|pesa\b|mede\b|para (?:o|a) (?:meu|minha)\b|feit[oa]\b|abre\b|dobra\b|fica\b).*/i;
const INICIO = /(?:^|\b)(?:tenho|vendo|estou vendendo|quero (?:divulgar|mostrar|anunciar|vender)|preciso (?:divulgar|mostrar|anunciar|vender)|(?:o )?meu produto é|o produto é|produto:|é|trata-se de|sobre|para divulgar|para (?:o|a)|do|da)\s+(uma?s?|uns|os?|as?|meus?|minhas?|seus?|suas?|esses?|essas?|estes?|estas?)?\s*([a-zà-ú][^.!?\n;]*)/i;
const GENERICO = /^(?:kit|conjunto|jogo|par|cartela|combo|pacote)$/i;

interface Bruto { nome: string; genero?: 'm' | 'f'; plural: boolean; resto: string[] }
function sintagma(txt: string, art?: string): Bruto {
  let nome = txt.replace(/\s+/g, ' ').trim(); const resto: string[] = [];
  const p = nome.match(PARADA); if (p) { resto.push(p[0].trim()); nome = nome.slice(0, p.index).trim(); }
  const v = nome.indexOf(','); if (v > 0) { resto.push(nome.slice(v + 1)); nome = nome.slice(0, v); }
  const med = nome.match(/\s+de (\d+(?:[.,]\d+)?\s?(?:ml|l|litros?|cm|m|metros?|kg|g|gramas?|w|polegadas?|pe[çc]as|unidades|lugares|andares))\b/i); if (med) { resto.unshift(`tem ${med[1]}`); nome = nome.replace(med[0], ''); }
  const a = (art ?? '').toLowerCase();
  return { nome: minuscula(nome.replace(/[,.;:]+$/, '').trim()), genero: a ? (/^(?:uma|umas|a|as|minha|minhas|sua|suas|essa|essas|esta|estas)$/.test(a) ? 'f' : 'm') : undefined, plural: /s$/.test(a), resto };
}

export function criarProduto(b: Partial<Bruto> & { nome: string }, pedido: string, midias: Midia[] = []): Produto {
  const ws = b.nome.split(' '), cab = ws[0] ?? '', n = normal(b.nome);
  const curto = GENERICO.test(cab) && ws[1] === 'de' ? ws.slice(0, 3).join(' ') : cab;
  const cat = CATEGORIAS.find((c) => c.quando.test(n)) ?? GERAL, plural = b.plural ?? false;
  const p: Produto = { id: novoId('pr'), nome: b.nome, curto, genero: b.genero ?? generoDe(curto || 'produto'), plural, porte: cat.porte, categoria: cat.id, pedido, fatos: [], funcoes: [], ideias: [], tom: '', midias: midias.map((m) => m.id), peca: cat.peca };
  const fato = (t: string) => { const x = maiuscula(t.replace(/\s+/g, ' ').replace(/[.,;]+$/, '').trim()); if (x && !p.fatos.some((f) => normal(f.texto) === normal(x))) p.fatos.push({ id: novoId('ft'), texto: x }); };
  const e = plural ? 'São' : 'É';
  ws.forEach((w, i) => { if (i && ADJETIVO.test(w)) fato(`${e} ${w}`); });
  const para = b.nome.match(/\bpara (.+)$/i); if (para) fato(`${e} para ${para[1]}`);
  return p;
}
const novaFuncao = (texto: string, p: Produto, midias: Midia[]): Funcao => { const mecanismo = mecanismoDe(texto); return { id: novoId('fn'), texto, mecanismo, demonstracao: sugerirDemonstracao(mecanismo, p.peca, midias) }; };
export function adicionarFuncao(p: Produto, texto: string, midias: Midia[] = []): Produto {
  const t = normalizarFuncao(texto, p.curto);
  return !t || p.funcoes.some((f) => normal(f.texto) === normal(t)) ? p : { ...p, funcoes: [...p.funcoes, novaFuncao(t, p, midias)] };
}

/** “com ajuste de altura e encosto que reclina” → funções. */
function caracteristicas(txt: string, p: Produto, midias: Midia[]): Produto {
  let r = p; const t = txt.replace(/^\s*com\s+/i, '');
  for (const parte of t.split(/\s*,\s*|\s+e\s+(?!meia?\b)/)) {
    const x = parte.trim(); if (!x) continue;
    const que = x.match(/^(?:(?:um|uma|o|a)\s+)?([a-zà-ú]+(?:\s(?!que)[a-zà-ú]+)?)\s+que\s+(.+)$/i);
    const f = que ? `${generoDe(que[1]) === 'f' ? 'a' : 'o'} ${que[1]} ${que[2]}` : `tem ${x}`;
    if (mecanismoDe(x) !== 'mostrar') r = { ...r, funcoes: [...r.funcoes, novaFuncao(minuscula(f), r, midias)] };
    else r = { ...r, fatos: [...r.fatos, { id: novoId('ft'), texto: maiuscula(f) }] };
  }
  return r;
}

export interface Ficha { produtos: Produto[]; preferencias: Preferencias }
export function interpretarPedido(texto: string, midias: Midia[] = []): Ficha {
  const pref = preferenciasPadrao(), pedido = texto.trim(), n = normal(pedido);
  // ---------- preferências ----------
  const qt = n.match(new RegExp(`(${NUM_PALAVRA}) (?:historias?|versoes|versao|videos?|roteiros?|ideias?|opcoes)`)) ?? n.match(new RegExp(`(?:historias?|versoes|videos?)[^.]{0,12}?(${NUM_PALAVRA}) de cada`));
  const q = qt && lerNumero(qt[1]); if (q) pref.quantidade = Math.min(10, Math.max(1, Math.round(q)));
  if (/\b(?:falando|fala|conversa|olhando|falar)\w* (?:direto |diretamente )?(?:com|para|pra) a (?:camera|lente)|\bfala direta\b|\bna camera\b/.test(n)) { pref.formato = 'C'; pref.modoVoz = 'direta'; pref.duracao = 19; pref.legendas = false; }
  else if (/\bnarrador|narrad[oa]|terceira pessoa\b/.test(n)) { pref.formato = /\b(?:avo|academia|ensin|aprend)/.test(n) ? 'B' : pref.formato; pref.modoVoz = 'narrador'; }
  const seg = lerSegundos(n.replace(/(?:mant|gelad|quent|dur|carreg|bateria)[^.]*/g, '')); if (seg && seg >= 6 && seg <= 180) pref.duracao = seg;
  const TOM: [RegExp, string][] = [[/humor de familia/, 'humor de família'], [/\b(?:engracad|comedia|humor|divertid|piada)/, 'humor'], [/\b(?:emocion|carinhos|afetiv)/, 'carinhoso'], [/\b(?:explicativ|didatic|passo a passo|tutorial)/, 'explicativo'], [/\b(?:calm|tranquil|suave)/, 'tranquilo']];
  const tom = TOM.find(([re]) => re.test(n))?.[1] ?? 'humor de família';

  // ---------- produto ----------
  const frases = pedido.split(/(?<=[.!?])\s+|\n+|;\s*/).map((s) => s.trim()).filter(Boolean);
  const brutos: Bruto[] = []; let fraseProduto = -1;
  for (let i = 0; i < frases.length && !brutos.length; i++) {
    const s = frases[i].replace(/[.!?]+$/, '');
    let m = s.match(INICIO);
    if (m && /\b(?:hist[óo]rias?|v[íi]deos?|vers[õo]es|roteiros?)\b/i.test(m[2].split(' ').slice(0, 3).join(' '))) { const sb = s.match(/\b(?:sobre|para|do|da|de)\s+(meu|minha|um|uma|o|a)\s+(.+)$/i); m = sb ? ([sb[0], sb[1], sb[2]] as unknown as RegExpMatchArray) : null; }
    if (!m) { const direto = s.match(/^(uma?|o|a|meu|minha)?\s*([a-zà-ú-]+(?:\s[^.]*)?)$/i); if (direto && i === 0 && !/^(?:quero|preciso|fa[çc]a|crie|mostre|gere|em|se|quando)\b/i.test(s)) m = direto; }
    if (!m) continue;
    fraseProduto = i;
    const art = m[1], txt = m[2], segundo = txt.match(/^(.*?)\s+e\s+(uma?|o|a|meu|minha)\s+([a-zà-ú].*)$/i);
    if (segundo && !/\b(?:quero|que|com)\b/i.test(segundo[1])) { brutos.push(sintagma(segundo[1], art), sintagma(segundo[3], segundo[2])); }
    else brutos.push(sintagma(txt, art));
  }
  if (!brutos.length) { const p = criarProduto({ nome: '' }, pedido, midias); p.tom = tom; p.peca = undefined; return { produtos: [p], preferencias: pref }; }

  let produtos = brutos.map((b) => {
    let p = criarProduto(b, pedido, brutos.length > 1 ? [] : midias); p.tom = tom;
    for (const x of b.resto) { if (/^com\b/i.test(x)) { p = caracteristicas(x, p, midias); continue; } const t = x.replace(/^(?:que|e)\s+/i, '').trim(); if (t && !/^(?:quero|preciso|gostaria|queria)\b/i.test(t) && !/^(?:para)\b/i.test(t)) p.fatos.push({ id: novoId('ft'), texto: maiuscula(t) }); }
    return p;
  });

  // ---------- demais frases ----------
  frases.forEach((orig, i) => {
    let s = orig.replace(/[.!?]+$/, '').trim(); const k = normal(s);
    if (i === fraseProduto) { const mt = s.match(/\b(?:mostr\w+|demonstr\w+)\s+(.+)$/i); if (!mt || mt.index === 0) return; s = mt[0]; }
    const alvo = produtos.findIndex((p) => p.curto && new RegExp(`\\b${normal(p.curto)}\\b`).test(k)), z = alvo >= 0 ? alvo : 0;
    if (/^(?:mostr|demonstr|quero mostrar|preciso mostrar|quero que mostre|de para ver)/.test(normal(s))) {
      const corpo = s.replace(/^.*?(?:mostr\w*|demonstr\w*|ver)\s+/i, '');
      for (const parte of corpo.split(/\s*,\s*(?:e\s+)?|\s+e\s+(?=(?:como|que|o|a|os|as|quando)\s)/i)) produtos[z] = adicionarFuncao(produtos[z], parte, midias);
      return;
    }
    if (/^(?:em um[ao]? d(?:el[ae]s|as)|numa? d(?:el[ae]s|as)|em outra|na (?:primeira|segunda|outra)|uma (?:historia|cena|ideia)|imagin|pode ser|poderia|queria que|a ideia|tipo)|\balguem\b/.test(k)) {
      const t = s.replace(/^(?:em uma? del[ae]s|numa? del[ae]s|em uma? das (?:histórias|versões|cenas)|em outra|na (?:primeira|segunda|outra)|uma (?:história|cena|ideia) (?:em que|onde|é|seria)|imagin\w+(?: que)?|pode ser(?: que)?|a ideia é(?: que)?)\s*,?\s*/i, '');
      produtos[z].ideias.push({ id: novoId('id'), texto: maiuscula(t.trim()) }); return;
    }
    if (/\b(?:historias?|versoes|versao|videos?|roteiros?|legendas?|voz(?:es)?|humor|segundos?|minutos?|formato|camera)\b/.test(k) && !/^(?:el[ae]|tem|vem|pesa|mede|mantem|custa)/.test(k)) return;
    if (/^(?:el[ae]s? |tem |vem |[ée] |sao |pesa |mede |mantem |custa |possui |acompanha |serve |cabe |feit)/.test(`${k} `)) { const t = normalizarFuncao(s, produtos[z].curto); if (mecanismoDe(t) !== 'mostrar' && !/\d/.test(t)) produtos[z] = adicionarFuncao(produtos[z], t, midias); else produtos[z].fatos.push({ id: novoId('ft'), texto: maiuscula(t) }); return; }
    produtos[z].ideias.push({ id: novoId('id'), texto: maiuscula(s) });
  });

  produtos = produtos.map((p) => {
    if (p.funcoes.length || !p.nome) return p;
    const adj = p.fatos.map((f) => normal(f.texto).replace(/^(?:e|sao) /, '')).map((a) => DO_ADJETIVO.find(([re]) => re.test(a))?.[1]).filter(Boolean) as string[];
    return { ...p, funcoes: (adj.length ? adj : ['é assim de perto']).map((t) => novaFuncao(p.genero === 'f' ? t.replace(/articulado$/, 'articulada') : t, p, midias)) };
  });
  // vários clipes: um para cada função, na ordem em que foram enviados
  const clipes = midias.filter((m) => m.tipo === 'video'); if (clipes.length > 1 && produtos.length === 1) produtos = produtos.map((p) => ({ ...p, funcoes: p.funcoes.map((f, i) => (f.demonstracao.tipo === 'clipe' ? { ...f, demonstracao: { ...f.demonstracao, midiaId: clipes[Math.min(i, clipes.length - 1)].id } } : f)) }));
  return { produtos, preferencias: pref };
}
/** Liga arquivos novos ao produto: foto demonstra o que está parado; vídeo ocupa a primeira função que ainda espera clipe. */
export function juntarMidias(p: Produto, ms: Midia[]): Produto {
  const foto = ms.find((m) => m.tipo === 'imagem' && m.origem !== 'recorte'), vs = ms.filter((m) => m.tipo === 'video'); let n = 0;
  return { ...p, midias: [...p.midias, ...ms.map((m) => m.id).filter((id) => !p.midias.includes(id))], funcoes: p.funcoes.map((f): Funcao => { const d = f.demonstracao, move = PRECISA_MOVER.has(f.mecanismo); if ((d.tipo === 'pendente' || (d.tipo === 'foto' && move)) && vs[n]) return { ...f, demonstracao: { tipo: 'clipe', midiaId: vs[n++].id } }; if (foto && !move && (d.tipo === 'peca' || d.tipo === 'pendente')) return { ...f, demonstracao: { tipo: 'foto', midiaId: foto.id } }; return f; }) };
}
