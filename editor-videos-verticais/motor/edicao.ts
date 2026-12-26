// Operações de edição. Todas recebem a versão e devolvem outra: o original nunca muda, e desfazer é voltar ao objeto anterior.
import type { Cena, EstiloLegenda, Fala, Integrante, Midia, OrigemVoz, TrilhaId, Versao, Visual, BlocoLegenda } from './tipos.ts';
import { limitar, mistura } from './desenho/base.ts';
import { duracaoEstimada, temposPalavras } from './fala.ts';
import { novoId } from './padroes.ts';
import { montagem, noQuadro, tempoDoEfeito } from './tempo.ts';

export interface Resultado { versao: Versao; aviso?: string; cenaId?: string; falaId?: string }
const nada = (v: Versao, aviso: string): Resultado => ({ versao: v, aviso });
export const BORDA_MINIMA = 0.2;
const DURACAO_MINIMA = 0.5;
const virg = (n: number) => n.toFixed(1).replace('.', ',');

const indiceDe = (v: Versao, id: string) => v.cenas.findIndex((c) => c.id === id);
export const acharFala = (v: Versao, falaId: string): { cena: Cena; fala: Fala; i: number; j: number } | undefined => {
  for (let i = 0; i < v.cenas.length; i++) { const j = v.cenas[i].falas.findIndex((f) => f.id === falaId); if (j >= 0) return { cena: v.cenas[i], fala: v.cenas[i].falas[j], i, j }; }
  return undefined;
};
const trocar = (v: Versao, i: number, c: Cena | Cena[]): Versao => ({ ...v, cenas: v.cenas.flatMap((x, k) => (k === i ? c : [x])) });
const travada = (i: number) => `A cena ${i + 1} está travada. Destrave para mudar.`;
const fimDasFalas = (c: Cena) => Math.max(0, ...c.falas.map((f) => f.inicio + f.duracao));

/** Aplica um mapa de tempo à cena: falas mantêm a duração, marcas e sons acompanham. */
function deformar(c: Cena, mapa: (t: number) => number, duracao: number, duracoes?: Record<string, number>): Cena {
  const de = c.trecho?.de ?? 0;
  return {
    ...c, duracao: noQuadro(duracao),
    marcas: Object.fromEntries(Object.entries(c.marcas).map(([k, t]) => [k, t - de < 0 || t - de > c.duracao + 1e-6 ? t + (t - de > c.duracao ? duracao - c.duracao : 0) : mapa(t - de) + de])),
    falas: c.falas.map((f) => ({ ...f, inicio: Math.max(0, mapa(f.inicio)), duracao: duracoes?.[f.id] ?? f.duracao, blocos: duracoes?.[f.id] !== undefined && duracoes[f.id] !== f.duracao ? undefined : f.blocos })),
    efeitos: c.efeitos.map((e) => (e.marca !== undefined ? e : { ...e, em: Math.max(0, mapa(e.em)) })),
    trecho: c.trecho ? { de, total: c.trecho.total + (duracao - c.duracao) } : undefined,
  };
}

