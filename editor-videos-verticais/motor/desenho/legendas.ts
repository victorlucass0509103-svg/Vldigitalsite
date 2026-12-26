import { ALTURA, LARGURA, type EstiloLegenda, type Fala } from '../tipos.ts';
import { blocosDaFala, palavraAtiva } from '../legenda.ts';
import { type Ctx, alfa, faixa, limitar, passa, retangulo } from './base.ts';

const LARG_MAX = 880;

/** Desenha o bloco que está sendo dito agora, com uma palavra em destaque por vez. */
export function desenharLegenda(ctx: Ctx, est: EstiloLegenda, falas: Fala[], t: number) {
  if (!est.ativas) return;
  for (const f of falas) {
    const tf = t - f.inicio;
    if (tf < -0.001 || tf > f.duracao + 0.12) continue;
    const blocos = blocosDaFala(f, est.maxPalavras);
    // o último bloco permanece um instante para dar tempo de ler
    const i = blocos.findIndex((b, n) => tf >= b.de - 1e-6 && tf < b.ate + (n === blocos.length - 1 ? 0.12 : 0));
    if (i < 0) continue;
    const b = blocos[i];
    pintarBloco(ctx, est, b.texto, est.destacarPalavra ? palavraAtiva(b, tf) : -1, tf - b.de);
    return;
  }
}

export function pintarBloco(ctx: Ctx, est: EstiloLegenda, texto: string, ativa: number, idade = 1) {
  const palavras = (est.caixaAlta ? texto.toUpperCase() : texto).split(' ');
  ctx.save();
  let tam = est.tamanho;
  const medir = () => { ctx.font = `800 ${tam}px Rubik`; return palavras.map((w) => ctx.measureText(w).width); };
  let larg = medir();
  const esp = () => tam * 0.27;
  const quebrar = () => {
    const linhas: number[][] = [[]];
    let x = 0;
    palavras.forEach((_, i) => { const w = larg[i]; if (linhas[linhas.length - 1].length && x + esp() + w > LARG_MAX) { linhas.push([]); x = 0; } linhas[linhas.length - 1].push(i); x += (x ? esp() : 0) + w; });
    return linhas;
  };
  let linhas = quebrar();
  while ((linhas.length > 2 || Math.max(...larg) > LARG_MAX) && tam > 40) { tam -= 4; larg = medir(); linhas = quebrar(); }
  // duas linhas equilibradas
  if (linhas.length === 2 && linhas[1].length === 1 && linhas[0].length > 2) linhas[1].unshift(linhas[0].pop()!);
  const alt = tam * 1.14, topo = est.y - ((linhas.length - 1) * alt) / 2;
  const entrada = passa(limitar(idade / 0.16));
  ctx.translate(LARGURA / 2, est.y); ctx.scale(0.86 + 0.14 * entrada, 0.86 + 0.14 * entrada); ctx.translate(-LARGURA / 2, -est.y);
  ctx.globalAlpha *= faixa(idade, 0, 0.07);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  const pos: { i: number; x: number; y: number }[] = [];
  linhas.forEach((l, n) => { const w = l.reduce((a, i) => a + larg[i], 0) + esp() * (l.length - 1); let x = LARGURA / 2 - w / 2; for (const i of l) { pos.push({ i, x: x + larg[i] / 2, y: topo + n * alt }); x += larg[i] + esp(); } });
  ctx.strokeStyle = alfa(est.contorno, 0.35); ctx.lineWidth = tam * 0.3;
  for (const q of pos) ctx.strokeText(palavras[q.i], q.x, q.y + tam * 0.08);
  ctx.strokeStyle = est.contorno; ctx.lineWidth = tam * 0.23;
  for (const q of pos) ctx.strokeText(palavras[q.i], q.x, q.y);
  for (const q of pos) {
    ctx.fillStyle = q.i === ativa ? est.destaque : est.cor;
    ctx.fillText(palavras[q.i], q.x, q.y);
  }
  ctx.restore();
}

/** Etiqueta pequena e honesta, dentro da área segura. */
export function etiqueta(ctx: Ctx, texto: string, x: number, y: number, op: { cor?: string; fundo?: string; tam?: number; centro?: boolean } = {}) {
  const tam = op.tam ?? 27;
  ctx.save(); ctx.font = `600 ${tam}px Rubik`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const w = ctx.measureText(texto).width, px = tam * 0.72, h = tam * 1.86, ini = op.centro ? x - (w + px * 2) / 2 : x;
  retangulo(ctx, ini, y - h / 2, w + px * 2, h, h / 2); ctx.fillStyle = op.fundo ?? 'rgba(28,18,34,0.62)'; ctx.fill();
  ctx.fillStyle = op.cor ?? '#ffffff'; ctx.fillText(texto, ini + px, y + tam * 0.05);
  ctx.restore();
}

/** Áreas cobertas pelos controles do aplicativo de vídeo. Só aparecem no editor. */
export function guiasSeguras(ctx: Ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,64,96,0.16)';
  ctx.fillRect(0, 0, LARGURA, 150); ctx.fillRect(0, ALTURA - 400, LARGURA, 400); ctx.fillRect(LARGURA - 130, 150, 130, ALTURA - 550);
  ctx.setLineDash([18, 14]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.strokeRect(48, 150, LARGURA - 178, ALTURA - 550);
  ctx.restore();
}
