/* Letras: contornos das fontes, composição em linhas e estilos de entrada e saída, usados pelo texto 3D e pelo 2D. */
import * as THREE from 'three';
import GLIFOS from '../dados/glifos.json';
import { curva } from '../base/curvas.js';
import { acaso } from '../base/ruido.js';
import { limitar } from '../base/nucleo.js';
import { extrudar } from './geometria.js';

export const FONTES = {
  'inter-tight': { nome: 'Inter Tight', familia: 'Inter Tight', peso: 800, esp: -0.03 }, manrope: { nome: 'Manrope', familia: 'Manrope', peso: 800, esp: -0.03 },
  'archivo-black': { nome: 'Archivo Black', familia: 'Archivo Black', peso: 400, esp: -0.02 }, anton: { nome: 'Anton', familia: 'Anton', peso: 400, esp: 0.005 },
  unbounded: { nome: 'Unbounded', familia: 'Unbounded', peso: 700, esp: -0.03 }, syne: { nome: 'Syne', familia: 'Syne', peso: 800, esp: -0.02 },
  'space-grotesk': { nome: 'Space Grotesk', familia: 'Space Grotesk', peso: 700, esp: -0.03 }, michroma: { nome: 'Michroma', familia: 'Michroma', peso: 400, esp: 0 },
  orbitron: { nome: 'Orbitron', familia: 'Orbitron', peso: 800, esp: 0.02 }, 'jetbrains-mono': { nome: 'JetBrains Mono', familia: 'JetBrains Mono', peso: 700, esp: 0 },
  cinzel: { nome: 'Cinzel', familia: 'Cinzel', peso: 700, esp: 0.03 }, playfair: { nome: 'Playfair Display', familia: 'Playfair Display', peso: 700, esp: 0 },
  fraunces: { nome: 'Fraunces', familia: 'Fraunces', peso: 700, esp: -0.02 }, pacifico: { nome: 'Pacifico', familia: 'Pacifico', peso: 400, esp: 0 },
};
const fonteDe = f => GLIFOS[f] || GLIFOS['inter-tight'];
/** Glifo do caractere; sem ele, tenta a letra sem acento e, por fim, a fonte padrão. */
function glifo(f, ch) { const g = fonteDe(f).g; return g[ch] || g[ch.normalize('NFD')[0]] || GLIFOS['inter-tight'].g[ch] || g['?']; }
export const altCaixa = f => fonteDe(f).cap / 1000;

const caminho = (d, alvo) => {
  for (const m of d.matchAll(/([MLQC])([^MLQC]+)/g)) { const n = m[2].split(' ').map(x => x / 1000); if (m[1] === 'M') alvo.moveTo(...n); else if (m[1] === 'L') alvo.lineTo(...n); else if (m[1] === 'Q') alvo.quadraticCurveTo(...n); else alvo.bezierCurveTo(...n); }
  return alvo;
};
export function formasDe(grupos) { return grupos.map(([fora, ...furos]) => { const s = caminho(fora, new THREE.Shape()); furos.forEach(h => s.holes.push(caminho(h, new THREE.Path()))); return s; }); }
const prontas = new Map();
/** Geometria de uma letra com 1 unidade por eme, origem na base, centralizada na profundidade. */
export function geoLetra(fonte, ch, prof, chanfro, inflar = 0) {
  const k = [fonte, ch, prof.toFixed(3), chanfro.toFixed(3), inflar.toFixed(3)].join('|'); let g = prontas.get(k);
  if (g) return g;
  const formas = formasDe(glifo(fonte, ch)[1]);
  if (!formas.length) return null;
  g = extrudar(formas, prof, chanfro, { centro: false, curva: 10, passos: inflar ? 9 : 4, fora: inflar });
  if (prontas.size > 600) { prontas.forEach(q => q.dispose()); prontas.clear(); }
  prontas.set(k, g); return g;
}

