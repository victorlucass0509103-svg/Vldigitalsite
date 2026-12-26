// Entrada de fotos, vídeos e sons no iPhone: prepara o mesmo que o computador prepara, sem enviar nada para fora.
import { envelope, nivelarVoz, trechosDeFala } from '../../../motor/audio.ts';
import { novoId } from '../../../motor/padroes.ts';
import { type PedidoRecorte, recortarPixels } from '../../../motor/recorte.ts';
import type { Midia, OrigemMidia } from '../../../motor/tipos.ts';
import { prepararMusica, prepararVoz, wavBytes } from '../../../motor/voz.ts';
import { ErroApi } from '../nucleo/erros.ts';
import { apagarPrefixo, gravarBlob, lerBlob } from './banco.ts';
import { criarVideo, desenharQuadro, irPara, paraBlob, quadroEm, tela } from './video.ts';

/** Vídeos mais longos que isso estouram a memória do Safari no iPhone. */
export const LIMITE_VIDEO = 180;
const andamento = new Map<string, Midia>();
export const midiaEmAndamento = (pid: string, id: string) => andamento.get(`${pid}/${id}`);

const chave = (pid: string, caminho: string) => `${pid}/${caminho}`;
export const guardarArquivo = (pid: string, caminho: string, b: Blob) => gravarBlob('arquivos', chave(pid, caminho), b);
export const lerArquivo = (pid: string, caminho: string) => lerBlob('arquivos', chave(pid, caminho));
export const apagarArquivos = (pid: string) => apagarPrefixo('arquivos', `${pid}/`);

let decodificador: AudioContext | null = null;
/** Decodifica um som em 48 kHz, que é a taxa usada pela montagem. */
export function decodificar(ab: ArrayBuffer): Promise<AudioBuffer> { decodificador ??= new AudioContext({ sampleRate: 48000 }); return decodificador.decodeAudioData(ab); }
const mono = (b: AudioBuffer): Float32Array => {
  const a = b.getChannelData(0), o = new Float32Array(a.length);
  if (b.numberOfChannels < 2) { o.set(a); return o; }
  const c = b.getChannelData(1); for (let i = 0; i < a.length; i++) o[i] = (a[i] + c[i]) / 2; return o;
};
const estereo = (b: AudioBuffer): Float32Array[] => [new Float32Array(b.getChannelData(0)), new Float32Array(b.numberOfChannels > 1 ? b.getChannelData(1) : b.getChannelData(0))];

/** Reconhece o tipo pelos primeiros bytes; o nome e o tipo do arquivo só entram quando os bytes não bastam. */
export async function tipoDoArquivo(arq: File): Promise<'imagem' | 'video' | 'audio' | null> {
  const b = new Uint8Array(await arq.slice(0, 16).arrayBuffer()), t = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));
  if (b[0] === 0xff && b[1] === 0xd8) return 'imagem';
  if (t(1, 3) === 'PNG' || t(0, 3) === 'GIF' || t(0, 2) === 'BM') return 'imagem';
  if (t(0, 4) === 'RIFF') return t(8, 4) === 'WEBP' ? 'imagem' : t(8, 4) === 'WAVE' ? 'audio' : null;
  if (t(4, 4) === 'ftyp') { const m = t(8, 4); if (/^(heic|heix|hevc|mif1|msf1|avif|avis)$/i.test(m)) return 'imagem'; if (/^(M4A|M4B|M4P)/i.test(m)) return 'audio'; return 'video'; }
  if (t(0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) || t(0, 4) === 'fLaC' || t(0, 4) === 'OggS') return 'audio';
  if (t(0, 4) === '\x1a\x45\xdf\xa3') return 'video';
  if (arq.type.startsWith('image/')) return 'imagem'; if (arq.type.startsWith('video/')) return 'video'; if (arq.type.startsWith('audio/')) return 'audio';
  return null;
}

export interface OpcoesMidia { nome: string; origem?: OrigemMidia; papel?: 'voz' | 'musica'; produtoId?: string }
const mensagemDe = (e: unknown, nome: string) => (e instanceof ErroApi ? e.message : `Não consegui preparar “${nome}”. ${e instanceof Error ? e.message : ''}`.trim());

/** Começa a preparar o arquivo e devolve logo a mídia em andamento; quem chama acompanha até ficar pronta. */
export async function iniciarImportacao(pid: string, arq: File, o: OpcoesMidia): Promise<Midia> {
  const nome = (o.nome || arq.name || 'arquivo').normalize('NFC').slice(0, 120), id = novoId('m'), tipo = await tipoDoArquivo(arq);
  if (!tipo) throw new ErroApi(415, `Não consegui ler “${nome}”. Use JPG, PNG, HEIC, MOV, MP4, M4A, MP3 ou WAV.`);
  const base: Midia = { id, tipo, nome, arquivo: '', origem: o.origem ?? 'enviada', produtoId: o.produtoId, estado: 'processando', progresso: 0 };
  andamento.set(`${pid}/${id}`, base);
  void processar(pid, base, arq, o).then((m) => andamento.set(`${pid}/${id}`, m)).catch((e) => andamento.set(`${pid}/${id}`, { ...base, estado: 'erro', erro: mensagemDe(e, nome), progresso: 1 }));
  return base;
}
function processar(pid: string, base: Midia, arq: File, o: OpcoesMidia): Promise<Midia> {
  if (base.tipo === 'imagem') return processarImagem(pid, base, arq);
  if (base.tipo === 'video') return processarVideo(pid, base, arq);
  return processarAudio(pid, base, arq, o.papel ?? 'voz');
}