// ---------- estrutura ----------
export function dividirCena(v: Versao, id: string, em: number): Resultado {
  const i = indiceDe(v, id), c = v.cenas[i];
  if (!c) return nada(v, 'Cena não encontrada.');
  if (c.travada) return nada(v, travada(i));
  const t = noQuadro(em);
  if (t < BORDA_MINIMA || t > c.duracao - BORDA_MINIMA) return nada(v, 'Escolha um ponto mais longe das bordas da cena para dividir.');
  const base = c.trecho ?? { de: 0, total: c.duracao }, a: Fala[] = [], b: Fala[] = [];
  for (const f of c.falas) {
    if (f.inicio + f.duracao <= t + 1e-6) { a.push(f); continue; }
    if (f.inicio >= t - 1e-6) { b.push({ ...f, inicio: f.inicio - t }); continue; }
    // a frase atravessa o corte: texto e áudio seguem na outra cena, encostados
    const rel = t - f.inicio, ps = temposPalavras(f.texto, f.duracao), n = limitar(ps.filter((x) => (x.de + x.ate) / 2 < rel).length, ps.length > 1 ? 1 : 0, Math.max(0, ps.length - 1)), ws = ps.map((x) => x.palavra);
    a.push({ ...f, duracao: rel, texto: ws.slice(0, n || ws.length).join(' '), continua: true, blocos: undefined, piada: false });
    b.push({ ...f, id: novoId('f'), inicio: 0, duracao: f.duracao - rel, corteDe: (f.corteDe ?? 0) + rel, texto: n ? ws.slice(n).join(' ') : '', blocos: undefined });
  }
  const antes = (e: Cena['efeitos'][number]) => tempoDoEfeito(c, e) < t - 1e-6, vis = c.visual;
  let va = vis, vb = vis;
  if (vis.tipo === 'clipe') vb = { ...vis, de: vis.de + t };
  if (vis.tipo === 'foto') { const k = t / c.duracao, m = { x: mistura(vis.de.x, vis.ate.x, k), y: mistura(vis.de.y, vis.ate.y, k), zoom: mistura(vis.de.zoom, vis.ate.zoom, k) }; va = { ...vis, ate: m }; vb = { ...vis, de: m }; }
  const A: Cena = { ...c, duracao: t, visual: va, falas: a, efeitos: c.efeitos.filter(antes), trecho: { ...base }, respiro: 0 };
  const B: Cena = { ...c, id: novoId('c'), titulo: `${c.titulo} (2)`, duracao: noQuadro(c.duracao - t), visual: vb, falas: b, efeitos: c.efeitos.filter((e) => !antes(e)).map((e) => ({ ...e, id: novoId('e'), em: e.marca === undefined ? e.em - t : e.em })), trecho: { de: base.de + t, total: base.total } };
  return { versao: trocar(v, i, [A, B]), cenaId: B.id };
}

export function apararCena(v: Versao, id: string, lado: 'inicio' | 'fim', seg: number): Resultado {
  const i = indiceDe(v, id), c = v.cenas[i];
  if (!c) return nada(v, 'Cena não encontrada.');
  if (c.travada) return nada(v, travada(i));
  const base = c.trecho ?? { de: 0, total: c.duracao };
  let s = noQuadro(Math.max(0, seg)), aviso: string | undefined;
  if (lado === 'fim') {
    const max = Math.max(0, c.duracao - Math.max(fimDasFalas(c), DURACAO_MINIMA));
    if (s > max + 1e-6) { s = Math.floor(max * 30) / 30; aviso = 'Parei antes do fim da fala para não cortar a última sílaba.'; }
    if (s <= 0) return nada(v, aviso ?? 'Não há o que cortar no fim desta cena.');
    const d = noQuadro(c.duracao - s);
    return { versao: trocar(v, i, { ...c, duracao: d, trecho: c.visual.tipo === 'clipe' ? c.trecho : base, efeitos: c.efeitos.filter((e) => tempoDoEfeito(c, e) < d) }), aviso, cenaId: id };
  }
  const max = Math.min(c.duracao - DURACAO_MINIMA, ...c.falas.map((f) => f.inicio));
  if (s > max + 1e-6) { s = Math.floor(max * 30) / 30; aviso = 'Parei no começo da fala para não cortar a primeira palavra.'; }
  if (s <= 0) return nada(v, aviso ?? 'Não há o que cortar no começo desta cena.');
  return {
    versao: trocar(v, i, { ...c, duracao: noQuadro(c.duracao - s), visual: c.visual.tipo === 'clipe' ? { ...c.visual, de: c.visual.de + s } : c.visual, trecho: { de: base.de + s, total: base.total }, falas: c.falas.map((f) => ({ ...f, inicio: f.inicio - s })), efeitos: c.efeitos.filter((e) => tempoDoEfeito(c, e) >= s).map((e) => (e.marca === undefined ? { ...e, em: e.em - s } : e)) }),
    aviso, cenaId: id,
  };
}

