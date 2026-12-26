// Cor que mais representa o produto na foto, para o desenho lembrar o objeto real.
export async function corDaFoto(url: string, recortada: boolean): Promise<string | null> {
  const img = new Image(); img.src = url; try { await img.decode(); } catch { return null; }
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, g = new Map<string, [number, number, number, number]>();
  for (let i = 0; i < d.length; i += 4) { const px = (i / 4) % n, py = Math.floor(i / 4 / n); if (d[i + 3] < 200 || (!recortada && (px < n * 0.28 || px > n * 0.72 || py < n * 0.22 || py > n * 0.82))) continue; const [r, v, b] = [d[i], d[i + 1], d[i + 2]], mx = Math.max(r, v, b), mn = Math.min(r, v, b), sat = mx ? (mx - mn) / mx : 0, k = `${r >> 5}|${v >> 5}|${b >> 5}`, q = g.get(k) ?? [0, 0, 0, 0], w = (0.35 + sat) * (mx > 244 && sat < 0.06 ? 0.15 : 1); q[0] += r * w; q[1] += v * w; q[2] += b * w; q[3] += w; g.set(k, q); }
  const m = [...g.values()].sort((a, b) => b[3] - a[3])[0]; return m ? `#${[0, 1, 2].map((i) => Math.round(m[i] / m[3]).toString(16).padStart(2, '0')).join('')}` : null;
}
