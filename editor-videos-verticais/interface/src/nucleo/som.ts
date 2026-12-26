// Carrega os sons e monta a saída com o mesmo limitador do arquivo final.
import type { Fonte } from '../../../motor/mixagem.ts';
import { MESTRE } from '../../../motor/mixagem.ts';
import { limitar1 } from '../../../motor/audio.ts';
import type { Midia } from '../../../motor/tipos.ts';
import SONS from '../../../motor/sons.json' with { type: 'json' };
import { NAVEGADOR, recurso } from './modo.ts';
import { enderecoGuardado } from '../local/arquivos.ts';

let ctx: AudioContext | null = null, entrada: GainNode | null = null;
const guardados = new Map<string, Promise<AudioBuffer | null>>();
export function contexto(): AudioContext {
  if (ctx) return ctx;
  // no iPhone, a chave de silencioso cala o som “ambiente”; a prévia é reprodução de vídeo. Onde dá para gravar pelo navegador, a sessão fica automática para não fechar o microfone
  const nav = navigator as Navigator & { audioSession?: { type: string } }; if (nav.audioSession && !nav.mediaDevices) nav.audioSession.type = 'playback';
  ctx = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' }); entrada = ctx.createGain(); entrada.gain.value = MESTRE / 4;
  // a mesma curva da exportação, aplicada amostra por amostra
  const f = ctx.createWaveShaper(), n = 8193, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = limitar1(((i / (n - 1)) * 2 - 1) * 4); f.curve = c; f.oversample = 'none'; entrada.connect(f).connect(ctx.destination);
  return ctx;
}
export const saida = () => { contexto(); return entrada!; };
export const enderecoDaMidia = (projetoId: string, caminho: string): string => (NAVEGADOR ? enderecoGuardado('arquivos', `${projetoId}/${caminho}`) : `/api/projetos/${projetoId}/arquivos/${caminho.split('/').map(encodeURIComponent).join('/')}`);
export function enderecoDaFonte(f: Fonte, projetoId: string, midias: Map<string, Midia>): string | null { if (f.tipo === 'som') { const s = SONS.find((x) => x.id === f.id); return s ? recurso(`sons/${s.arquivo}`) : null; } const m = midias.get(f.id); return m && m.estado === 'pronta' ? enderecoDaMidia(projetoId, m.audio ?? m.arquivo) : null; }
export function carregarSom(url: string): Promise<AudioBuffer | null> {
  if (!url) return Promise.resolve(null); // o arquivo ainda está sendo lido do armazenamento
  let p = guardados.get(url);
  if (!p) { p = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((b) => contexto().decodeAudioData(b)).catch(() => { guardados.delete(url); return null; }); guardados.set(url, p); if (guardados.size > 160) guardados.delete(guardados.keys().next().value!); }
  return p;
}
let falaLivre = false;
/** O iPhone só aceita a primeira fala dentro do toque. A prévia fala depois, no tempo da cena, então o toque em reproduzir já deixa liberado. */
export function liberarFala() { if (falaLivre || !('speechSynthesis' in window)) return; speechSynthesis.speak(new SpeechSynthesisUtterance('')); speechSynthesis.cancel(); falaLivre = true; }
/** Toca um som solto, para ouvir antes de escolher. */
let solto: AudioBufferSourceNode | null = null;
export async function ouvirSom(url: string, volume = 1, segundos?: number): Promise<void> { pararSolto(); const c = contexto(); await c.resume(); const b = await carregarSom(url); if (!b) return; const s = c.createBufferSource(), g = c.createGain(); g.gain.value = volume; s.buffer = b; s.connect(g).connect(saida()); s.start(0, 0, segundos); solto = s; await new Promise<void>((ok) => { s.onended = () => ok(); }); if (solto === s) solto = null; }
export function pararSolto() { try { solto?.stop(); } catch { /* já parou */ } solto = null; }
