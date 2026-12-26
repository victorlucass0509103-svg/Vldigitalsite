// Comandos escritos, sem internet: um conjunto conhecido de pedidos e nada de adivinhação.
import type { Cena, EstiloLegenda, Fala, TrilhaId, Versao } from './tipos.ts';
import { NUM_PALAVRA, ORDINAL, flexao, generoDe, lerNumero, lerOrdinal, maiuscula, normal } from './portugues.ts';
import { temposPalavras } from './fala.ts';
import SONS from './sons.json' with { type: 'json' };

export type AcaoEditor =
  | { tipo: 'trocar-fala'; falaId: string; texto: string; alternativas?: string[] }
  | { tipo: 'silencio'; falaId: string; segundos: number }
  | { tipo: 'refazer-cena'; cenaId: string; manterVoz: boolean }
  | { tipo: 'copiar-versao'; duracao: number | null }
  | { tipo: 'dividir'; cenaId: string; em: number }
  | { tipo: 'remover-cena'; cenaId: string }
  | { tipo: 'aparar'; cenaId: string; lado: 'inicio' | 'fim'; segundos: number }
  | { tipo: 'mover-cena'; cenaId: string; para: number }
  | { tipo: 'duplicar-cena'; cenaId: string }
  | { tipo: 'travar'; cenaId: string | null; sim: boolean }
  | { tipo: 'duracao-cena'; cenaId: string; segundos: number }
  | { tipo: 'volume'; trilha: TrilhaId; volume?: number; mudo?: boolean }
  | { tipo: 'legendas'; mudancas: Partial<EstiloLegenda> }
  | { tipo: 'camera'; cenaId: string; aproximar: number }
  | { tipo: 'musica'; id: string }
  | { tipo: 'desfazer' } | { tipo: 'refazer' } | { tipo: 'exportar' }
  | { tipo: 'baixar'; oque: 'srt' | 'txt' }
  | { tipo: 'guias'; sim: boolean }
  | { tipo: 'tocar'; sim: boolean }
  | { tipo: 'abrir'; painel: 'cena' | 'fala' | 'som' | 'legendas'; cenaId?: string; falaId?: string };

export interface Opcao { rotulo: string; acao: AcaoEditor }
export type Entendimento =
  | { tipo: 'acao'; acao: AcaoEditor; resumo: string }
  | { tipo: 'escolha'; pergunta: string; opcoes: Opcao[] }
  | { tipo: 'nao-entendi'; motivo: string; sugestoes: string[] };
export interface ContextoComando { versao: Versao; cenaAtualId?: string; tempoNaCena?: number }

export const COMANDOS: { grupo: string; exemplos: string[] }[] = [
  { grupo: 'Falas', exemplos: ['Troque a primeira fala por uma pergunta sobre o café.', 'Troque a última fala por “Cadê meu café?”'] },
  { grupo: 'Pausas', exemplos: ['Deixe meio segundo de silêncio antes da piada.', 'Tire a pausa antes da última fala.'] },
  { grupo: 'Cenas', exemplos: ['Mantenha a voz e refaça só a cena 3.', 'Divida a cena 2 ao meio.', 'Corte 1 segundo do fim da cena 3.', 'Mova a cena 3 para o começo.', 'Duplique a cena 2.', 'Apague a cena 4.', 'Trave a cena 1.', 'Deixe a cena 2 com 4 segundos.', 'Aproxime a câmera na cena 2.'] },
  { grupo: 'Vídeo', exemplos: ['Faça uma cópia de 19 segundos e preserve o original.', 'Desfaça', 'Exporte o vídeo'] },
  { grupo: 'Legendas', exemplos: ['Coloque as legendas em cima.', 'Desligue as legendas.', 'Legendas maiores.', 'Destaque das legendas em vermelho.', 'Baixe as legendas.'] },
  { grupo: 'Som', exemplos: ['Abaixe a música.', 'Volume da voz em 80%.', 'Tire a música.', 'Troque a música para Pé ante pé.'] },
];

