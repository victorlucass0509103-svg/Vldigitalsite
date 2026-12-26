// Entrada de fotos, vídeos e áudios. O original é guardado; a prévia e a exportação usam uma versão normalizada.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { envelope, nivelarVoz, trechosDeFala } from '../motor/audio.ts';
import { novoId } from '../motor/padroes.ts';
import type { Midia, OrigemMidia } from '../motor/tipos.ts';
import { dentro } from './caminhos.ts';
import { decodificar, rodar, sondar, wav } from './ffmpeg.ts';
import { Falha, gravarAtomico, pastaProjeto } from './projetos.ts';
import { type PedidoRecorte, recortar } from './recorte.ts';
import { vozDeAmostras, vozDeArquivo } from './voz-pronta.ts';

const DURACAO_MAX = 600;
type TipoArquivo = 'imagem' | 'heic' | 'outro';
function assinatura(f: string): TipoArquivo {
  const b = Buffer.alloc(16), fd = fs.openSync(f, 'r'); fs.readSync(fd, b, 0, 16, 0); fs.closeSync(fd);
  if (b[0] === 0xff && b[1] === 0xd8) return 'imagem'; if (b.toString('latin1', 1, 4) === 'PNG') return 'imagem'; if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'imagem'; if (/^GIF8|^BM/.test(b.toString('latin1', 0, 4))) return 'imagem';
  const m = b.toString('latin1', 4, 12); if (/^ftypavi[fs]/.test(m)) return 'imagem'; if (/^ftyp(heic|heix|hevc|mif1|msf1)/.test(m)) return 'heic'; return 'outro';
}
/** Lê a orientação gravada pela câmera em fotos JPEG. */
function orientacao(b: Buffer): number {
  if (b[0] !== 0xff || b[1] !== 0xd8) return 1; let i = 2;
  while (i + 10 < b.length && b[i] === 0xff) { const t = b[i + 1], n = b.readUInt16BE(i + 2); if (t === 0xe1 && b.toString('latin1', i + 4, i + 8) === 'Exif') { const o = i + 10, le = b.toString('latin1', o, o + 2) === 'II', u16 = (p: number) => (le ? b.readUInt16LE(p) : b.readUInt16BE(p)), u32 = (p: number) => (le ? b.readUInt32LE(p) : b.readUInt32BE(p)), d = o + u32(o + 4); if (d + 2 > b.length) return 1; for (let k = 0, q = u16(d); k < q; k++) { const e = d + 2 + k * 12; if (e + 10 > b.length) return 1; if (u16(e) === 0x0112) return u16(e + 8); } return 1; } if (t === 0xda) break; i += 2 + n; }
  return 1;
}

const andamento = new Map<string, Midia>();
const lateral = (pid: string, id: string) => path.join(pastaProjeto(pid), 'midias', `${id}.json`);
const registrar = (pid: string, m: Midia) => { andamento.set(`${pid}/${m.id}`, m); if (m.estado !== 'processando') gravarAtomico(lateral(pid, m.id), JSON.stringify(m)); return m; };
export function lerMidia(pid: string, id: string): Midia {
  if (!/^[\w-]{3,80}$/.test(id)) throw new Falha(400, 'Mídia inválida.');
  const a = andamento.get(`${pid}/${id}`); if (a) return a;
  const f = lateral(pid, id); if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8')) as Midia;
  throw new Falha(404, 'Mídia não encontrada.');
}
const extensao = (n: string) => (path.extname(n).toLowerCase().match(/^\.[a-z0-9]{1,5}$/)?.[0] ?? '.bin');

