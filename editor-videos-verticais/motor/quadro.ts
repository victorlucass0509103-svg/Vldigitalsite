// Um único desenho de quadro para a prévia e para o arquivo final.
import { ALTURA, LARGURA, type Produto, type Projeto, type Versao } from './tipos.ts';
import { ACOES } from './acoes/registro.ts';
import { type Ctx, TRACO_DETALHADO, TRACO_SIMPLES, limitar, mistura, suave } from './desenho/base.ts';
import { desenharLegenda, etiqueta, guiasSeguras } from './desenho/legendas.ts';
import type { Desenhavel, Quadro, Recursos } from './desenho/palco.ts';
import { mapaMidias } from './quadro-midias.ts';
import { cenaEm, montagem, type CenaNoTempo } from './tempo.ts';

export interface OpcoesQuadro { legendas?: boolean; guias?: boolean; avisos?: boolean }

/** Preenche o quadro vertical com a mídia, com zoom e deslocamento. */
export function cobrir(ctx: Ctx, img: Desenhavel, x: number, y: number, zoom: number) {
  const iw = img.width, ih = img.height, e = Math.max(LARGURA / iw, ALTURA / ih) * zoom, w = iw * e, h = ih * e;
  ctx.drawImage(img, (LARGURA - w) / 2 + (x * (w - LARGURA)) / 2, (ALTURA - h) / 2 + (y * (h - ALTURA)) / 2, w, h);
}

export function desenharCena(ctx: Ctx, pr: Projeto, v: Versao, c: CenaNoTempo, t: number, recursos: Recursos, op: OpcoesQuadro = {}) {
  const { cena } = c, produto: Produto | undefined = pr.produtos.find((x) => x.id === v.produtoId), midias = mapaMidias(pr.midias);
  const tl = limitar(t, 0, cena.duracao), tr = cena.trecho;
  const q: Quadro = { ctx, t: tl + (tr?.de ?? 0), tl, dur: tr?.total ?? cena.duracao, cena, versao: v, produto, midias, recursos, tr: v.formato === 'B' ? TRACO_DETALHADO : TRACO_SIMPLES };
  const vis = cena.visual;
  ctx.save();
  ctx.fillStyle = '#17131c'; ctx.fillRect(0, 0, LARGURA, ALTURA);
  if (vis.tipo === 'animacao' || vis.tipo === 'aguardando') ACOES[vis.acao]?.(q);
  else if (vis.tipo === 'clipe') { const img = recursos.clipe(vis.midiaId, vis.de + tl); if (img) cobrir(ctx, img, vis.quadro.x, vis.quadro.y, vis.quadro.zoom); }
  else { const img = recursos.imagem(vis.midiaId), k = suave(limitar(tl / Math.max(0.1, cena.duracao))); if (img) cobrir(ctx, img, mistura(vis.de.x, vis.ate.x, k), mistura(vis.de.y, vis.ate.y, k), mistura(vis.de.zoom, vis.ate.zoom, k)); }
  ctx.restore();
  if (vis.tipo === 'aguardando' && op.avisos !== false) { etiqueta(ctx, 'Aguardando clipe', LARGURA / 2, 246, { centro: true, tam: 40, fundo: 'rgba(255,196,46,0.95)', cor: '#231803' }); etiqueta(ctx, 'Guia ilustrado da tomada', LARGURA / 2, 322, { centro: true, tam: 26 }); }
  if (cena.simulacao && v.mostrarAvisoSimulacao && vis.tipo === 'animacao') etiqueta(ctx, 'Simulação ilustrada', 56, 190);
  if (op.legendas !== false) desenharLegenda(ctx, v.legendas, cena.falas, tl);
}

/** Desenha o vídeo inteiro no instante t (segundos). */
export function desenharQuadro(ctx: Ctx, pr: Projeto, v: Versao, t: number, recursos: Recursos, op: OpcoesQuadro = {}) {
  const c = cenaEm(montagem(v), t);
  if (!c) { ctx.fillStyle = '#17131c'; ctx.fillRect(0, 0, LARGURA, ALTURA); return; }
  desenharCena(ctx, pr, v, c, t - c.inicio, recursos, op);
  if (op.guias) guiasSeguras(ctx);
}
