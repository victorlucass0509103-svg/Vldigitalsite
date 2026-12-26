// Um vídeo por processo. Se este travar ou for cancelado, os outros da fila não são afetados.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { mixar, planoDeAudio, type Fonte } from '../motor/mixagem.ts';
import { mapaMidias } from '../motor/quadro-midias.ts';
import { montagem } from '../motor/tempo.ts';
import { ALTURA, LARGURA, type Projeto, QPS } from '../motor/tipos.ts';
import { RECURSOS, dentro } from './caminhos.ts';
import { decodificar, exigirFfmpeg, wav } from './ffmpeg.ts';
import { roteiroIrmao } from './processos.ts';
import SONS from '../motor/sons.json' with { type: 'json' };

export interface PedidoExportacao { projeto: Projeto; versaoId: string; pasta: string; saida: string }
export type Aviso = { tipo: 'progresso'; etapa: 'som' | 'imagem' | 'final'; feito: number; total: number } | { tipo: 'pronto'; duracao: number; bytes: number } | { tipo: 'erro'; mensagem: string };

/** Distribui os quadros entre os núcleos e entrega na ordem certa. */
async function desenharTudo(ped: PedidoExportacao, total: number, escrever: (px: Uint8Array) => Promise<void>, aoAvancar: (n: number) => void) {
  const n = Math.max(1, Math.min(6, Math.floor(os.availableParallelism() * 0.75), Math.ceil(total / 20)));
  const ts = Array.from({ length: n }, () => new Worker(roteiroIrmao('quadros-trabalhador'), { workerData: { projeto: ped.projeto, versaoId: ped.versaoId, pasta: ped.pasta } }));
  const prontos = new Map<number, Uint8Array>(); let falha: Error | null = null, acorda: (() => void) | null = null;
  ts.forEach((w) => {
    w.on('message', (r: { i: number; px?: Uint8Array; erro?: string }) => { if (r.erro) falha ??= new Error(r.erro); else prontos.set(r.i, r.px!); acorda?.(); });
    w.on('error', (e) => { falha ??= e as Error; acorda?.(); });
  });
  try {
    let pedido = 0;
    for (let i = 0; i < total; i++) {
      while (pedido < total && pedido - i < n * 2) { ts[pedido % n].postMessage(pedido); pedido++; }
      while (!prontos.has(i)) { if (falha) throw falha; await new Promise<void>((r) => { acorda = r; }); }
      const px = prontos.get(i)!; prontos.delete(i);
      await escrever(px);
      if (i % 5 === 0 || i === total - 1) aoAvancar(i + 1);
    }
  } finally { await Promise.all(ts.map((w) => w.terminate())); }
}

/** Encerra a exportação em andamento; os arquivos parciais são apagados. */
let parar: (() => void) | null = null, cancelado = false;
export function cancelar() { cancelado = true; parar?.(); }
const conferir = () => { if (cancelado) throw new Error('Cancelado.'); };