export interface OpcoesEntrada { nome: string; origem?: OrigemMidia; papel?: 'voz' | 'musica'; produtoId?: string }
export async function importarMidia(pid: string, fluxo: Readable, o: OpcoesEntrada): Promise<Midia> {
  const dir = path.join(pastaProjeto(pid), 'midias'); fs.mkdirSync(dir, { recursive: true });
  const id = novoId('m'), nome = path.basename(o.nome || 'arquivo').normalize('NFC').slice(0, 120), arq = `${id}${extensao(nome)}`, alvo = path.join(dir, arq);
  try { await pipeline(fluxo, fs.createWriteStream(alvo)); } catch (e) { fs.rmSync(alvo, { force: true }); throw new Falha(400, `O envio de “${nome}” foi interrompido.`, (e as Error).message); }
  if (!fs.statSync(alvo).size) { fs.rmSync(alvo, { force: true }); throw new Falha(400, `“${nome}” está vazio.`); }
  const base: Midia = { id, tipo: 'imagem', nome, arquivo: `midias/${arq}`, origem: o.origem ?? 'enviada', produtoId: o.produtoId, estado: 'processando', progresso: 0 }, tp = assinatura(alvo);
  if (tp === 'heic') { fs.rmSync(alvo, { force: true }); throw new Falha(415, `“${nome}” está em HEIC, e este navegador não abre o formato. Envie pelo próprio iPhone, que ela é convertida sozinha, ou exporte como JPG.`); }
  if (tp === 'imagem') return registrar(pid, await imagem(dir, base, alvo));
  let info; try { info = await sondar(alvo); } catch (e) { fs.rmSync(alvo, { force: true }); throw new Falha(415, `Não consegui ler “${nome}”. Use JPG, PNG, WebP, MP4, MOV, WebM, MP3, WAV ou M4A.`, (e as Error).message); }
  if (info.duracao > DURACAO_MAX) { fs.rmSync(alvo, { force: true }); throw new Falha(413, `“${nome}” tem mais de ${DURACAO_MAX / 60} minutos. Corte o trecho antes de enviar.`); }
  const m: Midia = { ...base, tipo: info.temVideo ? 'video' : 'audio', duracao: info.duracao || undefined }; registrar(pid, m);
  void (info.temVideo ? video(pid, dir, m, alvo, info) : audio(dir, m, alvo, o.papel ?? 'voz')).then((r) => registrar(pid, r)).catch((e) => registrar(pid, { ...m, estado: 'erro', erro: `Não consegui preparar “${nome}”: ${(e as Error).message}` }));
  return m;
}

async function imagem(dir: string, m: Midia, alvo: string): Promise<Midia> {
  const b = fs.readFileSync(alvo); let img; try { img = await loadImage(b); } catch { fs.rmSync(alvo, { force: true }); throw new Falha(415, `“${m.nome}” não é uma imagem válida.`); }
  const o = orientacao(b), deitada = o >= 5, k = Math.min(1, 2160 / Math.max(img.width, img.height)), iw = Math.round(img.width * k), ih = Math.round(img.height * k), W = deitada ? ih : iw, H = deitada ? iw : ih, c = createCanvas(W, H), x = c.getContext('2d');
  // o decodificador já aplica a orientação em alguns formatos; só gira se as medidas ainda estiverem trocadas
  if (o > 1) { const T: Record<number, [number, number, number, number, number, number]> = { 2: [-1, 0, 0, 1, W, 0], 3: [-1, 0, 0, -1, W, H], 4: [1, 0, 0, -1, 0, H], 5: [0, 1, 1, 0, 0, 0], 6: [0, 1, -1, 0, W, 0], 7: [0, -1, -1, 0, W, H], 8: [0, -1, 1, 0, 0, H] }; if (T[o]) x.setTransform(...T[o]); }
  x.drawImage(img, 0, 0, iw, ih); x.setTransform(1, 0, 0, 1, 0, 0);
  const amostra = createCanvas(64, 64), ax = amostra.getContext('2d'); ax.drawImage(c, 0, 0, 64, 64); const d = ax.getImageData(0, 0, 64, 64).data; let t = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 230) t++;
  const transp = t > 40, px = `${m.id}-proxy.${transp ? 'png' : 'jpg'}`; fs.writeFileSync(path.join(dir, px), transp ? c.toBuffer('image/png') : c.toBuffer('image/jpeg', 92));
  return { ...m, tipo: 'imagem', proxy: `midias/${px}`, miniatura: await miniaturaDe(dir, m.id, c, W, H), largura: W, altura: H, temTransparencia: transp, estado: 'pronta', progresso: 1 };
}
async function miniaturaDe(dir: string, id: string, c: Parameters<ReturnType<ReturnType<typeof createCanvas>['getContext']>['drawImage']>[0], W: number, H: number) { const k = 320 / Math.max(W, H), s = createCanvas(Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k))), x = s.getContext('2d'); x.drawImage(c, 0, 0, s.width, s.height); const f = `${id}-mini.png`; fs.writeFileSync(path.join(dir, f), s.toBuffer('image/png')); return `midias/${f}`; }

