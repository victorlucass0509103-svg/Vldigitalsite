// Exportação no iPhone: desenha cada quadro com o mesmo motor do computador e codifica vídeo (H.264) e som (AAC)
// com as APIs do próprio Safari. O MP4 é montado aqui mesmo; nada sai do aparelho.
import { AudioBufferSource, BufferTarget, CanvasSource, Mp4OutputFormat, Output } from 'mediabunny';
import type { Ctx } from '../../../motor/desenho/base.ts';
import type { Desenhavel, Recursos as ContratoRecursos } from '../../../motor/desenho/palco.ts';
import { midiasUsadas } from '../../../motor/pendencias.ts';
import { mixar, planoDeAudio, type Fonte } from '../../../motor/mixagem.ts';
import { mapaMidias } from '../../../motor/quadro-midias.ts';
import { desenharCena } from '../../../motor/quadro.ts';
import { montagem } from '../../../motor/tempo.ts';
import { ALTURA, LARGURA, QPS, type Midia, type Projeto, type Versao } from '../../../motor/tipos.ts';
import SONS from '../../../motor/sons.json' with { type: 'json' };
import { recurso } from '../nucleo/modo.ts';
import { decodificar, lerArquivo } from './midias.ts';
import { criarVideo, irPara, tela } from './video.ts';

/** A exportação foi pedida para parar. */
export class Cancelado extends Error {}
export interface ProgressoExportacao { feito: number; total: number; etapa: 'som' | 'imagem' | 'final' }

/** Imagens e clipes já prontos para o desenho; o clipe fica posicionado no instante pedido. */
class RecursosExportacao implements ContratoRecursos {
  imgs: Map<string, HTMLImageElement>;
  vids: Map<string, HTMLVideoElement>;
  constructor(imgs: Map<string, HTMLImageElement>, vids: Map<string, HTMLVideoElement>) { this.imgs = imgs; this.vids = vids; }
  imagem(id: string): Desenhavel | null { return this.imgs.get(id) ?? null; }
  clipe(id: string): Desenhavel | null { return this.vids.get(id) ?? null; }
  tela(l: number, a: number) { const c = tela(l, a); return { canvas: c as unknown as Desenhavel, ctx: c.getContext('2d') as unknown as Ctx }; }
}

async function carregarCanais(f: Fonte, pr: Projeto, ms: Map<string, Midia>): Promise<Float32Array[] | null> {
  let bytes: ArrayBuffer;
  if (f.tipo === 'som') {
    const s = SONS.find((x) => x.id === f.id); if (!s) return null;
    const r = await fetch(recurso(`sons/${s.arquivo}`)); if (!r.ok) throw new Error(`Não consegui abrir o som “${s.id}”.`);
    bytes = await r.arrayBuffer();
  } else {
    const m = ms.get(f.id); if (!m) return null;
    const b = await lerArquivo(pr.id, m.audio ?? m.arquivo); if (!b) throw new Error(`Falta o arquivo de áudio “${m.nome}”.`);
    bytes = await b.arrayBuffer();
  }
  const ab = await decodificar(bytes), a = ab.getChannelData(0), c = ab.numberOfChannels > 1 ? ab.getChannelData(1) : a;
  return [new Float32Array(a), new Float32Array(c)];
}