export function removerCena(v: Versao, id: string): Resultado {
  const i = indiceDe(v, id);
  if (i < 0) return nada(v, 'Cena não encontrada.');
  if (v.cenas[i].travada) return nada(v, travada(i));
  if (v.cenas.length === 1) return nada(v, 'O vídeo precisa de pelo menos uma cena.');
  return { versao: { ...v, cenas: v.cenas.filter((_, k) => k !== i) }, cenaId: v.cenas[i + 1]?.id ?? v.cenas[i - 1]?.id };
}
export function moverCena(v: Versao, id: string, para: number): Resultado {
  const i = indiceDe(v, id), alvo = limitar(Math.round(para), 0, v.cenas.length - 1);
  if (i < 0) return nada(v, 'Cena não encontrada.');
  if (alvo === i) return { versao: v, cenaId: id };
  const cenas = v.cenas.filter((_, k) => k !== i); cenas.splice(alvo, 0, v.cenas[i]);
  return { versao: { ...v, cenas }, cenaId: id };
}
export const cenaComNovosIds = (c: Cena): Cena => ({ ...c, id: novoId('c'), falas: c.falas.map((f) => ({ ...f, id: novoId('f') })), efeitos: c.efeitos.map((e) => ({ ...e, id: novoId('e') })) });
export function duplicarCena(v: Versao, id: string): Resultado {
  const i = indiceDe(v, id), c = v.cenas[i];
  if (!c) return nada(v, 'Cena não encontrada.');
  const d = { ...cenaComNovosIds(c), titulo: `${c.titulo} (cópia)`, travada: false };
  return { versao: trocar(v, i, [c, d]), cenaId: d.id };
}
export function travarCena(v: Versao, id: string, sim: boolean): Resultado {
  const i = indiceDe(v, id);
  return i < 0 ? nada(v, 'Cena não encontrada.') : { versao: trocar(v, i, { ...v.cenas[i], travada: sim }), cenaId: id };
}
export function mudarCena(v: Versao, id: string, m: Partial<Cena> | ((c: Cena) => Cena)): Resultado {
  const i = indiceDe(v, id), c = v.cenas[i];
  if (!c) return nada(v, 'Cena não encontrada.');
  if (c.travada) return nada(v, travada(i));
  return { versao: trocar(v, i, typeof m === 'function' ? m(c) : { ...c, ...m }), cenaId: id };
}

// ---------- imagem ----------
export function trocarVisual(v: Versao, id: string, visual: Visual, trecho?: Cena['trecho']): Resultado {
  return mudarCena(v, id, (c) => ({ ...c, visual, trecho, simulacao: visual.tipo === 'animacao' ? c.simulacao : false }));
}

/** Distribui as falas pelos trechos em que há voz no clipe. */
export function alinharFalas(falas: Fala[], trechos: [number, number][], duracao: number): Fala[] {
  if (!falas.length) return falas;
  const ts = trechos.length ? trechos : [[0.15, Math.max(0.6, duracao - 0.2)] as [number, number]], tot = ts.reduce((a, [x, y]) => a + y - x, 0), pesos = falas.map((f) => duracaoEstimada(f.texto) || 0.2), sp = pesos.reduce((a, b) => a + b, 0);
  const noTempo = (q: number) => { let r = q * tot; for (const [x, y] of ts) { if (r <= y - x + 1e-9) return x + r; r -= y - x; } return ts[ts.length - 1][1]; };
  let s = 0;
  return falas.map((f) => { const a = noTempo(s / sp); s += pesos[falas.indexOf(f)]; const b = noTempo(s / sp); return { ...f, inicio: a, duracao: Math.max(0.3, b - a), blocos: undefined }; });
}