/** Celulares gravam em HDR (BT.2020). Sem esta conversão, o branco vira cinza e a pele desbota. 203 nits é o branco de referência; acima dele, o brilho é suavizado. */
const paraSdr = (curva: string) => `zscale=tin=${curva}:pin=bt2020:min=bt2020nc:t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:param=0.8:desat=0:peak=5,zscale=t=bt709:m=bt709:r=tv,`;

async function video(pid: string, dir: string, m: Midia, alvo: string, info: Awaited<ReturnType<typeof sondar>>): Promise<Midia> {
  const px = `${m.id}-proxy.mp4`, total = Math.max(0.1, info.duracao);
  // cobre 1080x1920 sem ampliar; fps constante para a prévia e o arquivo final mostrarem os mesmos quadros
  await rodar(['-y', '-i', alvo, '-map', '0:v:0', '-an', '-vf', `scale='if(gt(a,9/16),-2,min(1080,iw))':'if(gt(a,9/16),min(1920,ih),-2)':flags=bicubic,fps=30:start_time=0,${info.hdr ? paraSdr(info.hdr) : ''}setsar=1,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-g', '15', '-keyint_min', '15', '-sc_threshold', '0', '-map_metadata', '-1', '-movflags', '+faststart', path.join(dir, px)], { guardar: false, aoErro: (s) => { const t = s.match(/time=(\d+):(\d+):([\d.]+)/g)?.pop()?.match(/(\d+):(\d+):([\d.]+)/); if (t) andamento.set(`${pid}/${m.id}`, { ...m, progresso: Math.min(0.95, (+t[1] * 3600 + +t[2] * 60 + +t[3]) / total) }); } }).fim;
  const pi = await sondar(path.join(dir, px)), dur = pi.duracao, r: Midia = { ...m, tipo: 'video', proxy: `midias/${px}`, largura: pi.largura, altura: pi.altura, duracao: dur, temAudio: info.temAudio, estado: 'pronta', progresso: 1 };
  if (info.temAudio) { const [x] = await decodificar(alvo, 1, 48000, true); if (x.length > 480) { const y = nivelarVoz(x, 48000), w = `${m.id}-som.wav`, n = Math.round(dur * 48000), z = new Float32Array(n); z.set(y.subarray(0, n)); fs.writeFileSync(path.join(dir, w), wav([z])); const ts = trechosDeFala(z, 48000); Object.assign(r, { audio: `midias/${w}`, envelope: envelope(z, 48000), trechosFala: ts, falaDe: ts[0]?.[0], falaAte: ts[ts.length - 1]?.[1] }); } else r.temAudio = false; }
  const mini = `${m.id}-mini.jpg`, ult = `${m.id}-fim.jpg`;
  await rodar(['-v', 'error', '-y', '-ss', String(Math.min(0.1, dur / 3)), '-i', path.join(dir, px), '-frames:v', '1', '-vf', 'scale=-2:480', path.join(dir, mini)]).fim;
  await rodar(['-v', 'error', '-y', '-sseof', '-0.2', '-i', path.join(dir, px), '-update', '1', '-q:v', '3', path.join(dir, ult)]).fim;
  const n = Math.max(1, Math.min(60, Math.ceil(dur))), passo = dur / n, tira = `${m.id}-tira.jpg`;
  await rodar(['-v', 'error', '-y', '-i', path.join(dir, px), '-vf', `fps=${1 / passo}:start_time=0:round=down,scale=108:192:force_original_aspect_ratio=increase,crop=108:192,tile=${n}x1`, '-frames:v', '1', '-q:v', '4', path.join(dir, tira)]).fim.catch(() => null);
  return { ...r, ...(fs.existsSync(path.join(dir, tira)) ? { tira: { arquivo: `midias/${tira}`, quadros: n, passo } } : {}), miniatura: `midias/${mini}`, ultimoQuadro: fs.existsSync(path.join(dir, ult)) ? `midias/${ult}` : undefined };
}
async function audio(dir: string, m: Midia, alvo: string, papel: 'voz' | 'musica'): Promise<Midia> {
  const w = `${m.id}-som.wav`;
  if (papel === 'musica') { const cs = await decodificar(alvo, 2); let s = 0; for (const v of cs[0]) s += v * v; const g = Math.min(4, 0.1 / Math.max(1e-4, Math.sqrt(s / cs[0].length))); for (const c of cs) for (let i = 0; i < c.length; i++) c[i] = Math.max(-0.95, Math.min(0.95, c[i] * g)); fs.writeFileSync(path.join(dir, w), wav(cs)); return { ...m, audio: `midias/${w}`, temAudio: true, duracao: cs[0].length / 48000, envelope: envelope(cs[0], 48000, 4), estado: 'pronta', progresso: 1 }; }
  const v = await vozDeArquivo(alvo, path.join(dir, w), true); if (v.duracao < 0.12) throw new Error('não encontrei som neste arquivo');
  return { ...m, tipo: 'audio', audio: `midias/${w}`, temAudio: true, duracao: v.duracao, envelope: v.envelope, falaDe: v.falaDe, falaAte: v.falaAte, estado: 'pronta', progresso: 1 };
}

export async function midiaDeVoz(pid: string, x: Float32Array, sr: number, fala: NonNullable<Midia['fala']>): Promise<Midia> {
  const { texto } = fala;
  const dir = path.join(pastaProjeto(pid), 'midias'); fs.mkdirSync(dir, { recursive: true }); const id = novoId('m'), f = `${id}-som.wav`, v = await vozDeAmostras(x, sr, path.join(dir, f));
  return registrar(pid, { id, tipo: 'audio', nome: `Voz: ${texto.slice(0, 60)}`, arquivo: `midias/${f}`, audio: `midias/${f}`, temAudio: true, duracao: v.duracao, envelope: v.envelope, falaDe: v.falaDe, falaAte: v.falaAte, fala, origem: 'sintese', estado: 'pronta', progresso: 1 });
}
/** Só mostra como ficaria; não grava nada no projeto. */
export async function previaDoRecorte(pid: string, id: string, o: PedidoRecorte) { const m = lerMidia(pid, id); if (m.tipo !== 'imagem') throw new Falha(400, 'O recorte funciona com fotos.'); return recortar(dentro(pastaProjeto(pid), m.proxy ?? m.arquivo), { ...o, inteiro: true }); }
export async function recortarMidia(pid: string, id: string, o: PedidoRecorte): Promise<{ midia: Midia; confianca: number; aviso?: string }> {
  const m = lerMidia(pid, id); if (m.tipo !== 'imagem') throw new Falha(400, 'O recorte funciona com fotos.');
  const dir = path.join(pastaProjeto(pid), 'midias'), r = await recortar(dentro(pastaProjeto(pid), m.proxy ?? m.arquivo), o), novo = novoId('m'), f = `${novo}.png`; fs.writeFileSync(path.join(dir, f), r.png);
  const img = await loadImage(r.png);
  return { midia: registrar(pid, { id: novo, tipo: 'imagem', nome: `Recorte de ${m.nome}`, arquivo: `midias/${f}`, proxy: `midias/${f}`, miniatura: await miniaturaDe(dir, novo, img as never, r.largura, r.altura), largura: r.largura, altura: r.altura, temTransparencia: true, origem: 'recorte', produtoId: m.produtoId, estado: 'pronta', progresso: 1 }), confianca: r.confianca, aviso: r.aviso };
}
