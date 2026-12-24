/* Materiais: predefinições e o material físico com padrões procedurais e deformações, tudo calculado na GPU. */
import * as THREE from 'three';
import { RUIDO } from './glsl.js';

const M = (g, rot, props) => ({ g, rot, ...props });
export const MATERIAIS = {
  cromo: M('Metais', 'Chrome', { cor: '#f2f4f8', metal: 1, rug: 0.03, env: 1.25 }),
  cromoNegro: M('Metais', 'Black Chrome', { cor: '#30333b', metal: 1, rug: 0.07, env: 1.7, verniz: 1 }),
  cromoIris: M('Metais', 'Chrome iridescente', { cor: '#e8ebff', metal: 1, rug: 0.06, env: 1.25, irid: 1 }),
  ouro: M('Metais', 'Ouro', { cor: '#ffc25a', metal: 1, rug: 0.13, env: 1.3 }),
  ouroEscovado: M('Metais', 'Ouro escovado', { cor: '#f5bd62', metal: 1, rug: 0.3, env: 1.35, tex: 'escovado', texEsc: 1, relevo: 0.25 }),
  ouroRose: M('Metais', 'Ouro rosé', { cor: '#f2a48c', metal: 1, rug: 0.16, env: 1.3 }),
  cobre: M('Metais', 'Cobre', { cor: '#e88457', metal: 1, rug: 0.2, env: 1.25 }),
  aco: M('Metais', 'Aço escovado', { cor: '#c4cad3', metal: 1, rug: 0.32, env: 1.2, tex: 'escovado', texEsc: 1, relevo: 0.35 }),
  titanio: M('Metais', 'Titânio', { cor: '#8d94a0', metal: 1, rug: 0.27, env: 1.3, irid: 0.5 }),
  martelado: M('Metais', 'Metal martelado', { cor: '#b9bfc9', metal: 1, rug: 0.18, env: 1.25, tex: 'martelado', texEsc: 3, relevo: 0.6 }),
  ferro: M('Metais', 'Ferro oxidado', { cor: '#7a6a60', metal: 0.8, rug: 0.62, tex: 'desgaste', cor2: '#a4431f', texEsc: 1.4, relevo: 0.5 }),
  vidro: M('Vidros', 'Vidro', { cor: '#ffffff', trans: 1, rug: 0.0, ior: 1.5, esp: 1.2, env: 1.2 }),
  vidroLiquido: M('Vidros', 'Liquid Glass', { cor: '#ffffff', trans: 1, rug: 0.03, ior: 1.32, esp: 2.2, disp: 5, irid: 0.5, env: 1.3, verniz: 1 }),
  vidroFosco: M('Vidros', 'Vidro fosco', { cor: '#ffffff', trans: 1, rug: 0.42, ior: 1.35, esp: 1.2, env: 1.1 }),
  vidroCor: M('Vidros', 'Vidro colorido', { cor: '@a', trans: 1, rug: 0.02, ior: 1.45, esp: 2.5, env: 1.2 }),
  prisma: M('Vidros', 'Prisma', { cor: '#ffffff', trans: 1, rug: 0, ior: 1.62, esp: 3, disp: 14, env: 1.4 }),
  gelo: M('Vidros', 'Gelo', { cor: '#d8f0ff', trans: 0.92, rug: 0.18, ior: 1.31, esp: 2, tex: 'gelo', texEsc: 1.6, relevo: 0.5, env: 1.1 }),
  plastico: M('Plásticos', 'Plástico brilhante', { cor: '@a', rug: 0.24, verniz: 0.7, env: 1 }),
  plasticoFosco: M('Plásticos', 'Plástico fosco', { cor: '@a', rug: 0.6, env: 0.9 }),
  inflavel: M('Plásticos', 'Balão inflável', { cor: '@a', rug: 0.16, verniz: 1, env: 1.25 }),
  borracha: M('Plásticos', 'Borracha', { cor: '#22252b', rug: 0.88, env: 0.6 }),
  argila: M('Plásticos', 'Argila', { cor: '@a', rug: 0.92, env: 0.8, tex: 'granulado', texEsc: 6, relevo: 0.12 }),
  ceramica: M('Plásticos', 'Cerâmica', { cor: '#f6f2ea', rug: 0.2, verniz: 1, env: 1 }),
  pintura: M('Plásticos', 'Pintura automotiva', { cor: '@a', metal: 0.55, rug: 0.36, verniz: 1, env: 1.35, tex: 'purpurina', cor2: '#ffffff', texEsc: 30, relevo: 0.1 }),
  neon: M('Luz', 'Neon', { cor: '#0a0a0c', rug: 0.4, emis: 4, corEmis: '@a', env: 0.4 }),
  brasa: M('Luz', 'Brasa', { cor: '#1a0f0c', rug: 0.85, emis: 5, corEmis: '#ff5a1f', tex: 'brasa', texEsc: 1.6, env: 0.4 }),
  holograma: M('Luz', 'Holograma', { base: 'holo', cor: '@a', emis: 1.2 }),
  arame: M('Luz', 'Arame luminoso', { base: 'arame', cor: '@a', emis: 1.6 }),
  marmore: M('Naturais', 'Mármore', { cor: '#f1eeea', cor2: '#6f6a68', rug: 0.16, verniz: 0.8, tex: 'marmore', texEsc: 0.9, env: 0.9 }),
  marmoreNegro: M('Naturais', 'Mármore negro', { cor: '#0f0f12', cor2: '#d9c39a', rug: 0.14, verniz: 0.9, tex: 'marmore', texEsc: 0.8, env: 1.1 }),
  piso: M('Naturais', 'Piso polido', { cor: '#0c0e13', metal: 0.1, rug: 0.32, env: 0.12 }),
  concreto: M('Naturais', 'Concreto', { cor: '#8f9196', cor2: '#6b6d72', rug: 0.92, tex: 'concreto', texEsc: 1.5, relevo: 0.35, env: 0.7 }),
  madeira: M('Naturais', 'Madeira', { cor: '#b37a48', cor2: '#6d4223', rug: 0.55, verniz: 0.3, tex: 'madeira', texEsc: 1.2, relevo: 0.12 }),
  pedra: M('Naturais', 'Rocha', { cor: '#6d6a6e', cor2: '#3a383d', rug: 0.95, tex: 'concreto', texEsc: 1.2, relevo: 0.8, env: 0.7 }),
  veludo: M('Naturais', 'Veludo', { cor: '@a', rug: 0.95, sheen: 1, env: 0.5 }),
  couro: M('Naturais', 'Couro', { cor: '#3a2419', rug: 0.5, tex: 'couro', texEsc: 7, relevo: 0.4 }),
  perola: M('Especiais', 'Pérola', { cor: '#fbf4f0', rug: 0.22, irid: 0.9, verniz: 1, env: 1.2 }),
  iridescente: M('Especiais', 'Bolha iridescente', { cor: '#ffffff', metal: 0.1, trans: 0.7, rug: 0.02, ior: 1.2, esp: 0.4, irid: 1, env: 1.5 }),
  carbono: M('Especiais', 'Fibra de carbono', { cor: '#17191d', cor2: '#3b3f47', metal: 0.5, rug: 0.35, verniz: 1, tex: 'carbono', texEsc: 9, env: 1.2 }),
  degrade: M('Especiais', 'Degradê', { cor: '@a', cor2: '@b', rug: 0.3, verniz: 0.6, tex: 'degrade', env: 1 }),
  circuito: M('Especiais', 'Circuito', { cor: '#0d1118', rug: 0.35, metal: 0.4, emis: 2.4, corEmis: '@a', tex: 'circuito', texEsc: 3 }),
  tecnico: M('Especiais', 'Painel técnico', { cor: '#3d424c', cor2: '#23262d', metal: 0.8, rug: 0.4, tex: 'placas', texEsc: 1.4, relevo: 0.8, env: 1.1 }),
};
const PADRAO = { cor: '#ffffff', cor2: '#000000', metal: 0, rug: 0.5, env: 1, verniz: 0, trans: 0, ior: 1.5, esp: 1, disp: 0, irid: 0, emis: 0, corEmis: '#ffffff', sheen: 0, tex: '', texEsc: 1, relevo: 0, base: '' };
export const TEXTURAS = [['', 'Liso'], ['escovado', 'Escovado'], ['martelado', 'Martelado'], ['desgaste', 'Desgaste'], ['granulado', 'Granulado'], ['purpurina', 'Purpurina'], ['gelo', 'Gelo'], ['brasa', 'Brasa'], ['marmore', 'Mármore'], ['concreto', 'Concreto'], ['madeira', 'Madeira'], ['couro', 'Couro'], ['carbono', 'Fibra de carbono'], ['degrade', 'Degradê'], ['circuito', 'Circuito'], ['placas', 'Placas'], ['listras', 'Listras'], ['xadrez', 'Xadrez'], ['pontos', 'Pontos'], ['topo', 'Curvas de nível'], ['janelas', 'Janelas acesas'], ['leds', 'LEDs piscando']];
/** Propriedades do material com os valores da predefinição escolhida. */
export const propsMaterial = id => { const { g, rot, ...p } = MATERIAIS[id] || MATERIAIS.plastico; return { ...PADRAO, ...p }; };

