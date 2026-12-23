/* Ponte para js/nucleo.js, o núcleo testado que o Modo rápido também usa. */
export const { limitar, mistura, rgb, comAlfa, misturaCor, contraste, textoSobre, luminancia, paraI420, ajustarCortes } = globalThis.Nucleo;
export const novoId = () => Math.random().toString(36).slice(2, 10);
export const ehCor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const paraLuz = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const deLuz = v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/** Mistura duas cores somando luz, sem o tom acinzentado da mistura direta em sRGB. */
export function misturaLuz(a, b, p) {
  if (p <= 0) return a; if (p >= 1) return b;
  const x = rgb(a), y = rgb(b);
  return '#' + x.map((v, i) => Math.round(limitar(deLuz(mistura(paraLuz(v), paraLuz(y[i]), p)), 0, 255)).toString(16).padStart(2, '0')).join('');
}
