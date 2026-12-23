/* Animador: calcula o valor de cada propriedade em qualquer instante e controla a reprodução.
   É o único módulo que conhece trilhas e curvas. Tudo é função pura do tempo, então dá para buscar, tocar ao contrário e exportar com o mesmo resultado. */
import { curva } from '../base/curvas.js';
import { ruido1, acaso } from '../base/ruido.js';
import { ehCor, misturaLuz, limitar } from '../base/nucleo.js';

/** Valor de uma trilha ([{t, v, e}], em ordem) no tempo local t. `e` é a curva usada para chegar àquele keyframe. */
export function valorEm(ks, t) {
  const n = ks.length;
  if (t <= ks[0].t) return ks[0].v;
  if (t >= ks[n - 1].t) return ks[n - 1].v;
  let i = 1; while (ks[i].t <= t) i++;
  const a = ks[i - 1], b = ks[i], d = Math.max(1e-6, b.t - a.t), p = (t - a.t) / d;
  if (typeof a.v === 'number' && typeof b.v === 'number') {
    if (b.e !== 'spline') return a.v + (b.v - a.v) * curva(b.e)(p);
    // Hermite: atravessa os keyframes sem parar em cada um. Ideal para câmera.
    const incl = j => (ks[j + 1] && ks[j - 1] && ks[j + 1].e === 'spline' && ks[j].e === 'spline' ? (ks[j + 1].v - ks[j - 1].v) / (ks[j + 1].t - ks[j - 1].t) : (b.v - a.v) / d);
    const m0 = incl(i - 1) * d, m1 = incl(i) * d, q = p * p, c = q * p;
    return (2 * c - 3 * q + 1) * a.v + (c - 2 * q + p) * m0 + (3 * q - 2 * c) * b.v + (c - q) * m1;
  }
  if (ehCor(a.v) && ehCor(b.v)) return misturaLuz(a.v, b.v, limitar(curva(b.e)(p)));
  return a.v;
}

/** Cor da paleta ('@a') ou cor direta. '@a+30' clareia e '@a-30' escurece, em %. */
export function resolverCor(v, paleta) {
  if (typeof v !== 'string' || v[0] !== '@') return v;
  const m = /^@([abctfg])([+-]\d+)?$/.exec(v); if (!m) return v; // '@suamarca' é texto, não cor
  const c = paleta[m[1]] || '#ffffff', p = m[2] ? +m[2] / 100 : 0;
  return p ? misturaLuz(c, p > 0 ? '#ffffff' : '#000000', Math.abs(p)) : c;
}

/** Modificadores: movimento contínuo somado aos keyframes. Cada um escreve deslocamentos em `s`. */
export const MODIFICADORES = {
  flutuar: { rot: 'Floating', campos: { amp: ['Altura', 0.15, 0, 3], vel: ['Velocidade', 0.6, 0, 4], giro: ['Balanço (graus)', 4, 0, 45] },
    faz(s, m, t, f) { const w = t * m.vel * 2.2 + f; s.dy += Math.sin(w) * m.amp; s.dx += Math.sin(w * 0.61 + 1.3) * m.amp * 0.35; s.drx += Math.sin(w * 0.83) * m.giro; s.drz += Math.cos(w * 0.71) * m.giro * 0.6; } },
  girar: { rot: 'Spin', campos: { vx: ['Eixo X (graus/s)', 0, -360, 360], vy: ['Eixo Y (graus/s)', 30, -360, 360], vz: ['Eixo Z (graus/s)', 0, -360, 360] },
    faz(s, m, t) { s.drx += m.vx * t; s.dry += m.vy * t; s.drz += m.vz * t; } },
  orbitar: { rot: 'Orbit', campos: { raio: ['Raio', 3, 0, 40], vel: ['Velocidade (graus/s)', 40, -720, 720], incl: ['Inclinação', 0, -90, 90], fase: ['Posição inicial', 0, 0, 360] },
    faz(s, m, t) { const a = (m.fase + m.vel * t) * Math.PI / 180, i = m.incl * Math.PI / 180, z = Math.sin(a) * m.raio; s.dx += Math.cos(a) * m.raio; s.dz += z * Math.cos(i); s.dy += z * Math.sin(i); } },
  tremer: { rot: 'Câmera na mão', campos: { amp: ['Deslocamento', 0.08, 0, 2], giro: ['Giro (graus)', 0.6, 0, 20], vel: ['Velocidade', 1, 0, 12] },
    faz(s, m, t, f) { const w = t * m.vel; s.dx += ruido1(w, f + 1) * m.amp; s.dy += ruido1(w, f + 2) * m.amp; s.dz += ruido1(w, f + 3) * m.amp * 0.6; s.drx += ruido1(w, f + 4) * m.giro; s.dry += ruido1(w, f + 5) * m.giro; s.drz += ruido1(w, f + 6) * m.giro; } },
  pulsar: { rot: 'Pulsar', campos: { amp: ['Intensidade', 0.06, 0, 1], vel: ['Pulsos por segundo', 1, 0, 8], batida: ['Seguir a música', 0, 0, 1] },
    faz(s, m, t, f, x) {
      if (m.batida && x.batidas.length) { let b = -1; for (const q of x.batidas) { if (q > x.t) break; b = q; } if (b >= 0) s.de *= 1 + m.amp * Math.exp(-(x.t - b) * 7); return; }
      s.de *= 1 + m.amp * Math.sin(t * m.vel * Math.PI * 2);
    } },
  balancar: { rot: 'Balançar', campos: { ang: ['Ângulo', 12, 0, 180], vel: ['Velocidade', 0.5, 0, 6] },
    faz(s, m, t, f) { s.drz += Math.sin(t * m.vel * Math.PI * 2 + f) * m.ang; } },
  piscar: { rot: 'Piscar (neon)', campos: { quanto: ['Quanto apaga', 0.7, 0, 1], vel: ['Velocidade', 9, 0.5, 30], chance: ['Frequência', 0.18, 0, 1] },
    faz(s, m, t, f) { if (acaso(Math.floor(t * m.vel), f) < m.chance && acaso(Math.floor(t * m.vel / 7), f + 9) < 0.6) s.brilho *= 1 - m.quanto; } },
  glitch: { rot: 'Glitch', campos: { int: ['Intensidade', 0.7, 0, 1], vel: ['Velocidade', 10, 1, 30], chance: ['Frequência', 0.25, 0, 1] },
    faz(s, m, t, f) { if (acaso(Math.floor(t * m.vel), f) < m.chance) s.glitch += m.int * (0.4 + 0.6 * acaso(Math.floor(t * m.vel), f + 3)); } },
};
export const padraoMod = tipo => Object.fromEntries(Object.entries(MODIFICADORES[tipo].campos).map(([k, c]) => [k, c[1]]));
const zero = () => ({ dx: 0, dy: 0, dz: 0, drx: 0, dry: 0, drz: 0, de: 1, brilho: 1, glitch: 0 });

