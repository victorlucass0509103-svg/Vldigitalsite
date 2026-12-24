/* Geometria procedural. Cada forma cabe em um raio aproximado de 1 unidade; o tamanho vem da escala da camada.
   Parâmetros g1, g2 e g3 mudam de significado conforme a forma: [rótulo, padrão, mínimo, máximo, passo]. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { semear } from '../base/ruido.js';

/* Detalhe das curvas: 1 em um objeto só. Com centenas de cópias ele cai, porque cada cópia custa a malha inteira (ver geometriaDe). */
let detalhe = 1; const sg = (n, min = 6) => Math.max(min, Math.round(n * detalhe));
const V = (x, y, z) => new THREE.Vector3(x, y, z), V2 = (x, y) => new THREE.Vector2(x, y), TAU = Math.PI * 2;
const juntar = gs => mergeGeometries(gs.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); q.clearGroups(); return q; }));
const mover = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : V(...s)));
/** Perfil girado em torno do eixo Y, com quinas arredondadas. pts: [[raio, y, arredondar?], ...] de baixo para cima. */
export function torno(pts, seg = 96) {
  const p = [], arco = sg(6, 1);
  pts.forEach(([r, y, c = 0], i) => {
    const a = pts[i - 1], b = pts[i + 1];
    if (!c || !a || !b) { p.push(V2(Math.max(r, 1e-4), y)); return; }
    const da = V2(a[0] - r, a[1] - y), db = V2(b[0] - r, b[1] - y), k = Math.min(c, da.length() / 2, db.length() / 2); da.setLength(k); db.setLength(k);
    for (let j = 0; j <= arco; j++) { const t = j / arco, q = 1 - t; p.push(V2(Math.max(1e-4, q * q * (r + da.x) + 2 * q * t * r + t * t * (r + db.x)), q * q * (y + da.y) + 2 * q * t * y + t * t * (y + db.y))); }
  });
  return toCreasedNormals(new THREE.LatheGeometry(p, sg(seg, 12)), 0.6);
}
/** Extrusão centralizada, com chanfro para dentro (não engorda a forma) e laterais suaves. */
export function extrudar(formas, prof = 0.4, chanfro = 0.05, { curva = 16, passos = 4, centro = true, fora = 0 } = {}) {
  const c = Math.min(chanfro, prof / 2 - 0.001), g = new THREE.ExtrudeGeometry(formas, { depth: Math.max(0.002, prof - c * 2), curveSegments: sg(curva, 3), bevelEnabled: c > 0.001, bevelThickness: c, bevelSize: c, bevelOffset: fora ? fora - c : -c, bevelSegments: sg(passos, 1) });
  g.translate(0, 0, c - prof / 2);
  if (centro) { g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, 0); }
  return toCreasedNormals(g, 0.62);
}
export function poligono(pts) { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; }
export function retangulo(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2; r = Math.min(r, x, y) || 1e-4;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s;
}
const radial = (n, f) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU + Math.PI / 2, r = f(i); return [Math.cos(a) * r, Math.sin(a) * r]; });
/** Tubo ao longo de uma curva definida por função t (0..1). */
export function tubo(f, raio, seg = 200, lados = 14, fechado = false) {
  const c = new (class extends THREE.Curve { getPoint(t, o = V()) { return o.set(...f(t)); } })();
  return new THREE.TubeGeometry(c, seg, raio, lados, fechado);
}
/** Superfície a partir de uma função (u, v) => [x, y, z]. */
export function superficie(f, nu, nv) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const ruidoS = s => { const r = semear(s), a = Array.from({ length: 5 }, () => [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, 1 + r() * 2.2, r() * 6.28]); return (x, y, z) => a.reduce((m, [i, j, k, f, p]) => m + Math.sin((x * i + y * j + z * k) * f * 2 + p), 0) / 5; };
/** Deforma pontos na direção do próprio vetor. */
function moldar(g, f) { const p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } return g; }
const suave = g => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m; };
const plano = g => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
const coracao = () => { const s = new THREE.Shape(); s.moveTo(0, -0.95); s.bezierCurveTo(-0.35, -0.6, -1.05, -0.2, -1.05, 0.38); s.bezierCurveTo(-1.05, 0.98, -0.32, 1.12, 0, 0.5); s.bezierCurveTo(0.32, 1.12, 1.05, 0.98, 1.05, 0.38); s.bezierCurveTo(1.05, -0.2, 0.35, -0.6, 0, -0.95); return s; };
const balao = () => { const s = retangulo(2, 1.4, 0.42); return [s, poligono([[-0.45, -0.6], [-0.62, -1.15], [0.05, -0.65]])]; };
const engrenagem = (d, fundo, furo) => { const p = []; for (let i = 0; i < d; i++) for (const [f, r] of [[0, 1 - fundo], [0.22, 1 - fundo], [0.34, 1], [0.66, 1], [0.78, 1 - fundo]]) { const a = (i + f) / d * TAU; p.push([Math.cos(a) * r, Math.sin(a) * r]); } const s = poligono(p); if (furo > 0) { const h = new THREE.Path(); h.absarc(0, 0, furo, 0, TAU, true); s.holes.push(h); } return s; };
const anelF = (r, e) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, TAU); const h = new THREE.Path(); h.absarc(0, 0, r - e, 0, TAU, true); s.holes.push(h); return s; };
const arestas = (base, raio) => { const e = new THREE.EdgesGeometry(base, 1), p = e.attributes.position, gs = [], a = V(), b = V(), c = V(), q = new THREE.Quaternion(), vs = new Map(); for (let i = 0; i < p.count; i += 2) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); [a, b].forEach(v => vs.set(v.toArray().map(x => x.toFixed(3)).join(), v.clone())); const g = new THREE.CylinderGeometry(raio, raio, a.distanceTo(b), 8, 1, true); q.setFromUnitVectors(V(0, 1, 0), c.subVectors(b, a).normalize()); g.applyQuaternion(q); c.addVectors(a, b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); gs.push(g); } for (const v of vs.values()) gs.push(mover(new THREE.IcosahedronGeometry(raio * 1.7, 2), v.x, v.y, v.z)); return juntar(gs); };