/** Quebra em linhas e posiciona cada letra. Medidas em emes. *palavra* marca destaque; \n força a quebra. */
const compostas = new Map();
/** Letras posicionadas. Com `cabe` (altura máxima, em linhas), o texto encolhe até o bloco caber: menor, entra mais por linha. */
export function comporLetras(texto, op = {}) {
  const chave = JSON.stringify([texto, op]); let r = compostas.get(chave); if (r) return r;
  r = compor(texto, op); if (op.cabe) for (let s = 0.96; r.linhas * r.escala > op.cabe + 1e-3 && s > 0.1; s *= 0.96) { const q = compor(texto, { ...op, largura: (op.largura || 99) / s }); r = { ...q, escala: q.escala * s }; }
  if (compostas.size > 600) compostas.clear(); compostas.set(chave, r); return r;
}
/** Altura que o texto original do template ocupava, com a folga que o tipo de texto permite. */
export function alturaOriginal(original, op, folga) { const o = comporLetras(original, op), h = o.linhas * o.escala; return folga(h); }
function compor(texto, { fonte = 'inter-tight', espaco = 0, linha = 1.05, largura = 99, alinha = 'centro', caixa = false }) {
  const f = fonteDe(fonte), extra = (FONTES[fonte]?.esp || 0) + espaco, larg = ch => glifo(fonte, ch)[0] / 1000, kern = (a, b) => (f.k[a + b] || 0) / 1000;
  let s = String(texto ?? ''); if (caixa) s = s.toUpperCase();
  const palavras = []; let dest = false;
  s.split('\n').forEach((lin, i) => {
    const ps = lin.split(/\s+/).filter(Boolean); if (!ps.length) palavras.push({ cs: [], w: 0, quebra: i > 0 });
    ps.forEach((w, j) => {
      const cs = [], quebra = i > 0 && j === 0; let x = 0, ant = '';
      for (const ch of w) { if (ch === '*') { dest = !dest; continue; } if (ant) x += kern(ant, ch) + extra; cs.push({ ch, x, dest }); x += larg(ch); ant = ch; }
      palavras.push({ cs, w: x, quebra });
    });
  });
  const esp = larg(' ') + extra;
  const quebrar = max => { const ls = [{ ps: [], w: 0 }]; for (const p of palavras) { let l = ls.at(-1); if (p.quebra || (l.ps.length && l.w + esp + p.w > max)) { l = { ps: [], w: 0 }; ls.push(l); } const x = l.ps.length ? l.w + esp : 0; l.ps.push({ ...p, x }); l.w = x + p.w; } return ls; };
  // Palavra maior que a largura: o texto inteiro encolhe por igual.
  const maiorPal = Math.max(0.001, ...palavras.map(p => p.w)), escala = Math.min(1, largura / maiorPal), max = largura / escala;
  let ls = quebrar(max + 1e-6);
  if (!palavras.some(p => p.quebra)) for (let m = max * 0.95; ls.length > 1 && m > maiorPal; m -= max * 0.04) { const q = quebrar(m); if (q.length !== ls.length) break; ls = q; } // equilibra as linhas
  const W = Math.max(0.001, ...ls.map(l => l.w)), cap = f.cap / 1000, topo = /[^acegmnopqrsuvwxyz.,\-*]/.test(s.split('\n')[0]) ? cap : f.x / 1000, H = topo + (ls.length - 1) * linha, itens = []; let nP = 0; // sem maiúsculas nem hastes, centraliza pela altura do x
  ls.forEach((l, i) => {
    const x0 = alinha === 'esquerda' ? -W / 2 : alinha === 'direita' ? W / 2 - l.w : -l.w / 2, y = H / 2 - topo - i * linha;
    l.ps.forEach(p => { p.cs.forEach(c => itens.push({ ch: c.ch, x: x0 + p.x + c.x, y, w: larg(c.ch), dest: c.dest, linha: i, palavra: nP })); nP++; });
  });
  return { itens, W, H, cap, escala, linhas: ls.length, palavras: nP };
}

