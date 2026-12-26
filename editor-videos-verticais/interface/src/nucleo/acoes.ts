// Executa os comandos escritos, os atalhos e os botões: todos passam pelas mesmas funções.
import * as Ed from '../../../motor/edicao.ts';
import { type AcaoEditor, interpretar, type Entendimento } from '../../../motor/comandos.ts';
import { refazerCena, regerarVersao } from '../../../motor/roteiro/gerar.ts';
import { cenaEm, montagem } from '../../../motor/tempo.ts';
import type { Midia, Versao, Visual } from '../../../motor/tipos.ts';
import { baixar } from './api.ts';
import { abrirJanela, avisar, copiaDeSeguranca, desfazer, editar, gravar, irPara, loja, naVersao, refazer, versaoDe } from './estado.ts';
import { tocador } from './tocador.ts';

const atual = () => versaoDe(loja.estado);
const inicioDa = (v: Versao, cenaId: string) => montagem(v).cenas.find((c) => c.cena.id === cenaId)?.inicio ?? 0;
/** Leva a prévia até a cena, se ela não estiver nela. */
export function mostrarCena(cenaId: string, sempre = false) { const v = atual(); if (!v) return; const m = montagem(v), c = m.cenas.find((x) => x.cena.id === cenaId); if (!c) return; loja.mudar({ cenaId }); if (sempre || tocador.tempo < c.inicio - 1e-3 || tocador.tempo >= c.fim - 1e-3) tocador.irPara(c.inicio + 1e-3); }
export function mostrarFala(falaId: string) { const v = atual(), a = v && Ed.acharFala(v, falaId); if (!a) return; loja.mudar({ falaId, cenaId: a.cena.id }); if (!tocador.tocando) tocador.irPara(inicioDa(v!, a.cena.id) + a.fala.inicio + Math.min(0.22, a.fala.duracao / 2)); }
export function ouvirFala(falaId: string) { const v = atual(), a = v && Ed.acharFala(v, falaId); if (!a) return; loja.mudar({ falaId, cenaId: a.cena.id }); const i = inicioDa(v!, a.cena.id) + a.fala.inicio; if (tocador.tocando) tocador.pausar(); void tocador.tocar(Math.max(0, i - 0.15), Math.min(montagem(v!).duracao, i + a.fala.duracao + 0.25)); }
export const cenaAtual = () => { const v = atual(); return v ? cenaEm(montagem(v), tocador.tempo) : undefined; };

export function baixarTexto(tipo: 'srt' | 'txt', versaoId = atual()?.id) { if (!versaoId) return; void gravar().then(() => baixar(`/api/projetos/${loja.estado.projeto.id}/versoes/${versaoId}/${tipo}`)); }

