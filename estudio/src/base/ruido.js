/* Números pseudoaleatórios que dependem só da semente: o mesmo instante gera sempre o mesmo quadro. */
export function semear(s = 1) {
  let a = (Math.imul(Math.floor(s * 1000) ^ 0x9e3779b9, 0x85ebca6b) >>> 0) || 1;
  return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function acaso(n, s = 0) { const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }
/** Ruído contínuo em 1D, de -1 a 1. */
export function ruido1(x, s = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10);
  return (acaso(i, s) * (1 - u) + acaso(i + 1, s) * u) * 2 - 1;
}