/** Coloca um clipe na cena e mantém o resto da montagem. */
export function usarClipe(v: Versao, id: string, m: Midia, op: { trechosFala?: [number, number][]; manterDuracao?: boolean } = {}): Resultado {
  const i = indiceDe(v, id), c = v.cenas[i];
  if (!c) return nada(v, 'Cena não encontrada.');
  if (c.travada) return nada(v, travada(i));
  const total = m.duracao ?? c.duracao, esperando = c.visual.tipo === 'aguardando', temVoz = c.falas.some((f) => f.midiaId);
  const usaVozDoClipe = !!m.temAudio && !temVoz;
  const visual: Visual = { tipo: 'clipe', midiaId: m.id, de: 0, quadro: { x: 0, y: 0, zoom: 1 }, volume: temVoz ? 0 : 1 };
  let duracao = esperando && !op.manterDuracao && !temVoz ? total : Math.min(c.duracao, total), aviso: string | undefined;
  if (temVoz && fimDasFalas(c) > total + 1e-6) aviso = `A fala dura ${virg(fimDasFalas(c))} s e o clipe tem ${virg(total)} s: o último quadro fica parado até a fala acabar.`, duracao = fimDasFalas(c);
  else if (!esperando && total < c.duracao - 0.05) aviso = `O clipe tem ${virg(total)} s, então a cena passou de ${virg(c.duracao)} s para ${virg(total)} s.`;
  duracao = noQuadro(duracao);
  const falas = usaVozDoClipe ? alinharFalas(c.falas, op.trechosFala ?? (m.falaDe !== undefined && m.falaAte !== undefined ? [[m.falaDe, Math.min(m.falaAte, duracao)]] : []), duracao).map((f) => ({ ...f, origem: 'clipe' as OrigemVoz })) : c.falas;
  return { versao: trocar(v, i, { ...c, visual, duracao, falas, trecho: undefined, efeitos: esperando ? [] : c.efeitos.filter((e) => tempoDoEfeito(c, e) < duracao), simulacao: false }), aviso, cenaId: id };
}

/** Um vídeo contínuo cobre as tomadas em sequência: cada cena usa o seu pedaço. */
export function distribuirContinuo(v: Versao, m: Midia, cenaIds: string[]): Resultado {
  const alvo = v.cenas.filter((c) => cenaIds.includes(c.id) && !c.travada), total = m.duracao ?? 0, previsto = alvo.reduce((a, c) => a + c.duracao, 0);
  if (!alvo.length || total < alvo.length * DURACAO_MINIMA) return nada(v, 'Este vídeo é curto demais para dividir entre as tomadas.');
  const k = Math.abs(total - previsto) < 1.2 && total >= previsto - 1 / 30 ? 1 : total / previsto; let de = 0, r = v;
  alvo.forEach((c, i) => {
    const ate = i === alvo.length - 1 && k !== 1 ? total : noQuadro(de + c.duracao * k), d = noQuadro(Math.min(ate, total) - de), ts = (m.trechosFala ?? []).map(([a, b]): [number, number] => [Math.max(a, de) - de, Math.min(b, de + d) - de]).filter(([a, b]) => b - a > 0.08), n = r.cenas.findIndex((x) => x.id === c.id), voz = c.falas.some((f) => f.midiaId);
    r = trocar(r, n, { ...c, visual: { tipo: 'clipe', midiaId: m.id, de, quadro: { x: 0, y: 0, zoom: 1 }, volume: voz ? 0 : 1 }, duracao: d, trecho: undefined, efeitos: [], simulacao: false, falas: m.temAudio && !voz ? alinharFalas(c.falas, ts, d).map((f) => ({ ...f, origem: 'clipe' as OrigemVoz })) : c.falas });
    de = noQuadro(de + d);
  });
  return { versao: r, cenaId: alvo[0].id, aviso: k === 1 ? undefined : `O vídeo tem ${virg(total)} s; dividi na mesma proporção das tomadas.` };
}

/** Um vídeo só, com tempo para cobrir as tomadas que esperam, foi gravado de uma vez. */
export const ehContinuo = (m: Midia, tomadas: Cena[]): boolean => tomadas.length > 1 && (m.duracao ?? 0) > tomadas.reduce((a, c) => a + c.duracao, 0) * 0.6 && (m.duracao ?? 0) > tomadas[0].duracao * 1.5;
/** Gravações enviadas antes da montagem ocupam as tomadas que esperam, na ordem dos nomes. Sozinha, a longa é dividida entre elas e a curta vai para a demonstração. */
export function preencherTomadas(v: Versao, gravacoes: Midia[]): { versao: Versao; usados: number } {
  const livres = v.cenas.filter((c) => c.visual.tipo === 'aguardando' && !c.travada), ms = gravacoes.filter((m) => m.tipo === 'video' && m.estado === 'pronta').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true, sensitivity: 'base' }));
  if (!livres.length || !ms.length) return { versao: v, usados: 0 };
  if (ms.length === 1 && ehContinuo(ms[0], livres)) return { versao: distribuirContinuo(v, ms[0], livres.map((c) => c.id)).versao, usados: 1 };
  const alvos = ms.length === 1 ? [livres.find((c) => c.papel === 'demonstração') ?? livres[0]] : livres, n = Math.min(ms.length, alvos.length); let r = v;
  for (let i = 0; i < n; i++) r = usarClipe(r, alvos[i].id, ms[i], { trechosFala: ms[i].trechosFala }).versao; return { versao: r, usados: n };
}

