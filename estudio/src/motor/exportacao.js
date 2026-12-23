/* Exportação real: cada quadro é renderizado e codificado, sem gravar a tela. MP4 por WebCodecs; gravação em tempo real como alternativa. */
import { Palco } from './palco.js';
import { FORMATOS } from './composicao.js';

export const RESOLUCOES = { 720: '720p', 1080: '1080p', 2160: '4K' };
export const DESFOQUES = { 1: 'Sem desfoque', 4: 'Leve', 8: 'Cinema', 16: 'Máximo' };
export const TAXAS = { media: ['Menor arquivo', 0.55], alta: ['Alta', 1], maxima: ['Máxima', 1.8] };
const COR = { primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false }, NOMES = { avc1: 'H.264', vp09: 'VP9', av01: 'AV1', mp4a: 'AAC', opus: 'Opus' }, MUX = { avc1: 'avc', vp09: 'vp9', av01: 'av1', mp4a: 'aac', opus: 'opus' }, tag = c => c.codec.slice(0, 4);
/** Largura e altura finais: a resolução vale para o lado menor. */
export function medidas(formato, curto) { const F = FORMATOS[formato], k = curto / Math.min(F.W, F.H); return { W: Math.round(F.W * k / 8) * 8, H: Math.round(F.H * k / 2) * 2 }; }
export const temWebCodecs = () => 'VideoEncoder' in globalThis && 'VideoFrame' in globalThis;
// MessageChannel não sofre a pausa que setTimeout tem em abas de fundo.
const respirar = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
export const taxaDeBits = (W, H, fps, taxa = 'alta') => Math.round(Math.min(120e6, Math.max(3e6, W * H * fps * 0.21 * (fps > 30 ? 0.72 : 1) * TAXAS[taxa][1])));

/** Primeira configuração que codifica de verdade uma amostra: nem todo computador cumpre o que diz suportar. */
async function escolher(Classe, lista, amostra) {
  for (const cfg of lista) {
    let enc = null;
    try { if (!(await Classe.isConfigSupported(cfg)).supported) continue; let n = 0, falha = null; enc = new Classe({ output: () => { n++; }, error: e => { falha = e; } }); enc.configure(cfg); amostra(enc); await enc.flush(); if (n && !falha) return cfg; }
    catch (e) { /* tenta a próxima */ } finally { if (enc && enc.state !== 'closed') enc.close(); }
  }
  return null;
}
function configs(W, H, fps, taxa) {
  const mb = Math.ceil(W / 16) * Math.ceil(H / 16), nivel = mb <= 3600 ? (fps > 30 ? '20' : '1F') : mb <= 8192 ? '28' : mb <= 8704 ? '2A' : mb <= 22080 && mb * fps <= 589824 ? '32' : mb * fps <= 983040 ? '33' : '34', n = mb <= 8704 && mb > 3600 && mb * fps > 245760 ? '2A' : nivel, base = { width: W, height: H, framerate: fps, bitrate: taxaDeBits(W, H, fps, taxa), latencyMode: 'quality' }, l = [];
  // Até 1080p, por software primeiro: o resultado é igual em qualquer placa. Em 4K, a placa de vídeo é muito mais rápida.
  const modos = mb > 8704 ? ['prefer-hardware', 'no-preference', 'prefer-software'] : ['prefer-software', 'no-preference'];
  for (const hardwareAcceleration of modos) for (const p of ['6400', '4D00', '4200']) l.push({ ...base, codec: `avc1.${p}${n}`, hardwareAcceleration, avc: { format: 'avc' } });
  l.push({ ...base, codec: `vp09.00.${mb > 8704 ? '51' : '41'}.08` }); return l;
}
const quadroDe = (buf, W, H, i, fps) => new VideoFrame(buf, { format: 'I420', codedWidth: W, codedHeight: H, colorSpace: COR, timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
const blocoSom = (dados, pos) => new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: dados.length / 2, numberOfChannels: 2, timestamp: Math.round(pos * 1e6 / 48000), data: dados });
const memoria = new Map();
/** Codificador que será usado para este tamanho, ou null. O resultado fica guardado. */
export function codecDe(W, H, fps, taxa = 'alta') {
  const k = [W, H, fps, taxa].join(); if (!temWebCodecs()) return Promise.resolve(null);
  if (!memoria.has(k)) { const cinza = new Uint8Array(W * H * 3 / 2).fill(128); memoria.set(k, escolher(VideoEncoder, configs(W, H, fps, taxa), enc => { for (let i = 0; i < 2; i++) { const f = quadroDe(cinza, W, H, i, fps); enc.encode(f, { keyFrame: !i }); f.close(); } })); } return memoria.get(k);
}
export const nomeCodec = c => (c ? NOMES[tag(c)] || c.codec : '');
function codecSom() { if (!('AudioEncoder' in globalThis)) return null; return escolher(AudioEncoder, ['mp4a.40.2', 'opus'].map(codec => ({ codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 })), enc => { const d = blocoSom(new Float32Array(9600), 0); enc.encode(d); d.close(); }); }
/** Trecho da música que cobre [ini, fim] do vídeo. */
async function somDoTrecho(musica, total, ini, fim) { const b = await window.Som.mixar(musica, total), a = Math.floor(ini * 48000), n = Math.min(b.length - a, Math.ceil((fim - ini) * 48000)); return { length: n, canal: i => b.getChannelData(i).subarray(a, a + n) }; }