/** Executa uma ação. Devolve um texto quando algo impediu. */
export async function executar(a: AcaoEditor): Promise<string | undefined> {
  const v = atual(); if (!v) return 'Abra uma versão para editar.';
  const fazer = (rotulo: string, f: (x: Versao) => Ed.Resultado) => { const r = naVersao(rotulo, f, { calado: true }); return r?.aviso; };
  switch (a.tipo) {
    case 'trocar-fala': { const r = fazer('fala trocada', (x) => Ed.trocarTexto(x, a.falaId, a.texto)); mostrarFala(a.falaId); return r; }
    case 'silencio': { const r = fazer('pausa antes da fala', (x) => Ed.inserirSilencio(x, a.falaId, a.segundos)); mostrarFala(a.falaId); return r; }
    case 'refazer-cena': { await copiaDeSeguranca('Antes de refazer uma cena'); const p = loja.estado.projeto.produtos.find((x) => x.id === v.produtoId), r = fazer('cena refeita', (x) => refazerCena(x, a.cenaId, a.manterVoz, p)); mostrarCena(a.cenaId, true); return r; }
    case 'copiar-versao': {
      await copiaDeSeguranca('Antes de criar uma cópia do vídeo'); const base = `${v.nome} (${a.duracao ? `${String(a.duracao).replace('.', ',')} s` : 'cópia'})`, nomes = new Set(loja.estado.projeto.versoes.map((x) => x.nome)); let nome = base; for (let n = 2; nomes.has(nome); n++) nome = `${base} ${n}`;
      const r = a.duracao ? Ed.copiarComDuracao(v, a.duracao) : { versao: Ed.duplicarVersao(v), aviso: undefined }, n = { ...r.versao, nome };
      editar('cópia do vídeo', (p) => { const i = p.versoes.findIndex((x) => x.id === v.id); return { ...p, versoes: [...p.versoes.slice(0, i + 1), n, ...p.versoes.slice(i + 1)] }; }); irPara('editor', n.id); return r.aviso;
    }
    case 'dividir': return fazer('cena dividida', (x) => Ed.dividirCena(x, a.cenaId, a.em));
    case 'remover-cena': return fazer('cena removida', (x) => Ed.removerCena(x, a.cenaId));
    case 'aparar': return fazer('cena aparada', (x) => Ed.apararCena(x, a.cenaId, a.lado, a.segundos));
    case 'mover-cena': { const r = fazer('cena movida', (x) => Ed.moverCena(x, a.cenaId, a.para)); mostrarCena(a.cenaId, true); return r; }
    case 'duplicar-cena': return fazer('cena duplicada', (x) => Ed.duplicarCena(x, a.cenaId));
    case 'travar': return a.cenaId ? fazer(a.sim ? 'cena travada' : 'cena destravada', (x) => Ed.travarCena(x, a.cenaId!, a.sim)) : fazer(a.sim ? 'cenas travadas' : 'cenas destravadas', (x) => ({ versao: { ...x, cenas: x.cenas.map((c) => ({ ...c, travada: a.sim })) } }));
    case 'duracao-cena': { const c = v.cenas.find((x) => x.id === a.cenaId), m = c?.visual.tipo === 'clipe' ? midia(c.visual.midiaId) : undefined; return fazer('duração da cena', (x) => Ed.definirDuracao(x, a.cenaId, a.segundos, m?.duracao)); }
    case 'volume': return fazer('volume', (x) => Ed.mudarTrilha(x, a.trilha, { ...(a.volume !== undefined ? { volume: a.volume } : {}), ...(a.mudo !== undefined ? { mudo: a.mudo } : {}) }));
    case 'legendas': return fazer('legendas', (x) => Ed.mudarLegendas(x, a.mudancas));
    case 'camera': { const r = fazer('câmera da cena', (x) => { const c = x.cenas.find((y) => y.id === a.cenaId); return c?.visual.tipo === 'clipe' ? Ed.mudarCena(x, a.cenaId, { visual: { ...c.visual, quadro: { ...c.visual.quadro, zoom: Math.max(1, a.aproximar) } } }) : Ed.mudarCena(x, a.cenaId, (y) => ({ ...y, camera: { x: 0, y: 0, ...y.camera, aproximar: a.aproximar } })); }); mostrarCena(a.cenaId); return r; }
    case 'musica': return fazer('música', (x) => ({ versao: { ...x, musica: a.id, trilhas: { ...x.trilhas, musica: { ...x.trilhas.musica, mudo: false } } } }));
    case 'desfazer': return desfazer() ? undefined : 'Não há mudança para desfazer.';
    case 'refazer': return refazer() ? undefined : 'Não há mudança para refazer.';
    case 'exportar': abrirJanela({ tipo: 'exportar', versoes: [v.id] }); return;
    case 'baixar': baixarTexto(a.oque); return;
    case 'guias': loja.mudar({ guias: a.sim }); return;
    case 'tocar': if (a.sim) void tocador.tocar(); else tocador.pausar(); return;
    case 'abrir': loja.mudar({ painel: a.painel === 'fala' ? 'falas' : a.painel, gaveta: true }); if (a.falaId) mostrarFala(a.falaId); else if (a.cenaId) mostrarCena(a.cenaId); return;
  }
}
export const midia = (id: string | undefined): Midia | undefined => loja.estado.projeto.midias.find((m) => m.id === id);
export function entender(texto: string): Entendimento { const v = atual()!, c = cenaAtual(); return interpretar(texto, { versao: v, cenaAtualId: loja.estado.cenaId ?? c?.cena.id, tempoNaCena: c ? tocador.tempo - c.inicio : undefined }); }

