/* Renderizador: desenha a cena em HDR e aplica foco, brilho, tonalidade e efeitos de lente. Prévia, miniatura e vídeo passam pelo mesmo caminho. */
import * as THREE from 'three';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { RUIDO, VERT_TELA } from './glsl.js';

export const TONS = { neutro: 'Neutro (cores fiéis)', aces: 'Cinema (ACES)', agx: 'Filme suave (AgX)', linear: 'Sem ajuste' };
export const QUALIDADES = {
  baixa: { nome: 'Baixa', amb: 256, escala: 0.5, amostras: 0, sombra: 512, foco: 0, espelho: 0.3, vidro: 0.35 },
  media: { nome: 'Média', amb: 512, escala: 0.75, amostras: 2, sombra: 1024, foco: 0.6, espelho: 0.5, vidro: 0.6 },
  alta: { nome: 'Alta', amb: 512, escala: 1, amostras: 4, sombra: 2048, foco: 1, espelho: 0.6, vidro: 1 },
};
/** Zera um canvas 2D, inclusive onde `reset` ainda não existe. */
export const limparTela = c => { if (c.reset) c.reset(); else c.canvas.width = c.canvas.width; };
const HF = THREE.HalfFloatType;
const alvo = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: HF, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
const passe = (frag, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VERT_TELA, fragmentShader: frag, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, ...extra });

const FOCO = `varying vec2 vUv; uniform sampler2D tCor, tProf; uniform vec2 uPx; uniform float uPerto, uLonge, uDist, uForca, uMax, uPasso, uOrto;
float z(vec2 u){ float d = texture2D(tProf, u).r; if(uOrto > .5) return uPerto + d*(uLonge - uPerto); return uPerto*uLonge/(uLonge - d*(uLonge - uPerto)); }
float coc(float d){ return clamp(abs(1./uDist - 1./max(d, .01))*uDist*uForca, 0., 1.)*uMax; }
void main(){ float zc = z(vUv), cc = coc(zc); vec3 c = texture2D(tCor, vUv).rgb; float t = 1., r = uPasso;
  for(int i = 0; i < 220; i++){ if(r >= uMax) break; float a = float(i)*2.39996323; vec2 u = vUv + vec2(cos(a), sin(a))*uPx*r; vec3 s = min(texture2D(tCor, u).rgb, vec3(24.)); float zs = z(u), cs = coc(zs); if(zs > zc) cs = clamp(cs, 0., cc*2.); float m = smoothstep(r - .6, r + .6, cs); c += mix(c/t, s, m); t += 1.; r += uPasso/r; }
  gl_FragColor = vec4(c/t, 1.); }`;
const CLARO = `varying vec2 vUv; uniform sampler2D tCor; uniform vec2 uPx; uniform float uLim; vec3 q(vec2 o){ vec3 c = min(texture2D(tCor, vUv + o*uPx).rgb, vec3(40.)); float l = max(c.r, max(c.g, c.b)), s = clamp(l - uLim + .25, 0., .5); s = s*s*2.; return c*max(s, l - uLim)/max(l, 1e-4); }
void main(){ vec3 s = vec3(0.); float w = 0.; for(int y = -1; y <= 1; y += 2) for(int x = -1; x <= 1; x += 2){ vec3 c = q(vec2(x, y)); float k = 1./(1. + max(c.r, max(c.g, c.b))*.35); s += c*k; w += k; } gl_FragColor = vec4(s/w, 1.); }`;
const DESCE = `varying vec2 vUv; uniform sampler2D tCor; uniform vec2 uPx; void main(){ vec4 a = texture2D(tCor, vUv)*4.; a += texture2D(tCor, vUv + uPx*vec2(1.,1.)) + texture2D(tCor, vUv + uPx*vec2(-1.,1.)) + texture2D(tCor, vUv + uPx*vec2(1.,-1.)) + texture2D(tCor, vUv + uPx*vec2(-1.,-1.)); gl_FragColor = a/8.; }`;
const SOBE = `varying vec2 vUv; uniform sampler2D tCor, tMaior; uniform vec2 uPx; uniform float uRaio; void main(){ vec4 a = texture2D(tCor, vUv + uPx*vec2(-2.,0.)) + texture2D(tCor, vUv + uPx*vec2(2.,0.)) + texture2D(tCor, vUv + uPx*vec2(0.,2.)) + texture2D(tCor, vUv + uPx*vec2(0.,-2.)); a += 2.*(texture2D(tCor, vUv + uPx) + texture2D(tCor, vUv - uPx) + texture2D(tCor, vUv + uPx*vec2(1.,-1.)) + texture2D(tCor, vUv + uPx*vec2(-1.,1.))); gl_FragColor = mix(texture2D(tMaior, vUv), a/12., uRaio); }`;
const RAIOS = `varying vec2 vUv; uniform sampler2D tCor; uniform vec2 uPos; void main(){ vec2 d = (uPos - vUv)/48., u = vUv; vec3 s = vec3(0.); float k = 1.; for(int i = 0; i < 48; i++){ u += d; s += texture2D(tCor, u).rgb*k; k *= .955; } gl_FragColor = vec4(s/14., 1.); }`;
const TOM = `varying vec2 vUv; uniform sampler2D tCena, tBrilho, tRaios; uniform float uBrilho, uRaios, uTom;
#include <tonemapping_pars_fragment>
void main(){ vec3 c = max(texture2D(tCena, vUv).rgb, 0.); if(uBrilho > 0.) c += texture2D(tBrilho, vUv).rgb*uBrilho; if(uRaios > 0.) c += texture2D(tRaios, vUv).rgb*uRaios;
  c = uTom < .5 ? NeutralToneMapping(c) : uTom < 1.5 ? ACESFilmicToneMapping(c*1.35) : uTom < 2.5 ? AgXToneMapping(c*1.25) : LinearToneMapping(c); c = clamp(c, 0., 1.);
  gl_FragColor = vec4(mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c)), 1.); }`;