/* Cada padrão ajusta cor (c), aspereza (r), altura (h) e emissão (e) a partir da posição no objeto. */
const PADROES = {
  escovado: 'vec3 q = p*vec3(1.2,42.,42.); float n = ruido(q)*.6 + ruido(q*2.7)*.4; r += n*.28; h = n*.012; c *= 1. + n*.12;',
  martelado: 'float v = voronoi(p).x; h = v*v*.09; r += v*.08;',
  desgaste: 'float n = fbm(p*1.3) + .5*ruido(p*6.); float k = smoothstep(-.05,.3,n); c = mix(c, uCor2*(.7+.6*fbm(p*9.)), k); mt = mix(mt, .05, k); r = mix(r, .95, k); h = k*.03 + fbm3(p*14.)*.012*k;',
  granulado: 'float n = ruido(p*3.) + .5*ruido(p*9.); h = n*.03; c *= 1. + n*.05;',
  purpurina: 'vec3 g = h33(floor(p*3.)); float s = step(.86, g.x); c = mix(c, mix(c, uCor2, .55), s*g.y); r += (g.z - .5)*.18*s;',
  gelo: 'float n = fbm(p*1.4), v = voronoi(p*1.1 + n).y - voronoi(p*1.1 + n).x; r += smoothstep(.12,.0,v)*.4 + n*.15; h = n*.05 + smoothstep(.1,.0,v)*.03; c = mix(c, vec3(1.), smoothstep(.06,.0,v)*.5);',
  brasa: 'float n = fbm(p*1.2 + vec3(0.,-uT*.06,uT*.04)), v = voronoi(p*1.3 + n*.6).x; float k = smoothstep(.34,.72,v + n*.35); e = k*(.6 + .4*sin(uT*1.4 + n*9.)); c *= 1. - k*.6; h = -k*.05;',
  marmore: 'vec3 q = p + vec3(fbm(p*1.1), fbm(p*1.1 + 5.2), fbm(p*1.1 + 9.7))*1.7; float n = abs(fbm(q*.95)), o = abs(fbm(q*2.1 + 3.1)), mk = smoothstep(-.15,.35, fbm3(p*.8 + 20.)); float v = (1. - smoothstep(.0,.022,n))*mk, w = (1. - smoothstep(0.,.01,o))*(1. - mk)*.7, nv = (1. - smoothstep(.0,.16,n))*.2; c = mix(c, uCor2, clamp(max(v, w) + nv*mk, 0., .95)); c *= 1. + fbm(p*2.)*.12;',
  concreto: 'float n = fbm(p*1.6), m = voronoi(p*7.).x; float furo = smoothstep(.16,.04,m)*step(.72,h13(floor(p*7.))); c = mix(c, uCor2, clamp(.5 + n*1.2, 0., 1.)*.7); c *= 1. - furo*.4; h = fbm(p*6.)*.05 - furo*.05; r += n*.08;',
  madeira: 'vec3 q = p*vec3(1.,.16,1.); float d = length(q.xz + vec2(fbm3(q*1.4), fbm3(q*1.4 + 4.))*.6)*7.; float a = fract(d); a = smoothstep(0.,.7,a)*smoothstep(1.,.86,a); float fi = ruido(p*vec3(34.,1.6,34.)); c = mix(uCor2, c, a*.75 + .25) * (1. + fi*.18); h = fi*.01; r += fi*.1;',
  couro: 'vec2 v = voronoi(p); float s = smoothstep(.0,.16,v.y - v.x); h = s*.03; c *= .72 + .28*s; r += (1. - s)*.2;',
  carbono: 'vec2 u = p.xy*2.; vec2 i = floor(u), f = fract(u) - .5; float k = mod(i.x + i.y, 2.); float w = k > .5 ? f.x : f.y; float l = 1. - 4.*w*w; c = mix(c, uCor2, l*(k > .5 ? .9 : .45)); h = l*.012;',
  degrade: 'float k = clamp((dot(p/uTexEsc, uDir) - uFaixa.x)/max(.0001, uFaixa.y - uFaixa.x), 0., 1.); c = mix(uCor2, c, smoothstep(0.,1.,k));',
  circuito: 'vec2 u = p.xy*2. + p.z*.7; vec2 i = floor(u), f = fract(u) - .5; vec3 z = h33(vec3(i, 3.)); if(z.x > .5) f.x = -f.x; float d = min(abs(length(f - .5) - .5), abs(length(f + .5) - .5)); float li = smoothstep(.055,.02,d); float no = smoothstep(.16,.12,length(f))*step(.8,z.y); float pul = .35 + .65*smoothstep(.75,1.,sin((u.x + u.y)*.8 - uT*2.6 + z.z*2.)); e = max(li,no)*pul; c *= 1. - li*.4;',
  placas: 'vec3 q = p + .5*step(.5, h13(vec3(floor(p.y)))); vec3 f = abs(fract(q) - .5); float b = max(f.x, max(f.y, f.z)); vec3 i = floor(q); float k = h13(i); c = mix(c, uCor2, k*.8); r += (k - .5)*.25; h = -smoothstep(.465,.485,b)*.03 + k*.004; c *= 1. - smoothstep(.468,.49,b)*.6;',
  listras: 'float k = smoothstep(-.02,.02, sin((p.x + p.y)*6.2832)); c = mix(c, uCor2, k);',
  xadrez: 'vec3 i = floor(p + .001); c = mix(c, uCor2, mod(i.x + i.y + i.z, 2.));',
  pontos: 'vec2 f = fract(p.xy) - .5; c = mix(c, uCor2, smoothstep(.29,.26,length(f)));',
  janelas: 'vec3 an = abs(normalize(cross(dFdx(vObj), dFdy(vObj)))); vec2 u = an.y > .5 ? vec2(0.) : (an.x > .5 ? p.zy : p.xy); if(an.y < .5){ vec2 i = floor(u), f = fract(u) - .5; vec3 z = h33(vec3(i, floor(dot(uDesl, vec3(3.1,1.7,2.3))*10.) + (an.x > .5 ? 7. : 1.))); float jan = smoothstep(.34,.3,abs(f.x))*smoothstep(.36,.32,abs(f.y)); float ac = step(uRelevo, z.x); e = jan*ac*(.35 + z.y*.9)*(z.z > .985 ? step(.5, fract(uT*2. + z.x*9.)) : 1.); c = mix(c, uCor2, jan*(1. - ac)*.6); r -= jan*.25; } else e = 0.;',
  leds: 'vec3 an = abs(normalize(cross(dFdx(vObj), dFdy(vObj)))); vec2 u = an.y > .5 ? vec2(0.) : (an.x > .5 ? p.zy : p.xy); e = 0.; if(an.y < .5){ vec2 q = u*vec2(4.,2.), i = floor(q), f = fract(q) - .5; vec3 z = h33(vec3(i, 9.)); float ld = smoothstep(.2,.13,length(f*vec2(1.,1.6)))*step(.55, z.x); e = ld*(.25 + step(.35, fract(uT*(.6 + z.y*2.4) + z.z))); float l = abs(fract(u.y) - .5); c *= 1. - smoothstep(.45,.48,l)*.65; h = -smoothstep(.45,.48,l)*.02; }',
  topo: 'float n = fbm3(p*.8)*7.; float d = abs(fract(n) - .5); float k = smoothstep(.44,.49,d); c = mix(c, uCor2, k); e = k*.6;',
};