/** Outra história para a mesma versão, preservando as cenas travadas. */
export async function outraHistoria(versaoId: string) {
  const p = loja.estado.projeto, v = p.versoes.find((x) => x.id === versaoId), pr = p.produtos.find((x) => x.id === v?.produtoId); if (!v || !pr) return;
  await copiaDeSeguranca(`Antes de trocar a história: ${v.nome}`); const usados = p.versoes.filter((x) => x.produtoId === v.produtoId && x.formato === v.formato && x.id !== v.id).map((x) => x.arco), r = regerarVersao(v, pr, { semente: Math.floor(Math.random() * 9000) + 1, midias: p.midias, evitar: usados });
  editar('outra história', (x) => ({ ...x, versoes: x.versoes.map((y) => (y.id === versaoId ? r.versao : y)) })); if (r.aviso) avisar(r.aviso); if (loja.estado.projeto.versaoAberta === versaoId) loja.mudar({ cenaId: r.versao.cenas[0]?.id ?? null, falaId: null });
}
/** Usa uma mídia na cena: vídeo vira clipe, imagem vira foto com movimento leve. */
export function usarNaCena(cenaId: string, m: Midia): void {
  if (m.tipo === 'video') { naVersao('clipe na cena', (v) => Ed.usarClipe(v, cenaId, m, { trechosFala: m.trechosFala })); mostrarCena(cenaId, true); return; }
  if (m.tipo === 'imagem') { const visual: Visual = { tipo: 'foto', midiaId: m.id, de: { x: 0, y: 0, zoom: 1 }, ate: { x: 0, y: 0, zoom: 1.12 } }; naVersao('foto na cena', (v) => Ed.trocarVisual(v, cenaId, visual)); mostrarCena(cenaId, true); return; }
  avisar('Escolha uma foto ou um vídeo para a imagem da cena.', 'alerta');
}
/** Vídeos soltos no editor preenchem as cenas que esperam gravação, em ordem. */
export function distribuirClipes(ms: Midia[], cenaId?: string | null): boolean {
  const v = atual(), vs = ms.filter((m) => m.tipo === 'video'); if (!v || !vs.length) return false; const abertas = v.cenas.filter((c) => c.visual.tipo === 'aguardando' && !c.travada);
  if (vs.length === 1 && abertas.length > 1) { const previsto = abertas.reduce((a, c) => a + c.duracao, 0); if ((vs[0].duracao ?? 0) > previsto * 0.6 && (vs[0].duracao ?? 0) > abertas[0].duracao * 1.5) { abrirJanela({ tipo: 'continuo', midiaId: vs[0].id, cenas: abertas.map((c) => c.id) }); return true; } }
  if (vs.length > 1 && abertas.length) { const junta = `clipes-${Date.now()}`; vs.slice(0, abertas.length).forEach((m, i) => naVersao('clipes nas cenas', (x) => Ed.usarClipe(x, abertas[i].id, m, { trechosFala: m.trechosFala }), { junta, calado: true })); mostrarCena(abertas[0].id, true); const n = Math.min(vs.length, abertas.length); avisar(`${n} ${n === 1 ? 'clipe colocado' : 'clipes colocados'} em ordem nas cenas que esperavam gravação.${vs.length > n ? ` ${vs.length - n} ficaram em Materiais.` : ''}`); return true; }
  const alvo = v.cenas.find((c) => c.id === cenaId && c.visual.tipo === 'aguardando') ?? abertas[0] ?? v.cenas.find((c) => c.id === cenaId); if (!alvo) return false; usarNaCena(alvo.id, vs[0]); return true;
}