const LENTE = `varying vec2 vUv; uniform sampler2D tCor, tSobre; uniform vec2 uRes;
uniform float uT, uVinheta, uGrao, uAberr, uGlitch, uScan, uSat, uContr, uTemp, uFlash, uPreto, uTemSobre;
${RUIDO}
vec3 tela(vec2 u){ vec3 c = texture2D(tCor, u).rgb; if(uTemSobre > .5){ vec4 s = texture2D(tSobre, u); c = c*(1. - s.a) + s.rgb; } return c; }
void main(){
  vec2 u = vUv; float g = 0.;
  if(uGlitch > .001){ float q = floor(uT*16.); float f = floor(u.y*(9. + 26.*h13(vec3(q, 3., 1.)))); g = step(1. - uGlitch*.65, h13(vec3(f, q, 5.)))*(h13(vec3(f, q, 8.)) - .5); u.x += g*uGlitch*.16; if(h13(vec3(q, 1., 1.)) < uGlitch*.22) u.y = fract(u.y + .06*uGlitch); }
  vec2 d = u - .5; float r2 = dot(d, d); vec3 c; float ab = uAberr*.045*r2*4. + abs(g)*uGlitch*.06 + uGlitch*.004;
  if(ab > .00004){ vec2 o = uAberr > 0. ? d*ab + vec2(uGlitch*.004, 0.) : vec2(ab, 0.); c = vec3(tela(u + o).r, tela(u).g, tela(u - o).b); } else c = tela(u);
  if(uScan > 0.){ float s = .5 + .5*sin(vUv.y*uRes.y*1.2566); c *= 1. - uScan*.32*s; c += uScan*.035*smoothstep(.985, 1., sin(vUv.y*5. - uT*2.2)); }
  float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, uSat); c = (c - .5)*uContr + .5; c *= vec3(1. + uTemp*.14, 1. + uTemp*.02, 1. - uTemp*.16);
  vec2 v = (vUv - .5)*vec2(min(1.2, uRes.x/uRes.y), min(1.2, uRes.y/uRes.x)); c *= 1. - uVinheta*smoothstep(.12, .86, length(v)*1.25);
  c = mix(c, vec3(1.), uFlash); c *= 1. - uPreto;
  vec3 n = h33(vec3(gl_FragCoord.xy, floor(uT*24.) + 2.)); if(uGrao > 0.){ float k = n.x + n.y - 1.; c += k*uGrao*.11*(1. - .55*clamp(l, 0., 1.)); }
  gl_FragColor = vec4(c + (n.z - .5)/255., 1.);
}`;
const SOMA = `varying vec2 vUv; uniform sampler2D tCor; uniform float uK; void main(){ gl_FragColor = texture2D(tCor, vUv)*uK; }`;
/* Saída I420 empacotada em RGBA: plano Y inteiro, depois U inteiro e V inteiro, já de cabeça para cima. BT.709, faixa limitada. */
const YUV = `uniform sampler2D tCor; uniform vec2 uRes; vec3 px(float x, float y){ return texelFetch(tCor, ivec2(int(x), int(uRes.y - 1. - y)), 0).rgb; }
float Y(vec3 c){ return (16. + dot(c, vec3(46.559, 156.629, 15.812)))/255.; }
vec3 bloco(float x, float y){ return (px(x, y) + px(x + 1., y) + px(x, y + 1.) + px(x + 1., y + 1.))*.25; }
float U(vec3 c){ return (128. + dot(c, vec3(-25.664, -86.336, 112.)))/255.; } float V(vec3 c){ return (128. + dot(c, vec3(112., -101.730, -10.270)))/255.; }
void main(){ vec2 p = floor(gl_FragCoord.xy); float x = p.x*4.;
  if(p.y < uRes.y){ gl_FragColor = vec4(Y(px(x, p.y)), Y(px(x + 1., p.y)), Y(px(x + 2., p.y)), Y(px(x + 3., p.y))); return; }
  int W = int(uRes.x), m = W/2, n = m*(int(uRes.y)/2), i = (int(p.y) - int(uRes.y))*W + int(x); bool v = i >= n; if(v) i -= n; float a = float((i % m)*2), y = float((i/m)*2); // cada linha da textura guarda duas linhas de cor
  vec4 r; for(int k = 0; k < 4; k++){ vec3 c = bloco(a + float(k)*2., y); r[k] = v ? V(c) : U(c); } gl_FragColor = r; }`;

