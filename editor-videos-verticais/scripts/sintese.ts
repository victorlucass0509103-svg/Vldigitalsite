// Instrumentos e ruídos feitos por cálculo. Nenhuma gravação ou amostra de terceiros.
export const SR = 48000;
export type Onda = Float32Array;
export const nova = (seg: number): Onda => new Float32Array(Math.round(seg * SR));

let estado = 1;
export const semear = (n: number) => { estado = (n * 2654435761) >>> 0 || 1; };
export const ale = () => { estado = (estado + 0x6d2b79f5) >>> 0; let t = estado; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const ruido = () => ale() * 2 - 1;
const TAU = Math.PI * 2;

export function gerar(seg: number, f: (t: number, i: number) => number): Onda { const o = nova(seg); for (let i = 0; i < o.length; i++) o[i] = f(i / SR, i); return o; }
export function somar(dest: Onda, x: Onda, em = 0, g = 1): Onda { const d = Math.round(em * SR); for (let i = 0; i < x.length; i++) { const j = i + d; if (j >= 0 && j < dest.length) dest[j] += x[i] * g; } return dest; }
/** Soma dando a volta: caudas voltam ao começo e o laço fica contínuo. */
export function somarLaco(dest: Onda, x: Onda, em = 0, g = 1): Onda { const n = dest.length, d = Math.round(em * SR); for (let i = 0; i < x.length; i++) dest[(((i + d) % n) + n) % n] += x[i] * g; return dest; }
export const ganho = (x: Onda, g: number) => { for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
export const pico = (x: Onda) => x.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
export function normalizar(x: Onda, alvo = 0.7) { const pk = pico(x); return pk ? ganho(x, alvo / pk) : x; }
export function rms(x: Onda) { let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / x.length); }
export function fades(x: Onda, ent = 0.002, saida = 0.01) { const a = Math.round(ent * SR), b = Math.round(saida * SR); for (let i = 0; i < a && i < x.length; i++) x[i] *= i / a; for (let i = 0; i < b && i < x.length; i++) x[x.length - 1 - i] *= i / b; return x; }

/** Filtro de duas vias com corte variável. */
export function filtrar(x: Onda, tipo: 'baixa' | 'alta' | 'banda', f: number | ((t: number) => number), q = 0.8): Onda {
  const o = new Float32Array(x.length); let b = 0, l = 0;
  const fix = typeof f === 'number' ? f : 0;
  for (let i = 0; i < x.length; i++) {
    const fc = Math.min(typeof f === 'number' ? fix : f(i / SR), SR * 0.22), g = Math.tan((Math.PI * fc) / SR), k = 1 / q, a = 1 / (1 + g * (g + k));
    const v = x[i], h = (v - l - (g + k) * b) * a, bp = g * h + b, lp = g * bp + l; b = g * h + bp; l = g * bp + lp;
    o[i] = tipo === 'baixa' ? lp : tipo === 'alta' ? h : bp * k;
  }
  return o;
}

/** Corpos que ressoam: louça, metal, madeira. */
export const modal = (seg: number, modos: [f: number, amp: number, cauda: number][], bat = 0.0015) => gerar(seg, (t) => {
  let s = 0; for (const [f, a, c] of modos) s += a * Math.exp(-t / c) * Math.sin(TAU * f * t);
  return s * Math.min(1, t / bat);
});
export const estalo = (seg: number, cauda: number, f: number, q = 0.9) => filtrar(gerar(seg, (t) => ruido() * Math.exp(-t / cauda)), 'banda', f, q);
export const baque = (f0: number, f1: number, cauda: number, seg = cauda * 6) => { let fa = 0; return gerar(seg, (t) => { const f = f1 + (f0 - f1) * Math.exp(-t / (cauda * 0.5)); fa += (TAU * f) / SR; return Math.sin(fa) * Math.exp(-t / cauda) * Math.min(1, t / 0.002); }); };

/** Sala pequena: ecos curtos e cauda difusa. */
export function sala(x: Onda, cauda = 0.25, mix = 0.18, extra = cauda): Onda {
  const o = new Float32Array(x.length + Math.round(extra * SR)); o.set(x);
  const seco = Float32Array.from(o), linhas = [1116, 1277, 1422, 1617, 1801].map((n) => ({ b: new Float32Array(n), i: 0, lp: 0 }));
  for (let i = 0; i < o.length; i++) {
    let w = 0;
    for (const l of linhas) { const y = l.b[l.i]; l.lp += (y - l.lp) * 0.42; const fb = Math.pow(10, (-3 * l.b.length) / SR / cauda); l.b[l.i] = seco[i] + l.lp * fb; l.i = (l.i + 1) % l.b.length; w += y; }
    o[i] = seco[i] * (1 - mix * 0.3) + (w / linhas.length) * mix * 1.6;
  }
  return o;
}

export const nota = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
/** Corda beliscada. */
export function corda(midi: number, seg: number, brilho = 0.5, cauda = 0.996, dur = seg): Onda {
  const f = nota(midi), per = SR / f, N = Math.floor(per), fr = per - N, b = new Float32Array(N + 1);
  let ant = 0; for (let i = 0; i <= N; i++) { const r = ruido(); ant += (r - ant) * (0.25 + brilho * 0.75); b[i] = ant; }
  const pos = Math.max(1, Math.floor(N * 0.18)), exc = Float32Array.from(b); for (let i = 0; i <= N; i++) b[i] = exc[i] - exc[(i + pos) % (N + 1)] * 0.6;
  const o = nova(seg); let i0 = 0, lp = 0;
  for (let i = 0; i < o.length; i++) { const i1 = (i0 + 1) % (N + 1), y = b[i0] * (1 - fr) + b[i1] * fr; lp = y * (0.5 + brilho * 0.28) + lp * (0.5 - brilho * 0.28); b[i0] = lp * cauda; o[i] = y; i0 = i1; }
  const c = Math.round(dur * SR); for (let i = c; i < o.length; i++) o[i] *= Math.exp(-(i - c) / (0.03 * SR));
  return o;
}
export const marimba = (midi: number, seg = 0.7, v = 1) => { const f = nota(midi), c = 0.42 * Math.pow(0.5, (midi - 60) / 24); return gerar(seg, (t) => v * Math.min(1, t / 0.0015) * (Math.exp(-t / c) * Math.sin(TAU * f * t) + 0.34 * Math.exp(-t / (c * 0.28)) * Math.sin(TAU * f * 3.93 * t) + 0.1 * Math.exp(-t / (c * 0.12)) * Math.sin(TAU * f * 9.6 * t))); };
export const sininho = (midi: number, seg = 1.1, v = 1) => { const f = nota(midi); return modal(seg, [[f, v, 0.42], [f * 2.76, v * 0.42, 0.2], [f * 5.4, v * 0.2, 0.09], [f * 1.003, v * 0.3, 0.36]], 0.001); };
export const baixo = (midi: number, seg = 0.42, v = 1) => { const f = nota(midi); return gerar(seg, (t) => v * Math.min(1, t / 0.006) * Math.exp(-t / 0.24) * (Math.sin(TAU * f * t) + 0.42 * Math.sin(TAU * f * 2 * t) * Math.exp(-t / 0.1) + 0.16 * Math.sin(TAU * f * 3 * t) * Math.exp(-t / 0.05))); };
export const teclado = (midi: number, seg = 1.4, v = 1) => { const f = nota(midi); let _ = 0; return gerar(seg, (t) => { const m = Math.sin(TAU * f * 14 * t) * 0.24 * Math.exp(-t / 0.05) + Math.sin(TAU * f * t) * 0.9 * Math.exp(-t / 0.5); void _; return v * Math.min(1, t / 0.004) * Math.exp(-t / 0.75) * Math.sin(TAU * f * t + m) * (1 + 0.1 * Math.sin(TAU * 4.6 * t)); }); };
export const chocalho = (v = 1, c = 0.028) => ganho(filtrar(gerar(0.12, (t) => ruido() * Math.exp(-t / c) * Math.min(1, t / 0.006)), 'alta', 5200, 0.8), v);
export const palma = (v = 1) => { const o = nova(0.28); for (const [d, g] of [[0, 0.6], [0.011, 0.7], [0.023, 1]]) somar(o, filtrar(gerar(0.2, (t) => ruido() * Math.exp(-t / 0.032)), 'banda', 1500, 1.1), d, g); return ganho(o, v); };
export const bumbo = (v = 1) => ganho(baque(130, 48, 0.12, 0.45), v);
export const aro = (v = 1) => ganho(somar(modal(0.12, [[830, 1, 0.018], [1720, 0.7, 0.012], [2600, 0.4, 0.008]]), estalo(0.05, 0.006, 3200), 0, 0.5), v);

export function escreverWav(canais: Onda[], sr = SR): Buffer {
  const n = canais[0].length, c = canais.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  let o = 44; for (let i = 0; i < n; i++) for (const x of canais) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), o); o += 2; }
  return b;
}