// ---------- tempo ----------
interface No { de: number; ate: number; rigido: boolean; min: number }
/** Falas são rígidas; só as pausas esticam ou encolhem. A pausa antes da piada fica inteira. */
function trechos(c: Cena, encolhendo: boolean): No[] {
  const fs = [...c.falas].sort((a, b) => a.inicio - b.inicio), r: No[] = []; let t = 0;
  for (const f of fs) {
    if (f.inicio > t + 1e-6) { const g = f.inicio - t, pausa = encolhendo && !!f.piada && g <= 1.6; r.push({ de: t, ate: f.inicio, rigido: pausa, min: Math.min(g, t === 0 ? 0.08 : 0.12) }); t = f.inicio; }
    const fim = f.inicio + f.duracao; if (fim > t) { r.push({ de: t, ate: fim, rigido: true, min: fim - t }); t = fim; }
  }
  if (c.duracao > t + 1e-6) { const g = c.duracao - t; r.push({ de: t, ate: c.duracao, rigido: false, min: fs.length ? Math.min(g, 0.18) : Math.min(g, Math.max(DURACAO_MINIMA, g * 0.55)) }); }
  return r;
}
export const duracaoMinima = (c: Cena) => trechos(c, true).reduce((a, n) => a + (n.rigido ? n.ate - n.de : n.min), 0);

export function definirDuracao(v: Versao, id: string, segundos: number, maxClipe = Infinity): Resultado {
  const i = indiceDe(v, id), c = v.cenas[i];
  if (!c) return nada(v, 'Cena não encontrada.');
  if (c.travada) return nada(v, travada(i));
  let alvo = noQuadro(Math.max(DURACAO_MINIMA, segundos)), aviso: string | undefined;
  if (c.visual.tipo === 'clipe' || c.trecho) {
    const min = Math.max(DURACAO_MINIMA, fimDasFalas(c)), max = c.visual.tipo === 'clipe' ? Math.max(min, maxClipe - c.visual.de) : Infinity;
    if (alvo < min - 1e-6) { alvo = Math.ceil(min * 30 - 1e-6) / 30; aviso = 'Encurtei só até o fim da fala.'; }
    if (alvo > max + 1e-6) { alvo = Math.floor(max * 30 + 1e-6) / 30; aviso = `O clipe acaba em ${virg(max)} s.`; }
    return { versao: trocar(v, i, { ...c, duracao: alvo, efeitos: c.efeitos.filter((e) => tempoDoEfeito(c, e) < alvo) }), aviso, cenaId: id };
  }
  const encolhe = alvo < c.duracao, ns = trechos(c, encolhe), fixo = ns.filter((n) => n.rigido).reduce((a, n) => a + n.ate - n.de, 0), minimo = ns.reduce((a, n) => a + (n.rigido ? n.ate - n.de : n.min), 0);
  if (alvo < minimo - 1e-6) { alvo = Math.ceil(minimo * 30 - 1e-6) / 30; aviso = `Com estas falas, a cena precisa de pelo menos ${virg(alvo)} s.`; }
  const elastico = c.duracao - fixo, resta = alvo - fixo, folga = ns.filter((n) => !n.rigido).reduce((a, n) => a + n.min, 0);
  const tam = (n: No) => { const g = n.ate - n.de; if (n.rigido) return g; if (elastico <= 1e-6) return resta; return encolhe ? n.min + (g - n.min) * (elastico - folga > 1e-6 ? (resta - folga) / (elastico - folga) : 0) : (g * resta) / elastico; };
  const de = [0], para = [0]; for (const n of ns) { de.push(n.ate); para.push(para[para.length - 1] + tam(n)); }
  if (elastico <= 1e-6 && alvo > c.duracao) para[para.length - 1] = alvo;
  const mapa = (t: number) => { for (let k = 1; k < de.length; k++) if (t <= de[k] + 1e-9) return mistura(para[k - 1], para[k], de[k] > de[k - 1] ? limitar((t - de[k - 1]) / (de[k] - de[k - 1])) : 1); return para[para.length - 1] + (t - de[de.length - 1]); };
  return { versao: trocar(v, i, deformar(c, mapa, alvo)), aviso, cenaId: id };
}