export class Render {
  constructor({ canvas = document.createElement('canvas'), qualidade = 'media' } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!r.capabilities.isWebGL2 && r.capabilities.isWebGL2 !== undefined) throw new Error('WebGL 2 indisponível');
    r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.autoClear = false; r.setPixelRatio(1); r.info.autoReset = true;
    this.canvas = canvas; this.maxLado = r.capabilities.maxTextureSize; this.w = this.h = 0; this.perdido = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdido = true; this.aoPerder?.(); }); canvas.addEventListener('webglcontextrestored', () => { this.perdido = false; this.w = 0; this.aoVoltar?.(); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.tri = new THREE.Mesh(g); this.tri.frustumCulled = false; this.cenaTri = new THREE.Scene(); this.cenaTri.add(this.tri); this.camTri = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const v = new THREE.Vector2();
    this.p = {
      foco: passe(FOCO, { tCor: null, tProf: null, uPx: v.clone(), uPerto: 0.1, uLonge: 100, uDist: 10, uForca: 1, uMax: 16, uPasso: 1, uOrto: 0 }), claro: passe(CLARO, { tCor: null, uPx: v.clone(), uLim: 1 }), desce: passe(DESCE, { tCor: null, uPx: v.clone() }), sobe: passe(SOBE, { tCor: null, tMaior: null, uPx: v.clone(), uRaio: 0.6 }),
      raios: passe(RAIOS, { tCor: null, uPos: new THREE.Vector2(0.5, 0.6) }), soma: passe(SOMA, { tCor: null, uK: 1 }, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }), yuv: passe(YUV, { tCor: null, uRes: v.clone() }),
      tom: passe(TOM, { tCena: null, tBrilho: null, tRaios: null, uBrilho: 0, uRaios: 0, uTom: 0, toneMappingExposure: 1 }),
      suave: passe(FXAAShader.fragmentShader, { tDiffuse: null, resolution: v.clone() }, { vertexShader: FXAAShader.vertexShader }),
      lente: passe(LENTE, { tCor: null, tSobre: null, uRes: v.clone(), uT: 0, uVinheta: 0, uGrao: 0, uAberr: 0, uGlitch: 0, uScan: 0, uSat: 1, uContr: 1, uTemp: 0, uFlash: 0, uPreto: 0, uTemSobre: 0 }),
    };
    this.sobre = document.createElement('canvas'); this.ctx2 = this.sobre.getContext('2d'); this.texSobre = new THREE.CanvasTexture(this.sobre); Object.assign(this.texSobre, { premultiplyAlpha: true, colorSpace: THREE.NoColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter });
    this.qualidade(qualidade);
  }
  qualidade(q) { this.q = QUALIDADES[q] || QUALIDADES.media; this.r.transmissionResolutionScale = this.q.vidro; this.w = 0; }
  tamanho(w, h) {
    w = Math.max(16, Math.min(this.maxLado, Math.round(w))); h = Math.max(16, Math.min(this.maxLado, Math.round(h)));
    if (w === this.w && h === this.h) return;
    this.soltar(); this.w = w; this.h = h; this.r.setSize(w, h, false); this.sobre.width = w; this.sobre.height = h; this.texSobre.dispose();
    const prof = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.rt = { cena: alvo(w, h, { depthBuffer: true, samples: this.q.amostras, depthTexture: prof }), mips: [] };
    let a = w, b = h; for (let i = 0; i < 7; i++) { a /= 2; b /= 2; if (Math.min(a, b) < 3) break; this.rt.mips.push([alvo(a, b), alvo(a, b)]); }
  }
  extra(nome, criar) { return this.rt[nome] || (this.rt[nome] = criar()); }
  soltar() { if (!this.rt) return; for (const x of Object.values(this.rt)) [x].flat(3).forEach(t => { t.depthTexture?.dispose(); t.dispose(); }); this.rt = null; }
  tri_(mat, destino, limpa = false) { this.tri.material = mat; this.r.setRenderTarget(destino); if (limpa) { this.r.setClearColor(0, 0); this.r.clear(true, false, false); } this.r.render(this.cenaTri, this.camTri); }

  /** Desenha o instante t de um palco. `sub` > 1 liga o desfoque de movimento: média de vários instantes dentro de `obturador` segundos. */
  quadro(palco, t, { sub = 1, obturador = 0, destino = null, camera = null, sobrepor = true } = {}) {
    if (this.perdido || !this.w) return;
    const { r, w, h, p } = this, varios = sub > 1; let cor = null, temSobre = false;
    for (let i = 0; i < sub; i++) {
      const cam = palco.atualizar(t + obturador * i / sub, { w, h, camera });
      if (varios) cam.setViewOffset(w, h, ((i * 0.7548776662) % 1) - 0.5, ((i * 0.5698402910) % 1) - 0.5, w, h); // também suaviza serrilhado
      palco.antes(this, cam);
      r.setRenderTarget(this.rt.cena); r.setClearColor(0, 1); r.clear(); r.render(palco.cena, cam);
      if (varios) cam.clearViewOffset();
      cor = this.rt.cena.texture;
      const f = palco.foco(cam);
      if (f.forca > 0.001 && this.q.foco) {
        const u = p.foco.uniforms, max = f.max * h / 1080, d = this.extra('foco', () => alvo(w, h)); u.tCor.value = cor; u.tProf.value = this.rt.cena.depthTexture; u.uPx.value.set(1 / w, 1 / h); u.uPerto.value = cam.near; u.uLonge.value = cam.far; u.uDist.value = f.dist; u.uForca.value = f.forca; u.uOrto.value = cam.isOrthographicCamera ? 1 : 0;
        u.uMax.value = max; u.uPasso.value = Math.max(0.6, max * max / (2 * (this.q.foco < 1 ? 60 : 150))); this.tri_(p.foco, d); cor = d.texture;
      }
      if (sobrepor) { limparTela(this.ctx2); temSobre = palco.sobrepor(this.ctx2, w, h) || temSobre; if (temSobre) this.texSobre.needsUpdate = true; }
      if (varios) {
        const a = this.extra('acum', () => alvo(w, h)); p.soma.uniforms.uK.value = 1 / sub; p.soma.uniforms.tCor.value = cor; this.tri_(p.soma, a, i === 0); cor = a.texture;
        if (temSobre) { const s = this.extra('acumSobre', () => alvo(w, h)); p.soma.uniforms.tCor.value = this.texSobre; this.tri_(p.soma, s, i === 0); }
      }
    }
    const e = palco.efeitos(), k = p.tom.uniforms, u = p.lente.uniforms, m = this.rt.mips;
    if (e.bloom > 0.001 || e.raios > 0.001) {
      const px = (mat, tex) => { mat.uniforms.tCor.value = tex; mat.uniforms.uPx.value.set(1 / tex.image.width, 1 / tex.image.height); };
      p.claro.uniforms.uLim.value = e.bloomLim; px(p.claro, cor); this.tri_(p.claro, m[0][0]);
      for (let i = 1; i < m.length; i++) { px(p.desce, m[i - 1][0].texture); this.tri_(p.desce, m[i][0]); }
      p.sobe.uniforms.uRaio.value = 0.35 + 0.5 * e.bloomRaio; let ant = m[m.length - 1][0].texture;
      for (let i = m.length - 2; i >= 0; i--) { px(p.sobe, ant); p.sobe.uniforms.tMaior.value = m[i][0].texture; this.tri_(p.sobe, m[i][1]); ant = m[i][1].texture; }
      k.tBrilho.value = ant;
      if (e.raios > 0.001) { const q = this.extra('raios', () => alvo(w / 2, h / 2)); p.raios.uniforms.tCor.value = m[0][0].texture; p.raios.uniforms.uPos.value.set(0.5 + e.raiosX * 0.5, 0.5 + e.raiosY * 0.5); this.tri_(p.raios, q); k.tRaios.value = q.texture; }
    }
    k.tCena.value = cor; k.uBrilho.value = e.bloom; k.uRaios.value = e.raios; k.uTom.value = Math.max(0, Object.keys(TONS).indexOf(e.tom)); k.toneMappingExposure.value = e.exposicao;
    // Suaviza as bordas depois da tonalidade: antes dela, um reflexo muito forte continuaria serrilhado.
    const bytes = { type: THREE.UnsignedByteType }, a = this.extra('tom', () => alvo(w, h, bytes)), b = this.extra('suave', () => alvo(w, h, bytes)); this.tri_(p.tom, a); p.suave.uniforms.tDiffuse.value = a.texture; p.suave.uniforms.resolution.value.set(1 / w, 1 / h); this.tri_(p.suave, b);
    u.tCor.value = b.texture; u.tSobre.value = varios && temSobre ? this.rt.acumSobre.texture : this.texSobre; u.uTemSobre.value = temSobre ? 1 : 0; u.uRes.value.set(w, h); u.uT.value = t;
    u.uVinheta.value = e.vinheta; u.uGrao.value = e.grao; u.uAberr.value = e.aberr; u.uGlitch.value = e.glitch; u.uScan.value = e.scan; u.uSat.value = e.sat; u.uContr.value = e.contraste; u.uTemp.value = e.temp; u.uFlash.value = e.flash; u.uPreto.value = e.preto;
    this.tri_(p.lente, destino); this.r.setRenderTarget(null);
  }
  final() { return this.extra('final', () => alvo(this.w, this.h, { type: THREE.UnsignedByteType })); }
  /** Pixels RGBA do instante t, de cima para baixo. */
  pixels(palco, t, op = {}) {
    const { w, h } = this, f = this.final(); this.quadro(palco, t, { ...op, destino: f });
    const b = new Uint8Array(w * h * 4), s = new Uint8ClampedArray(w * h * 4); this.r.readRenderTargetPixels(f, 0, 0, w, h, b);
    for (let y = 0; y < h; y++) s.set(b.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    for (let i = 3; i < s.length; i += 4) s[i] = 255; return new ImageData(s, w, h);
  }
  /** Quadro em I420 compacto (Y, U, V em sequência). A largura precisa ser múltipla de 8 e a altura, par. */
  yuv(palco, t, op, saida) {
    const { w, h } = this, f = this.final(); this.quadro(palco, t, { ...op, destino: f });
    const y = this.extra('yuv', () => alvo(w / 4, h * 1.5, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); this.p.yuv.uniforms.tCor.value = f.texture; this.p.yuv.uniforms.uRes.value.set(w, h); this.tri_(this.p.yuv, y);
    this.r.readRenderTargetPixels(y, 0, 0, w / 4, h * 1.5, saida); this.r.setRenderTarget(null); return saida;
  }
  /** Mostra no canvas o último quadro gerado por `pixels` ou `yuv` (acompanhamento da exportação). */
  mostrar() { if (!this.rt?.final) return; this.p.soma.uniforms.uK.value = 1; this.p.soma.uniforms.tCor.value = this.rt.final.texture; this.tri_(this.p.soma, null, true); }
  liberar() { this.soltar(); this.r.dispose(); this.r.forceContextLoss?.(); }
}
