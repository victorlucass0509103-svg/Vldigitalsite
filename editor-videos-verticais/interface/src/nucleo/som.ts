// Carrega os sons e monta a saída com o mesmo limitador do arquivo final.
import type { Fonte } from '../../../motor/mixagem.ts';
import { MESTRE } from '../../../motor/mixagem.ts';
import { limitar1 } from '../../../motor/audio.ts';
import type { Midia } from '../../../motor/tipos.ts';
import SONS from '../../../motor/sons.json' with { type: 'json' };

let ctx: AudioContext | null = null, entrada: GainNode | null = null;
const guardados = new Map<string, Promise<AudioBuffer | null>>();
export function contexto(): AudioContext {
  if (ctx) return ctx;
  ctx = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' }); entrada = ctx.createGain(); entrada.gain.value = MESTRE / 4;
  // a mesma curva da exportação, aplicada amostra por amostra
  const f = ctx.createWaveShaper(), n = 8193, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = limitar1(((i / (n - 1)) * 2 - 1) * 4); f.curve = c; f.oversample = 'none'; entrada.connect(f).connect(ctx.destination);
  return ctx;
}
export const saida = () => { contexto(); return entrada!; };
export const enderecoDaMidia = (projetoId: string, caminho: string) => `/api/projetos/${projetoId}/arquivos/${caminho.split('/').map(encodeURIComponent).join('/')}`;
export function enderecoDaFonte(f: Fonte, projetoId: string, midias: Map<string, Midia>): string | null { if (f.tipo === 'som') { const s = SONS.find((x) => x.id === f.id); return s ? `/recursos/sons/${s.arquivo}` : null; } const m = midias.get(f.id); return m && m.estado === 'pronta' ? enderecoDaMidia(projetoId, m.audio ?? m.arquivo) : null; }
export function carregarSom(url: string): Promise<AudioBuffer | null> {
  let p = guardados.get(url);
  if (!p) { p = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((b) => contexto().decodeAudioData(b)).catch(() => { guardados.delete(url); return null; }); guardados.set(url, p); if (guardados.size > 160) guardados.delete(guardados.keys().next().value!); }
  return p;
}
/** Toca um som solto, para ouvir antes de escolher. */
let solto: AudioBufferSourceNode | null = null;
export async function ouvirSom(url: string, volume = 1, segundos?: number): Promise<void> { pararSolto(); const c = contexto(); await c.resume(); const b = await carregarSom(url); if (!b) return; const s = c.createBufferSource(), g = c.createGain(); g.gain.value = volume; s.buffer = b; s.connect(g).connect(saida()); s.start(0, 0, segundos); solto = s; await new Promise<void>((ok) => { s.onended = () => ok(); }); if (solto === s) solto = null; }
export function pararSolto() { try { solto?.stop(); } catch { /* já parou */ } solto = null; }
