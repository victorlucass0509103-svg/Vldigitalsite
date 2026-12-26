import { createCanvas, loadImage } from '@napi-rs/canvas';
import { describe, expect, it } from 'vitest';
import { recortar } from '../servidor/recorte.ts';

/** Foto sintética: caneca com alça vazada, sombra suave e fundo com leve variação de luz. */
function foto(fundo: [string, string], textura = false) {
  const c = createCanvas(800, 1000), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 800, 1000); g.addColorStop(0, fundo[0]); g.addColorStop(1, fundo[1]); x.fillStyle = g; x.fillRect(0, 0, 800, 1000);
  if (textura) for (let i = 0; i < 260; i++) { x.fillStyle = `hsl(${(i * 47) % 360} 70% ${30 + (i % 5) * 12}%)`; x.fillRect((i * 131) % 800, (i * 89) % 1000, 90, 60); }
  x.strokeStyle = '#c0392b'; x.lineWidth = 44; x.beginPath(); x.ellipse(590, 520, 90, 110, 0, 0, 7); x.stroke(); x.fillStyle = '#c0392b'; x.fillRect(260, 340, 320, 380); x.fillStyle = '#ffffff'; x.font = 'bold 60px sans-serif'; x.fillText('ABC', 350, 560); return c.toBuffer('image/png');
}
const alfaEm = async (png: Buffer, fx: number, fy: number) => { const i = await loadImage(png), c = createCanvas(i.width, i.height), x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(Math.round(fx * i.width), Math.round(fy * i.height), 1, 1).data[3]; };

describe('recorte do produto', () => {
  it('tira o fundo liso, abre o vão da alça e preserva o rótulo', async () => {
    const r = await recortar(foto(['#f4f4f2', '#dfe3e6'])); expect(r.confianca).toBeGreaterThan(0.8); expect(r.largura / r.altura).toBeGreaterThan(0.9); expect(r.largura / r.altura).toBeLessThan(1.35);
    expect(await alfaEm(r.png, 0.3, 0.5)).toBe(255); expect(await alfaEm(r.png, 0.85, 0.5)).toBeLessThan(20); expect(await alfaEm(r.png, 0.98, 0.04)).toBeLessThan(20);
  });
  it('rótulo claro, quase da cor do fundo, não é confundido com um vão', async () => {
    for (const cor of ['#f6efe0', '#fbfbfa']) { const c = createCanvas(700, 900), x = c.getContext('2d'); x.fillStyle = '#f7f7f5'; x.fillRect(0, 0, 700, 900); x.fillStyle = '#156a68'; x.fillRect(200, 120, 300, 680); x.fillStyle = cor; x.fillRect(225, 330, 250, 280); x.fillStyle = '#222'; x.fillRect(260, 380, 180, 26); x.fillRect(260, 430, 120, 26); x.fillRect(260, 520, 180, 8); const r = await recortar(c.toBuffer('image/png')); expect(await alfaEm(r.png, 0.5, 0.45), cor).toBe(255); expect(await alfaEm(r.png, 0.15, 0.6), cor).toBe(255); expect(r.largura).toBeLessThan(330); }
  });
  it('avisa quando o fundo é bagunçado', async () => { const r = await recortar(foto(['#aaaaaa', '#777777'], true)); expect(r.confianca).toBeLessThan(0.62); expect(r.aviso).toBeTruthy(); });
  it('pincel corrige o resultado', async () => { const r = await recortar(foto(['#f4f4f2', '#dfe3e6']), { tracos: [{ tipo: 'apagar', r: 0.08, pontos: [[0.4, 0.5]] }] }); expect(await alfaEm(r.png, 0.3, 0.45)).toBeLessThan(255); });
  it('imagem que já tem transparência é respeitada', async () => { const c = createCanvas(200, 200), x = c.getContext('2d'); x.fillStyle = '#0a0'; x.fillRect(60, 60, 80, 80); const r = await recortar(c.toBuffer('image/png')); expect(r.confianca).toBe(1); expect(r.largura).toBeGreaterThanOrEqual(79); expect(r.largura).toBeLessThanOrEqual(82); });
});