/* Estilos de entrada. Recebem o progresso 0..1 da unidade e devolvem deslocamento (em emes), giro (graus), escala e opacidade. */
const E = {
  nenhum: ['Sem animação', () => ({})],
  subir: ['Subir', q => ({ y: -(1 - q('expo.out')) * 1.1, o: limitar(q('none') * 3) })],
  mascara: ['Revelar por máscara', q => ({ y: -(1 - q('expo.out')) * 1.25, m: 1 })],
  cair: ['Cair', q => ({ y: (1 - q('bounce.out')) * 2.4, o: limitar(q('none') * 5) })],
  surgir: ['Surgir com desfoque', q => ({ z: (1 - q('power3.out')) * 0.6, b: (1 - q('power2.out')), o: q('power1.out') })],
  aproximar: ['Vir da câmera', q => ({ z: (1 - q('expo.out')) * 5, e: 1 + (1 - q('expo.out')) * 0.6, o: limitar(q('none') * 3) })],
  elastico: ['Elástico', q => ({ e: q('elastic.out(1,0.45)'), o: limitar(q('none') * 8) })],
  girarX: ['Virar para cima', q => ({ rx: -(1 - q('back.out(1.4)')) * 100, y: -(1 - q('power3.out')) * 0.35, o: limitar(q('none') * 4) })],
  girarY: ['Porta giratória', q => ({ ry: (1 - q('power3.out')) * 110, o: limitar(q('none') * 4) })],
  espalhar: ['Montar do caos', (q, r) => { const k = 1 - q('expo.out'); return { x: (r(1) - 0.5) * 9 * k, y: (r(2) - 0.5) * 6 * k, z: (r(3) - 0.2) * 8 * k, rx: (r(4) - 0.5) * 540 * k, ry: (r(5) - 0.5) * 540 * k, rz: (r(6) - 0.5) * 360 * k, o: limitar(q('none') * 4) }; }],
  digitar: ['Digitar', q => ({ o: q('none') > 0.02 ? 1 : 0 })],
  decifrar: ['Decifrar', (q, r) => ({ o: q('none') > 0.02 ? 1 : 0, cifra: q('none') < 0.9 })],
  carimbo: ['Carimbo', q => ({ e: 1 + (1 - q('power3.in')) * 0.9, z: (1 - q('power3.in')) * 0.8, o: limitar(0.35 + q('none') * 2.4) * (q('none') > 0 ? 1 : 0) })],
  onda: ['Onda', q => ({ y: Math.sin(q('power2.out') * Math.PI) * 0.45 - (1 - q('power3.out')) * 0.5, rz: (1 - q('power3.out')) * 18, o: limitar(q('none') * 4) })],
  abrir: ['Abrir espaçamento', q => ({ esp: -(1 - q('expo.out')) * 0.6, o: q('power1.out'), b: (1 - q('power3.out')) * 0.5 })],
};
export const ESTILOS_LETRA = Object.entries(E).map(([k, v]) => [k, v[0]]);
export const ORDENS = [['esq', 'Da esquerda'], ['dir', 'Da direita'], ['meio', 'Do centro'], ['pontas', 'Das pontas'], ['acaso', 'Aleatória']];
export const UNIDADES = [['letra', 'Letra'], ['palavra', 'Palavra'], ['linha', 'Linha'], ['tudo', 'Bloco inteiro']];
const CIFRA = 'ABCDEFGHJKLMNPRSTUVXYZ0123456789#%&$+=';
/** Estado de uma letra. `p`: progresso da entrada; `s`: da saída; i de n: posição na ordem. */
export function estadoLetra(estilo, p, s, i, n, ordem, sobra, semente = 0) {
  const pos = n <= 1 ? 0 : ordem === 'dir' ? 1 - i / (n - 1) : ordem === 'meio' ? Math.abs(i / (n - 1) * 2 - 1) : ordem === 'pontas' ? 1 - Math.abs(i / (n - 1) * 2 - 1) : ordem === 'acaso' ? acaso(i + 1, semente + 3) : i / (n - 1);
  const faz = prog => { const u = limitar((prog * (1 + sobra) - pos * sobra)); const r = E[estilo] || E.nenhum; return { u, ...r[1](c => curva(c)(u), k => acaso(i * 7 + k, semente)) }; };
  // A saída usa o mesmo estilo ao contrário e segue na direção oposta à da entrada.
  const a = p < 1 ? faz(p) : {}, b = s > 0 ? faz(1 - s) : {}, z = v => v || 0;
  return { x: z(a.x) + z(b.x), y: z(a.y) - z(b.y), z: z(a.z) + z(b.z), rx: z(a.rx) - z(b.rx), ry: z(a.ry) - z(b.ry), rz: z(a.rz) - z(b.rz), e: (a.e ?? 1) * (b.e ?? 1), o: (a.o ?? 1) * (b.o ?? 1),
    b: Math.max(z(a.b), z(b.b)), m: a.m || b.m || 0, esp: z(a.esp) + z(b.esp), cifra: !!(a.cifra || b.cifra) };
}
export const larguraLetra = (f, ch) => glifo(f, ch)[0] / 1000;
export const letraCifrada = (t, i) => CIFRA[Math.floor(acaso(Math.floor(t * 22) + i * 13, 4) * CIFRA.length)];