/** Pergunta direto ao navegador se ele codifica H.264 (vídeo) ou AAC (som); é a mesma pergunta, sem passar por outras camadas. */
async function codificadorSuporta(tipo: 'video' | 'audio'): Promise<boolean> {
  try {
    if (tipo === 'video') return typeof VideoEncoder !== 'undefined' && (await VideoEncoder.isConfigSupported({ codec: 'avc1.640028', width: LARGURA, height: ALTURA, bitrate: 9_000_000, framerate: QPS })).supported === true;
    return typeof AudioEncoder !== 'undefined' && (await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192_000 })).supported === true;
  } catch { return false; }
}
/** Gera o MP4 da versão. `cancelado` é consultado a cada quadro. */
export async function exportarMp4(pr: Projeto, v: Versao, op: { aoAvancar: (p: ProgressoExportacao) => void; cancelado: () => boolean }): Promise<Blob> {
  const m = montagem(v), total = Math.round(m.duracao * QPS);
  if (!total) throw new Error('A versão está sem cenas.');
  if (!(await codificadorSuporta('video'))) throw new Error('Este iPhone não consegue gerar vídeo. Atualize o iOS e tente de novo.');
  if (!(await codificadorSuporta('audio'))) throw new Error('Exportar com som precisa de iOS 26 ou mais novo. Neste aparelho, exporte pelo computador.');
  const ms = mapaMidias(pr.midias), usadas = midiasUsadas(pr, v), conferir = () => { if (op.cancelado()) throw new Cancelado('Cancelado.'); };
  let trava: WakeLockSentinel | null = null;
  try { trava = (await navigator.wakeLock?.request('screen')) ?? null; } catch { /* este aparelho não deixa a tela ligada: a exportação segue, mas pare o aparelho de bloquear */ }
  const urls: string[] = [], videos = new Map<string, HTMLVideoElement>(), imagens = new Map<string, HTMLImageElement>();
  let saida: Output | null = null;
  try {
    // ---------- som: mesma mixagem da prévia, com o mesmo limitador ----------
    op.aoAvancar({ feito: 0, total: 1, etapa: 'som' });
    const plano = planoDeAudio(pr, v), pronto = new Map<string, Float32Array[]>();
    for (const e of plano.eventos) { conferir(); const k = `${e.fonte.tipo}:${e.fonte.id}`; if (!pronto.has(k)) { const c = await carregarCanais(e.fonte, pr, ms); if (c) pronto.set(k, c); } }
    const [L, R] = mixar(plano, (f) => pronto.get(`${f.tipo}:${f.id}`) ?? null, 48000);
    pronto.clear();
    const amostras = Math.min(L.length, Math.round((total / QPS) * 48000));
    const som = new AudioBuffer({ numberOfChannels: 2, length: Math.max(1, amostras), sampleRate: 48000 });
    som.copyToChannel(Float32Array.from(L.subarray(0, amostras)), 0); som.copyToChannel(Float32Array.from(R.subarray(0, amostras)), 1);

    // ---------- imagens e clipes: carregados antes, para o desenho nunca esperar ----------
    for (const id of usadas) {
      conferir(); const mm = ms.get(id); if (!mm || (mm.tipo !== 'imagem' && mm.tipo !== 'video')) continue;
      const b = await lerArquivo(pr.id, mm.proxy ?? mm.arquivo); if (!b) throw new Error(`Falta o arquivo de “${mm.nome}”.`);
      const u = URL.createObjectURL(b); urls.push(u);
      if (mm.tipo === 'imagem') { const img = new Image(); img.src = u; await img.decode(); imagens.set(id, img); }
      else videos.set(id, await criarVideo(u));
    }
    await Promise.all(['800 60px Rubik', '600 30px Rubik', '40px "Patrick Hand"'].map((f) => document.fonts.load(f, 'Áção'))).catch(() => undefined);

    // ---------- vídeo e áudio ----------
    op.aoAvancar({ feito: 0, total, etapa: 'imagem' });
    const lona = tela(LARGURA, ALTURA), ctx = lona.getContext('2d')! as unknown as Ctx, recursos = new RecursosExportacao(imagens, videos);
    const fonteVideo = new CanvasSource(lona, { codec: 'avc', bitrate: 9_000_000, keyFrameInterval: 2 });
    const fonteSom = new AudioBufferSource({ codec: 'aac', bitrate: 192_000 });
    const alvo = new BufferTarget();
    saida = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: alvo });
    saida.addVideoTrack(fonteVideo, { frameRate: QPS });
    saida.addAudioTrack(fonteSom);
    await saida.start();
    await fonteSom.add(som);
    for (let i = 0; i < total; i++) {
      conferir();
      const t = i / QPS, c = m.cenas.find((x) => t < x.fim - 1e-6) ?? m.cenas[m.cenas.length - 1], tl = t - c.inicio, vis = c.cena.visual;
      if (vis.tipo === 'clipe') {
        const vid = videos.get(vis.midiaId); if (!vid) throw new Error(`A cena “${c.cena.titulo}” perdeu o clipe.`);
        await irPara(vid, vis.de + tl);
      }
      desenharCena(ctx, pr, v, c, tl, recursos);
      await fonteVideo.add(i / QPS, 1 / QPS);
      if (i % 15 === 0 || i === total - 1) op.aoAvancar({ feito: i + 1, total, etapa: 'imagem' });
    }
    op.aoAvancar({ feito: total, total, etapa: 'final' });
    await saida.finalize();
    if (!alvo.buffer) throw new Error('O vídeo não foi montado.');
    return new Blob([alvo.buffer], { type: 'video/mp4' });
  } catch (e) {
    if (saida) await saida.cancel().catch(() => undefined);
    throw e;
  } finally {
    for (const u of urls) URL.revokeObjectURL(u);
    for (const vid of videos.values()) { vid.pause(); vid.removeAttribute('src'); vid.load(); }
    void trava?.release().catch(() => undefined);
  }
}

/** O navegador deste aparelho consegue gerar o vídeo com som? (checagem completa acontece na exportação) */
export const codificacaoDisponivel = () => typeof VideoEncoder !== 'undefined' && typeof AudioEncoder !== 'undefined' && typeof VideoFrame !== 'undefined' && typeof AudioData !== 'undefined';
