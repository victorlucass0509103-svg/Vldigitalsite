/* Partículas na GPU. A posição de cada uma é função da semente e do tempo, então dá para voltar no tempo e exportar sem diferença. */
import * as THREE from 'three';
import { RUIDO } from './glsl.js';
import { semear } from '../base/ruido.js';

export const PARTICULAS = { poeira: 'Poeira no ar', galaxia: 'Galáxia', vortice: 'Vórtice', esfera: 'Esfera viva', explosao: 'Explosão', faiscas: 'Faíscas', chuva: 'Chuva', neve: 'Neve', bolhas: 'Bolhas', velocidade: 'Velocidade da luz', ondas: 'Mar de pontos', anel: 'Anel de energia', texto: 'Formar texto ou logo' };
/* a: vetor aleatório 0..1 fixo da partícula; b: outro; T: tempo; devolve p (posição) e m (multiplicador de tamanho e brilho). */
const MODO = {
  poeira: 'p = (a - .5)*uArea; p += vec3(ruido(vec3(a.x*40., T*.12, 1.)), ruido(vec3(a.y*40., T*.12, 2.)), ruido(vec3(a.z*40., T*.12, 3.)))*uTurb*1.6; p.y = mod(p.y + T*.12*(b.x - .3) + uArea.y*.5, uArea.y) - uArea.y*.5; m = .35 + .65*b.y; m *= .55 + .45*sin(T*(.6 + b.z*1.6) + a.x*30.);',
  galaxia: 'float r = pow(a.x, .62)*uRaio, br = floor(a.y*4.)*1.5708; float an = br + r*1.15/uRaio*4.2 + (b.x - .5)*(1.1 - .6*r/uRaio) - T*.55/(0.35 + r/uRaio); float h = (b.y + b.z + a.z - 1.5)*.42*exp(-r/uRaio*2.6)*uRaio*.32 + (a.z - .5)*.1; p = vec3(cos(an)*r, h, sin(an)*r); m = mix(1.5, .5, r/uRaio)*(.4 + b.y);',
  vortice: 'float y = fract(a.x + T*.1*(.5 + b.x)); float r = mix(.12, 1., pow(y, 1.4))*uRaio*(.75 + .5*b.y); float an = a.y*6.2832 + T*2.4/(0.4 + y*1.6) + y*7.; p = vec3(cos(an)*r, (y - .5)*uArea.y, sin(an)*r); m = smoothstep(0.,.1,y)*smoothstep(1.,.75,y)*(.5 + b.z);',
  esfera: 'float z = a.x*2. - 1., an = a.y*6.2832; vec3 d = vec3(sqrt(1. - z*z)*vec2(cos(an), sin(an)), z).xzy; float n = ruido(d*1.7 + T*.22) + .5*ruido(d*3.6 - T*.3); p = d*uRaio*(1. + n*uTurb*.9 + (b.x - .5)*.06); m = .45 + 1.2*max(0., n + .2);',
  explosao: 'float z = a.x*2. - 1., an = a.y*6.2832; vec3 d = vec3(sqrt(1. - z*z)*vec2(cos(an), sin(an)), z); float v = .25 + pow(b.x, 2.)*1.4, k = uProg; p = d*uRaio*v*(1. - exp(-k*3.4)); p.y -= k*k*.9*uTurb*uRaio*.4; p += vec3(ruido(p*.7 + k), ruido(p*.7 + 5. + k), ruido(p*.7 + 9.))*k*uTurb*.6; m = smoothstep(0.,.02,k)*pow(max(0., 1. - k*(.55 + .45*b.y)), 1.4)*(.5 + b.z);',
  faiscas: 'float vida = .5 + b.x*.9, k = fract(T/vida + a.x); float s = floor(T/vida + a.x); vec3 q = h33(vec3(a.x*900., s, 3.)); float an = q.x*6.2832; vec3 v = vec3(cos(an)*(.2 + q.y), 1.1 + q.z*1.6, sin(an)*(.2 + q.y))*uRaio; p = v*k*vida - vec3(0., 4.6*uRaio*.55, 0.)*k*k*vida*vida; m = (1. - k)*(.4 + b.z);',
  chuva: 'p = (a - .5)*uArea; p.y = uArea.y*.5 - mod(a.y*uArea.y + T*(9. + b.x*5.)*uVento, uArea.y); m = .5 + b.y*.5;',
  neve: 'p = (a - .5)*uArea; p.y = uArea.y*.5 - mod(a.y*uArea.y + T*(.5 + b.x*.6), uArea.y); p.x += sin(T*.7 + b.y*40.)*.3*uTurb; p.z += cos(T*.55 + b.z*40.)*.3*uTurb; m = .45 + b.y*.8;',
  bolhas: 'p = (a - .5)*uArea; p.y = mod(a.y*uArea.y + T*(.35 + b.x*.9), uArea.y) - uArea.y*.5; p.x += sin(T*1.5 + b.y*50.)*.12*uTurb; m = (.3 + pow(b.z, 3.)*1.6)*smoothstep(-.5, -.42, p.y/uArea.y)*smoothstep(.5,.4,p.y/uArea.y);',
  velocidade: 'float an = a.x*6.2832, r = uRaio*(.18 + pow(a.y, .7)); float L = uArea.z; float z = mod(a.z*L + T*uVento*(14. + b.x*10.), L); p = vec3(cos(an)*r, sin(an)*r, z - L); m = smoothstep(0., L*.25, z)*(.4 + b.y);',
  ondas: 'float N = floor(sqrt(uN)); vec2 g = vec2(mod(float(gl_VertexID), N), floor(float(gl_VertexID)/N))/N - .5; p = vec3(g.x*uArea.x, 0., g.y*uArea.z); float n = sin(p.x*.8 + T*1.1)*.5 + sin(p.z*.7 - T*.9)*.5 + ruido(vec3(p.xz*.32, T*.25))*1.6; p.y = n*uTurb*.9; m = .45 + .55*smoothstep(-.6, 1., n);',
  anel: 'float an = a.x*6.2832 + T*(.3 + b.x*.5); float e = (b.y - .5) + (b.z - .5); float n = ruido(vec3(cos(an)*2.2, sin(an)*2.2, T*.5)); float r = uRaio*(1. + e*.14*uTurb + n*.12*uTurb); p = vec3(cos(an)*r, sin(an)*r, (a.z - .5)*.5*uTurb); m = .3 + pow(b.z, 2.) + max(0., n)*.8;',
  texto: 'vec3 alvo = aAlvo; float at = (alvo.x/max(.01, uRaio) + 1.)*.25 + a.x*.35; float k = clamp((uProg*1.65 - at), 0., 1.); k = k*k*(3. - 2.*k); vec3 caos = (a - .5)*uArea + vec3(ruido(vec3(a.xy*9., T*.3)), ruido(vec3(a.yz*9., T*.3)), ruido(vec3(a.zx*9., T*.3)))*1.6; vec3 des = vec3(ruido(alvo*1.7 + T*.6), ruido(alvo*1.7 + 7. + T*.6), ruido(alvo*1.7 + 13.))*uTurb*.12; p = mix(caos, alvo + des, k); p += normalize(caos - alvo + .001).yzx*sin(k*3.1416)*.9*uTurb; m = mix(.5, 1., k)*(.55 + b.y*.7);',
};
/* `lugar` calcula a posição em qualquer instante. Com rastro, cada partícula vira uma faixa entre onde está e onde estava. */
const VS = (m, rastro) => /* glsl */`
attribute vec3 a, b; ${m === 'texto' ? 'attribute vec3 aAlvo;' : ''} ${rastro ? 'attribute vec2 canto;' : ''}
uniform float uT, uTam, uVar, uPx, uRaio, uTurb, uProg, uN, uVento, uOp, uBrilho, uCauda, uAsp; uniform vec3 uArea, uC1, uC2; varying vec4 vCor; varying vec2 vC;
${RUIDO}
void lugar(float T, float uProg, out vec3 p, out float m){ p = vec3(0.); m = 1.; ${MODO[m]} }
void main(){
  vec3 P; float M; lugar(uT, uProg, P, M); vec4 vis = modelViewMatrix*vec4(P, 1.), clip = projectionMatrix*vis; bool orto = projectionMatrix[3][3] > .5;
  float tama = uTam*mix(1., .25 + 1.5*b.x*b.x, uVar)*length(modelMatrix[1].xyz)*M, px = tama*uPx*projectionMatrix[1][1]/(orto ? 1. : max(.05, -vis.z));
  float peq = min(1., px/1.4), perto = orto ? 1. : smoothstep(.05, .6, -vis.z);
  vec3 c = mix(uC1, uC2, smoothstep(.15, .85, a.z*.6 + b.x*.4)); vCor = vec4(c*uBrilho*(.5 + M*.5), uOp*clamp(M*2., 0., 1.)*peq*perto); vC = vec2(0.);
  ${rastro ? `vec3 P0; float M0; lugar(uT - uCauda, max(0., uProg - uCauda), P0, M0); vec4 v0 = modelViewMatrix*vec4(P0, 1.); if(!orto){ if(vis.z > -.1){ float k = (v0.z + .1)/(v0.z - vis.z); vis = mix(v0, vis, clamp(k, 0., 1.)); } } vec4 c1 = projectionMatrix*vis, c0 = projectionMatrix*v0;
  vec2 s1 = c1.xy/c1.w*vec2(uAsp, 1.), s0 = c0.xy/c0.w*vec2(uAsp, 1.), dir = s1 - s0; float L = length(dir); dir = L > 1e-5 ? dir/L : vec2(0., 1.); vec2 n = vec2(-dir.y, dir.x); float larg = clamp(max(px, 1.3), 0., 60.)/uPx*.5;
  vec4 q = canto.y > .5 ? c1 : c0; q.xy += (n*canto.x*larg + dir*(canto.y - .5)*larg*2.)*q.w/vec2(uAsp, 1.); vC = vec2(canto.x, canto.y); bool salto = distance(P, P0) > max(uArea.y, uArea.z)*.4 || v0.z > -.05; gl_Position = (M <= .001 || (salto && !orto)) ? vec4(2., 2., 2., 1.) : q;`
    : 'gl_Position = clip; gl_PointSize = M <= .001 ? 0. : clamp(max(px, 1.4), 0., 220.);'}
}`;
const FORMA = {
  suave: 'float k = max(0., 1. - r*2.); k = k*k*(3. - 2.*k);', disco: 'float k = smoothstep(.5, .42, r);', brilho: 'float k = pow(max(0., 1. - r*2.), 3.)*1.4 + .22*max(0., 1. - abs(q.x)*22.)*max(0., 1. - r*2.) + .22*max(0., 1. - abs(q.y)*22.)*max(0., 1. - r*2.);',
  bolha: 'float k = smoothstep(.5,.46,r)*(smoothstep(.3,.5,r)*.8 + .06) + smoothstep(.09,.0,length(q - vec2(-.16,-.16)))*.9;', quadrado: 'float k = step(max(abs(q.x), abs(q.y)), .42);', 
};
export const FORMAS_PARTICULA = { suave: 'Luz suave', disco: 'Disco', brilho: 'Estrela', bolha: 'Bolha', quadrado: 'Quadrado', risco: 'Rastro' };

