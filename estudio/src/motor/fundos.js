/* Fundos: um triângulo que cobre a tela e calcula a cor a partir da direção do olhar. Aparece também em reflexos e através do vidro. */
import * as THREE from 'three';
import { RUIDO } from './glsl.js';

export const FUNDOS = { cor: 'Cor única', degrade: 'Degradê', brilho: 'Brilho central', estudio: 'Estúdio infinito', malha: 'Degradê em movimento', aurora: 'Aurora', nebulosa: 'Nebulosa', estrelas: 'Estrelas', sintetico: 'Sol sintético', ceu: 'Céu', raios: 'Raios de luz', linhas: 'Linhas fluidas', pontos: 'Retícula', fumaca: 'Fumaça', agua: 'Submerso' };
const ESTRELAS = `vec3 estrelas(vec3 d, float n){ vec3 s = vec3(0.); for(float k = 0.; k < 3.; k++){ vec3 p = d*(70. + k*85.), i = floor(p), f = p - i, h = h33(i + k*17.); float b = step(1. - n*(.075 - k*.012), h.x); float r = length(f - .25 - h.yzx*.5); float g = smoothstep(.16 + .1*h.z, 0., r); s += b*g*g*(.9 + 5.*pow(h.y, 6.))*mix(vec3(1.,.82,.66), vec3(.7,.85,1.), h.z)*(.75 + .25*sin(uT*(1. + h.y*3.) + h.z*40.)); } return s; }`;
const F = {
  cor: 'c = uC1;',
  degrade: 'vec2 q = (vUv - .5)*vec2(uAsp > 1. ? 1. : 1., 1.); float a = radians(uAng); float k = dot(q, vec2(sin(a), cos(a)))/(abs(sin(a)) + abs(cos(a))) + .5; c = mix(uC1, uC2, smoothstep(0., 1., k));',
  brilho: 'vec2 q = (vUv - .5 - uPos*.5)*vec2(max(uAsp, .8), max(1./max(uAsp,.01)*.9, 1.)); float k = exp(-dot(q, q)*(3.4/max(.05, uEsc))); c = uC1 + (uC2 - uC1)*k*uInt; c = max(c, 0.);',
  estudio: 'float k = smoothstep(-.42, .55, d.y); c = mix(uC1, uC2, k); vec2 q = (vUv - .5 - uPos*.5)*vec2(uAsp, 1.); c += uC3*exp(-dot(q,q)*3.2/max(.05,uEsc))*uInt*.5;',
  malha: 'vec2 p = (vUv - .5)*vec2(uAsp, 1.)*uEsc; float t = uT*.12*uVel; vec2 w = vec2(ruido(vec3(p*.9, t)), ruido(vec3(p*.9 + 7., t*1.1))); p += w*1.1; float a = ruido(vec3(p*.8 + 3., t*.8))*.9 + .5, b = ruido(vec3(p*.7 - 5., t*1.2))*.9 + .5; c = mix(uC1, uC2, smoothstep(.2,.8,a)); c = mix(c, uC3, smoothstep(.45,.95,b)*uInt);',
  aurora: 'vec2 p = vec2(atan(d.x, -d.z)*1.6, d.y); float t = uT*.1*uVel; float s = 0.; for(float i = 0.; i < 4.; i++){ float y = .02 + i*.08 + ruido(vec3(p.x*1.3 + i*3.1, t + i, i))*.3; float f = exp(-max(0., p.y - y)*5.5)*smoothstep(y - .035, y + .02, p.y); s += f*(.45 + .55*ruido(vec3(p.x*9. + i*7., t*3., i)) + .25)*(1. - i*.17); } c = uC1 + mix(uC2, uC3, clamp(p.y*1.6, 0., 1.))*s*uInt + estrelas(d, .5)*.35;',
  nebulosa: 'vec3 p = d*1.7*uEsc + vec3(0., uT*.006*uVel, 0.); float n = fbm(p + fbm(p*1.4 + 4.)*1.5), m = fbm(p*1.3 + 11. + n); float k = smoothstep(-.12, .5, n), z = smoothstep(-.1, .55, m); c = uC1 + (uC2*k*k*1.1 + uC3*z*z*.9 + mix(uC2,uC3,.5)*pow(k*z, 3.)*3.)*uInt*.6; c *= 1. - smoothstep(.0,.35, fbm(p*2.2 + 21.))*.6; c += estrelas(d, .9);',
  estrelas: 'c = mix(uC1, uC2, smoothstep(-.6, .8, d.y)) + estrelas(d, uInt);',
  sintetico: 'float y = d.y; c = mix(uC2, uC1, smoothstep(0., .5, y)); c += uC3*exp(-abs(y)*8.)*.45; vec2 s = vec2(atan(d.x, -d.z) - uPos.x*.4, y - .17 - uPos.y*.4)/(.27*uEsc); float r = length(s), l = s.y, f = smoothstep(1.01, .985, r); float faixa = l > .12 ? 1. : smoothstep(0., .03, fract(l*4.4 + uT*.1*uVel) - clamp(.12 - l, 0., 1.)*.72); c = mix(c, mix(uC3, vec3(1., .8, .32), smoothstep(-.7, .9, l))*uInt*1.7, f*faixa); c += uC3*exp(-max(0., r - 1.)*2.6)*.28*uInt; c += estrelas(d, .6)*smoothstep(.12, .5, y)*(1. - f);',
  ceu: 'float k = pow(clamp(d.y*.9 + .12, 0., 1.), .55); c = mix(uC1, uC2, k); if(d.y > .01){ vec2 q = d.xz/(d.y + .12)*.55*uEsc + uT*.02*uVel; float n = fbm(vec3(q, uT*.01)) + .12; c = mix(c, vec3(1.), smoothstep(.02,.5,n)*uInt*smoothstep(0.,.25,d.y)*.8); }',
  raios: 'vec2 q = (vUv - .5 - uPos*.5)*vec2(uAsp, 1.); float a = atan(q.y, q.x), r = length(q); float n = ruido(vec3(cos(a)*3., sin(a)*3., uT*.18*uVel))*.5 + ruido(vec3(cos(a)*8., sin(a)*8., uT*.3*uVel))*.35 + .5; c = mix(uC1, uC2, clamp(n*exp(-r*1.5/max(.05,uEsc))*uInt, 0., 1.5)); c += uC3*exp(-r*7.)*uInt*.7;',
  linhas: 'vec2 p = (vUv - .5)*vec2(uAsp, 1.)*3.*uEsc; float t = uT*.12*uVel; float n = ruido(vec3(p*.55, t)) + .5*ruido(vec3(p*1.1 + 5., t*1.3)); float k = abs(fract(n*9.) - .5), w = fwidth(n*9.)*1.2; float l = smoothstep(.5 - w - .02, .5, k); c = mix(uC1, mix(uC2, uC3, clamp(n + .5, 0., 1.)), l*uInt);',
  pontos: 'vec2 p = (vUv - .5)*vec2(uAsp, 1.)*26.*uEsc; vec2 i = floor(p), f = p - i - .5; float n = ruido(vec3(i*.09, uT*.22*uVel)) + .5*ruido(vec3(i*.2 + 4., uT*.3*uVel)) + .4; float r = clamp(n, .04, .95)*.46; float w = fwidth(length(f)); c = mix(uC1, mix(uC2, uC3, clamp(n, 0., 1.)), smoothstep(r + w, r - w, length(f))*uInt);',
  fumaca: 'vec2 p = (vUv - .5)*vec2(uAsp, 1.)*1.6*uEsc; float t = uT*.08*uVel; float n = fbm(vec3(p + vec2(t, -t*.6), t) + fbm(vec3(p*1.3 - t, t*.7))*1.6); float k = smoothstep(-.25, .55, n); c = mix(uC1, uC2, k*k*uInt); c += uC3*pow(k, 5.)*.35*uInt;',
  agua: 'float k = smoothstep(-.7, .9, d.y); c = mix(uC1, uC2, k*k); vec2 q = d.xz/max(.12, d.y + .25); float r = 0.; for(float i = 1.; i < 4.; i++) r += ruido(vec3(atan(d.x, -d.z - .2)*(5. + i*4.), uT*.16*uVel*i, i*3.)); c += uC3*max(0., r*.5 + .22)*smoothstep(-.35, .85, d.y)*uInt*.8;',
};
export class Fundo {
  constructor() {
    this.u = { uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uC3: { value: new THREE.Color() }, uT: { value: 0 }, uAsp: { value: 1 }, uInt: { value: 1 }, uEsc: { value: 1 }, uAng: { value: 0 }, uVel: { value: 1 }, uPos: { value: new THREE.Vector2() }, uInv: { value: new THREE.Matrix4() }, uMundo: { value: new THREE.Matrix4() } };
    this.mats = new Map();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.obj = new THREE.Mesh(g, this.material('cor')); this.obj.frustumCulled = false; this.obj.renderOrder = -1000; this.obj.userData.fundo = true;
    this.obj.onBeforeRender = (r, s, cam) => { this.u.uInv.value.copy(cam.projectionMatrixInverse); this.u.uMundo.value.copy(cam.matrixWorld); this.obj.material.uniformsNeedUpdate = true; };
  }
  material(tipo) {
    if (!F[tipo]) tipo = 'cor';
    if (!this.mats.has(tipo)) this.mats.set(tipo, new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; varying vec3 vDir; uniform mat4 uInv, uMundo; void main(){ vUv = uv; vec4 p = uInv*vec4(position.xy, 1., 1.); vDir = mat3(uMundo)*(p.xyz/p.w); gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: `uniform vec3 uC1, uC2, uC3; uniform float uT, uAsp, uInt, uEsc, uAng, uVel; uniform vec2 uPos; varying vec2 vUv; varying vec3 vDir; ${RUIDO} ${ESTRELAS} void main(){ vec3 d = normalize(vDir), c; ${F[tipo]} gl_FragColor = vec4(c, 1.); }` }));
    return this.mats.get(tipo);
  }
  aplicar(v, t, asp) {
    const u = this.u; this.obj.material = this.material(v.fundo);
    u.uC1.value.set(v.f1); u.uC2.value.set(v.f2); u.uC3.value.set(v.f3); u.uT.value = t; u.uAsp.value = asp; u.uInt.value = v.fInt; u.uEsc.value = v.fEsc; u.uAng.value = v.fAng; u.uVel.value = v.fVel; u.uPos.value.set(v.fX, v.fY);
  }
  liberar() { this.mats.forEach(m => m.dispose()); this.obj.geometry.dispose(); }
}
