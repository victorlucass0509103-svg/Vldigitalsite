// Preparo do som para a montagem: fala gravada, música de fundo e o WAV que a prévia e a exportação leem.
// Funções puras: o servidor (computador) e o navegador (iPhone) usam o mesmo cálculo.
import { envelope, nivelarVoz, trechoDeFala } from './audio.ts';

export interface VozPronta { duracao: number; envelope: number[]; falaDe: number; falaAte: number }

/** Remove só o ronco grave que microfones captam (abaixo da voz). */
function semRonco(x: Float32Array, sr: number, f = 70): Float32Array {
  const a = Math.exp((-2 * Math.PI * f) / sr), o = new Float32Array(x.length); let ant = 0, y = 0;
  for (let i = 0; i < x.length; i++) { y = a * (y + x[i] - ant); ant = x[i]; o[i] = y; }
  return o;
}

/** Transforma uma gravação de voz (mono, 48 kHz) em fala pronta. `aparar` corta o silêncio das pontas. */
export function prepararVoz(x48: Float32Array, aparar: boolean): VozPronta & { x: Float32Array } {
  let x = nivelarVoz(semRonco(x48, 48000), 48000), r = trechoDeFala(x, 48000);
  if (aparar) { x = x.slice(Math.round(r.de * 48000), Math.round(r.ate * 48000)); r = { de: 0, ate: x.length / 48000 }; }
  return { x, duracao: x.length / 48000, envelope: envelope(x, 48000), falaDe: r.de, falaAte: r.ate };
}

/** Música de fundo: volume médio parecido com o das falas, sem passar do limite. Altera os canais no lugar. */
export function prepararMusica(cs: Float32Array[]): Float32Array[] {
  let s = 0; for (const v of cs[0]) s += v * v;
  const g = Math.min(4, 0.1 / Math.max(1e-4, Math.sqrt(s / cs[0].length)));
  for (const c of cs) for (let i = 0; i < c.length; i++) c[i] = Math.max(-0.95, Math.min(0.95, c[i] * g));
  return cs;
}

/** WAV de 16 bits, com um canal por vetor. */
export function wavBytes(canais: Float32Array[], sr = 48000): Uint8Array {
  const n = canais[0].length, c = canais.length, b = new Uint8Array(44 + n * c * 2), v = new DataView(b.buffer);
  const texto = (o: number, s: string) => { for (let k = 0; k < 4; k++) b[o + k] = s.charCodeAt(k); };
  texto(0, 'RIFF'); v.setUint32(4, 36 + n * c * 2, true); texto(8, 'WAVE'); texto(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, c, true); v.setUint32(24, sr, true); v.setUint32(28, sr * c * 2, true); v.setUint16(32, c * 2, true); v.setUint16(34, 16, true); texto(36, 'data'); v.setUint32(40, n * c * 2, true);
  for (let i = 0, o = 44; i < n; i++) for (let k = 0; k < c; k++, o += 2) v.setInt16(o, Math.max(-32768, Math.min(32767, Math.round(canais[k][i] * 32767))), true);
  return b;
}