/** Exporta um trecho em MP4. `render` já criado pelo chamador. Devolve { blob, ext, avisos, info }. */
export async function exportarMp4({ comp, midias, render, batidas, musica, formato, curto = 1080, fps = 30, amostras = 8, taxa = 'alta', ini = 0, fim = comp.duracao, aoProgredir = () => {}, sinal }) {
  const cancelar = () => { if (sinal?.aborted) throw new DOMException('Exportação cancelada', 'AbortError'); }, { W, H } = medidas(formato, curto), avisos = [], total = Math.max(1, Math.round((fim - ini) * fps));
  if (Math.max(W, H) > render.maxLado) throw new Error(`Sua placa de vídeo não desenha em ${W}×${H}. Escolha uma resolução menor.`);
  const v = await codecDe(W, H, fps, taxa); if (!v) throw new Error('Este navegador não codifica vídeo neste tamanho. Tente 1080p, ou use o Chrome ou o Edge atualizado.');
  if (tag(v) !== 'avc1') avisos.push(`O navegador não tem H.264, então o vídeo saiu em ${nomeCodec(v)}. O Instagram pode recusar: exporte pelo Chrome ou Edge no Windows ou no Mac.`);
  let som = null, a = null; if (musica) { som = await somDoTrecho(musica, comp.duracao, ini, fim); a = await codecSom(); if (!a) { som = null; avisos.push('Este navegador não grava áudio: o vídeo saiu sem a música.'); } else if (tag(a) !== 'mp4a') avisos.push('O navegador não tem AAC, então a música saiu em Opus. Alguns aplicativos podem tocar sem som.'); }
  render.tamanho(W, H); const palco = new Palco({ render, midias, batidas }); let ve = null, ae = null;
  try {
    palco.usar(comp, formato); await palco.preparar(); cancelar(); if (render.perdido) throw new Error('A placa de vídeo reiniciou. Feche outras abas pesadas e tente de novo.');
    const { Muxer, ArrayBufferTarget } = window.Mp4Muxer, alvo = new ArrayBufferTarget(), mux = new Muxer({ target: alvo, fastStart: 'in-memory', firstTimestampBehavior: 'offset', video: { codec: MUX[tag(v)], width: W, height: H, frameRate: fps }, ...(som ? { audio: { codec: MUX[tag(a)], numberOfChannels: 2, sampleRate: 48000 } } : {}) });
    let falha = null, somDesde = null; const erro = e => { falha ||= e; }, saida = grava => (c, m) => { try { grava(c, m); } catch (e) { erro(e); } }; // sem isto, um erro na saída deixaria o arquivo incompleto em silêncio
    ve = new VideoEncoder({ output: saida((c, m) => mux.addVideoChunk(c, m)), error: erro }); ve.configure(v);
    if (som) { ae = new AudioEncoder({ output: saida((c, m) => { somDesde ??= c.timestamp; mux.addAudioChunk(c, m, c.timestamp - somDesde); }), error: erro }); ae.configure(a); }
    let pos = 0; const gravarSom = ate => { while (som && pos < som.length && pos / 48000 < ate) { const q = Math.min(4800, som.length - pos), d = new Float32Array(q * 2); d.set(som.canal(0).subarray(pos, pos + q), 0); d.set(som.canal(1).subarray(pos, pos + q), q); const ad = blocoSom(d, pos); ae.encode(ad); ad.close(); pos += q; } };
    const buf = new Uint8Array(W * H * 3 / 2), op = { sub: amostras, obturador: amostras > 1 ? 0.5 / fps : 0 }; let visto = 0;
    for (let i = 0; i < total; i++) {
      cancelar(); if (falha) throw falha; if (render.perdido) throw new Error('A placa de vídeo reiniciou no meio da exportação. Tente uma resolução menor ou menos desfoque.');
      render.yuv(palco, ini + i / fps, op, buf); const f = quadroDe(buf, W, H, i, fps); ve.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close(); gravarSom((i + 1) / fps);
      const agora = performance.now(); if (agora - visto > 400) { visto = agora; render.mostrar(); } aoProgredir((i + 1) / total);
      do { await respirar(); } while (ve.encodeQueueSize > 4 && !falha && !sinal?.aborted);
    }
    await ve.flush(); gravarSom(Infinity); if (ae) await ae.flush(); cancelar(); if (falha) throw falha; mux.finalize();
    if (palco.erros.size) avisos.push(`${palco.erros.size === 1 ? 'Uma camada não pôde' : palco.erros.size + ' camadas não puderam'} ser desenhada${palco.erros.size === 1 ? '' : 's'}: ${[...palco.erros.keys()].map(id => comp.camadas.find(c => c.id === id)?.nome).join(', ')}.`);
    const blob = new Blob([alvo.buffer], { type: 'video/mp4' }); if (!(await conferir(blob))) avisos.push('Este navegador não conseguiu abrir o vídeo para conferir. Assista ao arquivo antes de publicar.');
    return { blob, ext: 'mp4', avisos, info: { W, H, fps, quadros: total, codec: nomeCodec(v), som: som ? nomeCodec(a) : '' } };
  } finally { if (ve && ve.state !== 'closed') ve.close(); if (ae && ae.state !== 'closed') ae.close(); palco.liberar(); }
}

