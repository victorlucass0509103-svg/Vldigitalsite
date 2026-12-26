// Medidas e ajustes de áudio. Só cálculo: roda no servidor e nos testes.
import { ENVELOPE_HZ } from './tipos.ts';

const JANELA = 0.01;
function quadros(x: Float32Array, sr: number): Float32Array {
  const n = Math.max(1, Math.round(sr * JANELA)), r = new Float32Array(Math.ceil(x.length / n));
  for (let q = 0; q < r.length; q++) { let s = 0, c = 0; for (let i = q * n; i < Math.min(x.length, (q + 1) * n); i++) { s += x[i] * x[i]; c++; } r[q] = Math.sqrt(s / Math.max(1, c)); }
  return r;
}

/** Encontra a fala e deixa uma folga depois dela: a última sílaba costuma terminar baixinho. */
export function trechoDeFala(x: Float32Array, sr: number): { de: number; ate: number } {
  const total = x.length / sr, q = quadros(x, sr), ord = Float32Array.from(q).sort();
  const forte = ord[Math.floor(ord.length * 0.95)] ?? 0, chao = ord[Math.floor(ord.length * 0.08)] ?? 0;
  if (forte < 0.0015) return { de: 0, ate: total };
  const lim = Math.max(forte * 0.045, Math.min(chao * 2.6, forte * 0.3));
  let a = 0, b = q.length - 1;
  const acima = (i: number) => q[i] > lim && (q[i + 1] ?? q[i]) > lim * 0.7;
  while (a < q.length && !acima(a)) a++;
  while (b > a && !(q[b] > lim)) b--;
  if (a >= b) return { de: 0, ate: total };
  return { de: Math.max(0, a * JANELA - 0.05), ate: Math.min(total, (b + 1) * JANELA + 0.14) };
}

/** Volume de 0 a 1, ENVELOPE_HZ vezes por segundo. */
export function envelope(x: Float32Array, sr: number, hz = ENVELOPE_HZ): number[] {
  const n = sr / hz, r: number[] = [];
  for (let i = 0; i * n < x.length; i++) { let s = 0, c = 0; for (let j = Math.floor(i * n); j < Math.min(x.length, Math.floor((i + 1) * n)); j++) { s += x[j] * x[j]; c++; } r.push(Math.sqrt(s / Math.max(1, c))); }
  const ord = [...r].sort((a, b) => a - b), ref = Math.max(0.004, ord[Math.floor(ord.length * 0.95)] ?? 0);
  return r.map((v) => Math.round(Math.min(1, v / ref) * 100) / 100);
}

/** Curva suave que segura os picos; o teto deixa folga para a compressão do AAC. */
export function limitar1(v: number): number {
  const a = Math.abs(v);
  if (a <= 0.68) return v;
  return Math.sign(v) * (0.68 + 0.2 * Math.tanh((a - 0.68) / 0.2));
}

/** Iguala o volume percebido das vozes, medido só nos trechos falados. */
export function nivelarVoz(x: Float32Array, sr: number, alvo = 0.19): Float32Array {
  const q = quadros(x, sr), ord = Float32Array.from(q).sort(), forte = ord[Math.floor(ord.length * 0.95)] ?? 0;
  let s = 0, n = 0;
  for (const v of q) if (v > forte * 0.18) { s += v * v; n++; }
  const nivel = Math.sqrt(s / Math.max(1, n));
  if (nivel < 1e-4) return x;
  const g = Math.min(alvo / nivel, 24), o = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) o[i] = limitar1(x[i] * g) * 0.9;
  return o;
}

/** Relê a onda mais rápido ou mais devagar: muda o tom junto com a duração. */
export function mudarTom(x: Float32Array, fator: number): Float32Array {
  if (Math.abs(fator - 1) < 1e-3) return x;
  const n = Math.floor(x.length / fator), o = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const q = i * fator, a = Math.floor(q), f = q - a, p0 = x[Math.max(0, a - 1)], p1 = x[a], p2 = x[Math.min(x.length - 1, a + 1)], p3 = x[Math.min(x.length - 1, a + 2)];
    o[i] = p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
  }
  return o;
}

export function reamostrar(x: Float32Array, de: number, para: number): Float32Array { return de === para ? x : mudarTom(x, de / para); }

/** Trechos falados separados por pausas de pelo menos `pausa` segundos. */
export function trechosDeFala(x: Float32Array, sr: number, pausa = 0.32): [number, number][] {
  const q = quadros(x, sr), ord = Float32Array.from(q).sort(), forte = ord[Math.floor(ord.length * 0.95)] ?? 0, chao = ord[Math.floor(ord.length * 0.1)] ?? 0;
  if (forte < 0.0015) return [];
  const lim = Math.max(forte * 0.09, Math.min(chao * 3, forte * 0.35)), r: [number, number][] = [];
  for (let i = 0; i < q.length; i++) { if (q[i] <= lim) continue; const t = i * JANELA, u = r[r.length - 1]; if (u && t - u[1] < pausa) u[1] = t + JANELA; else r.push([t, t + JANELA]); }
  return r.filter(([a, b]) => b - a > 0.09).map(([a, b]) => [Math.max(0, a - 0.04), Math.min(x.length / sr, b + 0.1)]);
}