const G = (g, rot, params, criar) => ({ g, rot, params, criar });
export const GEOS = {
  esfera: G('Básicas', 'Esfera', [], () => new THREE.SphereGeometry(1, sg(128, 12), sg(80, 8))),
  cubo: G('Básicas', 'Cubo', [['Arredondamento', 0.12, 0, 0.9, 0.01]], r => new RoundedBoxGeometry(1.6, 1.6, 1.6, Math.max(1, Math.floor(10 * detalhe + 0.2)), Math.max(0.002, r * 0.8))),
  toro: G('Básicas', 'Toro', [['Espessura', 0.32, 0.02, 0.6, 0.01]], e => new THREE.TorusGeometry(1 - e, e, sg(48, 8), sg(160, 20))),
  piramide: G('Básicas', 'Pirâmide', [['Lados', 4, 3, 12, 1], ['Altura', 1.6, 0.3, 4, 0.05]], (l, h) => plano(new THREE.ConeGeometry(1.15, h, Math.round(l), 1)).rotateY(Math.PI / l)),
  anel: G('Básicas', 'Anel', [['Largura', 0.5, 0.02, 3, 0.01], ['Espessura', 0.1, 0.01, 0.6, 0.01]], (l, e) => torno([[1 - e, -l / 2, 0], [1, -l / 2, e * 0.4], [1, l / 2, e * 0.4], [1 - e, l / 2, e * 0.4], [1 - e, -l / 2, 0]], 160)),
  aro: G('Básicas', 'Aro fino', [['Espessura', 0.03, 0.005, 0.2, 0.005]], e => new THREE.TorusGeometry(1, e, sg(20, 5), sg(200, 28))),
  cilindro: G('Básicas', 'Cilindro', [['Altura', 1.6, 0.05, 8, 0.05], ['Chanfro', 0.08, 0, 0.5, 0.01]], (h, c) => torno([[0, -h / 2], [0.85, -h / 2, c], [0.85, h / 2, c], [0, h / 2]])),
  cone: G('Básicas', 'Cone', [['Altura', 1.8, 0.2, 5, 0.05]], h => torno([[0, -h / 2], [0.95, -h / 2, 0.08], [0.02, h / 2, 0.05], [0, h / 2]])),
  capsula: G('Básicas', 'Cápsula', [['Comprimento', 1.1, 0, 6, 0.05]], c => new THREE.CapsuleGeometry(0.55, c, sg(24, 4), sg(64, 12))),
  disco: G('Básicas', 'Disco', [['Espessura', 0.12, 0.01, 1, 0.01]], e => torno([[0, -e / 2], [1, -e / 2, e * 0.35], [1, e / 2, e * 0.35], [0, e / 2]], 128)),
  placa: G('Básicas', 'Placa', [['Largura', 2.4, 0.1, 12, 0.05], ['Altura', 1.4, 0.1, 12, 0.05], ['Cantos', 0.18, 0, 1, 0.01]], (w, h, r) => extrudar(retangulo(w, h, r), 0.12, 0.03)),
  octaedro: G('Geométricas', 'Octaedro', [], () => plano(new THREE.OctahedronGeometry(1.15))),
  icosaedro: G('Geométricas', 'Icosaedro', [['Detalhe', 0, 0, 4, 1]], d => plano(new THREE.IcosahedronGeometry(1.05, Math.round(d)))),
  dodecaedro: G('Geométricas', 'Dodecaedro', [], () => plano(new THREE.DodecahedronGeometry(1.05))),
  hexagono: G('Geométricas', 'Prisma hexagonal', [['Lados', 6, 3, 12, 1], ['Altura', 0.6, 0.05, 6, 0.05]], (l, h) => extrudar(poligono(radial(Math.round(l), () => 1)), h, 0.05).rotateX(-Math.PI / 2)),
  no: G('Geométricas', 'Nó', [['Voltas', 2, 1, 6, 1], ['Laços', 3, 1, 9, 1], ['Espessura', 0.24, 0.03, 0.45, 0.01]], (p, q, e) => new THREE.TorusKnotGeometry(0.72, e, 320, 32, Math.round(p), Math.round(q))),
  superforma: G('Geométricas', 'Superforma', [['Vertical', 0.4, 0.1, 3, 0.05], ['Horizontal', 0.4, 0.1, 3, 0.05]], (e1, e2) => { const c = (a, e) => Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e, s = (a, e) => Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e; return superficie((u, v) => { const a = (v - 0.5) * Math.PI, b = u * TAU; return [-c(a, e1) * c(b, e2), s(a, e1), c(a, e1) * s(b, e2)]; }, 128, 80); }),
  gaiola: G('Geométricas', 'Estrutura geodésica', [['Detalhe', 1, 0, 3, 1], ['Espessura', 0.02, 0.005, 0.08, 0.005]], (d, e) => arestas(new THREE.IcosahedronGeometry(1, Math.round(d)), e)),
  trelica: G('Geométricas', 'Treliça', [['Divisões', 3, 1, 5, 1], ['Espessura', 0.035, 0.01, 0.12, 0.005]], (n, e) => { n = Math.round(n); const gs = [], p = i => (i / n * 2 - 1) * 0.9; for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) for (let x = 0; x < 3; x++) { const g = new THREE.CylinderGeometry(e, e, 1.8, 8); if (x === 0) mover(g, p(a), 0, p(b)); if (x === 1) mover(g, 0, p(a), p(b), 0, 0, Math.PI / 2); if (x === 2) mover(g, p(a), p(b), 0, Math.PI / 2); gs.push(g); } for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) for (let c = 0; c <= n; c++) gs.push(mover(new THREE.IcosahedronGeometry(e * 2, 2), p(a), p(b), p(c))); return juntar(gs); }),
  organico: G('Orgânicas', 'Forma orgânica', [['Variação', 0.32, 0, 1, 0.01], ['Semente', 3, 1, 99, 1]], (a, s) => { const f = ruidoS(s); return suave(moldar(new THREE.IcosahedronGeometry(1, 40), v => v.multiplyScalar(1 + f(v.x, v.y, v.z) * a))); }),
  bolha: G('Orgânicas', 'Esfera líquida', [], () => suave(new THREE.IcosahedronGeometry(1, 56))),
  gota: G('Orgânicas', 'Gota', [], () => torno([...Array(41)].map((_, i) => { const t = i / 40 * Math.PI; return [Math.sin(t) * Math.sin(t / 2) ** 1.5 * 0.92, -Math.cos(Math.PI - t) * 1.1]; }).reverse(), 96)),
  pedra: G('Orgânicas', 'Rocha', [['Irregularidade', 0.4, 0, 1, 0.01], ['Semente', 5, 1, 99, 1]], (a, s) => { const f = ruidoS(s), h = ruidoS(s + 40); return plano(moldar(new THREE.IcosahedronGeometry(1, 5), v => { const k = 1 + f(v.x, v.y, v.z) * a + h(v.x * 3, v.y * 3, v.z * 3) * a * 0.35; v.multiplyScalar(Math.min(k, 1.05)); })); }),
  cristal: G('Orgânicas', 'Cristal', [['Lados', 6, 3, 10, 1], ['Altura', 2.6, 0.5, 6, 0.1]], (l, h) => plano(new THREE.LatheGeometry([V2(1e-4, -h / 2), V2(0.42, -h * 0.32), V2(0.52, h * 0.22), V2(1e-4, h / 2)], Math.round(l)))),
  nuvem: G('Orgânicas', 'Nuvem', [['Semente', 2, 1, 99, 1]], s => { const r = semear(s), gs = [[0, 0, 0, 0.62], [-0.6, -0.14, 0, 0.45], [0.62, -0.12, 0, 0.5], [0.25, 0.22, 0.1, 0.5], [-0.28, 0.12, -0.1, 0.46]].map(([x, y, z, e]) => mover(new THREE.IcosahedronGeometry(e * (0.9 + r() * 0.2), 12), x, y, z)); return juntar(gs); }),
  fita: G('Abstratas', 'Fita', [['Largura', 0.5, 0.05, 1.5, 0.01], ['Torções', 3, 0, 9, 1], ['Voltas', 2, 1, 5, 1]], (l, tw, n) => { n = Math.round(n); const c = t => { const a = t * TAU; return V(Math.cos(a) * (0.9 + 0.2 * Math.cos(n * a)), Math.sin(n * a) * 0.55, Math.sin(a) * (0.9 + 0.2 * Math.cos(n * a))); }; const w = V(), d = V(), up = V(0, 1, 0), q = V(); return superficie((u, v) => { const p = c(u); d.subVectors(c(u + 0.001), p).normalize(); w.crossVectors(d, up).normalize(); q.crossVectors(w, d); const a = u * TAU * Math.round(tw) / 1, k = (v - 0.5) * l; return [p.x + (w.x * Math.cos(a) + q.x * Math.sin(a)) * k, p.y + (w.y * Math.cos(a) + q.y * Math.sin(a)) * k, p.z + (w.z * Math.cos(a) + q.z * Math.sin(a)) * k]; }, 420, 14); }),
  mobius: G('Abstratas', 'Fita de Möbius', [['Largura', 0.7, 0.1, 1.4, 0.05]], l => superficie((u, v) => { const a = u * TAU, k = (v - 0.5) * l; return [(0.85 + k * Math.cos(a / 2)) * Math.cos(a), k * Math.sin(a / 2), (0.85 + k * Math.cos(a / 2)) * Math.sin(a)]; }, 240, 14)),
  helice: G('Abstratas', 'Espiral', [['Voltas', 5, 1, 20, 1], ['Espessura', 0.09, 0.01, 0.4, 0.01], ['Altura', 2.2, 0, 8, 0.1]], (n, e, h) => tubo(t => [Math.cos(t * n * TAU) * 0.8, (t - 0.5) * h, Math.sin(t * n * TAU) * 0.8], e, Math.round(n * 60), 16)),
  dna: G('Abstratas', 'Hélice dupla', [['Voltas', 2, 1, 5, 1]], n => { const gs = [], N = Math.round(n * 12), H = 1.35 * n; for (let i = 0; i <= N; i++) { const a = i / 12 * TAU, y = (i / N - 0.5) * H, x = Math.cos(a) * 0.55, z = Math.sin(a) * 0.55; gs.push(mover(new THREE.IcosahedronGeometry(0.1, 4), x, y, z), mover(new THREE.IcosahedronGeometry(0.1, 4), -x, y, -z), mover(new THREE.CylinderGeometry(0.028, 0.028, 1.1, 8), 0, y, 0, 0, -a, Math.PI / 2)); } return juntar(gs); }),
  flor: G('Abstratas', 'Flor paramétrica', [['Pétalas', 5, 2, 14, 1], ['Abertura', 0.5, 0, 1, 0.01]], (n, a) => superficie((u, v) => { const b = u * TAU, r = v * (0.62 + 0.38 * Math.abs(Math.cos(b * Math.round(n) / 2))); return [Math.cos(b) * r, Math.sin(r * 3) * 0.35 * (1 - a) + r * r * (1 - a), Math.sin(b) * r]; }, 260, 40)),
  ondas: G('Abstratas', 'Tecido ondulado', [['Largura', 4, 1, 20, 0.5], ['Altura', 4, 1, 20, 0.5]], (w, h) => new THREE.PlaneGeometry(w, h, 180, 180)),
  estrela: G('Símbolos', 'Estrela', [['Pontas', 5, 3, 16, 1], ['Miolo', 0.45, 0.1, 0.95, 0.01], ['Profundidade', 0.4, 0.02, 2, 0.02]], (n, m, p) => extrudar(poligono(radial(Math.round(n) * 2, i => (i % 2 ? m : 1))), p, 0.07)),
  coracao: G('Símbolos', 'Coração', [['Profundidade', 0.55, 0.02, 2, 0.02]], p => extrudar(coracao(), p, Math.min(0.2, p * 0.42), { passos: 10, fora: 0.02 })),
  raio: G('Símbolos', 'Raio', [['Profundidade', 0.35, 0.02, 2, 0.02]], p => extrudar(poligono([[0.18, 1.1], [-0.62, -0.12], [-0.08, -0.12], [-0.22, -1.1], [0.62, 0.22], [0.08, 0.22]]), p, 0.06)),
  play: G('Símbolos', 'Play', [['Profundidade', 0.45, 0.02, 2, 0.02]], p => extrudar(poligono([[-0.62, 0.9], [0.98, 0], [-0.62, -0.9]]), p, 0.12, { passos: 8, fora: 0.06 })),
  check: G('Símbolos', 'Certo', [['Profundidade', 0.35, 0.02, 2, 0.02]], p => extrudar(poligono([[-0.95, 0.02], [-0.62, 0.35], [-0.2, -0.08], [0.66, 0.78], [0.98, 0.45], [-0.2, -0.75]]), p, 0.06)),
  mais: G('Símbolos', 'Mais', [['Profundidade', 0.4, 0.02, 2, 0.02]], p => extrudar(poligono([[-0.28, 0.95], [0.28, 0.95], [0.28, 0.28], [0.95, 0.28], [0.95, -0.28], [0.28, -0.28], [0.28, -0.95], [-0.28, -0.95], [-0.28, -0.28], [-0.95, -0.28], [-0.95, 0.28], [-0.28, 0.28]]), p, 0.06)),
  seta: G('Símbolos', 'Seta', [['Profundidade', 0.35, 0.02, 2, 0.02]], p => extrudar(poligono([[0, 1.05], [0.85, 0.15], [0.34, 0.15], [0.34, -1], [-0.34, -1], [-0.34, 0.15], [-0.85, 0.15]]), p, 0.06)),
  balao: G('Símbolos', 'Balão de mensagem', [['Profundidade', 0.45, 0.02, 2, 0.02]], p => extrudar(balao(), p, 0.1, { passos: 7 })),
  sino: G('Símbolos', 'Sino', [], () => juntar([torno([[0, -0.62], [0.92, -0.62, 0.06], [0.92, -0.5, 0.05], [0.66, -0.2, 0.25], [0.6, 0.35, 0.3], [0.3, 0.82, 0.2], [0.09, 0.86, 0.04], [0.09, 1.02, 0.07], [0, 1.02]]), mover(new THREE.SphereGeometry(0.2, 32, 20), 0, -0.72, 0)])),
  pino: G('Símbolos', 'Localização', [], () => { const s = new THREE.Shape(); s.absarc(0, 0.35, 0.68, -0.52, Math.PI + 0.52); s.quadraticCurveTo(-0.35, -0.45, 0, -1.1); s.quadraticCurveTo(0.35, -0.45, 0.59, 0.01); const h = new THREE.Path(); h.absarc(0, 0.35, 0.27, 0, TAU, true); s.holes.push(h); return extrudar(s, 0.42, 0.09, { passos: 7, curva: 40 }); }),
  engrenagem: G('Símbolos', 'Engrenagem', [['Dentes', 12, 5, 40, 1], ['Furo', 0.35, 0, 0.7, 0.01], ['Profundidade', 0.35, 0.02, 2, 0.02]], (d, f, p) => extrudar(engrenagem(Math.round(d), 0.2, f), p, 0.04, { curva: 40 })),
  moeda: G('Símbolos', 'Moeda', [['Espessura', 0.16, 0.04, 0.6, 0.01]], e => juntar([torno([[0, -e / 2 + 0.03], [0.86, -e / 2 + 0.03], [0.86, -e / 2, 0.01], [1, -e / 2, 0.03], [1, e / 2, 0.03], [0.86, e / 2, 0.01], [0.86, e / 2 - 0.03], [0, e / 2 - 0.03]], 128).rotateX(Math.PI / 2)])),
  arco: G('Arquitetura', 'Arco', [['Vão', 1.2, 0.3, 3, 0.05], ['Espessura', 0.28, 0.05, 1, 0.01], ['Profundidade', 0.5, 0.05, 3, 0.05]], (v, e, p) => { const r = v / 2, s = new THREE.Shape(); s.moveTo(-r - e, -1); s.lineTo(-r, -1); s.lineTo(-r, 0.4); s.absarc(0, 0.4, r, Math.PI, 0, true); s.lineTo(r, -1); s.lineTo(r + e, -1); s.lineTo(r + e, 0.4); s.absarc(0, 0.4, r + e, 0, Math.PI); s.lineTo(-r - e, -1); return extrudar(s, p, 0.02, { centro: false, curva: 48 }); }),
  coluna: G('Arquitetura', 'Coluna', [['Altura', 6, 1, 20, 0.5], ['Caneluras', 20, 0, 40, 1]], (h, n) => { n = Math.round(n); const f = superficie((u, v) => { const a = -u * TAU, r = 0.6 - 0.05 * v - (n ? 0.045 * Math.abs(Math.sin(a * n / 2)) : 0); return [Math.cos(a) * r, (v - 0.5) * (h - 0.9), Math.sin(a) * r]; }, Math.max(64, n * 12), 4); return juntar([f, mover(torno([[0, 0], [0.86, 0, 0.03], [0.86, 0.2, 0.05], [0.7, 0.3, 0.05], [0.72, 0.42, 0.06], [0.6, 0.46], [0, 0.46]]), 0, -h / 2, 0), mover(torno([[0, 0], [0.55, 0], [0.62, 0.08, 0.04], [0.74, 0.24, 0.08], [0.86, 0.28, 0.02], [0.86, 0.46, 0.03], [0, 0.46]]), 0, h / 2 - 0.46, 0)]); }),
  escada: G('Arquitetura', 'Escada', [['Degraus', 6, 2, 20, 1], ['Largura', 2, 0.4, 8, 0.1]], (n, w) => { n = Math.round(n); return juntar([...Array(n)].map((_, i) => { const h = (i + 1) * 0.22; return mover(new RoundedBoxGeometry(w, h, 0.36, 3, 0.02), 0, h / 2 - n * 0.11, (n / 2 - i) * 0.36); })); }),
  pedestal: G('Arquitetura', 'Pedestal', [['Altura', 0.5, 0.05, 5, 0.05], ['Degraus', 2, 1, 4, 1]], (h, n) => { n = Math.round(n); return juntar([...Array(n)].map((_, i) => { const r = 1 - i * 0.16, a = h / n; return mover(torno([[0, 0], [r, 0, 0.02], [r, a, 0.035], [0, a]], 128), 0, -h / 2 + i * a, 0); })); }),
};
export const paramsGeo = (id, v) => (GEOS[id] || GEOS.esfera).params.map((p, i) => v[`g${i + 1}`] ?? p[1]);

