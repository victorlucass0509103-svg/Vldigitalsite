// Conversa com o FFmpeg: acha o programa, mede arquivos, decodifica e converte.
import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { PROGRAMAS, RAIZ } from './caminhos.ts';

let achado: string | null | undefined;
export function caminhoFfmpeg(): string | null {
  if (achado !== undefined) return achado;
  const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const opcoes = [process.env.FFMPEG_CAMINHO, path.join(PROGRAMAS, 'ffmpeg', exe)];
  try { opcoes.push(createRequire(path.join(RAIZ, 'package.json'))('ffmpeg-static') as string); } catch { /* pacote ausente */ }
  opcoes.push('ffmpeg');
  for (const o of opcoes) {
    if (!o || (o !== 'ffmpeg' && !fs.existsSync(o))) continue;
    const r = spawnSync(o, ['-version'], { windowsHide: true });
    if (r.status === 0) return (achado = o);
  }
  return (achado = null);
}
export function exigirFfmpeg(): string { const f = caminhoFfmpeg(); if (!f) throw new Error('O FFmpeg não foi encontrado. Abra o INICIAR.bat outra vez para baixá-lo.'); return f; }

export interface Rodada { processo: ChildProcess; fim: Promise<Buffer> }
export function rodar(args: string[], op: { entrada?: Buffer | Uint8Array; aoErro?: (linha: string) => void; guardar?: boolean } = {}): Rodada {
  const processo = spawn(exigirFfmpeg(), ['-hide_banner', '-nostdin', ...args].filter((a, i) => !(a === '-nostdin' && op.entrada && i === 1)), { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  const partes: Buffer[] = []; let erro = '';
  processo.stdout!.on('data', (d: Buffer) => { if (op.guardar !== false) partes.push(d); });
  processo.stderr!.on('data', (d: Buffer) => { const s = d.toString('utf8'); erro = (erro + s).slice(-6000); op.aoErro?.(s); });
  processo.stdin!.on('error', () => {});
  if (op.entrada) processo.stdin!.end(op.entrada); else processo.stdin!.end();
  const fim = new Promise<Buffer>((ok, nao) => {
    processo.on('error', nao);
    processo.on('close', (c, sinal) => (c === 0 ? ok(Buffer.concat(partes)) : nao(Object.assign(new Error(resumoErro(erro) || `FFmpeg terminou com código ${c ?? sinal}`), { detalhe: erro }))));
  });
  return { processo, fim };
}
const resumoErro = (e: string) => e.split(/\r?\n/).filter((l) => /error|invalid|could not|no such|failed|denied|unknown/i.test(l)).slice(-2).join(' ').slice(0, 300);

export interface Sondagem { duracao: number; largura?: number; altura?: number; giro: number; qps?: number; temVideo: boolean; temAudio: boolean; codec?: string; /** curva de brilho, quando o vídeo é HDR */ hdr?: string }
/** Lê as informações do arquivo pela saída do próprio FFmpeg (dispensa o ffprobe). */
export async function sondar(arquivo: string): Promise<Sondagem> {
  let txt = '';
  const p = spawn(exigirFfmpeg(), ['-hide_banner', '-nostdin', '-i', arquivo], { windowsHide: true });
  p.stderr.on('data', (d) => { txt += d; });
  await new Promise((ok, nao) => { p.on('close', ok); p.on('error', nao); });
  const d = txt.match(/Duration: (\d+):(\d+):([\d.]+)/), v = txt.match(/Stream #.*Video: (.*)/), a = /Stream #.*Audio: /.test(txt);
  const tam = v?.[1].match(/[ ,](\d{2,5})x(\d{2,5})/), giro = txt.match(/rotation of (-?[\d.]+) degrees/) ?? txt.match(/rotate\s*:\s*(-?\d+)/);
  if (!v && !a) throw new Error('Este arquivo não tem imagem nem som que o editor consiga ler.');
  return { duracao: d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : 0, largura: tam ? +tam[1] : undefined, altura: tam ? +tam[2] : undefined, giro: giro ? Math.round(+giro[1]) : 0, qps: Number(v?.[1].match(/([\d.]+) fps/)?.[1]) || undefined, temVideo: !!v && !/attached pic/.test(v[1]), temAudio: a, codec: v?.[1].split(/[ ,(]/)[0], hdr: v?.[1].match(/arib-std-b67|smpte2084/)?.[0] };
}

/** Devolve amostras de 32 bits, um vetor por canal. `daImagem`: conta o tempo desde o começo do vídeo, mesmo que o som comece depois. */
export async function decodificar(arquivo: string, canais: 1 | 2, sr = 48000, daImagem = false): Promise<Float32Array[]> {
  const b = await rodar(['-v', 'error', '-i', arquivo, '-map', '0:a:0', ...(daImagem ? ['-af', `aresample=${sr}:async=1:first_pts=0`] : []), '-ac', String(canais), '-ar', String(sr), '-f', 'f32le', 'pipe:1']).fim;
  return separar(b, canais);
}
export async function reamostrarBruto(x: Float32Array, de: number, para = 48000): Promise<Float32Array> {
  if (de === para) return x;
  const b = await rodar(['-v', 'error', '-f', 'f32le', '-ar', String(de), '-ac', '1', '-i', 'pipe:0', '-ar', String(para), '-f', 'f32le', 'pipe:1'], { entrada: Buffer.from(x.buffer, x.byteOffset, x.byteLength) }).fim;
  return separar(b, 1)[0];
}
function separar(b: Buffer, canais: number): Float32Array[] {
  const n = Math.floor(b.length / 4 / canais), saida = Array.from({ length: canais }, () => new Float32Array(n)), dv = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + n * canais * 4));
  for (let i = 0; i < n; i++) for (let c = 0; c < canais; c++) saida[c][i] = dv[i * canais + c];
  return saida;
}

export function wav(canais: Float32Array[], sr = 48000): Buffer {
  const n = canais[0].length, c = canais.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  const x = new Int16Array(b.buffer, b.byteOffset + 44, n * c);
  for (let i = 0, o = 0; i < n; i++) for (let k = 0; k < c; k++) x[o++] = Math.max(-32768, Math.min(32767, Math.round(canais[k][i] * 32767)));
  return b;
}
