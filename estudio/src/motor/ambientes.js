/* Ambientes de luz: cenas de estúdio montadas com painéis luminosos e convertidas em mapa de reflexo (PMREM). Fazem o papel dos HDRIs, sem baixar nada. */
import * as THREE from 'three';
import { semear } from '../base/ruido.js';

export const AMBIENTES = { estudio: 'Estúdio suave', cromo: 'Cromo clássico', cromoPro: 'Cromo de estúdio', ouroPro: 'Ouro de estúdio', contraste: 'Contraste dramático', neon: 'Neon duplo', degrade: 'Degradê colorido', claro: 'Branco total', dourado: 'Interior dourado', poente: 'Pôr do sol', dia: 'Dia aberto', espaco: 'Espaço', aneis: 'Anéis de luz', grade: 'Teto de LED', vermelho: 'Alerta vermelho', arquivo: 'Meu HDRI' };
const cor = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
const domo = (cima, meio, baixo) => new THREE.Mesh(new THREE.SphereGeometry(40, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: cima }, b: { value: meio }, c: { value: baixo } },
  vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 a,b,c; varying vec3 d; void main(){ float y = normalize(d).y; gl_FragColor = vec4(y > 0. ? mix(b, a, pow(y, .6)) : mix(b, c, pow(-y, .45)), 1.); }' }));