/* Morph: as duas formas nascem da mesma malha, então cada vértice sabe para onde ir. */
const planos = [V(0, -1, 0), V(0.894, 0.447, 0), V(-0.894, 0.447, 0), V(0, 0.447, 0.894), V(0, 0.447, -0.894)];
const potencia = (d, n) => (Math.abs(d.x) ** n + Math.abs(d.y) ** n + Math.abs(d.z) ** n) ** (-1 / n);
export const MORFAVEIS = {
  esfera: d => d, cubo: d => d.multiplyScalar(potencia(d, 9) * 0.82), octaedro: d => d.multiplyScalar(potencia(d, 1.12) * 1.15), cristal: d => d.multiplyScalar(potencia(d, 1.15) * 0.8).multiply(V(1, 1.7, 1)),
  piramide: d => { let s = 0; for (const p of planos) s += Math.max(0, d.dot(p) / 0.5) ** 14; return d.multiplyScalar(s ** (-1 / 14)); },
  cilindro: d => { const r = Math.hypot(d.x, d.z); return d.multiplyScalar(((r / 0.82) ** 14 + (Math.abs(d.y) / 0.85) ** 14) ** (-1 / 14)); },
  toro: (d, u, v) => { const a = u * TAU, b = (v - 0.5) * TAU, r = 0.7 + 0.32 * Math.cos(b); return V(-Math.cos(a) * r, -Math.sin(b) * 0.32, Math.sin(a) * r); },
  estrela: d => { const a = Math.atan2(d.y, d.x), k = 0.62 + 0.42 * Math.abs(Math.cos(a * 2.5 + 0.785)) ** 1.6; return d.multiplyScalar(k * 1.1).multiply(V(1, 1, 0.55)); },
  coracao: d => { const x = Math.abs(d.x), k = 0.8 + 0.42 * x * (d.y > 0 ? 1 : 0.2) - (d.y > 0 ? 0.5 * Math.max(0, 0.55 - x) : 0); return V(d.x * k * 1.15, d.y * k * 1.1 + x * 0.24 - 0.05, d.z * k * 0.6); },
  organico: (() => { const f = ruidoS(11); return d => d.multiplyScalar(1 + f(d.x, d.y, d.z) * 0.42); })(),
};
function malhaMorfo(id) {
  const f = MORFAVEIS[id] || MORFAVEIS.esfera, d = V();
  const g = superficie((u, v) => { const a = u * TAU, b = v * Math.PI; d.set(-Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)); return f(d.clone(), u, v).toArray(); }, 160, 96);
  g.scale(1, 1, 1); const n = g.attributes.normal, L = 161, m = V(), k = V(); // costura: mesma normal dos dois lados
  for (let j = 0; j <= 96; j++) { const a = j * L, b = a + 160; m.fromBufferAttribute(n, a); k.fromBufferAttribute(n, b); m.add(k).normalize(); n.setXYZ(a, m.x, m.y, m.z); n.setXYZ(b, m.x, m.y, m.z); }
  if (id !== 'toro') for (const [polo, viz] of [[0, 1], [96, 95]]) { m.set(0, 0, 0); for (let i = 0; i < 160; i++) m.add(k.fromBufferAttribute(n, viz * L + i)); m.normalize(); for (let i = 0; i <= 160; i++) n.setXYZ(polo * L + i, m.x, m.y, m.z); } // no polo os triângulos degeneram
  const p = g.attributes.position; let s = 0; for (let i = L * 40; i < L * 41; i++) s += p.getX(i) * n.getX(i) + p.getY(i) * n.getY(i) + p.getZ(i) * n.getZ(i);
  if (s < 0) { g.index.array.reverse(); for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; }
  return g;
}

