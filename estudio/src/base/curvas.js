/* Curvas de animação, com os mesmos nomes que o GSAP usa: 'power3.out', 'back.out(1.7)', 'elastic.out(1,0.3)', 'steps(6)'. */
const tres = f => ({ in: f, out: p => 1 - f(1 - p), inOut: p => (p < 0.5 ? f(2 * p) / 2 : 1 - f(2 - 2 * p) / 2) });
const pot = n => tres(p => p ** n);
const FAMILIAS = {
  power1: () => pot(2), power2: () => pot(3), power3: () => pot(4), power4: () => pot(5),
  sine: () => tres(p => 1 - Math.cos(p * Math.PI / 2)),
  expo: () => tres(p => (p <= 0 ? 0 : 2 ** (10 * p - 10))),
  circ: () => tres(p => 1 - Math.sqrt(Math.max(0, 1 - p * p))),
  back: (s = 1.70158) => tres(p => p * p * ((s + 1) * p - s)),
  elastic: (amp = 1, per = 0.3) => {
    const a = Math.max(1, amp), s = per / (2 * Math.PI) * Math.asin(1 / a);
    return tres(p => 1 - (a * 2 ** (-10 * (1 - p)) * Math.sin((1 - p - s) * 2 * Math.PI / per) + 1));
  },
  bounce: () => tres(p => {
    let x = 1 - p; const n = 7.5625, d = 2.75;
    if (x < 1 / d) x = n * x * x;
    else if (x < 2 / d) x = n * (x -= 1.5 / d) * x + 0.75;
    else if (x < 2.5 / d) x = n * (x -= 2.25 / d) * x + 0.9375;
    else x = n * (x -= 2.625 / d) * x + 0.984375;
    return 1 - x;
  }),
};
/** Bézier cúbica com pontas em (0,0) e (1,1), como no CSS. */
function bezier(x1, y1, x2, y2) {
  const b = (a, c, t) => 3 * a * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + t ** 3;
  return p => {
    let a = 0, z = 1, t = p;
    for (let i = 0; i < 24; i++) { t = (a + z) / 2; if (b(x1, x2, t) < p) a = t; else z = t; }
    return b(y1, y2, t);
  };
}
const prontas = new Map();
export function curva(nome = 'power2.out') {
  let f = prontas.get(nome);
  if (f) return f;
  const m = /^(\w+)(?:\.(in|out|inOut))?(?:\(([^)]*)\))?$/.exec(nome) || [], args = m[3] ? m[3].split(',').map(Number) : [];
  if (m[1] === 'none' || m[1] === 'linear' || m[1] === 'spline') f = p => p;
  else if (m[1] === 'hold') f = p => (p >= 1 ? 1 : 0);
  else if (m[1] === 'steps') f = p => Math.min(1, Math.floor(p * (args[0] || 5) + 1e-9) / (args[0] || 5));
  else if (m[1] === 'bezier') f = bezier(...args);
  else if (FAMILIAS[m[1]]) f = FAMILIAS[m[1]](...args)[m[2] || 'out'];
  else f = curva('power2.out');
  const g = p => (p <= 0 ? 0 : p >= 1 ? 1 : f(p));
  prontas.set(nome, g);
  return g;
}
export const existeCurva = n => { const m = /^(\w+)/.exec(n || ''); return !!m && (m[1] in FAMILIAS || ['none', 'linear', 'spline', 'hold', 'steps', 'bezier'].includes(m[1])); };
/** Opções do seletor de curvas: [valor, rótulo]. */
export const CURVAS = [
  ['none', 'Linear'], ['spline', 'Contínua (passa pelos pontos)'], ['hold', 'Segurar'],
  ['power1.out', 'Suave, saída'], ['power2.out', 'Média, saída'], ['power3.out', 'Forte, saída'], ['expo.out', 'Expo, saída'], ['circ.out', 'Circular, saída'],
  ['power1.in', 'Suave, entrada'], ['power2.in', 'Média, entrada'], ['power3.in', 'Forte, entrada'], ['expo.in', 'Expo, entrada'],
  ['sine.inOut', 'Seno, ida e volta'], ['power2.inOut', 'Média, ida e volta'], ['power3.inOut', 'Forte, ida e volta'], ['expo.inOut', 'Expo, ida e volta'],
  ['back.out(1.7)', 'Passa e volta'], ['back.out(3)', 'Passa e volta, forte'], ['back.in(1.7)', 'Recua e vai'], ['elastic.out(1,0.35)', 'Elástica'], ['elastic.out(1,0.6)', 'Elástica, suave'], ['bounce.out', 'Quique'], ['steps(8)', 'Em degraus'],
];