const VERT = /* glsl */`
uniform float uT, uExplosao, uExpRaio, uLiq, uLiqEsc, uLiqVel, uTorc, uOnda, uOndaFreq, uOndaVel, uGlitch, uMorph, uDobra;
varying vec3 vObj;
#ifdef D_EXPL
attribute vec3 aCentro; attribute vec4 aDir;
#endif
#ifdef D_MORPH
attribute vec3 aPosB, aNorB;
#endif
#ifdef D_ARAME
attribute vec3 aBari; varying vec3 vBari;
#endif
${RUIDO}
vec3 desloca(vec3 p, vec3 n){
  #ifdef D_LIQ
    p += n*(ruido(p*uLiqEsc + vec3(0., -uT*uLiqVel, uT*uLiqVel*.7)) + .35*ruido(p*uLiqEsc*2.1 - uT*uLiqVel*.9))*uLiq;
  #endif
  #ifdef D_ONDA
    p += n*(sin(p.x*uOndaFreq + uT*uOndaVel) + .6*sin(p.y*uOndaFreq*.73 - uT*uOndaVel*.8 + p.x*.5) + .4*sin((p.x + p.y)*uOndaFreq*1.37 + uT*uOndaVel*1.3))*uOnda*.5;
  #endif
  #ifdef D_TORC
    p.xz = gira(p.y*uTorc)*p.xz;
  #endif
  #ifdef D_DOBRA
    { float k = uDobra; if(abs(k) > .001){ float a = p.x*k, R = 1./k; p = vec3(sin(a)*(R - p.z), p.y, R - cos(a)*(R - p.z)); } }
  #endif
  return p;
}
void deforma(in vec3 p0, in vec3 n0, out vec3 p, out vec3 n){
  p = p0; n = n0;
  #ifdef D_MORPH
    p = mix(p0, aPosB, uMorph); n = normalize(mix(n0, aNorB, uMorph));
  #endif
  #if defined(D_LIQ) || defined(D_ONDA) || defined(D_TORC) || defined(D_DOBRA)
    vec3 T = normalize(abs(n.y) < .9 ? cross(n, vec3(0.,1.,0.)) : cross(n, vec3(1.,0.,0.))), B = cross(n, T);
    const float H = .012;
    vec3 a = desloca(p, n), b = desloca(p + T*H, n), c = desloca(p + B*H, n);
    p = a; n = normalize(cross(b - a, c - a));
  #endif
  #ifdef D_EXPL
    float at = aDir.w, q = clamp(uExplosao*(1. + at*.8) - at*.8*(1. - min(uExplosao, 1.)), 0., 9.);
    vec3 r = p - aCentro, ex = normalize(aDir.yzx + vec3(.13,.07,.21)); float an = q*(2.5 + at*5.), co = cos(an), se = sin(an);
    r = r*co + cross(ex, r)*se + ex*dot(ex, r)*(1. - co); n = n*co + cross(ex, n)*se + ex*dot(ex, n)*(1. - co);
    p = aCentro + r*(1. - .55*smoothstep(.2, 1.4, q)) + normalize(aCentro + aDir.xyz*.9 + .001)*q*uExpRaio*(.5 + at) ;
  #endif
  #ifdef D_GLITCH
    float fx = floor(p.y*7. + floor(uT*14.)*3.7), g = h13(vec3(fx, floor(uT*14.), 1.)) - .5, z = step(.45, h13(vec3(fx, floor(uT*14.), 2.)));
    p.x += g*z*uGlitch*1.4; p.z += g*z*uGlitch*.4;
  #endif
}
`;
const FRAG = /* glsl */`
uniform float uT, uTexEsc, uRelevo, uDissolver, uEnvK; uniform vec3 uCor2, uDir, uDesl, uBorda; uniform vec2 uFaixa; varying vec3 vObj;
${RUIDO}
vec3 relevar(vec3 sp, vec3 n, float h, float fd){ vec3 dx = dFdx(sp), dy = dFdy(sp), a = cross(dy, n), b = cross(n, dx); float d = dot(dx, a)*fd; vec3 g = sign(d)*(dFdx(h)*a + dFdy(h)*b); return normalize(abs(d)*n - g); }
`;
/* O Three.js só usa a força de reflexo do material quando ele tem mapa próprio; com o ambiente na cena, cada objeto precisa multiplicar a sua aqui. */
const REFLEXO = THREE.ShaderChunk.envmap_physical_pars_fragment.replaceAll('* envMapIntensity', '* envMapIntensity*uEnvK');
/** Liga deformações e padrões a um material do Three.js. */
function injetar(mat, u, defs, tex, soVertice) {
  const chave = Object.keys(defs).join() + '|' + tex + '|' + (soVertice ? 'p' : 'c');
  Object.assign(mat.defines || (mat.defines = {}), defs);
  mat.customProgramCacheKey = () => chave;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT);
    if (soVertice) {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 dP, dN; deforma(position, normalize(normal + 1e-5), dP, dN); vec3 transformed = dP; vObj = position;');
      return;
    }
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 dP, dN; deforma(position, normal, dP, dN); vec3 objectNormal = dN; vObj = position;\n#if defined(USE_INSTANCING) && defined(D_ESCI)\nvObj *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vObj += instanceMatrix[3].xyz*vec3(1.,0.,1.);\n#endif\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = dP;');
    const p = PADROES[tex];
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <envmap_physical_pars_fragment>', REFLEXO)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float xR = 0., xH = 0., xE = 1., xM = metalness;
        #ifdef D_DISS
          float dq = ruido((vObj + uDesl)*3.1)*.5 + ruido((vObj + uDesl)*7.3)*.22 + .5, dl = uDissolver*1.25 - .12; if(dq < dl) discard;
        #endif
        ${p ? `{ vec3 p = (vObj + uDesl)*uTexEsc, c = diffuseColor.rgb; float r = 0., h = 0., mt = xM, e = 1.; ${p} diffuseColor.rgb = max(c, 0.); xR = r; xH = h*uRelevo/uTexEsc; xE = e; xM = mt; }` : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + xR, 0.015, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(xM, 0., 1.);')
      .replace('#include <normal_fragment_maps>', p ? '#include <normal_fragment_maps>\nif(uRelevo > 0.) normal = relevar(-vViewPosition, normal, xH, faceDirection);' : '#include <normal_fragment_maps>')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance *= xE;
        #if defined(USE_COLOR) && defined(D_CORLUZ)
          totalEmissiveRadiance *= vColor.rgb;
        #endif
        #ifdef D_DISS
          totalEmissiveRadiance += uBorda*smoothstep(.07, .0, dq - dl)*step(.001, uDissolver);
        #endif`);
  };
}

