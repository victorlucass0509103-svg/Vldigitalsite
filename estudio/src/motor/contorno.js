/* Transforma a imagem de uma logo em contornos vetoriais, para extrudar em 3D sem precisar de arquivo especial. */
import * as THREE from 'three';

/** Máscara de 0 a 1. Usa a transparência; sem ela, separa o desenho do fundo pela cor dos cantos. */
function mascara(img, lado = 420) {
  const iw = img.naturalWidth || img.width || 600, ih = img.naturalHeight || img.height || 600, s = lado / Math.max(iw, ih), w = Math.max(2, Math.round(iw * s)), h = Math.max(2, Math.round(ih * s));
  const c = document.createElement('canvas'); c.width = w + 4; c.height = h + 4; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 2, 2, w, h);
  const d = x.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height, m = new Float32Array(W * H); let cheio = 0;
  for (let i = 0; i < m.length; i++) { m[i] = d[i * 4 + 3] / 255; cheio += m[i] > 0.5; }
  if (cheio > w * h * 0.97) {
    const q = (a, b) => { const i = (b * W + a) * 4; return [d[i], d[i + 1], d[i + 2]]; }, f = q(4, 4);
    for (let i = 0; i < m.length; i++) { const e = Math.hypot(d[i * 4] - f[0], d[i * 4 + 1] - f[1], d[i * 4 + 2] - f[2]) / 160; m[i] = d[i * 4 + 3] < 128 ? 0 : Math.min(1, e); }
  }
  return { m, W, H, w, h };
}
/** Marching squares com interpolação: devolve laços fechados. */
function lacos({ m, W, H }, nivel = 0.5) {
  const seg = new Map(), v = (x, y) => m[y * W + x], ch = p => p[0].toFixed(3) + ',' + p[1].toFixed(3);
  const L = (x, y, a, b) => (nivel - a) / ((b - a) || 1e-6);
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const a = v(x, y), b = v(x + 1, y), c = v(x + 1, y + 1), d = v(x, y + 1), k = (a > nivel) | (b > nivel) << 1 | (c > nivel) << 2 | (d > nivel) << 3; if (!k || k === 15) continue;
    const T = [x + L(0, 0, a, b), y], R = [x + 1, y + L(0, 0, b, c)], B = [x + L(0, 0, d, c), y + 1], E = [x, y + L(0, 0, a, d)];
    const s = { 1: [[E, T]], 2: [[T, R]], 3: [[E, R]], 4: [[R, B]], 5: [[E, T], [R, B]], 6: [[T, B]], 7: [[E, B]], 8: [[B, E]], 9: [[B, T]], 10: [[T, R], [B, E]], 11: [[B, R]], 12: [[R, E]], 13: [[R, T]], 14: [[T, E]] }[k];
    s.forEach(([p, q]) => seg.set(ch(p), { p, q }));
  }
  const r = [];
  while (seg.size) { const [k0, s0] = seg.entries().next().value, l = []; let k = k0, s = s0; while (s) { seg.delete(k); l.push(s.p); k = ch(s.q); s = seg.get(k); } if (l.length > 5) r.push(l); }
  return r;
}
function simplificar(l, tol) {
  const usa = new Uint8Array(l.length), pilha = [[0, l.length - 1]]; usa[0] = usa[l.length - 1] = 1;
  while (pilha.length) { const [a, b] = pilha.pop(); let m = 0, k = -1; const [x0, y0] = l[a], dx = l[b][0] - x0, dy = l[b][1] - y0, n = Math.hypot(dx, dy) || 1e-6; for (let i = a + 1; i < b; i++) { const d = n < 1e-3 ? Math.hypot(l[i][0] - x0, l[i][1] - y0) : Math.abs((l[i][0] - x0) * dy - (l[i][1] - y0) * dx) / n; if (d > m) { m = d; k = i; } } if (m > tol) { usa[k] = 1; pilha.push([a, k], [k, b]); } }
  return l.filter((_, i) => usa[i]);
}
const area = p => p.reduce((s, q, i) => { const a = p[(i || p.length) - 1]; return s + a[0] * q[1] - q[0] * a[1]; }, 0) / 2;
const dentro = (q, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > q[1]) !== (p[j][1] > q[1]) && q[0] < (p[j][0] - p[i][0]) * (q[1] - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
/** Formas da logo com largura 2 (ou altura 2, se for vertical), centralizadas. Lista vazia se não der para separar o desenho. */
export function formasDaImagem(img) {
  const M = mascara(img), s = 2 / Math.max(M.w, M.h);
  let ls = lacos(M).map(l => simplificar(l, 0.32)).filter(l => l.length > 2 && Math.abs(area(l)) > 6);
  if (!ls.length || ls.length > 400) return { formas: [], w: 2, h: 2 };
  ls = ls.map(l => l.map(([x, y]) => [(x - M.W / 2) * s, (M.H / 2 - y) * s])).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  const grupos = [];
  ls.forEach(l => { const pais = ls.filter(o => o !== l && Math.abs(area(o)) > Math.abs(area(l)) && dentro(l[0], o)); if (pais.length % 2 === 0) grupos.push({ l, f: [] }); else { const p = pais.at(-1); const g = grupos.find(x => x.l === p); if (g) g.f.push(l); } });
  const cam = (l, alvo) => { l.forEach(([x, y], i) => (i ? alvo.lineTo(x, y) : alvo.moveTo(x, y))); alvo.closePath(); return alvo; };
  return { formas: grupos.map(g => { const f = cam(g.l, new THREE.Shape()); g.f.forEach(h => f.holes.push(cam(h, new THREE.Path()))); return f; }), w: M.w * s, h: M.h * s };
}
