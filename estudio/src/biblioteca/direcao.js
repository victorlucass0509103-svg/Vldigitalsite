/* Direção de cena: esquemas de luz, movimentos de câmera, troca de cenário e paleta a partir da marca. */
import { TIPOS, completar } from '../motor/esquema.js';
import { novaCamada, montar, mudarDuracao, paraTrilhas } from '../motor/composicao.js';
import { padraoMod } from '../motor/animador.js';
import { novoId } from '../base/nucleo.js';
import { cameraEm } from './elementos.js';
import { CENARIOS } from './cenarios.js';

const L = (nome, tipoLuz, x, y, z, int, cor = '#ffffff', o = {}) => ({ nome, p: { tipoLuz, x, y, z, int, cor, ...o } }), S = { sombra: true };
/* [nome, descrição, ambiente, intensidade do ambiente, luzes] — posições relativas à mira da câmera. */
export const LUZES = {
  suave: ['Estúdio suave', 'Luz ampla e sombra macia, para produto', 'estudio', 1, [L('Chave', 'direcional', -5, 7, 6, 2.2, '#ffffff', S), L('Preenchimento', 'ponto', 6, 2, 6, 0.7)]],
  tres: ['Três pontos', 'Chave, preenchimento e contraluz', 'estudio', 0.55, [L('Chave', 'foco', -5, 5, 7, 4, '#fff4e6', { ...S, ang: 26 }), L('Preenchimento', 'foco', 6, 2, 6, 1.4, '#dfe9ff', { ang: 32 }), L('Contraluz', 'foco', 2, 6, -7, 5, '#ffffff', { ang: 26 })]],
  drama: ['Dramática', 'Um lado iluminado, o outro no escuro', 'contraste', 0.45, [L('Lateral', 'foco', -8, 3, 3, 6, '#ffffff', { ...S, ang: 24 }), L('Fio de luz', 'foco', 6, 5, -6, 3, '#9fb8ff', { ang: 20 })]],
  contraluz: ['Contraluz', 'Silhueta com bordas acesas', 'contraste', 0.3, [L('Trás esquerda', 'foco', -6, 4, -6, 8, '#ffffff', { ang: 26 }), L('Trás direita', 'foco', 6, 4, -6, 8, '#ffffff', { ang: 26 }), L('Frente fraca', 'direcional', 0, 3, 9, 0.35)]],
  neon: ['Neon duplo', 'Duas cores da paleta em lados opostos', 'neon', 0.9, [L('Neon esquerdo', 'foco', -7, 3, 4, 6, '@a', { ang: 32 }), L('Neon direito', 'foco', 7, 3, 4, 6, '@b', { ang: 32 }), L('Topo', 'direcional', 0, 9, 2, 0.6, '#ffffff', S)]],
  poente: ['Pôr do sol', 'Sol baixo e quente, sombra azulada', 'poente', 1, [L('Sol baixo', 'direcional', -8, 2.4, 4, 4, '#ffb06a', S), L('Céu', 'ambiente', 0, 6, 0, 0.5, '#8fa8ff')]],
  luxo: ['Luxo dourado', 'Refletores quentes sobre fundo escuro', 'dourado', 0.9, [L('Refletor quente', 'foco', -4, 7, 5, 5, '#ffd9a0', { ...S, ang: 24 }), L('Borda dourada', 'foco', 5, 4, -6, 6, '#ffb85c', { ang: 24 })]],
  noite: ['Noite azul', 'Luar frio com detalhe quente', 'espaco', 0.8, [L('Luar', 'direcional', 5, 8, 3, 2.4, '#9cc0ff', S), L('Lâmpada quente', 'ponto', -3, 1.5, 3, 1.6, '#ffb070', { queda: 1.4 })]],
  clara: ['Alta claridade', 'Fundo branco de catálogo', 'claro', 1.2, [L('Chave', 'direcional', -3, 8, 6, 1.6, '#ffffff', S)]],
  palco: ['Palco', 'Refletores com feixe visível', 'contraste', 0.35, [L('Feixe esquerdo', 'foco', -5, 8, 0, 6, '@a', { ang: 15, feixe: 1.5, ...S }), L('Feixe central', 'foco', 0, 9, 2, 5, '#ffffff', { ang: 14, feixe: 1, ...S }), L('Feixe direito', 'foco', 5, 8, 0, 6, '@b', { ang: 15, feixe: 1.5, ...S })]],
  alerta: ['Alerta vermelho', 'Vermelho industrial', 'vermelho', 0.9, [L('Vermelho', 'foco', -5, 6, 4, 7, '#ff2a1a', { ...S, ang: 30 }), L('Recorte', 'foco', 6, 3, -5, 4, '#ffffff', { ang: 22 })]],
  paleta: ['Cores da marca', 'Usa as três cores da paleta', 'degrade', 1, [L('Cor principal', 'foco', -6, 4, 6, 4.5, '@a', { ang: 30 }), L('Cor secundária', 'foco', 6, 4, 5, 4.5, '@b', { ang: 30 }), L('Detalhe', 'foco', 0, 5, -7, 5, '@c', { ang: 28 }), L('Topo', 'direcional', 0, 9, 3, 0.8, '#ffffff', S)]],
};
export const ambientesDe = comp => comp.camadas.filter(c => c.tipo === 'ambiente');
/** Ambiente no ar no instante t. Em vídeos de várias cenas, cada uma tem o seu. */
export const ambienteDe = (comp, t) => { const l = ambientesDe(comp); return (t === undefined ? null : l.filter(c => t >= c.ini - 1e-6 && t < c.fim).at(-1)) || l[0]; };
/** Troca todas as luzes por um esquema pronto, posicionado em volta do que a câmera mira. */
export function aplicarLuzes(comp, id, t = comp.duracao / 2) {
  const [, , env, envInt, luzes] = LUZES[id], { alvo: [x, y, z], altura } = cameraEm(comp, t), u = altura / 7.6, varios = ambientesDe(comp).length > 1, amb = ambienteDe(comp, t), [ini, fim] = varios && amb ? [amb.ini, amb.fim] : [0, comp.duracao], daqui = c => c.tipo === 'luz' && c.ini < fim - 1e-6 && c.fim > ini + 1e-6, i = comp.camadas.findIndex(daqui); // em vídeos de várias cenas, só a cena no ar muda
  const novas = luzes.map(({ nome, p }) => novaCamada('luz', nome, { ...p, x: x + p.x * u, y: y + p.y * u, z: z + p.z * u, ax: x, ay: y, az: z, raioS: Math.max(6, 9 * u) }, {}, { ini, fim }));
  comp.camadas = comp.camadas.filter(c => !daqui(c)); comp.camadas.splice(Math.max(0, i < 0 ? comp.camadas.findIndex(c => c.tipo === 'camera') + 1 : Math.min(i, comp.camadas.length)), 0, ...novas);
  if (amb) { amb.props.env = env; amb.props.envInt = envInt; delete amb.trilhas.envInt; delete amb.trilhas.exposicao; } return novas;
}