/** Prepara uma composição e avalia todas as camadas em t. `completar(camada)` devolve as propriedades com os valores padrão. */
export class Animador {
  constructor(comp, completar, batidas = []) {
    this.batidas = batidas;
    this.itens = comp.camadas.map((c, i) => {
      const v = completar(c), anim = [];
      for (const k in v) v[k] = resolverCor(v[k], comp.paleta);
      for (const [k, ks] of Object.entries(c.trilhas || {})) if (ks.length) anim.push([k, ks.map(q => ({ ...q, v: resolverCor(q.v, comp.paleta) }))]);
      return { c, v, anim, mods: (c.mods || []).filter(m => MODIFICADORES[m.tipo]), soma: zero(), fase: acaso(i + 1, 5) * 6.28, lt: 0, dentro: false };
    });
    this.porId = new Map(this.itens.map(i => [i.c.id, i]));
    this.dur = comp.duracao; this.ritmo = comp.ritmo || 1;
  }
  avaliar(t) {
    const x = { t, batidas: this.batidas };
    for (const i of this.itens) {
      const { c } = i, lt = i.lt = t - c.ini;
      // O último instante do vídeo ainda mostra as camadas que vão até o fim.
      i.dentro = c.visivel !== false && lt >= -1e-6 && (t < c.fim - 1e-6 || (c.fim >= this.dur - 1e-6 && t >= this.dur - 1e-6));
      for (const [k, ks] of i.anim) i.v[k] = valorEm(ks, lt);
      const s = Object.assign(i.soma, { dx: 0, dy: 0, dz: 0, drx: 0, dry: 0, drz: 0, de: 1, brilho: 1, glitch: 0 });
      for (const m of i.mods) MODIFICADORES[m.tipo].faz(s, m, lt * this.ritmo, i.fase, x);
    }
    return this.itens;
  }
}

/** Reprodução: tocar, pausar, reverso, loop e velocidade. Com música, o relógio do áudio manda. */
export class Relogio {
  constructor({ aoMudar, aoParar = () => {}, tempoSom = () => null }) { Object.assign(this, { aoMudar, aoParar, tempoSom, t: 0, dur: 1, vel: 1, sentido: 1, loop: true, ativo: false, ini: 0, fim: null, ant: 0 }); this.passo = this.passo.bind(this); }
  get ate() { return this.fim === null ? this.dur : Math.min(this.fim, this.dur); }
  tocar(sentido = 1) {
    this.sentido = sentido; this.ativo = true; this.ant = performance.now();
    if (sentido > 0 && this.t >= this.ate - 1e-3) this.t = this.ini; if (sentido < 0 && this.t <= this.ini + 1e-3) this.t = this.ate;
    cancelAnimationFrame(this.q); this.q = requestAnimationFrame(this.passo);
  }
  parar() { if (!this.ativo) return; this.ativo = false; cancelAnimationFrame(this.q); this.aoParar(); }
  ir(t) { this.t = limitar(t, 0, this.dur); this.ant = performance.now(); this.aoMudar(this.t, false); }
  passo(agora) {
    if (!this.ativo) return;
    const som = this.sentido > 0 && this.vel === 1 ? this.tempoSom() : null, dt = Math.min(0.1, Math.max(0, agora - this.ant) / 1000); this.ant = agora;
    this.t = som === null ? this.t + dt * this.vel * this.sentido : som;
    let voltou = false;
    if (this.sentido > 0 ? this.t >= this.ate : this.t <= this.ini) {
      if (!this.loop) { this.t = this.sentido > 0 ? this.ate : this.ini; this.aoMudar(this.t, false); this.parar(); return; }
      this.t = this.sentido > 0 ? this.ini : this.ate; voltou = true;
    }
    this.aoMudar(this.t, voltou);
    this.q = requestAnimationFrame(this.passo);
  }
}