/** Entende “meio segundo”, “um segundo e meio”, “2,5 s”, “300 ms”, “1 minuto e 5 segundos”. */
export function lerSegundos(texto: string): number | null {
  const n = normal(texto);
  let t = 0, achou = false;
  const ms = n.match(/(\d+)\s*(?:ms|milissegundos?|milesimos?)\b/); if (ms) return +ms[1] / 1000;
  const dec = n.match(new RegExp(`(${NUM_PALAVRA}) decimos?`)); if (dec) return (lerNumero(dec[1]) ?? 0) / 10;
  const min = n.match(new RegExp(`(${NUM_PALAVRA}) ?(?:minutos?|min)\\b( e meio)?`)); if (min) { t += (lerNumero(min[1]) ?? 0) * 60 + (min[2] ? 30 : 0); achou = true; }
  if (/meio segundo/.test(n)) return t + 0.5;
  if (/meio minuto/.test(n)) return 30;
  const s = n.match(new RegExp(`(${NUM_PALAVRA}) ?(?:segundos?|seg|s)\\b( e meio)?`)); if (s) { t += (lerNumero(s[1]) ?? 0) + (s[2] ? 0.5 : 0); achou = true; }
  return achou ? t : null;
}

type Achado<T> = { ok: T } | { erro: string } | null;
const RE_CENA = new RegExp(`(?:(${ORDINAL}) cena|cena (?:numero )?(${NUM_PALAVRA}|atual|aberta|${ORDINAL}))|((?:ess|est|dess|dest|ness|nest)a cena|a cena aqui|\\ba cena\\b(?! (?:\\d|um|dois|tres)))`, 'g');
const JUNTO = /(?:^|\s)(?:a|da|na)?\s*cena$/;

function cenas(n: string, c: ContextoComando): Achado<{ cena: Cena; i: number; em: number }>[] {
  const r: Achado<{ cena: Cena; i: number; em: number }>[] = [], total = c.versao.cenas.length;
  for (const m of n.matchAll(RE_CENA)) {
    let i: number | null;
    if (m[1]) i = lerOrdinal(m[1], total); else if (m[2] && /atual|aberta/.test(m[2])) i = c.versao.cenas.findIndex((x) => x.id === c.cenaAtualId) + 1 || null; else if (m[2]) i = lerNumero(m[2]) ?? lerOrdinal(m[2], total);
    else i = c.versao.cenas.findIndex((x) => x.id === c.cenaAtualId) + 1 || null;
    const cena = i ? c.versao.cenas[i - 1] : undefined;
    r.push(cena ? { ok: { cena, i: i! - 1, em: m.index } } : { erro: i ? `O vídeo tem ${total} cenas; não encontrei a cena ${i}.` : 'Selecione uma cena na linha do tempo ou diga o número dela.' });
  }
  void JUNTO;
  return r;
}
interface FalaRef { fala: Fala; cena: Cena; i: number }
const todas = (v: Versao): FalaRef[] => v.cenas.flatMap((cena, i) => cena.falas.map((fala) => ({ fala, cena, i })));
const rotuloFala = (r: FalaRef, v: Versao) => `Cena ${r.i + 1}, ${r.fala.quem === 'narrador' ? 'narração' : v.elenco.find((e) => e.id === r.fala.quem)?.nome ?? 'fala'}: “${r.fala.texto}”`;

function falas(n: string, c: ContextoComando): { refs: FalaRef[]; erro?: string } | null {
  const v = c.versao, ts = todas(v);
  if (/\bpiada\b/.test(n)) { const p = ts.filter((x) => x.fala.piada); return { refs: p.length ? p : ts.slice(-4) , erro: p.length === 1 ? undefined : 'Qual destas falas é a piada?' }; }
  const daCena = n.match(/(?:falas?|frases?)[^.]*?\b(?:da|na) (.*cena.*)/), cs = daCena ? cenas(daCena[1], c)[0] : null;
  if (cs && 'erro' in cs) return { refs: [], erro: cs.erro };
  const base = cs && 'ok' in cs ? ts.filter((x) => x.i === cs.ok.i) : ts;
  const ord = n.match(new RegExp(`(${ORDINAL}) (?:fala|frase)`)) ?? n.match(new RegExp(`(?:fala|frase) (?:numero )?(${NUM_PALAVRA}|${ORDINAL})\\b`));
  if (ord) { const i = lerOrdinal(ord[1], base.length) ?? lerNumero(ord[1]); const r = i ? base[i - 1] : undefined; return r ? { refs: [r] } : { refs: [], erro: `Encontrei ${base.length} ${base.length === 1 ? 'fala' : 'falas'}; não há a fala ${i}.` }; }
  const quem = v.elenco.find((e) => new RegExp(`\\b(?:fala|frase|falas) d[aeo]s? (?:dona |seu |tia |tio )?${normal(e.nome).replace(/^(dona|seu|tia|tio) /, '')}\\b`).test(n));
  if (quem) return { refs: base.filter((x) => x.fala.quem === quem.id) };
  if (daCena || /\b(?:fala|frase)\b/.test(n)) return { refs: cs ? base : c.cenaAtualId && /\b(?:ess|est)a (?:fala|frase)/.test(n) ? ts.filter((x) => x.cena.id === c.cenaAtualId) : base };
  return null;
}