export function criarParticulas(v, alvos) {
  const n = Math.max(1, Math.round(v.n)), r = semear(v.semente || 1), rastro = v.formaP === 'risco' && v.modo !== 'ondas', a = new Float32Array(n * 3), b = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) { a[i] = r(); b[i] = r(); }
  const At = rastro ? THREE.InstancedBufferAttribute : THREE.BufferAttribute, g = rastro ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
  if (rastro) { g.instanceCount = n; g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)); g.setAttribute('canto', new THREE.Float32BufferAttribute([-1, 0, 1, 0, 1, 1, -1, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); } else g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('a', new At(a, 3)); g.setAttribute('b', new At(b, 3));
  if (v.modo === 'texto') { const t = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const q = alvos && alvos.length ? alvos[Math.floor(r() * alvos.length)] : [0, 0, 0]; t.set(q, i * 3); } g.setAttribute('aAlvo', new At(t, 3)); }
  const u = { uT: { value: 0 }, uTam: { value: 0.05 }, uVar: { value: 1 }, uPx: { value: 540 }, uRaio: { value: 3 }, uTurb: { value: 1 }, uProg: { value: 1 }, uN: { value: n }, uVento: { value: 1 }, uOp: { value: 1 }, uBrilho: { value: 1 }, uCauda: { value: 0.05 }, uAsp: { value: 1.7 }, uArea: { value: new THREE.Vector3(10, 6, 10) }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() } };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS(MODO[v.modo] ? v.modo : 'poeira', rastro), side: THREE.DoubleSide,
    fragmentShader: `varying vec4 vCor; varying vec2 vC; void main(){ ${rastro ? 'float k = (1. - vC.x*vC.x)*pow(vC.y, 1.6);' : `vec2 q = gl_PointCoord - .5; float r = length(q); ${FORMA[v.formaP] || FORMA.suave}`} if(k <= .002) discard; gl_FragColor = vec4(vCor.rgb, k*vCor.a); }`,
    transparent: true, depthWrite: false, blending: v.soma ? THREE.AdditiveBlending : THREE.NormalBlending });
  const o = rastro ? new THREE.Mesh(g, m) : new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5;
  return { obj: o, aplicar(v, s, t, k) { u.uT.value = t * v.vel; u.uTam.value = v.tam; u.uVar.value = v.tamVar; u.uPx.value = k.alturaPx / 2; u.uAsp.value = k.w / k.h; u.uCauda.value = v.cauda; u.uRaio.value = v.raio; u.uTurb.value = v.turb; u.uProg.value = v.prog; u.uVento.value = v.vento; u.uOp.value = v.op; u.uBrilho.value = v.brilho * s.brilho; u.uArea.value.set(v.ax, v.ay, v.az); u.uC1.value.set(v.c1); u.uC2.value.set(v.c2); }, liberar() { g.dispose(); m.dispose(); } };
}
/** Sorteia pontos dentro de um conjunto de formas 2D, proporcional à área. */
export function pontosEmFormas(formas, n, prof = 0.15, semente = 2) {
  const r = semear(semente), tri = []; let soma = 0;
  for (const { f, x = 0, y = 0, e = 1 } of formas) { const g = new THREE.ShapeGeometry(f, 8), p = g.attributes.position, i = g.index; for (let k = 0; k < i.count; k += 3) { const t = [0, 1, 2].map(j => [p.getX(i.getX(k + j)) * e + x, p.getY(i.getX(k + j)) * e + y]); soma += Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])) / 2; tri.push({ t, soma }); } g.dispose(); }
  if (!tri.length) return [];
  return Array.from({ length: n }, () => { const q = r() * soma; let a = 0, z = tri.length - 1; while (a < z) { const m = (a + z) >> 1; if (tri[m].soma < q) a = m + 1; else z = m; } const { t } = tri[a]; let u = r(), w = r(); if (u + w > 1) { u = 1 - u; w = 1 - w; } return [t[0][0] + (t[1][0] - t[0][0]) * u + (t[2][0] - t[0][0]) * w, t[0][1] + (t[1][1] - t[0][1]) * u + (t[2][1] - t[0][1]) * w, (r() - 0.5) * prof]; });
}