/** Quebra a malha em pedaços que se movem como blocos. */
export function emCacos(g, cacos = 60, semente = 1) {
  const q = g.index ? g.toNonIndexed() : g.clone(), p = q.attributes.position, n = p.count / 3, r = semear(semente), cen = new Float32Array(p.count * 3), dir = new Float32Array(p.count * 4), c = V(), sem = [], qual = new Uint16Array(n);
  const meio = i => c.set((p.getX(i * 3) + p.getX(i * 3 + 1) + p.getX(i * 3 + 2)) / 3, (p.getY(i * 3) + p.getY(i * 3 + 1) + p.getY(i * 3 + 2)) / 3, (p.getZ(i * 3) + p.getZ(i * 3 + 1) + p.getZ(i * 3 + 2)) / 3);
  for (let i = 0; i < cacos; i++) sem.push({ p: meio(Math.floor(r() * n)).clone(), soma: V(), n: 0, d: V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(), w: r() });
  for (let i = 0; i < n; i++) { meio(i); let m = 1e9, k = 0; for (let j = 0; j < cacos; j++) { const d = c.distanceToSquared(sem[j].p); if (d < m) { m = d; k = j; } } qual[i] = k; sem[k].soma.add(c); sem[k].n++; }
  for (let i = 0; i < n; i++) { const s = sem[qual[i]], k = s.n || 1; for (let j = i * 3; j < i * 3 + 3; j++) { cen.set([s.soma.x / k, s.soma.y / k, s.soma.z / k], j * 3); dir.set([s.d.x, s.d.y, s.d.z, s.w], j * 4); } }
  q.setAttribute('aCentro', new THREE.BufferAttribute(cen, 3)); q.setAttribute('aDir', new THREE.BufferAttribute(dir, 4)); return q;
}
export function comBaricentro(g) { const q = g.index ? g.toNonIndexed() : g.clone(), n = q.attributes.position.count, b = new Float32Array(n * 3); for (let i = 0; i < n; i++) b[i * 3 + i % 3] = 1; q.setAttribute('aBari', new THREE.BufferAttribute(b, 3)); return q; }