const HOLO_V = /* glsl */`varying vec3 vN, vV, vM; ${VERT} void main(){ vec3 p, n; deforma(position, normal, p, n); vObj = position; vec4 m = modelMatrix*vec4(p, 1.); vM = m.xyz; vec4 v = viewMatrix*m; vV = -v.xyz; vN = normalMatrix*n;
#ifdef D_ARAME
vBari = aBari;
#endif
gl_Position = projectionMatrix*v; }`;
const HOLO_F = /* glsl */`uniform vec3 uCor; uniform float uForca, uOp, uT; varying vec3 vN, vV, vM, vObj;
#ifdef D_ARAME
varying vec3 vBari;
#endif
void main(){ vec3 n = normalize(vN), v = normalize(vV); float f = pow(1. - abs(dot(n, v)), 2.2);
#ifdef D_ARAME
  vec3 d = fwidth(vBari), a = smoothstep(vec3(0.), d*1.6, vBari); float k = 1. - min(a.x, min(a.y, a.z)); gl_FragColor = vec4(uCor*uForca*(k + f*.25), (k + f*.18)*uOp);
#else
  float l = .72 + .28*sin(vM.y*60. - uT*5.), b = smoothstep(.96, 1., sin(vM.y*1.7 - uT*1.9)); float a = (f*.95 + .1)*l + b*.35; gl_FragColor = vec4(uCor*uForca*a, clamp(a, 0., 1.)*uOp);
#endif
}`;

