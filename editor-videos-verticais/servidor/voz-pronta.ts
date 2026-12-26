// Transforma qualquer gravação em uma fala pronta para a montagem (a conta está em motor/voz.ts).
import fs from 'node:fs';
import { prepararVoz, type VozPronta, wavBytes } from '../motor/voz.ts';
import { decodificar, reamostrarBruto } from './ffmpeg.ts';

export type { VozPronta } from '../motor/voz.ts';

/** Grava em WAV 48 kHz. `aparar` corta o silêncio das pontas do arquivo. */
export function gravarVoz(x48: Float32Array, destino: string, aparar: boolean): VozPronta {
  const p = prepararVoz(x48, aparar);
  fs.writeFileSync(destino, Buffer.from(wavBytes([p.x])));
  return { duracao: p.duracao, envelope: p.envelope, falaDe: p.falaDe, falaAte: p.falaAte };
}
export async function vozDeArquivo(origem: string, destino: string, aparar = true) { return gravarVoz((await decodificar(origem, 1))[0], destino, aparar); }
export async function vozDeAmostras(x: Float32Array, sr: number, destino: string) { return gravarVoz(await reamostrarBruto(x, sr), destino, true); }
