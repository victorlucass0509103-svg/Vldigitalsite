// Imagens e clipes para o desenho no navegador, com a mesma interface usada na exportação.
import type { Desenhavel, Recursos } from '../../../motor/desenho/palco.ts';
import type { Ctx } from '../../../motor/desenho/base.ts';
import { mapaMidias } from '../../../motor/quadro-midias.ts';
import type { Midia } from '../../../motor/tipos.ts';
import { loja } from './estado.ts';
import { enderecoDaMidia } from './som.ts';
import { lojaArquivos } from '../local/arquivos.ts';

const chegadas = new Set<() => void>(); let marcado = false;
/** Avisa os desenhos quando uma imagem termina de carregar. */
export const aoChegar = (f: () => void) => { chegadas.add(f); return () => { chegadas.delete(f); }; };
export const chegou = () => { if (marcado) return; marcado = true; requestAnimationFrame(() => { marcado = false; for (const f of [...chegadas]) f(); }); };

const imagens = new Map<string, { el: HTMLImageElement; ok: boolean }>();
export function imagemDe(url: string): HTMLImageElement | null {
  if (!url) return null; // ainda sendo lida do armazenamento
  let r = imagens.get(url);
  if (!r) { const el = new Image(), n = { el, ok: false }; r = n; el.decoding = 'async'; el.onload = () => { n.ok = true; chegou(); }; el.src = url; imagens.set(url, r); if (imagens.size > 260) imagens.delete(imagens.keys().next().value!); }
  return r.ok ? r.el : null;
}
const midia = (id: string): Midia | undefined => mapaMidias(loja.estado.projeto.midias).get(id);
const url = (caminho: string) => enderecoDaMidia(loja.estado.projeto.id, caminho);
const novaTela = (l: number, a: number) => { const canvas = document.createElement('canvas'); canvas.width = l; canvas.height = a; return { canvas: canvas as Desenhavel, ctx: canvas.getContext('2d') as unknown as Ctx }; };

/** Para quadros parados: usa as miniaturas geradas na importação. */
export const recursosParados: Recursos = {
  imagem: (id) => { const m = midia(id); return m && m.estado === 'pronta' ? imagemDe(url(m.proxy ?? m.arquivo)) : null; },
  clipe: (id, t) => {
    const m = midia(id); if (!m || m.estado !== 'pronta') return null; const d = m.duracao ?? 0, primeira = m.miniatura ? imagemDe(url(m.miniatura)) : null;
    if (t >= d - 0.3 && m.ultimoQuadro) return imagemDe(url(m.ultimoQuadro)) ?? primeira; if (t < 0.35 || !m.tira) return primeira;
    const tira = imagemDe(url(m.tira.arquivo)); if (!tira) return primeira; const i = Math.min(m.tira.quadros - 1, Math.floor(t / m.tira.passo)), k = `${m.id}/${i}`; let c = pedacos.get(k); if (!c) { c = document.createElement('canvas'); c.width = 108; c.height = 192; c.getContext('2d')!.drawImage(tira, i * 108, 0, 108, 192, 0, 0, 108, 192); pedacos.set(k, c); if (pedacos.size > 600) pedacos.delete(pedacos.keys().next().value!); } return c;
  },
  tela: novaTela,
};
const pedacos = new Map<string, HTMLCanvasElement>();

/** Para a prévia: vídeos de verdade, guiados pelo relógio do tocador. */
export class RecursosAoVivo implements Recursos {
  tocando = false; cena = '';
  private videos = new Map<string, HTMLVideoElement>(); private usados = new Set<string>();
  imagem(id: string) { return recursosParados.imagem(id); }
  tela(l: number, a: number) { return novaTela(l, a); }
  private video(id: string, cena: string): HTMLVideoElement | null {
    const m = midia(id); if (!m || m.estado !== 'pronta' || m.tipo !== 'video') return null; const k = `${cena}|${id}`; let v = this.videos.get(k);
    if (!v && !url(m.proxy ?? m.arquivo)) return null; // ainda sendo lido do armazenamento
    if (!v) { v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.disablePictureInPicture = true; const el = v; el.onloadedmetadata = () => { el.width = el.videoWidth; el.height = el.videoHeight; }; el.onseeked = chegou; el.onloadeddata = chegou; el.src = url(m.proxy ?? m.arquivo); this.videos.set(k, v); while (this.videos.size > 5) { const [a, x] = this.videos.entries().next().value!; if (a === k) break; x.pause(); x.removeAttribute('src'); x.load(); this.videos.delete(a); } }
    return v;
  }
  clipe(id: string, t: number) {
    const v = this.video(id, this.cena); if (!v) return null; this.usados.add(`${this.cena}|${id}`); const fim = Math.max(0, (v.duration || Infinity) - 0.02), alvo = Math.max(0, Math.min(fim, t));
    if (v.readyState >= 1) { const erro = v.currentTime - alvo; if (this.tocando && alvo < fim) { if (Math.abs(erro) > 0.14 && !v.seeking) v.currentTime = alvo + 0.03; else v.playbackRate = Math.abs(erro) > 0.03 ? (erro > 0 ? 0.94 : 1.06) : 1; if (v.paused) void v.play().catch(() => {}); } else { if (!v.paused) v.pause(); if (Math.abs(erro) > 0.017 && !v.seeking) v.currentTime = alvo + 0.001; } }
    return v.readyState >= 2 && v.width ? v : recursosParados.clipe(id, t);
  }
  /** Deixa o próximo clipe carregado e parado no ponto certo antes do corte. */
  adiantar(id: string, cena: string, t: number) { const v = this.video(id, cena); if (v && v.readyState >= 1 && v.paused && !v.seeking && Math.abs(v.currentTime - t) > 0.02) v.currentTime = t; }
  /** Pausa os vídeos que não aparecem mais. */
  arrumar() { for (const [k, v] of this.videos) if (!this.usados.has(k) && !v.paused) v.pause(); this.usados.clear(); }
  fechar() { for (const v of this.videos.values()) { v.pause(); v.removeAttribute('src'); v.load(); } this.videos.clear(); }
}

let fontes: Promise<unknown> | null = null;
export const fontesProntas = () => (fontes ??= Promise.all(['800 60px Rubik', '600 30px Rubik', '40px "Patrick Hand"'].map((f) => document.fonts.load(f, 'Áção'))).then(chegou).catch(() => {}));
// quando um arquivo termina de ser lido do armazenamento, a imagem da tela é refeita
lojaArquivos.ouvir(() => chegou());