/** Quais deformações a camada usa: só elas entram no shader. */
export function defsDe(v, usa) {
  const d = {};
  if (usa('liquido')) d.D_LIQ = 1; if (usa('onda')) d.D_ONDA = 1; if (usa('torcao')) d.D_TORC = 1; if (usa('dobra')) d.D_DOBRA = 1;
  if (usa('explosao')) d.D_EXPL = 1; if (usa('morph') && v.morfAlvo) d.D_MORPH = 1; if (usa('glitch')) d.D_GLITCH = 1; if (usa('dissolver')) d.D_DISS = 1;
  if (v.base === 'arame') d.D_ARAME = 1;
  return d;
}
const cor = (c, s) => c.setStyle(s || '#ffffff');

/** Um material vivo: cria uma vez, recebe os valores de cada quadro em `aplicar`. */
export class Pintura {
  constructor(v, defs, op = {}) {
    this.defs = defs; this.tex = v.tex || ''; this.holo = v.base === 'holo' || v.base === 'arame';
    const n = x => ({ value: x });
    this.u = { uT: n(0), uExplosao: n(0), uExpRaio: n(2), uLiq: n(0), uLiqEsc: n(1.4), uLiqVel: n(0.4), uTorc: n(0), uOnda: n(0), uOndaFreq: n(2), uOndaVel: n(1), uGlitch: n(0), uMorph: n(0), uDobra: n(0), uDissolver: n(0),
      uTexEsc: n(1), uRelevo: n(0), uEnvK: n(1), uCor2: n(new THREE.Color()), uBorda: n(new THREE.Color()), uDir: n(new THREE.Vector3(0, 1, 0)), uDesl: n(new THREE.Vector3()), uFaixa: n(new THREE.Vector2(-1, 1)) };
    if (this.holo) {
      this.m = new THREE.ShaderMaterial({ uniforms: { ...this.u, uCor: n(new THREE.Color()), uForca: n(1), uOp: n(1) }, vertexShader: HOLO_V, fragmentShader: HOLO_F, defines: { ...defs }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    } else {
      this.m = new THREE.MeshPhysicalMaterial({ side: op.lados || THREE.FrontSide });
      injetar(this.m, this.u, defs, this.tex, false);
    }
    this.estrutura(v);
  }
  /** Recursos que mudam o programa do shader precisam estar ligados desde o início. */
  estrutura(v) { if (this.holo) return; const m = this.m; m.transmission = v.trans; m.clearcoat = v.verniz; m.iridescence = v.irid; m.sheen = v.sheen; m.dispersion = v.trans ? v.disp : 0; }
  profundidade() {
    if (!Object.keys(this.defs).length || this.holo) return undefined;
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking }); injetar(d, this.u, this.defs, '', true); return d;
  }
  aplicar(v, s, t, op = v.op) {
    const { u, m } = this;
    u.uT.value = t; u.uExplosao.value = v.explosao || 0; u.uExpRaio.value = v.expRaio ?? 2; u.uLiq.value = v.liquido || 0; u.uLiqEsc.value = v.liqEsc ?? 1.4; u.uLiqVel.value = v.liqVel ?? 0.4;
    u.uTorc.value = (v.torcao || 0) * Math.PI / 180; u.uDobra.value = (v.dobra || 0) * Math.PI / 180; u.uOnda.value = v.onda || 0; u.uOndaFreq.value = v.ondaFreq ?? 2; u.uOndaVel.value = v.ondaVel ?? 1;
    u.uGlitch.value = (v.glitch || 0) + s.glitch; u.uMorph.value = v.morph || 0; u.uDissolver.value = v.dissolver || 0;
    const forca = v.emis * s.brilho;
    if (this.holo) { cor(m.uniforms.uCor.value, v.cor); m.uniforms.uForca.value = forca; m.uniforms.uOp.value = op; return; }
    u.uTexEsc.value = v.texEsc; u.uRelevo.value = v.relevo; cor(u.uCor2.value, v.cor2); cor(u.uBorda.value, v.corEmis === '#ffffff' ? v.cor : v.corEmis).multiplyScalar(6);
    cor(m.color, v.cor); m.metalness = v.metal; m.roughness = Math.max(0.015, v.rug); u.uEnvK.value = v.env;
    m.clearcoat = v.verniz; m.clearcoatRoughness = 0.04; m.iridescence = v.irid; m.iridescenceIOR = 1.35; m.iridescenceThicknessMaximum = 420;
    m.transmission = v.trans; m.ior = v.ior; m.thickness = v.esp; m.dispersion = v.trans ? v.disp : 0;
    if (v.trans) { cor(m.attenuationColor, v.cor); m.attenuationDistance = v.cor.toLowerCase() === '#ffffff' ? Infinity : 1.6; if (m.attenuationDistance !== Infinity) m.color.lerp(BRANCO, 0.6); }
    m.sheen = v.sheen; m.sheenRoughness = 0.4; if (v.sheen) cor(m.sheenColor, v.cor).lerp(BRANCO, 0.35);
    cor(m.emissive, v.corEmis); m.emissiveIntensity = forca;
    const tr = op < 0.999; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = op;
  }
  liberar() { this.m.dispose(); }
}
const BRANCO = new THREE.Color(1, 1, 1);
