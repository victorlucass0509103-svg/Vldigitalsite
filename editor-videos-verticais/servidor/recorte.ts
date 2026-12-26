// Recorte do produto sem internet: separa o objeto do fundo pelas bordas da foto e aceita correções à mão.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';

export interface PedidoRecorte { tolerancia?: number; furos?: boolean; /** Devolve a foto inteira com o fundo transparente, sem cortar as sobras (prévia do pincel). */ inteiro?: boolean; tracos?: { tipo: 'apagar' | 'manter'; r: number; pontos: [number, number][] }[] }
export interface ResultadoRecorte { png: Buffer; largura: number; altura: number; confianca: number; aviso?: string }

const lab = (r: number, g: number, b: number): [number, number, number] => {
  const f = (v: number) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; }, R = f(r), G = f(g), B = f(b), h = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const X = h((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), Y = h(0.2126 * R + 0.7152 * G + 0.0722 * B), Z = h((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
};

export async function recortar(origem: string | Buffer, o: PedidoRecorte = {}): Promise<ResultadoRecorte> {
  const img = await loadImage(typeof origem === 'string' ? fs.readFileSync(origem) : origem), k = Math.min(1, 1300 / Math.max(img.width, img.height)), W = Math.max(8, Math.round(img.width * k)), H = Math.max(8, Math.round(img.height * k)), N = W * H;
  const c = createCanvas(W, H), x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H); const dados = x.getImageData(0, 0, W, H), d = dados.data;
  const L = new Float32Array(N), A = new Float32Array(N), Bb = new Float32Array(N); let transparentes = 0;
  for (let i = 0; i < N; i++) { const q = lab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); L[i] = q[0]; A[i] = q[1]; Bb[i] = q[2]; if (d[i * 4 + 3] < 200) transparentes++; }
  const alfa = new Float32Array(N); let confianca = 1, aviso: string | undefined;
  if (transparentes > N * 0.02) { for (let i = 0; i < N; i++) alfa[i] = d[i * 4 + 3] / 255; }
  else {
    // cores do fundo: até quatro grupos na moldura da foto
    const m = Math.max(3, Math.round(Math.min(W, H) * 0.018)), borda: number[] = [];
    for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) if (y < m || y >= H - m || i < m || i >= W - m) if ((i + y) % 3 === 0) borda.push(y * W + i);
    let cs: number[][] = [borda[0], borda[(borda.length / 3) | 0], borda[(borda.length / 2) | 0], borda[borda.length - 1]].map((i) => [L[i], A[i], Bb[i]]), conta: number[] = [];
    for (let it = 0; it < 10; it++) { const s = cs.map(() => [0, 0, 0, 0]); for (const i of borda) { let bi = 0, bd = 1e9; cs.forEach((q, j) => { const e = (L[i] - q[0]) ** 2 + (A[i] - q[1]) ** 2 + (Bb[i] - q[2]) ** 2; if (e < bd) { bd = e; bi = j; } }); s[bi][0] += L[i]; s[bi][1] += A[i]; s[bi][2] += Bb[i]; s[bi][3]++; } cs = cs.map((q, j) => (s[j][3] ? [s[j][0] / s[j][3], s[j][1] / s[j][3], s[j][2] / s[j][3]] : q)); conta = s.map((q) => q[3] / borda.length); }
    const fundo = cs.filter((_, j) => conta[j] > 0.07), T = o.tolerancia ?? 13;
    const dist = new Float32Array(N); for (let i = 0; i < N; i++) { let b = 1e9; for (const q of fundo) { const dl = (L[i] - q[0]) * 0.8, e = dl * dl + (A[i] - q[1]) ** 2 + (Bb[i] - q[2]) ** 2; if (e < b) b = e; } dist[i] = Math.sqrt(b); }
    const uniforme = borda.reduce((a, i) => a + (dist[i] < T ? 1 : 0), 0) / borda.length;
    // enchente a partir das bordas: avança por cores parecidas e para em contornos fortes
    const fora = new Uint8Array(N), fila = new Int32Array(N); let a = 0, z = 0; const entra = (i: number) => { if (!fora[i]) { fora[i] = 1; fila[z++] = i; } };
    for (let i = 0; i < W; i++) { if (dist[i] < T * 1.6) entra(i); if (dist[(H - 1) * W + i] < T * 1.6) entra((H - 1) * W + i); } for (let y = 0; y < H; y++) { if (dist[y * W] < T * 1.6) entra(y * W); if (dist[y * W + W - 1] < T * 1.6) entra(y * W + W - 1); }
    while (a < z) { const i = fila[a++], px = i % W, py = (i / W) | 0; for (const [nx, ny] of [[px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]]) { if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const n = ny * W + nx; if (fora[n]) continue; const passo = Math.abs(L[n] - L[i]) * 0.8 + Math.abs(A[n] - A[i]) + Math.abs(Bb[n] - Bb[i]); if (dist[n] < T || (dist[n] < T * 1.9 && passo < 2.6)) entra(n); } }
    // vãos internos (alças, encostos): só abre o que é liso e igual ao fundo; área com impressão dentro é rótulo e fica
    if (o.furos !== false) { const vis = new Uint8Array(N); for (let i0 = 0; i0 < N; i0++) { if (fora[i0] || vis[i0] || dist[i0] >= T * 0.55) continue; const g: number[] = [i0]; vis[i0] = 1; for (let q = 0; q < g.length; q++) { const i = g[q], px = i % W; for (const n of [px + 1 < W ? i + 1 : -1, px > 0 ? i - 1 : -1, i + W, i - W]) if (n >= 0 && n < N && !vis[n] && !fora[n] && dist[n] < T * 0.75) { vis[n] = 1; g.push(n); } } if (g.length > N * 0.0022 && vazado(g, dist, W, T)) for (const i of g) fora[i] = 1; } }
    // ilhas soltas saem; só fica o objeto (e partes grandes dele)
    const rot = new Int32Array(N), tam: number[] = [0]; for (let i0 = 0; i0 < N; i0++) { if (fora[i0] || rot[i0]) continue; const id = tam.length; const g = [i0]; rot[i0] = id; for (let q = 0; q < g.length; q++) { const i = g[q], px = i % W; for (const n of [px + 1 < W ? i + 1 : -1, px > 0 ? i - 1 : -1, i + W, i - W]) if (n >= 0 && n < N && !fora[n] && !rot[n]) { rot[n] = id; g.push(n); } } tam.push(g.length); }
    const maior = Math.max(1, ...tam); let area = 0; for (let i = 0; i < N; i++) { if (!fora[i] && tam[rot[i]] < maior * 0.03) fora[i] = 1; if (!fora[i]) { alfa[i] = 1; area++; } }
    area /= N; confianca = Math.max(0, Math.min(1, uniforme * (area < 0.02 || area > 0.93 ? 0.2 : 1)));
    if (confianca < 0.62) aviso = 'O fundo desta foto tem muita variação. Ajuste a tolerância, use o pincel ou tente uma foto com fundo liso.';
    // borda macia em um pixel e meio
    const s = Float32Array.from(alfa); for (let y = 1; y < H - 1; y++) for (let i = 1; i < W - 1; i++) { const j = y * W + i; s[j] = (alfa[j] * 4 + (alfa[j - 1] + alfa[j + 1] + alfa[j - W] + alfa[j + W]) * 2 + alfa[j - W - 1] + alfa[j - W + 1] + alfa[j + W - 1] + alfa[j + W + 1]) / 16; }
    for (let i = 0; i < N; i++) { const v = Math.max(0, Math.min(1, (s[i] - 0.34) / 0.52)); alfa[i] = v; }
    // tira a cor do fundo que ficou misturada na borda
    const [fr, fg, fb] = mediaRgb(d, borda); for (let i = 0; i < N; i++) { const v = alfa[i]; if (v > 0.03 && v < 0.97) for (const [q, f] of [[0, fr], [1, fg], [2, fb]]) d[i * 4 + q] = Math.max(0, Math.min(255, (d[i * 4 + q] - (1 - v) * f * 0.85) / (v + (1 - v) * 0.15))); }
  }
  for (const t of o.tracos ?? []) for (const [px, py] of t.pontos) { const cx = px * W, cy = py * H, r = Math.max(1, t.r * Math.max(W, H)); for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, cy + r); y++) for (let i = Math.max(0, Math.floor(cx - r)); i <= Math.min(W - 1, cx + r); i++) { const q = Math.hypot(i - cx, y - cy); if (q > r) continue; const v = Math.min(1, (r - q) / 2.5), j = y * W + i; alfa[j] = t.tipo === 'apagar' ? Math.min(alfa[j], 1 - v) : Math.max(alfa[j], v); } }
  let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) if (alfa[y * W + i] > 0.08) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; confianca = 0; aviso = 'Não sobrou nada no recorte. Diminua a tolerância ou marque o objeto com o pincel “Manter”.'; }
  if (o.inteiro) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; }
  for (let i = 0; i < N; i++) d[i * 4 + 3] = Math.round(alfa[i] * 255);
  x.putImageData(dados, 0, 0);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, s = createCanvas(w, h); s.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, w, h);
  return { png: s.toBuffer('image/png'), largura: w, altura: h, confianca: Math.round(confianca * 100) / 100, aviso };
}
/** Um vão de verdade repete o fundo e não tem nada desenhado por dentro. */
function vazado(g: number[], dist: Float32Array, W: number, T: number): boolean {
  let s = 0, x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (const i of g) { s += dist[i]; const px = i % W, py = (i / W) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
  if (s / g.length > T * 0.32) return false; const w = x1 - x0 + 3, h = y1 - y0 + 3, m = new Uint8Array(w * h); for (const i of g) m[(((i / W) | 0) - y0 + 1) * w + (i % W) - x0 + 1] = 1;
  const f = [0]; m[0] = 2; for (let q = 0; q < f.length; q++) { const i = f[q], px = i % w; for (const n of [px + 1 < w ? i + 1 : -1, px > 0 ? i - 1 : -1, i + w, i - w]) if (n >= 0 && n < w * h && !m[n]) { m[n] = 2; f.push(n); } }
  let ilhas = 0; for (const v of m) if (!v) ilhas++; return ilhas < g.length * 0.004;
}
function mediaRgb(d: Uint8ClampedArray, ix: number[]) { const s = [0, 0, 0]; for (const i of ix) for (let k = 0; k < 3; k++) s[k] += d[i * 4 + k]; return s.map((v) => v / Math.max(1, ix.length)); }