const PROPS_CAM = ['x', 'y', 'z', 'ax', 'ay', 'az', 'fov', 'tamO', 'orbita', 'rolo'];
/* Cada movimento recebe a câmera em repouso e devolve as trilhas em função da duração. `v(k)` é a posição a k vezes a distância da mira. */
export const CAMERAS = {
  parada: ['Parada', 'Sem movimento', () => ({})],
  orbita: ['Órbita suave', 'Contorna o assunto devagar', (b, D) => ({ orbita: [[0, -18], [D, 18, 'sine.inOut']] })],
  volta: ['Volta completa', 'Gira 360 graus em volta', (b, D) => ({ orbita: [[0, 0], [D, 360, 'sine.inOut']] })],
  aproximar: ['Aproximar', 'Avança devagar até o assunto', (b, D) => b.reta([[0, 1.32], [D, 0.94, 'sine.inOut']])],
  afastar: ['Afastar', 'Começa no detalhe e revela o todo', (b, D) => b.reta([[0, 0.45], [D * 0.7, 1, 'power3.out'], [D, 1.06, 'none']])],
  travelling: ['Travelling lateral', 'Desliza de um lado para o outro', (b, D) => ({ x: [[0, b.x - b.dist * 0.26], [D, b.x + b.dist * 0.26, 'sine.inOut']], ax: [[0, b.ax - b.dist * 0.08], [D, b.ax + b.dist * 0.08, 'sine.inOut']] })],
  grua: ['Grua', 'Desce do alto até a altura do assunto', (b, D) => ({ y: [[0, b.y + b.dist * 0.62], [D * 0.75, b.y, 'power2.inOut']], orbita: [[0, -14], [D, 5, 'sine.inOut']] })],
  voo: ['Camera Flythrough', 'Atravessa a cena em curva', (b, D) => ({ x: [[0, b.x + b.dist * 0.7], [D * 0.35, b.x - b.dist * 0.32, 'spline'], [D * 0.75, b.x, 'spline']], y: [[0, b.y + b.dist * 0.4], [D * 0.35, b.y + b.dist * 0.05, 'spline'], [D * 0.75, b.y, 'spline']], z: [[0, b.z + b.dist * 0.8], [D * 0.35, b.z - b.dist * 0.1, 'spline'], [D * 0.75, b.z, 'spline']], rolo: [[0, 10], [D * 0.35, -6, 'spline'], [D * 0.75, 0, 'spline']] })],
  vertigem: ['Vertigem', 'O fundo se estica e o assunto fica do mesmo tamanho', (b, D) => ({ ...b.reta([[0, 0.55], [D, 1.5, 'sine.inOut']]), fov: Array.from({ length: 13 }, (_, i) => { const p = i / 12, k = 0.55 + 0.95 * (0.5 - Math.cos(Math.PI * p) / 2); return [D * p, 2 * Math.atan(Math.tan(b.fov * Math.PI / 360) / k) * 180 / Math.PI, 'none']; }) })],
  topo: ['Vista de cima', 'Começa em cima e desce para a frente', (b, D) => ({ y: [[0, b.ay + b.dist * 1.05], [D * 0.7, b.y, 'power3.inOut']], z: [[0, b.az + b.dist * 0.12], [D * 0.7, b.z, 'power3.inOut']] })],
  impacto: ['Impacto', 'Zoom rápido que freia no assunto', (b, D) => ({ ...b.reta([[0, 2.6], [Math.min(1, D * 0.25), 1, 'expo.out'], [D, 0.93, 'none']]), rolo: [[0, -8], [Math.min(1, D * 0.25), 0, 'expo.out']] })],
  mao: ['Câmera na mão', 'Tremor leve e natural', () => ({}), ['tremer', { amp: 0.09, giro: 0.7 }]],
};
export function aplicarCamera(comp, id, camada = null) {
  let c = camada || cameraEm(comp, comp.duracao / 2).c || comp.camadas.find(k => k.tipo === 'camera'); if (!c) { c = novaCamada('camera', 'Câmera', { z: 12 }, {}, { fim: comp.duracao }); comp.camadas.splice(1, 0, c); }
  // O repouso é o enquadramento depois da entrada: é ele que o template foi desenhado para mostrar.
  const D = c.fim - c.ini, q = cameraEm({ ...comp, camadas: [{ ...c, visivel: true }] }, c.ini + D * 0.62), v = q.v || completar(c), [px, py, pz] = q.pos, b = { x: px, y: py, z: pz, ax: v.ax, ay: v.ay, az: v.az, fov: v.fov, dist: q.dist };
  b.reta = ks => Object.fromEntries([['x', px, v.ax], ['y', py, v.ay], ['z', pz, v.az]].map(([k, p, a]) => [k, ks.map(([t, f, e]) => [t, a + (p - a) * f, e])]));
  for (const p of PROPS_CAM) delete c.trilhas[p]; delete c.porFormato; Object.assign(c.props, { x: +px.toFixed(4), y: +py.toFixed(4), z: +pz.toFixed(4), ax: v.ax, ay: v.ay, az: v.az, fov: v.fov, tamO: v.tamO, orbita: 0, rolo: 0 });
  Object.assign(c.trilhas, paraTrilhas(CAMERAS[id][2](b, D))); c.mods = c.mods.filter(m => m.tipo !== 'tremer'); const m = CAMERAS[id][3]; if (m) c.mods.push({ id: novoId(), tipo: m[0], ...padraoMod(m[0]), ...m[1] }); return c;
}