/** Abre uma pausa antes da fala; tudo o que vem depois espera. */
export function inserirSilencio(v: Versao, falaId: string, seg: number): Resultado {
  const a = acharFala(v, falaId);
  if (!a) return nada(v, 'Fala não encontrada.');
  if (a.cena.travada) return nada(v, travada(a.i));
  const { cena: c, fala: f } = a, folga = a.j > 0 ? f.inicio - (c.falas[a.j - 1].inicio + c.falas[a.j - 1].duracao) : f.inicio;
  const s = noQuadro(Math.max(seg, -Math.max(0, folga - 0.02))), corte = f.inicio - Math.min(0.2, Math.max(0, folga) * 0.5);
  if (!s) return nada(v, 'Não há mais pausa para tirar antes desta fala.');
  const mapa = (t: number) => (t >= f.inicio - 1e-6 || t >= corte ? t + s : t);
  const nova = deformar(c, mapa, c.duracao + s);
  return { versao: trocar(v, a.i, { ...nova, falas: nova.falas.map((x, k) => (k < a.j ? { ...x, inicio: c.falas[k].inicio } : x)) }), cenaId: c.id, falaId };
}

function novaDuracaoDaFala(c: Cena, f: Fala, d: number): Cena {
  const delta = d - f.duracao, fim = f.inicio + f.duracao;
  const mapa = (t: number) => (t >= fim - 1e-6 ? t + delta : t > f.inicio ? f.inicio + ((t - f.inicio) * d) / Math.max(0.01, f.duracao) : t);
  const r = deformar(c, mapa, Math.max(DURACAO_MINIMA, c.duracao + delta), { [f.id]: d }), falta = fimDasFalas(r) - r.duracao;
  return falta > 0 ? { ...r, duracao: Math.ceil((r.duracao + falta) * 30 - 1e-6) / 30 } : r;
}

const chaveTexto = (t: string) => t.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export function trocarTexto(v: Versao, falaId: string, texto: string): Resultado {
  const a = acharFala(v, falaId);
  if (!a) return nada(v, 'Fala não encontrada.');
  if (a.cena.travada) return nada(v, travada(a.i));
  const { cena: c, fala: f } = a, t = texto.replace(/\s+/g, ' ').trim();
  if (t === f.texto) return { versao: v, falaId };
  if (chaveTexto(t) === chaveTexto(f.texto)) return { versao: trocar(v, a.i, { ...c, falas: c.falas.map((x) => (x.id === falaId ? { ...x, texto: t, blocos: undefined } : x)) }), cenaId: c.id, falaId };
  const limpa: Fala = { ...f, texto: t, origem: c.visual.tipo === 'clipe' && f.origem === 'clipe' ? 'clipe' : 'sem-voz', midiaId: undefined, corteDe: undefined, blocos: undefined };
  const c1 = { ...c, falas: c.falas.map((x) => (x.id === falaId ? limpa : x)) };
  return { versao: trocar(v, a.i, limpa.origem === 'clipe' ? c1 : novaDuracaoDaFala(c1, limpa, Math.max(0.35, duracaoEstimada(t)))), cenaId: c.id, falaId };
}