/** Abre o arquivo pronto como o tocador abriria. Um vídeo que não abre não pode ser entregue como pronto. */
export function conferir(blob) { return new Promise(ok => { const v = document.createElement('video'), u = URL.createObjectURL(blob), fim = r => { clearTimeout(t); v.removeAttribute('src'); URL.revokeObjectURL(u); ok(r); }, t = setTimeout(() => fim(false), 8000); v.muted = true; v.preload = 'auto'; v.onloadeddata = () => fim(v.videoWidth > 0); v.onerror = () => fim(false); v.src = u; }); }
// WebM primeiro: é o formato que os gravadores de navegador fecham com mais segurança. MP4 fica para o Safari antigo, que só tem ele.
export const tipoGravacao = () => ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4'].find(t => globalThis.MediaRecorder?.isTypeSupported(t)) || '';
/** Alternativa sem WebCodecs: grava o canvas em tempo real. A fluidez depende da velocidade do computador. */
export async function gravarAoVivo({ comp, midias, render, batidas, musica, formato, curto = 1080, fps = 30, taxa = 'alta', ini = 0, fim = comp.duracao, aoProgredir = () => {}, sinal }) {
  const tipo = tipoGravacao(); if (!tipo) throw new Error('Este navegador não grava vídeo. Use o Chrome, o Edge ou o Firefox atualizado.');
  const { W, H } = medidas(formato, curto), palco = new Palco({ render, midias, batidas }); render.tamanho(W, H); let fonte = null, trilha = null;
  try {
    palco.usar(comp, formato); await palco.preparar(); render.quadro(palco, ini); const fluxo = render.canvas.captureStream(fps); trilha = fluxo.getVideoTracks()[0];
    if (musica) { const c = window.Som.contexto(), b = await window.Som.mixar(musica, comp.duracao), d = c.createMediaStreamDestination(); fonte = c.createBufferSource(); fonte.buffer = b; fonte.connect(d); await c.resume(); fluxo.addTrack(d.stream.getAudioTracks()[0]); }
    const rec = new MediaRecorder(fluxo, { mimeType: tipo, videoBitsPerSecond: taxaDeBits(W, H, fps, taxa) }), partes = []; let falha = null; rec.ondataavailable = e => { if (e.data.size) partes.push(e.data); }; rec.onerror = e => { falha = e.error || new Error('A gravação falhou.'); };
    const pronto = new Promise(ok => { rec.onstop = ok; }), espera = ms => new Promise(ok => setTimeout(ok, ms)); let comecou = false, n = 0; rec.onstart = () => { comecou = true; }; rec.start(500);
    // O gravador só começa de fato quando recebe um quadro. Sem esperar, um computador ocupado gravaria um arquivo vazio.
    for (let i = 0; i < 100 && !comecou; i++) { render.quadro(palco, ini); await espera(60); if (sinal?.aborted) throw new DOMException('Exportação cancelada', 'AbortError'); } if (!comecou) throw new Error('O gravador do navegador não respondeu. Feche outras abas e tente de novo.');
    fonte?.start(0, ini); const t0 = performance.now();
    await new Promise((ok, erro) => { const passo = () => { const t = ini + (performance.now() - t0) / 1000; if (sinal?.aborted) { erro(new DOMException('Exportação cancelada', 'AbortError')); return; } if (falha) { erro(falha); return; } if (t >= fim) { ok(); return; } render.quadro(palco, t); n++; aoProgredir((t - ini) / (fim - ini)); setTimeout(() => requestAnimationFrame(passo)); }; requestAnimationFrame(passo); });
    await espera(150); rec.stop(); await pronto; if (falha) throw falha; const ext = tipo.includes('mp4') ? 'mp4' : 'webm', real = n / (fim - ini), avisos = []; if (real < fps * 0.8) avisos.push(`O computador desenhou cerca de ${Math.round(real)} quadros por segundo durante a gravação. Para mais fluidez, escolha 720p.`);
    const blob = new Blob(partes, { type: tipo.split(';')[0] }); if (!blob.size || !(await conferir(blob))) throw new Error('O navegador gravou um arquivo que não abre. Tente de novo em 720p, ou use o Chrome ou o Edge atualizado.');
    return { blob, ext, avisos, info: { W, H, fps: Math.round(real), quadros: n, codec: tipo.includes('mp4') ? 'MP4' : 'WebM', som: musica ? 'sim' : '' } };
  } finally { try { fonte?.stop(); } catch (e) { /* não tocou */ } trilha?.stop(); palco.liberar(); }
}

/** Imagem estática do instante t. */
export async function exportarImagem({ comp, midias, render, batidas, formato, curto = 1080, t = 0, tipo = 'image/png' }) {
  const { W, H } = medidas(formato, curto); if (Math.max(W, H) > render.maxLado) throw new Error(`Sua placa de vídeo não desenha em ${W}×${H}. Escolha uma resolução menor.`); render.tamanho(W, H); const palco = new Palco({ render, midias, batidas });
  try { palco.usar(comp, formato); await palco.preparar(); const px = render.pixels(palco, t, { sub: 8, obturador: 0 }), c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(px, 0, 0); const blob = await new Promise(ok => c.toBlob(ok, tipo, 0.94)); if (!blob) throw new Error('Não foi possível gerar a imagem neste tamanho.'); return { blob, W, H }; } finally { palco.liberar(); }
}