/** Aproxima (f < 1) ou afasta (f > 1) a câmera da mira, em toda a animação. */
export function distanciar(c, f) { const v = completar(c); for (const [p, a] of [['x', 'ax'], ['y', 'ay'], ['z', 'az']]) { const m = c.trilhas[a] ? c.trilhas[a][0].v : v[a], g = q => +(m + (q - m) * f).toFixed(4); if (c.trilhas[p]) c.trilhas[p].forEach(k => { k.v = g(k.v); }); c.props[p] = g(v[p]); } if (v.tipoCam === 'orto') { if (c.trilhas.tamO) c.trilhas.tamO.forEach(k => { k.v *= f; }); c.props.tamO = +(v.tamO * f).toFixed(3); } }

const DE_CENARIO = c => ['ambiente', 'camera', 'luz', 'planeta', 'portal', 'cortina', 'aguaViva', 'canos', 'tanque', 'linha'].includes(c.tipo) || TIPOS[c.tipo]?.cenario || (c.tipo === 'particulas' && completar(c).modo !== 'texto') || (c.tipo === 'forma' && completar(c).clones !== 'nao');
/** Troca o mundo em volta e mantém textos, logo, produtos e objetos, reposicionados para a câmera nova. Em vídeos de várias cenas, com `t`, muda só a que está no ar naquele instante. */
export function trocarCenario(comp, id, t) {
  const amb = t !== undefined && ambientesDe(comp).length > 1 ? ambienteDe(comp, t) : null, ini = amb ? amb.ini : 0, d = amb ? amb.fim - amb.ini : comp.duracao, daqui = c => !amb || (c.ini > ini - 0.06 && c.fim < ini + d + 0.06);
  const alvoAnt = cameraEm(comp, ini + d * 0.6), novo = montar({ duracao: CENARIOS[id].dur, paleta: comp.paleta }, k => CENARIOS[id].faz(k, { sem: true })); mudarDuracao(novo, d); const alvo = cameraEm(novo, d * 0.6), u = alvo.altura / alvoAnt.altura;
  const sai = c => daqui(c) && DE_CENARIO(c), onde = amb ? Math.max(0, comp.camadas.findIndex(sai)) : 0, antes = comp.camadas.slice(0, onde), ficam = comp.camadas.filter(c => !sai(c)), ids = new Set(ficam.map(c => c.id));
  if (amb) for (const c of novo.camadas) { c.ini += ini; c.fim += ini; }
  for (const c of ficam) {
    if (c.pai && !ids.has(c.pai)) c.pai = null; if (!daqui(c) || TIPOS[c.tipo].d2 || c.pai) continue; const v = completar(c);
    for (const [p, i] of [['x', 0], ['y', 1], ['z', 2]]) { const f = q => +(alvo.alvo[i] + (q - alvoAnt.alvo[i]) * u).toFixed(3); if (c.trilhas[p]) c.trilhas[p].forEach(k => { k.v = f(k.v); }); c.props[p] = f(v[p] || 0); }
    const tam = c.tipo === 'texto3d' ? ['tam', 'larg'] : ['e']; for (const p of tam) { if (c.trilhas[p]) c.trilhas[p].forEach(k => { k.v = +(k.v * u).toFixed(4); }); c.props[p] = +((v[p] ?? 1) * u).toFixed(4); }
  }
  comp.camadas = [...antes, ...novo.camadas, ...ficam.filter(c => !antes.includes(c))]; return comp;
}