/** A gravação define o tempo: a cena cresce ou encolhe e as pausas continuam iguais. */
export function definirAudio(v: Versao, falaId: string, m: Midia, origem: OrigemVoz): Resultado {
  const a = acharFala(v, falaId);
  if (!a) return nada(v, 'Fala não encontrada.');
  if (a.cena.travada) return nada(v, travada(a.i));
  const de = m.falaDe ?? 0, ate = m.falaAte ?? m.duracao ?? a.fala.duracao, d = Math.max(0.2, ate - de), f: Fala = { ...a.fala, midiaId: m.id, corteDe: de, origem, blocos: undefined, continua: false };
  // regravação por cima da voz do clipe: a imagem e as outras falas ficam onde estão
  if (a.cena.visual.tipo === 'clipe' && a.cena.falas.some((x) => x.origem === 'clipe')) {
    const prox = a.cena.falas[a.j + 1], falta = f.inicio + d - (prox?.inicio ?? Infinity), falas = a.cena.falas.map((x) => (x.id === falaId ? { ...f, duracao: d } : x));
    return { versao: trocar(v, a.i, { ...a.cena, falas, duracao: Math.max(a.cena.duracao, Math.ceil((f.inicio + d) * 30 - 1e-6) / 30) }), cenaId: a.cena.id, falaId, aviso: falta > 0.02 ? `A gravação nova é ${virg(falta)} s mais longa e cobre o começo da fala seguinte. Grave mais rápido ou regrave também a próxima.` : undefined };
  }
  const c = { ...a.cena, falas: a.cena.falas.map((x) => (x.id === falaId ? f : x)) };
  return { versao: trocar(v, a.i, novaDuracaoDaFala(c, f, d)), cenaId: c.id, falaId };
}
export function tirarAudio(v: Versao, falaId: string): Resultado {
  const a = acharFala(v, falaId);
  if (!a) return nada(v, 'Fala não encontrada.');
  return mudarCena(v, a.cena.id, (c) => ({ ...c, falas: c.falas.map((f) => (f.id === falaId ? { ...f, origem: 'sem-voz', midiaId: undefined, corteDe: undefined } : f)) }));
}

/** Arrasta a fala dentro da cena sem atropelar as vizinhas. */
export function moverFala(v: Versao, falaId: string, inicio: number): Resultado {
  const a = acharFala(v, falaId);
  if (!a) return nada(v, 'Fala não encontrada.');
  const { cena: c, fala: f, j } = a, ant = c.falas[j - 1], prox = c.falas[j + 1];
  const min = ant ? ant.inicio + ant.duracao + 0.02 : 0, max = (prox ? prox.inicio - 0.02 : c.duracao) - f.duracao;
  return mudarCena(v, c.id, { falas: c.falas.map((x) => (x.id === falaId ? { ...x, inicio: limitar(inicio, min, Math.max(min, max)) } : x)) });
}
export function adicionarFala(v: Versao, cenaId: string, quem: string, texto: string): Resultado {
  const c = v.cenas[indiceDe(v, cenaId)];
  if (!c) return nada(v, 'Cena não encontrada.');
  const ini = c.falas.length ? fimDasFalas(c) + 0.25 : 0.25, d = Math.max(0.35, duracaoEstimada(texto)), f: Fala = { id: novoId('f'), quem, texto, inicio: ini, duracao: d, origem: 'sem-voz', volume: 1 };
  const r = mudarCena(v, cenaId, { falas: [...c.falas, f], duracao: Math.max(c.duracao, Math.ceil((ini + d + 0.15) * 30) / 30) });
  return { ...r, falaId: r.aviso ? undefined : f.id };
}
export function removerFala(v: Versao, falaId: string): Resultado {
  const a = acharFala(v, falaId);
  return a ? mudarCena(v, a.cena.id, { falas: a.cena.falas.filter((f) => f.id !== falaId) }) : nada(v, 'Fala não encontrada.');
}
export function definirBlocos(v: Versao, falaId: string, blocos: BlocoLegenda[] | undefined): Resultado {
  const a = acharFala(v, falaId);
  return a ? mudarCena(v, a.cena.id, { falas: a.cena.falas.map((f) => (f.id === falaId ? { ...f, blocos } : f)) }) : nada(v, 'Fala não encontrada.');
}
export const moverMarca = (v: Versao, cenaId: string, nome: string, valor: number) => mudarCena(v, cenaId, (c) => ({ ...c, marcas: { ...c.marcas, [nome]: limitar(valor, 0, c.trecho?.total ?? c.duracao) } }));