const PERGUNTAS: ((o: string, x: string, f: ReturnType<typeof flexao>) => string)[] = [
  (o, x) => `Cadê ${o} ${x}?`, (_o, x, f) => `Quem mexeu ${f.no} ${x}?`, (_o, x, f) => `${maiuscula(f.esse)} ${x} é de quem?`, (_o, x, f) => `Alguém viu ${f.meu} ${x}?`, (o, x) => `E ${o} ${x}, ninguém lembrou?`, (_o, x, f) => `Posso pegar ${f.meu} ${x}?`,
];
const FRASES: typeof PERGUNTAS = [
  (_o, x, f) => `Ninguém encosta ${f.no} ${x}.`, (_o, x, f) => `Eu só vim por causa ${f.do} ${x}.`, (o, x) => `Primeiro ${o} ${x}, depois a gente conversa.`, (_o, x, f) => `Deixa ${f.meu} ${x} fora disso.`,
];
/** Sugestões de fala sobre um assunto, sem prometer nada sobre o produto. */
export function falasSobre(tema: string, pergunta: boolean): string[] {
  const m = tema.trim().replace(/[.!?”"]+$/, '').match(/^(?:(o|a|os|as|um|uma|meu|minha|seu|sua)\s+)?(.+)$/i), x = (m?.[2] ?? tema).trim(), art = m?.[1]?.toLowerCase();
  const g = art ? (/^(a|as|uma|minha|sua)$/.test(art) ? 'f' : 'm') : generoDe(x), pl = art === 'os' || art === 'as' || (!art && /[^s]s$/.test(x.split(' ')[0]) && x.length > 4), f = flexao(g, pl);
  return (pergunta ? PERGUNTAS : FRASES).map((t) => t(f.o, x, f));
}

const CORES: Record<string, string> = { amarelo: '#ffd23f', vermelho: '#ff4d4d', verde: '#5ee07a', azul: '#58b8ff', rosa: '#ff7ab8', laranja: '#ff9a3d', branco: '#ffffff', roxo: '#b78bff' };
const TRILHA: [RegExp, TrilhaId, string][] = [[/\bmusicas?\b|\btrilha\b/, 'musica', 'música'], [/\b(?:voz|vozes|falas?|narracao)\b/, 'voz', 'voz'], [/\befeitos?\b/, 'efeitos', 'efeitos'], [/\b(?:som )?ambientes?\b/, 'ambiente', 'som ambiente']];
const seg = (s: number) => `${String(Math.round(s * 100) / 100).replace('.', ',')} s`;

export function interpretar(texto: string, c: ContextoComando): Entendimento {
  const n = normal(texto).replace(/[.!]+$/, ''), v = c.versao;
  const feito = (acao: AcaoEditor, resumo: string): Entendimento => ({ tipo: 'acao', acao, resumo });
  const nao = (motivo: string): Entendimento => ({ tipo: 'nao-entendi', motivo, sugestoes: COMANDOS.flatMap((g) => g.exemplos.slice(0, 1)) });
  const escolha = (pergunta: string, opcoes: Opcao[]): Entendimento => ({ tipo: 'escolha', pergunta, opcoes });
  if (!n) return nao('Escreva o que você quer mudar.');
  const cs = cenas(n, c), primeira = cs[0], tempo = lerSegundos(n);
  const comCena = (f: (x: { cena: Cena; i: number }) => Entendimento): Entendimento => (!primeira ? nao('Diga o número da cena, por exemplo “cena 3”.') : 'erro' in primeira ? nao(primeira.erro) : f(primeira.ok));

  if (/^(?:desfa[zc]|desfazer|volt[ae] atras|voltar atras)/.test(n)) return feito({ tipo: 'desfazer' }, 'Desfiz a última mudança.');
  if (/^refa(?:z|zer|ca)$/.test(n)) return feito({ tipo: 'refazer' }, 'Refiz a mudança.');
  if (/^(?:toqu?e|toca|reproduz|assist|play)/.test(n)) return feito({ tipo: 'tocar', sim: true }, 'Reproduzindo.');
  if (/^(?:paus[ea]|pare|para)$/.test(n)) return feito({ tipo: 'tocar', sim: false }, 'Pausado.');
  if (/\b(?:baix|salv|export)\w*\b.*\b(?:srt|legendas)\b/.test(n) && !/volume|abaix/.test(n)) return feito({ tipo: 'baixar', oque: 'srt' }, 'Baixando as legendas em SRT.');
  if (/\b(?:baix|salv|export)\w*\b.*\b(?:roteiro|txt|falas)\b/.test(n)) return feito({ tipo: 'baixar', oque: 'txt' }, 'Baixando o roteiro em TXT.');
  if (/\b(?:export\w*|renderiz\w*|ger[ae]r? o (?:mp4|video)|baix\w* o (?:mp4|video))\b/.test(n)) return feito({ tipo: 'exportar' }, 'Abrindo a exportação.');
  if (/\b(?:area segura|areas seguras|guias?)\b/.test(n)) { const sim = !/\b(?:escond|tir|deslig|ocult|sem)\w*/.test(n); return feito({ tipo: 'guias', sim }, sim ? 'Guias de área segura visíveis no editor.' : 'Guias de área segura escondidas.'); }

  // cópia do vídeo
  if (/\b(?:copia|duplicat[ae]|versao)\b.*|\b(?:copi|dupliqu|duplic)\w* (?:o|a|este|esse|esta|essa) (?:video|versao)/.test(n) && /\b(?:faca|faz|crie|cria|gere|quero|copi\w+|duplic\w+|dupliqu\w+)\b/.test(n) && !cs.length) return feito({ tipo: 'copiar-versao', duracao: tempo }, tempo ? `Criei uma cópia de ${seg(tempo)} e deixei o original como estava.` : 'Criei uma cópia e deixei o original como estava.');

  // refazer cena
  if (/\b(?:refa[zc]\w*|recri\w*|ger\w+ de novo|outra versao)\b/.test(n) && primeira) return comCena(({ cena, i }) => {
    if (/\b(?:mant|preserv|sem mudar|sem mexer|guard)\w*.*\b(?:voz|falas?|audio|texto)\b/.test(n)) return feito({ tipo: 'refazer-cena', cenaId: cena.id, manterVoz: true }, `Refiz a imagem da cena ${i + 1} e mantive a voz.`);
    if (/\b(?:tudo|inteira|falas? tambem|com outra fala)\b/.test(n)) return feito({ tipo: 'refazer-cena', cenaId: cena.id, manterVoz: false }, `Refiz a cena ${i + 1} inteira.`);
    return escolha(`O que devo refazer na cena ${i + 1}?`, [{ rotulo: 'Só a imagem, mantendo a voz', acao: { tipo: 'refazer-cena', cenaId: cena.id, manterVoz: true } }, { rotulo: 'A imagem e as falas', acao: { tipo: 'refazer-cena', cenaId: cena.id, manterVoz: false } }]);
  });

  // pausas
  if (/\b(?:silencio|pausa|respiro)\b/.test(n)) {
    const tirar = /\b(?:tir|remov|apag|diminu|encurt|cort)\w*/.test(n), depois = /\bdepois d/.test(n), r = falas(n, c);
    let refs = r?.refs ?? [];
    if (!r && primeira && 'ok' in primeira) { const x = primeira.ok; refs = todas(v).filter((f) => f.i === x.i).slice(0, 1); if (!refs.length) return feito({ tipo: 'duracao-cena', cenaId: x.cena.id, segundos: x.cena.duracao + (tempo ?? 0.5) }, `Abri ${seg(tempo ?? 0.5)} de pausa na cena ${x.i + 1}.`); }
    if (r?.erro && !refs.length) return nao(r.erro);
    if (!refs.length) return nao('Diga onde fica a pausa: “antes da piada”, “antes da última fala” ou “antes da fala 2”.');
    const alvo = (x: FalaRef): AcaoEditor => {
      const irmas = x.cena.falas, k = irmas.findIndex((f) => f.id === x.fala.id);
      if (depois) { const prox = irmas[k + 1]; return prox ? { tipo: 'silencio', falaId: prox.id, segundos: tempo ?? 0.5 } : { tipo: 'duracao-cena', cenaId: x.cena.id, segundos: x.cena.duracao + (tempo ?? 0.5) }; }
      const folga = x.fala.inicio - (k > 0 ? irmas[k - 1].inicio + irmas[k - 1].duracao : 0);
      return { tipo: 'silencio', falaId: x.fala.id, segundos: tirar ? -(tempo ?? Math.max(0, folga - 0.04)) : tempo ?? 0.5 };
    };
    if (refs.length > 1 || r?.erro) return escolha(r?.erro ?? 'Antes de qual fala?', refs.slice(0, 6).map((x) => ({ rotulo: rotuloFala(x, v), acao: alvo(x) })));
    return feito(alvo(refs[0]), tirar ? 'Tirei a pausa.' : `Abri ${seg(tempo ?? 0.5)} de silêncio ${depois ? 'depois' : 'antes'} de “${refs[0].fala.texto}”.`);
  }

  // trocar fala
  if (/\b(?:troqu?|mud|substitu|alter|reescrev)\w*\b.*\b(?:fala|frase)\b/.test(n)) {
    const alvo = n.split(/\bpor\b|\bpara\b|:/)[0], r = falas(alvo, c) ?? { refs: [] as FalaRef[] };
    if (!r.refs.length) return nao(r.erro ?? 'Diga qual fala: “primeira fala”, “última fala” ou “fala da cena 2”.');
    const aspas = texto.match(/[“"«](.+?)[”"»]/)?.[1] ?? texto.match(/['‘](.{3,})['’]\s*\.?$/)?.[1], sobre = n.match(/\b(?:por|para) (?:uma?|outr[ao])? ?(pergunta|frase|fala|piada|resposta|coisa|algo)? ?(?:sobre|a respeito d[aeo]) (.+)$/);
    let monta: ((x: FalaRef) => AcaoEditor) | null = null, resumo = 'Troquei a fala.';
    if (aspas) monta = (x) => ({ tipo: 'trocar-fala', falaId: x.fala.id, texto: aspas.trim() });
    else if (sobre) {
      const tema = texto.replace(/\s+/g, ' ').trim().match(/(?:sobre|a respeito d[aeo])\s+(.+?)[.!]*$/i)?.[1] ?? sobre[2], existentes = new Set(todas(v).map((x) => normal(x.fala.texto)));
      const ops = falasSobre(tema, sobre[1] === 'pergunta').filter((s) => !existentes.has(normal(s)));
      monta = (x) => ({ tipo: 'trocar-fala', falaId: x.fala.id, texto: ops[0], alternativas: ops.slice(1) });
      resumo = `Nova fala: “${ops[0]}”`;
    } else {
      const direto = texto.match(/(?:\bpor\b|\bpara\b|:)\s*(.+)$/i)?.[1]?.trim();
      if (r.refs.length === 1) { const x = r.refs[0]; return escolha('Como fica a nova fala?', [...(direto ? [{ rotulo: `Usar “${maiuscula(direto)}”`, acao: { tipo: 'trocar-fala' as const, falaId: x.fala.id, texto: maiuscula(direto) } }] : []), { rotulo: 'Abrir a fala e escrever', acao: { tipo: 'abrir' as const, painel: 'fala' as const, cenaId: x.cena.id, falaId: x.fala.id } }]); }
      return escolha('Qual fala você quer trocar?', r.refs.slice(0, 6).map((x) => ({ rotulo: rotuloFala(x, v), acao: { tipo: 'abrir', painel: 'fala', cenaId: x.cena.id, falaId: x.fala.id } })));
    }
    if (r.refs.length > 1) return escolha('Qual fala você quer trocar?', r.refs.slice(0, 6).map((x) => ({ rotulo: rotuloFala(x, v), acao: monta!(x) })));
    return feito(monta(r.refs[0]), resumo);
  }

  // legendas
  if (/\blegendas?\b|\btexto na tela\b/.test(n)) {
    const L = v.legendas, m = (mudancas: Partial<EstiloLegenda>, resumo: string) => feito({ tipo: 'legendas', mudancas }, resumo);
    if (/\b(?:desligu?|tir|remov|escond|sem|apag)\w*/.test(n)) return m({ ativas: false }, 'Desliguei as legendas.');
    const cor = Object.keys(CORES).find((k) => new RegExp(`\\b${k.slice(0, -1)}[oa]s?\\b`).test(n));
    if (cor) return m({ ativas: true, destaque: CORES[cor], destacarPalavra: true }, `Palavra em destaque: ${cor}.`);
    if (/\b(?:em cima|no topo|alto|superior|acima)\b/.test(n)) return m({ ativas: true, posicao: 'topo', y: 300 }, 'Legendas no topo.');
    if (/\b(?:embaixo|em baixo|abaixo|base|inferior)\b/.test(n)) return m({ ativas: true, posicao: 'base', y: 1408 }, 'Legendas abaixo do centro.');
    if (/\b(?:centro|meio)\b/.test(n)) return m({ ativas: true, posicao: 'centro', y: 1010 }, 'Legendas no centro.');
    if (/\b(?:maior|maiores|aument)\w*/.test(n)) return m({ ativas: true, tamanho: Math.min(120, L.tamanho + 10) }, 'Aumentei as legendas.');
    if (/\b(?:menor|menores|diminu)\w*/.test(n)) return m({ ativas: true, tamanho: Math.max(44, L.tamanho - 10) }, 'Diminuí as legendas.');
    if (/\b(?:ligu?|ativ|mostr|coloqu?|quero|com)\w*/.test(n)) return m({ ativas: true }, 'Liguei as legendas.');
    return escolha('O que você quer mudar nas legendas?', [{ rotulo: 'Colocar no topo', acao: { tipo: 'legendas', mudancas: { posicao: 'topo', y: 300 } } }, { rotulo: 'Colocar abaixo do centro', acao: { tipo: 'legendas', mudancas: { posicao: 'base', y: 1408 } } }, { rotulo: 'Abrir as opções de legenda', acao: { tipo: 'abrir', painel: 'legendas' } }]);
  }

  // som
  const tr = TRILHA.find(([re]) => re.test(n));
  if (tr && !primeira) {
    const [, trilha, nome] = tr, T = v.trilhas[trilha];
    if (trilha === 'musica' && /\b(?:troqu?|mud|outra|coloqu?|us)\w*/.test(n) && !/volume/.test(n)) {
      const ms = SONS.filter((s) => s.tipo === 'musica'), m = ms.find((s) => n.includes(normal(s.nome))) ?? (/outra/.test(n) ? ms[(ms.findIndex((s) => s.id === v.musica) + 1) % ms.length] : undefined);
      return m ? feito({ tipo: 'musica', id: m.id }, `Música: ${m.nome}.`) : escolha('Qual música?', ms.map((s) => ({ rotulo: s.nome, acao: { tipo: 'musica', id: s.id } })));
    }
    const pc = n.match(/(\d+) ?(?:%|por cento)/); if (pc) return feito({ tipo: 'volume', trilha, volume: Math.min(1.5, +pc[1] / 100), mudo: false }, `${maiuscula(nome)} em ${pc[1]}%.`);
    if (/\b(?:tir|remov|silenci|desligu?|mut|sem|apag)\w*/.test(n)) return feito({ tipo: 'volume', trilha, mudo: true }, `Silenciei: ${nome}.`);
    if (/\b(?:abaix|diminu|reduz|baix|menos)\w*/.test(n)) return feito({ tipo: 'volume', trilha, volume: Math.round(T.volume * 60) / 100, mudo: false }, `Abaixei: ${nome}.`);
    if (/\b(?:aument|sub|mais|levant)\w*/.test(n)) return feito({ tipo: 'volume', trilha, volume: Math.min(1.5, Math.round(T.volume * 140) / 100), mudo: false }, `Aumentei: ${nome}.`);
    if (/\b(?:ligu?|ativ|volt|coloqu?)\w*/.test(n)) return feito({ tipo: 'volume', trilha, mudo: false }, `Liguei: ${nome}.`);
    return escolha(`O que fazer com: ${nome}?`, [{ rotulo: 'Abaixar', acao: { tipo: 'volume', trilha, volume: Math.round(T.volume * 60) / 100 } }, { rotulo: 'Silenciar', acao: { tipo: 'volume', trilha, mudo: true } }, { rotulo: 'Abrir os controles de som', acao: { tipo: 'abrir', painel: 'som' } }]);
  }

  if (/^(?:destrav|desbloque)\w*/.test(n)) return /\b(?:tudo|todas)\b/.test(n) ? feito({ tipo: 'travar', cenaId: null, sim: false }, 'Destravei todas as cenas.') : comCena(({ cena, i }) => feito({ tipo: 'travar', cenaId: cena.id, sim: false }, `Destravei a cena ${i + 1}.`));
  if (/^(?:trav|bloque|proteg)\w*/.test(n)) return /\b(?:tudo|todas)\b/.test(n) ? feito({ tipo: 'travar', cenaId: null, sim: true }, 'Travei todas as cenas.') : comCena(({ cena, i }) => feito({ tipo: 'travar', cenaId: cena.id, sim: true }, `Travei a cena ${i + 1}.`));

  if (/\bdivid\w*|\bsepar\w*/.test(n)) return comCena(({ cena, i }) => {
    const meio = /\b(?:meio|metade)\b/.test(n) && !/meio segundo/.test(n), em = meio ? cena.duracao / 2 : tempo ?? (cena.id === c.cenaAtualId ? c.tempoNaCena : undefined);
    if (em === undefined) return escolha(`Onde dividir a cena ${i + 1}?`, [{ rotulo: 'Ao meio', acao: { tipo: 'dividir', cenaId: cena.id, em: cena.duracao / 2 } }, ...cena.falas.slice(1).map((f) => ({ rotulo: `Antes de “${f.texto}”`, acao: { tipo: 'dividir' as const, cenaId: cena.id, em: Math.max(0, f.inicio - 0.05) } }))]);
    return feito({ tipo: 'dividir', cenaId: cena.id, em }, `Dividi a cena ${i + 1} em ${seg(em)}.`);
  });

  const lado = /\b(?:fim|final)\b/.test(n) ? 'fim' : /\b(?:comeco|inicio)\b/.test(n) ? 'inicio' : null;
  if (/\b(?:cort|apar)\w*/.test(n) && primeira) return comCena(({ cena, i }) => {
    if (lado) return feito({ tipo: 'aparar', cenaId: cena.id, lado, segundos: tempo ?? 0.5 }, `Cortei ${seg(tempo ?? 0.5)} do ${lado === 'fim' ? 'fim' : 'começo'} da cena ${i + 1}.`);
    return escolha(`Como você quer cortar a cena ${i + 1}?`, [{ rotulo: 'Remover a cena inteira', acao: { tipo: 'remover-cena', cenaId: cena.id } }, { rotulo: `Aparar ${seg(tempo ?? 0.5)} do fim`, acao: { tipo: 'aparar', cenaId: cena.id, lado: 'fim', segundos: tempo ?? 0.5 } }, { rotulo: `Aparar ${seg(tempo ?? 0.5)} do começo`, acao: { tipo: 'aparar', cenaId: cena.id, lado: 'inicio', segundos: tempo ?? 0.5 } }, { rotulo: 'Dividir ao meio', acao: { tipo: 'dividir', cenaId: cena.id, em: cena.duracao / 2 } }]);
  });
  if (/\b(?:apag|remov|exclu|delet|tir|elimin)\w*/.test(n) && primeira) return comCena(({ cena, i }) => feito({ tipo: 'remover-cena', cenaId: cena.id }, `Removi a cena ${i + 1}.`));
  if (/\b(?:duplic|dupliqu|copi|repet|repit)\w*/.test(n) && primeira) return comCena(({ cena, i }) => feito({ tipo: 'duplicar-cena', cenaId: cena.id }, `Dupliquei a cena ${i + 1}.`));

  if (/\b(?:mov|lev|pass|coloqu?|coloc|troqu?|ponh)\w*/.test(n) && primeira && /\b(?:para|pro|pra|antes|depois|entre|posicao)\b/.test(n)) return comCena(({ cena, i }) => {
    const seg2 = cs[1]; let para: number | null = null;
    if (seg2) { if ('erro' in seg2) return nao(seg2.erro); const j = seg2.ok.i; para = /\bdepois d/.test(n) ? (i < j ? j : j + 1) : i < j ? j - 1 : j; }
    else if (/\b(?:comeco|inicio|primeir[ao] (?:lugar|posicao)|abertura)\b/.test(n)) para = 0; else if (/\b(?:fim|final|encerramento)\b/.test(n)) para = v.cenas.length - 1;
    else { const m = n.match(new RegExp(`posicao (${NUM_PALAVRA})`)); if (m) para = (lerNumero(m[1]) ?? 1) - 1; }
    if (para === null) return escolha(`Para onde vai a cena ${i + 1}?`, [{ rotulo: 'Começo', acao: { tipo: 'mover-cena', cenaId: cena.id, para: 0 } }, { rotulo: 'Fim', acao: { tipo: 'mover-cena', cenaId: cena.id, para: v.cenas.length - 1 } }]);
    return feito({ tipo: 'mover-cena', cenaId: cena.id, para }, `Movi a cena ${i + 1} para a posição ${para + 1}.`);
  });

  if (/\b(?:camera|zoom|enquadr)\w*/.test(n)) { const alvo = primeira ?? cenas('essa cena', c)[0]; if (!alvo || 'erro' in alvo) return nao(alvo?.erro ?? 'Diga o número da cena.'); const { cena, i } = alvo.ok, z = cena.camera?.aproximar ?? 1, longe = /\b(?:afast|abr|distan)\w*/.test(n); return feito({ tipo: 'camera', cenaId: cena.id, aproximar: Math.round((longe ? Math.max(0.8, z / 1.18) : Math.min(2.4, z * 1.18)) * 100) / 100 }, `${longe ? 'Afastei' : 'Aproximei'} a câmera na cena ${i + 1}.`); }

  if (primeira) return comCena(({ cena, i }) => {
    const mais = /\b(?:aument|estiqu?|along|prolong|mais long|mais lent)\w*/.test(n), menos = /\b(?:encurt|diminu|reduz|aceler|mais curt|mais rapid)\w*/.test(n);
    if (tempo !== null && (mais || menos) && !/\bpara\b/.test(n)) return feito({ tipo: 'duracao-cena', cenaId: cena.id, segundos: cena.duracao + (mais ? tempo : -tempo) }, `A cena ${i + 1} ficou com ${seg(cena.duracao + (mais ? tempo : -tempo))}.`);
    if (tempo !== null) return feito({ tipo: 'duracao-cena', cenaId: cena.id, segundos: tempo }, `A cena ${i + 1} ficou com ${seg(tempo)}.`);
    if (mais || menos) return feito({ tipo: 'duracao-cena', cenaId: cena.id, segundos: Math.round(cena.duracao * (mais ? 1.2 : 0.8) * 10) / 10 }, `${mais ? 'Estiquei' : 'Encurtei'} a cena ${i + 1}.`);
    return escolha(`O que fazer com a cena ${i + 1}?`, [{ rotulo: 'Abrir a cena', acao: { tipo: 'abrir', painel: 'cena', cenaId: cena.id } }, { rotulo: 'Refazer a imagem', acao: { tipo: 'refazer-cena', cenaId: cena.id, manterVoz: true } }, { rotulo: 'Duplicar', acao: { tipo: 'duplicar-cena', cenaId: cena.id } }, { rotulo: cena.travada ? 'Destravar' : 'Travar', acao: { tipo: 'travar', cenaId: cena.id, sim: !cena.travada } }]);
  });
  void temposPalavras;
  return nao('Este pedido ainda não está na lista de comandos do modo local.');
}
