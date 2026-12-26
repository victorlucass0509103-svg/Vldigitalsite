// Recorte do produto no computador: a conta está em motor/recorte.ts; aqui só se lê e se grava a imagem.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
import { type PedidoRecorte, recortarPixels } from '../motor/recorte.ts';

export type { PedidoRecorte } from '../motor/recorte.ts';
export interface ResultadoRecorte { png: Buffer; largura: number; altura: number; confianca: number; aviso?: string }

export async function recortar(origem: string | Buffer, o: PedidoRecorte = {}): Promise<ResultadoRecorte> {
  const img = await loadImage(typeof origem === 'string' ? fs.readFileSync(origem) : origem), k = Math.min(1, 1300 / Math.max(img.width, img.height)), W = Math.max(8, Math.round(img.width * k)), H = Math.max(8, Math.round(img.height * k));
  const c = createCanvas(W, H), x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H); const dados = x.getImageData(0, 0, W, H);
  const r = recortarPixels(dados.data, W, H, o);
  for (let i = 0; i < W * H; i++) dados.data[i * 4 + 3] = Math.round(r.alfa[i] * 255);
  x.putImageData(dados, 0, 0);
  const w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1, s = createCanvas(w, h); s.getContext('2d').drawImage(c, r.x0, r.y0, w, h, 0, 0, w, h);
  return { png: s.toBuffer('image/png'), largura: w, altura: h, confianca: r.confianca, aviso: r.aviso };
}
