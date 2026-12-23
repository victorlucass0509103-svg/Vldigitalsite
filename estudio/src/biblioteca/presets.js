/* Presets de animação. Cada um grava keyframes ou modificadores comuns na camada: depois de aplicado, tudo continua editável na timeline. */
import { novaCamada, ordenar, montar } from '../motor/composicao.js';
import { TIPOS, completar } from '../motor/esquema.js';
import { valorEm, padraoMod } from '../motor/animador.js';
import { novoId } from '../base/nucleo.js';
import { MORFAVEIS } from '../motor/geometria.js';

const e2d = c => !!TIPOS[c.tipo]?.d2, tem = (c, p) => !!TIPOS[c.tipo]?.porId.has(p);
/** Ferramentas de um preset: `chaves` escreve keyframes a partir de t0 e respeita os que estão fora do trecho. */
function mesa(c, t0, dur) {
  const v = completar(c), base = p => (c.trilhas[p] ? valorEm(c.trilhas[p], t0 + dur) : v[p]);
  return { c, v, t0, dur, base, chaves(p, lista) {
    if (!tem(c, p)) return; const b = base(p), novas = lista.map(([k, val, e]) => ({ t: +(t0 + k * dur).toFixed(4), v: typeof val === 'function' ? val(b) : val, e: e || 'power2.out' })), a = novas[0].t - 1e-3, z = novas.at(-1).t + 1e-3;
    c.trilhas[p] = ordenar([...(c.trilhas[p] || []).filter(k => k.t < a || k.t > z), ...novas]);
  }, mod(tipo, o) { c.mods = c.mods.filter(m => m.tipo !== tipo); c.mods.push({ id: novoId(), tipo, ...padraoMod(tipo), ...o }); } };
}
const N = c => (e2d(c) ? { x: 'px', y: 'py', e: 'esc', r: 'rot', dy: 8, dx: 10, sinal: 1 } : { x: 'x', y: 'y', e: 'e', r: 'ry', dy: -1.1, dx: 2, sinal: -1 });
const serve3d = c => !e2d(c) && !['ambiente', 'camera', 'luz'].includes(c.tipo), visual = c => e2d(c) ? c.tipo !== 'transicao' : serve3d(c), texto = c => c.tipo === 'texto3d' || c.tipo === 'texto2d';
const P = (id, rot, quando, desc, dur, serve, faz) => ({ id, rot, quando, desc, dur, serve, faz });
export const PRESETS = [
  P('smooth', 'Smooth Entrance', 'entrada', 'Sobe de leve e aparece', 1.1, visual, m => { const n = N(m.c); m.chaves(n.y, [[0, b => b + n.dy], [1, b => b, 'expo.out']]); m.chaves('op', [[0, 0], [0.5, b => b, 'power1.out']]); m.chaves(n.e, [[0, b => b * 0.92], [1, b => b, 'expo.out']]); }),
  P('cinematic', 'Cinematic Reveal', 'entrada', 'Revelação lenta, com profundidade', 2, visual, m => { if (texto(m.c)) { m.c.props.anEstilo = 'surgir'; m.c.props.anOrdem = 'meio'; m.chaves('an', [[0, 0], [1, 1, 'power2.out']]); m.chaves(N(m.c).e, [[0, b => b * 1.14], [1, b => b, 'power3.out']]); } else { m.chaves('ry', [[0, b => b - 70], [1, b => b, 'power4.out']]); m.chaves('z', [[0, b => b - 5], [1, b => b, 'expo.out']]); m.chaves(N(m.c).e, [[0, b => b * 0.7], [1, b => b, 'expo.out']]); } m.chaves('op', [[0, 0], [0.35, b => b, 'power2.out']]); }),
  P('elastic', 'Elastic Pop', 'entrada', 'Surge com efeito de mola', 1.2, visual, m => { m.chaves(N(m.c).e, [[0, 0], [1, b => b, 'elastic.out(1,0.42)']]); m.chaves('op', [[0, 0], [0.12, b => b]]); }),
  P('glitch', 'Glitch', 'enfase', 'Falha digital em rajadas', 0.9, visual, m => { if (tem(m.c, 'glitch')) m.chaves('glitch', [[0, 0], [0.08, 1.1, 'hold'], [0.24, 0.15, 'hold'], [0.36, 1.4, 'hold'], [0.52, 0, 'hold'], [0.68, 0.9, 'hold'], [0.86, 0.1, 'hold'], [1, 0, 'hold']]); else { const n = N(m.c); m.chaves(n.x, [[0, b => b], [0.1, b => b + 3, 'hold'], [0.22, b => b - 4, 'hold'], [0.36, b => b + 1.5, 'hold'], [0.5, b => b - 2.5, 'hold'], [0.7, b => b + 4, 'hold'], [0.85, b => b, 'hold'], [1, b => b, 'hold']]); m.chaves('op', [[0, b => b], [0.16, 0.25, 'hold'], [0.24, b => b, 'hold'], [0.56, 0.4, 'hold'], [0.64, b => b, 'hold'], [1, b => b, 'hold']]); } }),
  P('morph', 'Morph', 'enfase', 'Transforma em outra forma 3D', 1.6, c => c.tipo === 'forma', m => { if (!m.c.props.morfAlvo) { const ids = Object.keys(MORFAVEIS); m.c.props.morfAlvo = ids.find(k => k !== (m.v.geo || 'esfera') && k !== 'organico') || 'cubo'; } m.chaves('morph', [[0, 0], [1, 1, 'power3.inOut']]); m.chaves('ry', [[0, b => b], [1, b => b + 180, 'power3.inOut']]); }),
  P('explode', 'Explode', 'saida', 'Estilhaça em pedaços', 1.5, c => tem(c, 'explosao') || texto(c), m => { if (tem(m.c, 'explosao')) m.chaves('explosao', [[0, 0], [1, 1.5, 'expo.out']]); else { m.c.props.anEstilo = 'espalhar'; m.chaves('sai', [[0, 0], [1, 1, 'power2.in']]); } m.chaves('op', [[0, b => b], [0.55, b => b, 'none'], [1, 0, 'power2.in']]); }),
  P('assemble', 'Assemble', 'entrada', 'Os pedaços se juntam', 1.7, c => tem(c, 'explosao') || texto(c), m => { if (m.c.tipo === 'forma' || m.c.tipo === 'logo3d') m.chaves('explosao', [[0, 1.5], [1, 0, 'expo.inOut']]); else { m.c.props.anEstilo = 'espalhar'; m.c.props.anOrdem = 'acaso'; m.chaves('an', [[0, 0], [1, 1, 'power1.inOut']]); } m.chaves('op', [[0, 0], [0.2, b => b]]); }),
  P('floating', 'Floating', 'continuo', 'Flutua sem parar', 0, visual, m => m.mod('flutuar')),
  P('orbit', 'Orbit', 'continuo', 'Gira em volta do centro', 0, c => serve3d(c) || c.tipo === 'luz', m => m.mod('orbitar')),
  P('flythrough', 'Camera Flythrough', 'entrada', 'A câmera atravessa a cena', 4, c => c.tipo === 'camera', m => { const { x, y, z } = { x: m.base('x'), y: m.base('y'), z: m.base('z') }; m.chaves('x', [[0, x + 9], [0.45, x - 4, 'spline'], [1, x, 'spline']]); m.chaves('y', [[0, y + 5], [0.45, y + 0.6, 'spline'], [1, y, 'spline']]); m.chaves('z', [[0, z + 12], [0.45, z + 3.5, 'spline'], [1, z, 'spline']]); m.chaves('rolo', [[0, 9], [0.45, -5, 'spline'], [1, 0, 'spline']]); }),
  P('bounce', 'Bounce', 'entrada', 'Cai e quica', 1.3, visual, m => { const n = N(m.c); m.chaves(n.y, [[0, b => b - n.dy * 4.4], [1, b => b, 'bounce.out']]); m.chaves('op', [[0, 0], [0.08, b => b]]); if (tem(m.c, 'ey')) { m.chaves('ey', [[0, b => b * 1.12], [0.36, b => b * 0.72, 'power2.in'], [0.52, b => b * 1.06], [0.72, b => b * 0.93], [1, b => b]]); m.chaves('ex', [[0, b => b * 0.94], [0.36, b => b * 1.2, 'power2.in'], [0.52, b => b * 0.97], [0.72, b => b * 1.04], [1, b => b]]); } }),
  P('fade', 'Fade', 'entrada', 'Aparece aos poucos', 0.8, visual, m => m.chaves('op', [[0, 0], [1, b => b, 'power1.inOut']])),
  P('fadeout', 'Fade Out', 'saida', 'Some aos poucos', 0.8, visual, m => m.chaves('op', [[0, b => b], [1, 0, 'power1.inOut']])),
  P('spin', 'Spin', 'enfase', 'Uma volta completa', 1.6, visual, m => m.chaves(N(m.c).r, [[0, b => b], [1, b => b + 360, 'power3.inOut']])),
  P('liquid', 'Liquid Transition', 'transicao', 'Ondas de cor cobrem e revelam a tela', 1.6, () => true, (m, comp, tAbs) => { const c = novaCamada('transicao', 'Liquid Transition', { estilo: 'liquido' }, { prog: [[0, 0], [0.8, 1, 'none'], [1.6, 2, 'none']] }, { ini: +tAbs.toFixed(3), fim: Math.min(comp.duracao, +(tAbs + 1.6).toFixed(3)) }); comp.camadas.push(c); return c; }),
  P('cascata', 'Letter Cascade', 'entrada', 'Letras sobem em sequência', 1.4, texto, m => { m.c.props.anEstilo = 'mascara'; m.c.props.anOrdem = 'esq'; m.chaves('an', [[0, 0], [1, 1, 'power1.out']]); }),
  P('digitar', 'Typewriter', 'entrada', 'Digita letra por letra', 1.6, texto, m => { m.c.props.anEstilo = 'digitar'; m.c.props.anSobra = 8; m.chaves('an', [[0, 0], [1, 1, 'none']]); }),
  P('decifrar', 'Decode', 'entrada', 'Letras embaralhadas que se resolvem', 1.4, texto, m => { m.c.props.anEstilo = 'decifrar'; m.chaves('an', [[0, 0], [1, 1, 'none']]); }),
  P('dissolver', 'Dissolve', 'saida', 'Queima e desaparece', 1.6, c => tem(c, 'dissolver'), m => m.chaves('dissolver', [[0, 0], [1, 1, 'power1.in']])),
  P('batida', 'Beat Pulse', 'continuo', 'Pulsa na batida da música', 0, c => visual(c) || c.tipo === 'luz', m => m.mod('pulsar', { batida: 1, amp: 0.12 })),
  P('neon', 'Neon Flicker', 'continuo', 'Pisca como letreiro', 0, c => visual(c) || c.tipo === 'luz', m => m.mod('piscar')),
  P('mao', 'Handheld Camera', 'continuo', 'Câmera na mão', 0, c => c.tipo === 'camera', m => m.mod('tremer')),
];
/** Demonstração de um preset em um objeto simples, para a miniatura e para a prévia ao passar o mouse. */
export function demoPreset(p) {
  return montar({ duracao: Math.max(2.4, (p.dur || 2.4) + 0.8) }, k => {
    k.amb({ env: 'estudio', fundo: 'cor', f1: '#12151d', bloom: 0.3, vinheta: 0, grao: 0, aberr: 0, tom: 'neutro' }); const cam = k.cam({ z: 12, y: 0.6, fov: 24 }); k.luz('L', { tipoLuz: 'direcional', int: 2, x: -4, y: 6, z: 6 });
    const vazio = { props: {}, trilhas: {}, mods: [] }, deCamera = p.serve({ tipo: 'camera', ...vazio }) && !p.serve({ tipo: 'forma', ...vazio }) && !p.serve({ tipo: 'texto3d', ...vazio }), letra = !deCamera && (p.id === 'cinematic' || !p.serve({ tipo: 'forma', ...vazio }));
    const alvo = letra ? k.poe('texto3d', 'T', { texto: 'Motion', mat: 'plastico', cor: '@a', tam: 1.3 }) : k.poe('forma', 'O', { geo: 'cubo', mat: 'plastico', cor: '@a', e: 1.15, rx: 14, ry: 28 }); if (deCamera) for (const [x, z] of [[-3, -2], [3, -3]]) k.poe('forma', `P${x}`, { geo: 'cubo', mat: 'plastico', cor: '@b', x, z });
    aplicarPreset(k.comp, deCamera ? cam : alvo, p.id, p.quando === 'continuo' ? 0 : 0.2, p.dur || null);
  });
}
/** Aplica um preset em `t` (tempo do vídeo). Entradas começam no início da camada; saídas terminam no fim, se `t` não for dado. */
export function aplicarPreset(comp, camada, id, t = null, dur = null) {
  const p = PRESETS.find(q => q.id === id); if (!p || !p.serve(camada)) return null;
  const d = Math.min(dur || p.dur, Math.max(0.2, camada.fim - camada.ini)), tAbs = t ?? (p.quando === 'saida' ? camada.fim - d : camada.ini), t0 = Math.max(0, tAbs - camada.ini);
  return p.faz(mesa(camada, t0, d), comp, tAbs) || camada;
}