/** Paleta completa a partir de uma cor da marca. */
export function paletaDaCor(cor, claro = false) {
  const n = parseInt(cor.slice(1), 16), [r, g, b] = [n >> 16 & 255, n >> 8 & 255, n & 255].map(x => x / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const hsl = (H, S, Lu) => { const c = (1 - Math.abs(2 * Lu - 1)) * S, x = c * (1 - Math.abs(((H / 60) % 2) - 1)), m = Lu - c / 2, [R, G, B] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(((H % 360) + 360) % 360 / 60)]; return '#' + [R, G, B].map(q => Math.round((q + m) * 255).toString(16).padStart(2, '0')).join(''); }, H = h * 60, sat = Math.max(s, s < 0.08 ? s : 0.45);
  return claro ? { a: cor, b: hsl(H + 38, sat, 0.62), c: hsl(H + 180, sat * 0.8, 0.5), t: hsl(H, Math.min(sat, 0.4), 0.13), f: hsl(H, sat * 0.7, 0.95), g: hsl(H, sat * 0.7, 0.86) } : { a: cor, b: hsl(H + 38, sat, 0.6), c: hsl(H + 180, sat * 0.85, 0.66), t: '#f7f8fc', f: hsl(H, sat * 0.6, 0.045), g: hsl(H, sat * 0.6, 0.16) };
}