function temTransparencia(c: HTMLCanvasElement): boolean {
  const s = tela(64, 64), x = s.getContext('2d', { willReadFrequently: true })!; x.drawImage(c, 0, 0, 64, 64);
  const d = x.getImageData(0, 0, 64, 64).data; let t = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 230) t++;
  return t > 40;
}
/** Reduz a tela para caber em `maior` pixels no lado mais comprido. */
function redimensionar(c: HTMLCanvasElement, maior: number): HTMLCanvasElement {
  const k = Math.min(1, maior / Math.max(c.width, c.height)), s = tela(c.width * k, c.height * k);
  s.getContext('2d')!.drawImage(c, 0, 0, s.width, s.height); return s;
}

async function processarImagem(pid: string, base: Midia, arq: File): Promise<Midia> {
  const url = URL.createObjectURL(arq);
  try {
    const img = new Image(); img.src = url;
    await img.decode().catch(() => { throw new ErroApi(415, `Não consegui abrir “${base.nome}”. Se for HEIC e não abrir, exporte a foto como JPG no iPhone.`); });
    const k = Math.min(1, 2160 / Math.max(img.naturalWidth, img.naturalHeight)), W = Math.round(img.naturalWidth * k), H = Math.round(img.naturalHeight * k);
    const c = tela(W, H); c.getContext('2d')!.drawImage(img, 0, 0, W, H);
    const transp = temTransparencia(c), px = `midias/${base.id}-proxy.${transp ? 'png' : 'jpg'}`, mini = `midias/${base.id}-mini.png`;
    await guardarArquivo(pid, px, await paraBlob(c, transp ? 'image/png' : 'image/jpeg', 0.92));
    await guardarArquivo(pid, mini, await paraBlob(redimensionar(c, 320), 'image/png'));
    return { ...base, arquivo: px, proxy: px, miniatura: mini, largura: W, altura: H, temTransparencia: transp, estado: 'pronta', progresso: 1 };
  } finally { URL.revokeObjectURL(url); }
}

async function sonDoVideo(arq: File): Promise<Float32Array | null> {
  try { const m = mono(await decodificar(await arq.arrayBuffer())); return m.length > 480 ? m : null; } catch { return null; }
}
async function processarVideo(pid: string, base: Midia, arq: File): Promise<Midia> {
  const ext = (arq.name.match(/\.[a-z0-9]{1,5}$/i)?.[0] ?? '.mov').toLowerCase(), original = `midias/${base.id}${ext}`;
  const url = URL.createObjectURL(arq);
  try {
    const v = await criarVideo(url), dur = v.duration;
    if (!(dur > 0)) throw new ErroApi(415, `Não consegui ler a duração de “${base.nome}”.`);
    if (dur > LIMITE_VIDEO) throw new ErroApi(413, `“${base.nome}” tem mais de ${LIMITE_VIDEO / 60} minutos. No iPhone, corte o trecho antes de enviar.`);
    const W = v.videoWidth, H = v.videoHeight;
    // o próprio arquivo é a versão de trabalho: o Safari já o toca e o desenha sem recodificar
    await guardarArquivo(pid, original, arq);
    const mh = 480, mw = Math.round((W * mh) / H / 2) * 2;
    await guardarArquivo(pid, `midias/${base.id}-mini.jpg`, await paraBlob(await quadroEm(v, Math.min(0.1, dur / 3), mw, mh), 'image/jpeg', 0.85));
    const uh = 960, uw = Math.round((W * uh) / H / 2) * 2;
    await guardarArquivo(pid, `midias/${base.id}-fim.jpg`, await paraBlob(await quadroEm(v, Math.max(0, dur - 0.2), uw, uh), 'image/jpeg', 0.85));
    // uma miniatura por segundo (no máximo 60), em uma só faixa
    const n = Math.max(1, Math.min(60, Math.ceil(dur))), passo = dur / n, faixa = tela(108 * n, 192), fx = faixa.getContext('2d')!;
    for (let i = 0; i < n; i++) { await irPara(v, i * passo); const q = tela(108, 192); desenharQuadro(v, q); fx.drawImage(q, i * 108, 0); }
    await guardarArquivo(pid, `midias/${base.id}-tira.jpg`, await paraBlob(faixa, 'image/jpeg', 0.7));
    // som: o mesmo tratamento do computador, com os trechos de fala marcados para a montagem
    const som = await sonDoVideo(arq), audio: Partial<Midia> = {};
    if (som) {
      const n48 = Math.round(dur * 48000), z = new Float32Array(n48); z.set(nivelarVoz(som, 48000).subarray(0, n48));
      const ts = trechosDeFala(z, 48000);
      await guardarArquivo(pid, `midias/${base.id}-som.wav`, new Blob([wavBytes([z]) as BlobPart], { type: 'audio/wav' }));
      Object.assign(audio, { audio: `midias/${base.id}-som.wav`, envelope: envelope(z, 48000), trechosFala: ts, falaDe: ts[0]?.[0], falaAte: ts[ts.length - 1]?.[1] });
    }
    return { ...base, tipo: 'video', arquivo: original, proxy: original, duracao: dur, largura: W, altura: H, miniatura: `midias/${base.id}-mini.jpg`, ultimoQuadro: `midias/${base.id}-fim.jpg`, tira: { arquivo: `midias/${base.id}-tira.jpg`, quadros: n, passo }, temAudio: !!som, ...audio, estado: 'pronta', progresso: 1 };
  } finally { URL.revokeObjectURL(url); }
}