// ---------- versão inteira ----------
export const mudarLegendas = (v: Versao, e: Partial<EstiloLegenda>): Resultado => ({ versao: { ...v, legendas: { ...v.legendas, ...e } } });
export const mudarTrilha = (v: Versao, t: TrilhaId, m: { volume?: number; mudo?: boolean }): Resultado => ({ versao: { ...v, trilhas: { ...v.trilhas, [t]: { ...v.trilhas[t], ...m, ...(m.volume !== undefined ? { volume: limitar(m.volume, 0, 1.5) } : {}) } } } });
export const mudarIntegrante = (v: Versao, id: string, m: Partial<Integrante>): Resultado => ({ versao: { ...v, elenco: v.elenco.map((x) => (x.id === id ? { ...x, ...m } : x)) } });

export function duplicarVersao(v: Versao, nome = `${v.nome} (cópia)`): Versao {
  return { ...structuredClone(v), id: novoId('v'), nome, copiaDe: v.id, cenas: v.cenas.map((c) => ({ ...structuredClone(cenaComNovosIds(c)) })) };
}

const PESO: Record<string, number> = { gancho: 100, desfecho: 99, demonstração: 80, teste: 74, detalhe: 66, problema: 60, volta: 44, acomoda: 40, desculpa: 38, reação: 30, imaginação: 26 };
const MOSTRA = new Set(['demonstração', 'teste', 'detalhe']);
/** Cópia mais curta ou mais longa. Encolhe pausas primeiro; depois tira cenas de apoio. O original fica como está. */
export function copiarComDuracao(v: Versao, alvo: number): Resultado {
  const nome = `${v.nome} — ${String(Math.round(alvo * 10) / 10).replace('.', ',')} s`;
  let c = duplicarVersao(v, nome);
  const rapida = (x: Cena) => (x.travada ? x.duracao : Math.max(duracaoMinima(x), x.duracao * 0.72));
  const total = (x: Versao) => montagem(x).duracao, tiradas: string[] = [];
  while (c.cenas.length > 2 && c.cenas.reduce((a, x) => a + rapida(x), 0) > alvo + 0.02) {
    const mostras = c.cenas.filter((x) => MOSTRA.has(x.papel)).length;
    const pode = c.cenas.map((x, k) => ({ x, k })).filter(({ x, k }) => k > 0 && k < c.cenas.length - 1 && !x.travada && !(MOSTRA.has(x.papel) && mostras <= 1));
    if (!pode.length) break;
    const pior = pode.sort((a, b) => (PESO[a.x.papel] ?? 35) - (PESO[b.x.papel] ?? 35) || b.k - a.k)[0].x;
    tiradas.push(pior.titulo); c = { ...c, cenas: c.cenas.filter((x) => x.id !== pior.id) };
  }
  const soltas = c.cenas.filter((x) => !x.travada), presas = total(c) - soltas.reduce((a, x) => a + x.duracao, 0), minimos = soltas.map((x) => (alvo < total(c) ? duracaoMinima(x) : 0)), sm = minimos.reduce((a, b) => a + b, 0), sd = soltas.reduce((a, x) => a + x.duracao, 0);
  const k = sd - sm > 1e-6 ? limitar((alvo - presas - sm) / (sd - sm), 0, 20) : 0;
  soltas.forEach((x, n) => { c = definirDuracao(c, x.id, minimos[n] + (x.duracao - minimos[n]) * k).versao; });
  // a sobra de arredondamento vai para a última cena que aceitar
  for (let n = c.cenas.length - 1; n >= 0 && Math.abs(total(c) - alvo) > 1 / 60; n--) { const x = c.cenas[n]; if (!x.travada) c = definirDuracao(c, x.id, x.duracao + alvo - total(c)).versao; }
  const real = total(c), partes: string[] = [];
  if (tiradas.length) partes.push(`Saíram da cópia: ${tiradas.join(', ')}.`);
  if (Math.abs(real - alvo) > 0.1) partes.push(`A cópia ficou com ${virg(real)} s: as falas não cabem em ${virg(alvo)} s sem corte.`);
  return { versao: { ...c, duracaoAlvo: alvo }, aviso: partes.join(' ') || undefined };
}
