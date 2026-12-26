// Transforma qualquer gravação em uma fala pronta para a montagem.
import fs from 'node:fs';
import { envelope, nivelarVoz, trechoDeFala } from '../motor/audio.ts';
import { decodificar, reamostrarBruto, wav } from './ffmpeg.ts';

export interface VozPronta { duracao: number; envelope: number[]; falaDe: number; falaAte: number }

/** Remove só o ronco grave que microfones captam (abaixo da voz). */
function semRonco(x: Float32Array, sr: number, f = 70): Float32Array {
  const a = Math.exp((-2 * Math.PI * f) / sr), o = new Float32Array(x.length); let ant = 0, y = 0;
  for (let i = 0; i < x.length; i++) { y = a * (y + x[i] - ant); ant = x[i]; o[i] = y; }
  return o;
}
/** Grava em WAV 48 kHz. `aparar` corta o silêncio das pontas do arquivo. */
export function gravarVoz(x48: Float32Array, destino: string, aparar: boolean): VozPronta {
  let x = nivelarVoz(semRonco(x48, 48000), 48000), r = trechoDeFala(x, 48000);
  if (aparar) { x = x.slice(Math.round(r.de * 48000), Math.round(r.ate * 48000)); r = { de: 0, ate: x.length / 48000 }; }
  fs.writeFileSync(destino, wav([x]));
  return { duracao: x.length / 48000, envelope: envelope(x, 48000), falaDe: r.de, falaAte: r.ate };
}
export async function vozDeArquivo(origem: string, destino: string, aparar = true) { return gravarVoz((await decodificar(origem, 1))[0], destino, aparar); }
export async function vozDeAmostras(x: Float32Array, sr: number, destino: string) { return gravarVoz(await reamostrarBruto(x, sr), destino, true); }