async function processarAudio(pid: string, base: Midia, arq: File, papel: 'voz' | 'musica'): Promise<Midia> {
  let buf: AudioBuffer;
  try { buf = await decodificar(await arq.arrayBuffer()); } catch { throw new ErroApi(415, `Não encontrei som em “${base.nome}”.`); }
  const arquivo = `midias/${base.id}-som.wav`;
  if (papel === 'musica') {
    const cs = prepararMusica(estereo(buf));
    await guardarArquivo(pid, arquivo, new Blob([wavBytes(cs) as BlobPart], { type: 'audio/wav' }));
    return { ...base, tipo: 'audio', audio: arquivo, arquivo, temAudio: true, duracao: cs[0].length / 48000, envelope: envelope(cs[0], 48000, 4), estado: 'pronta', progresso: 1 };
  }
  const p = prepararVoz(mono(buf), true);
  if (p.duracao < 0.12) throw new ErroApi(415, `Não encontrei fala em “${base.nome}”.`);
  await guardarArquivo(pid, arquivo, new Blob([wavBytes([p.x]) as BlobPart], { type: 'audio/wav' }));
  return { ...base, tipo: 'audio', audio: arquivo, arquivo, temAudio: true, duracao: p.duracao, envelope: p.envelope, falaDe: p.falaDe, falaAte: p.falaAte, estado: 'pronta', progresso: 1 };
}

/** O recorte roda sobre a versão da foto que já está guardada, com o mesmo cálculo do computador. */
async function recortarArquivo(pid: string, m: Midia, o: PedidoRecorte) {
  const b = await lerArquivo(pid, m.proxy ?? m.arquivo); if (!b) throw new ErroApi(404, 'A foto não está mais guardada neste iPhone.');
  const url = URL.createObjectURL(b);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, 1300 / Math.max(img.naturalWidth, img.naturalHeight)), W = Math.max(8, Math.round(img.naturalWidth * k)), H = Math.max(8, Math.round(img.naturalHeight * k));
    const c = tela(W, H), x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0, W, H);
    const dados = x.getImageData(0, 0, W, H), r = recortarPixels(dados.data, W, H, o);
    for (let i = 0; i < W * H; i++) dados.data[i * 4 + 3] = Math.round(r.alfa[i] * 255);
    x.putImageData(dados, 0, 0);
    const w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1, s = tela(w, h);
    s.getContext('2d')!.drawImage(c, r.x0, r.y0, w, h, 0, 0, w, h);
    return { tela: s, largura: w, altura: h, confianca: r.confianca, aviso: r.aviso };
  } finally { URL.revokeObjectURL(url); }
}
/** Como ficaria o recorte (sem gravar nada no projeto). */
export async function previaRecorte(pid: string, m: Midia, o: PedidoRecorte) {
  if (m.tipo !== 'imagem') throw new ErroApi(400, 'O recorte funciona com fotos.');
  const r = await recortarArquivo(pid, m, { ...o, inteiro: true });
  return { blob: await paraBlob(r.tela, 'image/png'), confianca: r.confianca, aviso: r.aviso };
}
/** Grava o recorte como uma nova foto do produto. */
export async function recortarMidia(pid: string, m: Midia, o: PedidoRecorte) {
  if (m.tipo !== 'imagem') throw new ErroApi(400, 'O recorte funciona com fotos.');
  const r = await recortarArquivo(pid, m, { ...o, inteiro: false }), id = novoId('m'), f = `midias/${id}.png`, mini = `midias/${id}-mini.png`;
  await guardarArquivo(pid, f, await paraBlob(r.tela, 'image/png'));
  await guardarArquivo(pid, mini, await paraBlob(redimensionar(r.tela, 320), 'image/png'));
  const midia: Midia = { id, tipo: 'imagem', nome: `Recorte de ${m.nome}`, arquivo: f, proxy: f, miniatura: mini, largura: r.largura, altura: r.altura, temTransparencia: true, origem: 'recorte', produtoId: m.produtoId, estado: 'pronta', progresso: 1 };
  return { midia, confianca: r.confianca, aviso: r.aviso };
}