export const triangulos = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
const LIMITE = 5e5;
/** Constrói a geometria de uma camada já com os atributos que as deformações pedem. Com `copias`, reduz o detalhe até a camada inteira caber no limite de triângulos. */
export function geometriaDe(id, v, defs, copias = 1) {
  const g = construir(id, v, defs), total = triangulos(g) * copias; if (copias < 2 || total <= LIMITE) return g;
  g.dispose(); detalhe = Math.max(0.05, Math.sqrt(LIMITE / total)); try { return construir(id, v, defs); } finally { detalhe = 1; }
}
function construir(id, v, defs) {
  let g;
  if (defs.D_MORPH) {
    g = malhaMorfo(id); const b = malhaMorfo(v.morfAlvo); g.setAttribute('aPosB', b.attributes.position); g.setAttribute('aNorB', b.attributes.normal);
  } else {
    const def = GEOS[id] || GEOS.esfera; let base = id;
    // Deformações suaves precisam de malha densa: esfera comum vira a versão uniforme.
    if (defs.D_LIQ && id === 'esfera') base = 'bolha';
    if (defs.D_ARAME && (id === 'esfera' || id === 'bolha')) g = new THREE.IcosahedronGeometry(1, 5);
    else if (defs.D_ARAME && id === 'toro') g = new THREE.TorusGeometry(0.7, 0.3, 16, 48);
    else if (defs.D_ARAME && id === 'ondas') { const [w, h] = paramsGeo(id, v); g = new THREE.PlaneGeometry(w, h, 48, 48); }
    else g = GEOS[base === 'bolha' ? 'bolha' : id] ? GEOS[base].criar(...paramsGeo(base, v)) : def.criar(...paramsGeo(id, v));
  }
  return acabar(g, defs, v);
}
export function acabar(g, defs, v = {}) {
  if (defs.D_EXPL) g = emCacos(g, Math.round(v.cacos || 60), v.semente || 1);
  if (defs.D_ARAME) g = comBaricentro(g);
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}
export { juntar, mover, plano, suave, moldar, ruidoS, anelF };