const VP = 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const FP = 'uniform vec3 k; uniform float s; varying vec2 u; void main(){ vec2 e = smoothstep(vec2(0.), vec2(s), u)*smoothstep(vec2(0.), vec2(s), 1. - u); gl_FragColor = vec4(k*e.x*e.y, 1.); }';
/** Painel de luz voltado para o centro, em azimute/altura (graus). */
function painel(az, alt, dist, w, h, c, borda = 0.12, giro = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: c }, s: { value: borda } }, vertexShader: VP, fragmentShader: FP }));
  const a = az * Math.PI / 180, b = alt * Math.PI / 180; m.position.set(Math.sin(a) * Math.cos(b) * dist, Math.sin(b) * dist, Math.cos(a) * Math.cos(b) * dist); m.lookAt(0, 0, 0); m.rotateZ(giro * Math.PI / 180); return m;
}
const MONTA = {
  estudio: () => [domo(cor('#ffffff', 0.55), cor('#ffffff', 0.3), cor('#ffffff', 0.07)), painel(-55, 38, 10, 9, 8, cor('#ffffff', 8)), painel(75, 18, 10, 3.4, 11, cor('#eef4ff', 5)), painel(0, 78, 10, 12, 3, cor('#ffffff', 7)), painel(180, 25, 10, 14, 1.4, cor('#ffffff', 5)), painel(20, -12, 10, 10, 0.7, cor('#ffffff', 1.6))],
  contraste: () => [domo(cor('#0d0f14', 0.4), cor('#0a0b0f', 0.3), cor('#000000')), painel(-62, 8, 10, 1.5, 15, cor('#ffffff', 15)), painel(66, 12, 10, 1, 15, cor('#dfe8ff', 11)), painel(0, 70, 10, 13, 1.1, cor('#ffffff', 15)), painel(-25, 30, 10, 0.4, 9, cor('#ffffff', 5), 0.3), painel(150, 5, 10, 5, 9, cor('#8fa3c8', 0.8), 0.4), painel(-150, 5, 10, 5, 9, cor('#8fa3c8', 0.6), 0.4)],
  // Céu claro que escurece para cima, horizonte nítido e solo escuro: o reflexo clássico de metal cromado.
  cromo: () => { const d = domo(cor('#2b5fb8', 0.5), cor('#ffffff', 1.9), cor('#6b5648', 0.55)); d.material.fragmentShader = 'uniform vec3 a,b,c; varying vec3 d; void main(){ float y = normalize(d).y; vec3 u = mix(b, a, pow(clamp(y, 0., 1.), .5)), l = mix(vec3(.012,.012,.02), c, pow(clamp(-y, 0., 1.), .75)); gl_FragColor = vec4(mix(l, u, smoothstep(-.015, .03, y)), 1.); }'; return [d, painel(-50, 42, 10, 6, 5, cor('#ffffff', 5), 0.25), painel(70, 24, 10, 1, 9, cor('#ffffff', 4), 0.2)]; },
  // Letras de frente refletem só o que está atrás da câmera: ali ficam faixas claras e escuras alternadas, que dão o contraste do metal de catálogo.
  cromoPro: (a, b) => [domo(cor('#0b0d12', 0.5), cor('#05060a', 0.6), cor('#000000')), painel(0, 24, 10, 15, 2.6, cor('#ffffff', 5.2), 0.16), painel(0, 9.5, 10, 17, 0.55, cor('#ffffff', 3), 0.3), painel(0, -7, 10, 17, 1.5, cor('#cfd8ea', 0.55), 0.45), painel(0, -24, 10, 15, 2.4, cor('#ffffff', 1.1), 0.4), painel(0, 74, 10, 12, 4, cor('#ffffff', 7), 0.2), painel(-64, 10, 10, 2.6, 15, cor(a, 9), 0.25), painel(64, 10, 10, 2.6, 15, cor(b, 9), 0.25), painel(-34, 30, 10, 0.5, 11, cor('#ffffff', 9), 0.3), painel(38, 26, 10, 0.5, 11, cor('#ffffff', 7), 0.3), painel(180, 12, 10, 16, 3, cor('#ffffff', 2.4), 0.4)],
  ouroPro: () => [domo(cor('#1a0f06', 0.7), cor('#0d0703', 0.7), cor('#000000')), painel(0, 25, 10, 15, 3, cor('#fff1d6', 5), 0.18), painel(0, 9, 10, 17, 0.6, cor('#ffe7bf', 3), 0.3), painel(0, -8, 10, 17, 1.6, cor('#b5702c', 0.6), 0.45), painel(0, -25, 10, 15, 2.4, cor('#ffcf8f', 1.1), 0.4), painel(0, 75, 10, 12, 4, cor('#fff4e0', 7), 0.2), painel(-62, 10, 10, 2.4, 15, cor('#ffdca6', 9), 0.25), painel(62, 10, 10, 2.4, 15, cor('#ff9d4a', 6), 0.25), painel(-32, 28, 10, 0.5, 11, cor('#ffffff', 8), 0.3), painel(180, 12, 10, 16, 3, cor('#ffc37a', 2.4), 0.4)],
  neon: (a, b) => [domo(cor(b, 0.03), cor('#0b0d14', 0.3), cor('#000000')), painel(-70, 5, 10, 2.2, 16, cor(a, 11)), painel(70, 5, 10, 2.2, 16, cor(b, 11)), painel(-20, 62, 10, 7, 1.4, cor('#ffffff', 4)), painel(170, 10, 10, 9, 2.4, cor(a, 2.4), 0.3), painel(35, -30, 10, 9, 1.2, cor(b, 3), 0.3)],
  degrade: (a, b, c) => [domo(cor('#ffffff', 0.9), cor(a, 0.32), cor(b, 0.25)), painel(-80, 15, 10, 9, 13, cor(a, 2.4), 0.5), painel(80, 10, 10, 9, 13, cor(b, 2.4), 0.5), painel(180, -10, 10, 11, 9, cor(c, 1.8), 0.5), painel(-15, 60, 10, 8, 4, cor('#ffffff', 6), 0.25), painel(30, 20, 10, 0.8, 9, cor('#ffffff', 4), 0.3)],
  claro: () => [domo(cor('#ffffff', 1.25), cor('#ffffff', 0.95), cor('#ffffff', 0.55)), painel(-45, 45, 10, 8, 7, cor('#ffffff', 3.4), 0.25), painel(60, 30, 10, 4, 9, cor('#ffffff', 2.2), 0.25), painel(170, 0, 10, 7, 12, cor('#3a4150', -0.35), 0.4)],
  dourado: () => [domo(cor('#ffcf94', 0.5), cor('#c98444', 0.42), cor('#2a1508', 0.5)), painel(-25, 12, 10, 9, 7, cor('#ffe3b8', 1.6), 0.45), painel(-60, 25, 10, 6, 9, cor('#ffc98a', 7), 0.2), painel(58, 15, 10, 1.4, 13, cor('#ffe9c8', 9)), painel(0, 72, 10, 11, 2.2, cor('#ffdca8', 8)), painel(160, 12, 10, 9, 3, cor('#ff8a3c', 2.4), 0.3)],
  poente: () => [domo(cor('#3b3f8f', 0.45), cor('#ff8a55', 0.85), cor('#1c1220', 0.5)), painel(-35, 7, 12, 4.2, 4.2, cor('#ffc27a', 26), 0.4), painel(-35, 4, 12, 22, 3, cor('#ff7a4a', 2.2), 0.45), painel(120, 40, 12, 9, 7, cor('#6f7bff', 1), 0.45)],
  dia: () => [domo(cor('#5d9dec', 1.1), cor('#e6f1ff', 1.15), cor('#b9b2a2', 0.55)), painel(-48, 52, 12, 2.6, 2.6, cor('#fff6e4', 46), 0.35), painel(70, 35, 12, 11, 5, cor('#ffffff', 1), 0.45)],
  espaco: (a, b) => { const r = semear(4), e = [domo(cor(b, 0.02), cor('#05070d', 0.5), cor(a, 0.012)), painel(-75, 12, 12, 1.6, 8, cor('#fff4e6', 17), 0.35), painel(100, 20, 12, 9, 9, cor(b, 0.9), 0.5), painel(170, -20, 12, 10, 7, cor(a, 0.8), 0.5)]; for (let i = 0; i < 46; i++) e.push(painel(r() * 360, r() * 160 - 80, 14, 0.09, 0.09, cor('#ffffff', 10 + r() * 26), 0.3)); return e; },
  aneis: (a, b) => { const e = [domo(cor('#0a0c12', 0.3), cor('#0a0c12', 0.4), cor('#000000'))]; [[3.2, 6, '#ffffff', 8, 0], [5.6, 2.4, a, 9, 0.5], [7, -1.6, b, 8, -0.4]].forEach(([r, y, c, k, g]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.24, 12, 96), new THREE.MeshBasicMaterial({ color: cor(c, k) })); m.position.y = y; m.rotation.x = Math.PI / 2 + g; e.push(m); }); return e; },
  grade: () => { const e = [domo(cor('#11141b', 0.6), cor('#181b24', 0.7), cor('#050608', 0.5))]; for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.7), new THREE.MeshBasicMaterial({ color: cor('#f4f8ff', 9), side: THREE.DoubleSide })); m.position.set(x * 2.6, 7.5, z * 2.6); m.rotation.x = Math.PI / 2; e.push(m); } return e; },
  vermelho: () => [domo(cor('#3a0505', 0.5), cor('#5a0a06', 0.4), cor('#050000')), painel(-60, 20, 10, 5, 10, cor('#ff2a18', 7), 0.25), painel(65, 5, 10, 1, 14, cor('#ffb08a', 8)), painel(10, 75, 10, 9, 1.4, cor('#ff5a3a', 7))],
};
/** Gera os mapas sob demanda e guarda os últimos usados. */
export class Ambientes {
  constructor(renderer, lado = 512) { this.lado = lado; this.pm = new THREE.PMREMGenerator(renderer); this.mapas = new Map(); }
  obter(id, a, b, c, hdr) {
    const colorido = ['neon', 'degrade', 'espaco', 'aneis', 'cromoPro'].includes(id), k = id === 'arquivo' ? 'hdr:' + (hdr?.uuid || '') : colorido ? [id, a, b, c].join() : id;
    let m = this.mapas.get(k);
    if (m) { this.mapas.delete(k); this.mapas.set(k, m); return m.texture; }
    if (id === 'arquivo' && hdr) m = this.pm.fromEquirectangular(hdr);
    else { const s = new THREE.Scene(); s.add(...(MONTA[id] || MONTA.estudio)(a, b, c)); m = this.pm.fromScene(s, 0.012, 0.1, 100, { size: this.lado }); s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
    this.mapas.set(k, m);
    if (this.mapas.size > 14) { const [v, q] = this.mapas.entries().next().value; q.dispose(); this.mapas.delete(v); }
    return m.texture;
  }
  liberar() { this.mapas.forEach(m => m.dispose()); this.mapas.clear(); this.pm.dispose(); }
}