export async function exportar(ped: PedidoExportacao, avisar: (a: Aviso) => void): Promise<{ duracao: number; bytes: number }> {
  const pr = ped.projeto, v = pr.versoes.find((x) => x.id === ped.versaoId);
  if (!v) throw new Error('A versão não existe mais no projeto.');
  const ms = mapaMidias(pr.midias), m = montagem(v), total = Math.round(m.duracao * QPS);
  if (!total) throw new Error('A versão está sem cenas.');
  const parcial = `${ped.saida}.parcial.mp4`, som = `${ped.saida}.parcial.wav`;
  try {
    // ---------- som ----------
    avisar({ tipo: 'progresso', etapa: 'som', feito: 0, total: 1 });
    const plano = planoDeAudio(pr, v), chave = (f: Fonte) => `${f.tipo}:${f.id}`, pronto = new Map<string, Float32Array[]>();
    for (const e of plano.eventos) {
      const k = chave(e.fonte); conferir(); if (pronto.has(k)) continue;
      const arq = e.fonte.tipo === 'som' ? path.join(RECURSOS, 'sons', SONS.find((s) => s.id === e.fonte.id)?.arquivo ?? '') : (() => { const mm = ms.get(e.fonte.id)!; return dentro(ped.pasta, mm.audio ?? mm.arquivo); })();
      if (!fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { if (e.fonte.tipo === 'midia') throw new Error(`Falta o arquivo de áudio “${ms.get(e.fonte.id)?.nome ?? e.fonte.id}”.`); continue; }
      pronto.set(k, await decodificar(arq, e.fonte.tipo === 'som' && e.trilha === 'musica' ? 2 : e.fonte.tipo === 'midia' ? 2 : 1));
    }
    fs.writeFileSync(som, wav(mixar(plano, (f) => pronto.get(chave(f)) ?? null, 48000)));
    pronto.clear(); conferir();

    // ---------- imagem ----------
    const ff = spawn(exigirFfmpeg(), ['-hide_banner', '-v', 'error', '-y',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${LARGURA}x${ALTURA}`, '-r', String(QPS), '-thread_queue_size', '8', '-i', 'pipe:0', '-i', som,
      '-map', '0:v:0', '-map', '1:a:0', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-profile:v', 'high', '-level:v', '4.2', '-g', String(QPS * 2), '-r', String(QPS),
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-bsf:v', 'filter_units=remove_types=6',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
      // o arquivo sai sem etiquetas de programa
      '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:v', '+bitexact', '-flags:a', '+bitexact', '-metadata:s:v', 'encoder=H.264', '-metadata:s:v', 'handler_name=', '-metadata:s:a', 'handler_name=', '-empty_hdlr_name', '1',
      '-movflags', '+faststart', '-f', 'mp4', parcial], { windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] });
    let erroFf = '', morreu = false, avisarDreno: (() => void) | null = null;
    ff.stderr!.on('data', (d) => { erroFf = (erroFf + d).slice(-2000); });
    ff.stdin!.on('error', () => { morreu = true; avisarDreno?.(); });
    ff.stdin!.on('drain', () => avisarDreno?.());
    const fim = new Promise<void>((ok, nao) => { ff.on('error', nao); ff.on('close', (c) => { morreu = true; avisarDreno?.(); if (c === 0) ok(); else nao(new Error(`O FFmpeg não concluiu o vídeo. ${erroFf.trim().split('\n').slice(-1)[0] ?? ''}`.trim())); }); });
    fim.catch(() => {}); parar = () => ff.kill('SIGKILL');
    await desenharTudo(ped, total, async (px) => {
      conferir(); if (morreu) await fim;
      if (!ff.stdin!.write(px)) await new Promise<void>((r) => { avisarDreno = r; });
    }, (feito) => avisar({ tipo: 'progresso', etapa: 'imagem', feito, total }));
    avisar({ tipo: 'progresso', etapa: 'final', feito: total, total });
    ff.stdin!.end();
    await fim;
    fs.renameSync(parcial, ped.saida);
    return { duracao: total / QPS, bytes: fs.statSync(ped.saida).size };
  } finally {
    parar = null;
    // no Windows o arquivo pode ficar preso por instantes depois que o FFmpeg fecha
    for (const f of [parcial, som]) for (let i = 0; i < 20; i++) { try { fs.rmSync(f, { force: true }); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
  }
}

if (process.send) {
  process.on('message', async (ped: PedidoExportacao | 'cancelar') => {
    if (ped === 'cancelar') return cancelar();
    const avisar = (a: Aviso) => { try { process.send!(a); } catch { /* o servidor fechou */ } };
    try { const r = await exportar(ped, avisar); process.send!({ tipo: 'pronto', ...r }, () => process.exit(0)); }
    catch (e) { if (cancelado) process.exit(3); process.send!({ tipo: 'erro', mensagem: (e as Error).message }, () => process.exit(1)); }
  });
  process.on('disconnect', () => { cancelar(); setTimeout(() => process.exit(2), 1500); });
}
