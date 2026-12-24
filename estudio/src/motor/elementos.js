/* Elementos 3D: cada tipo declara seus campos e devolve um objeto vivo ({ obj, aplicar, liberar }). */
import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { num, cor, opc, sim, txt, mid, grupo, tipo } from './esquema.js';
import { Pintura } from './materiais.js';
import { GEOS, MORFAVEIS, geometriaDe, acabar, extrudar, tubo } from './geometria.js';
import { FONTES, larguraLetra, geoLetra, comporLetras, alturaOriginal, estadoLetra, letraCifrada, formasDe, ESTILOS_LETRA, ORDENS, UNIDADES } from './letras.js';
import { formasDaImagem } from './contorno.js';
import { PARTICULAS, FORMAS_PARTICULA, criarParticulas, pontosEmFormas } from './particulas.js';
import { RUIDO } from './glsl.js';
import { semear, ruido1 } from '../base/ruido.js';
import { limitar, mistura } from '../base/nucleo.js';
import { curva } from '../base/curvas.js';
import GLIFOS from '../dados/glifos.json';

const RAD = Math.PI / 180, BRANCO = '#ffffff';
export const FONTES_OP = Object.entries(FONTES).map(([k, f]) => [k, f.nome]);
const malha = (geo, pint, v) => { const m = new THREE.Mesh(geo, pint.m); m.castShadow = v.sombra !== false; m.receiveShadow = v.recebe !== false; const d = pint.profundidade(); if (d) m.customDepthMaterial = d; return m; };
export const vidro = v => v.trans > 0.01;

/* ---- formas, com clonador ---- */
const CLONES = { nao: 'Sem cópias', linha: 'Em linha', circulo: 'Em círculo', grade: 'Em grade', esfera: 'Em esfera', espiral: 'Em espiral', caos: 'Espalhadas' };
export function posicoesClone(v) {
  const r = semear(v.semente || 1), p = [], n = Math.round(v.cn), s = v.clEsp;
  if (v.clones === 'linha') for (let i = 0; i < n; i++) p.push([(i - (n - 1) / 2) * s, 0, 0, 0]);
  if (v.clones === 'circulo') for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([Math.cos(a) * v.clRaio, 0, Math.sin(a) * v.clRaio, -a]); }
  if (v.clones === 'grade') { const a = Math.round(v.cn), b = Math.round(v.cny), c = Math.round(v.cnz); for (let y = 0; y < b; y++) for (let z = 0; z < c; z++) for (let x = 0; x < a; x++) p.push([(x - (a - 1) / 2) * s, (y - (b - 1) / 2) * s, (z - (c - 1) / 2) * s, 0]); }
  if (v.clones === 'esfera') for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996; p.push([Math.cos(a) * q * v.clRaio, y * v.clRaio, Math.sin(a) * q * v.clRaio, 0]); }
  if (v.clones === 'espiral') for (let i = 0; i < n; i++) { const a = i * 0.42, q = 0.3 + i / n * v.clRaio; p.push([Math.cos(a) * q, (i / n - 0.5) * s * 4, Math.sin(a) * q, -a]); }
  if (v.clones === 'caos') for (let i = 0; i < n; i++) p.push([(r() - 0.5) * v.clRaio * 2, (r() - 0.5) * v.clRaio * 1.2, (r() - 0.5) * v.clRaio * 2, r() * 6.28]);
  return p.slice(0, 6000);
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), C1 = new THREE.Color(), C2 = new THREE.Color();
tipo('forma', {
  rot: 'Objeto 3D', g: 'Formas', material: 'plastico', deforma: true, sombra: true,
  campos: [
    ...grupo('Objeto', [{ id: 'geo', rot: 'Forma', tipo: 'geo', padrao: 'esfera', fixo: true, refaz: true }, num('g1', 'Parâmetro 1', undefined, 0, 1, 0.01, { refaz: true, fixo: true, geo: 0 }), num('g2', 'Parâmetro 2', undefined, 0, 1, 0.01, { refaz: true, fixo: true, geo: 1 }), num('g3', 'Parâmetro 3', undefined, 0, 1, 0.01, { refaz: true, fixo: true, geo: 2 }),
      opc('morfAlvo', 'Transformar em', '', [['', 'Nada'], ...Object.keys(MORFAVEIS).map(k => [k, GEOS[k]?.rot || k])], { refaz: true }), num('morph', 'Transformação', 0, 0, 1)]),
    ...grupo('Cópias', [opc('clones', 'Distribuição', 'nao', CLONES, { refaz: true }), num('cn', 'Quantidade', 8, 1, 1000, 1, { refaz: true, fixo: true }), num('cny', 'Andares (grade)', 1, 1, 60, 1, { refaz: true, fixo: true }), num('cnz', 'Fileiras (grade)', 8, 1, 60, 1, { refaz: true, fixo: true }),
      num('clEsp', 'Espaço', 2.2, 0, 20, 0.05), num('clRaio', 'Raio', 4, 0, 60, 0.05), num('clVar', 'Variar tamanho', 0, 0, 1), num('clGiro', 'Variar giro', 0, 0, 1), num('clCor', 'Misturar com 2ª cor', 0, 0, 1), cor('clCor2', '2ª cor das cópias', '@b'),
      num('clOnda', 'Onda: altura', 0, 0, 6), num('clOndaF', 'Onda: frequência', 0.5, 0.02, 4), num('clOndaV', 'Onda: velocidade', 1.5, -10, 10, 0.05), num('clOndaE', 'Onda: na escala', 0, 0, 2), num('clProg', 'Aparição em sequência', 1, 0, 1), num('semente', 'Semente', 1, 1, 999, 1, { refaz: true, fixo: true })]),
  ],
  criar({ v, defs }) {
    if (v.clones !== 'nao') defs = { ...defs, D_ESCI: 1, ...(v.clCor > 0 ? { D_CORLUZ: 1 } : {}) };
    const pint = new Pintura(v, defs, { lados: ['fita', 'mobius', 'flor', 'ondas'].includes(v.geo) ? THREE.DoubleSide : THREE.FrontSide }), pos = v.clones === 'nao' ? null : posicoesClone(v), g = geometriaDe(v.geo, v, defs, pos?.length);
    if (v.tex === 'degrade') { const b = g.boundingBox; pint.u.uFaixa.value.set(b.min.y, b.max.y); }
    if (v.clones === 'nao') { const m = malha(g, pint, v); return { obj: m, pint, aplicar(v, s, t) { pint.aplicar(v, s, t); }, liberar() { g.dispose(); pint.liberar(); } }; }
    const n = pos.length, m = new THREE.InstancedMesh(g, pint.m, n), r = semear((v.semente || 1) + 50), al = pos.map(() => [r(), r(), r(), r()]), dmax = Math.max(0.01, ...pos.map(p => Math.hypot(p[0], p[1], p[2]))), d = pint.profundidade(); if (d) m.customDepthMaterial = d;
    m.castShadow = v.sombra !== false; m.receiveShadow = v.recebe !== false; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); let chave = '';
    return { obj: m, pint, aplicar(v, s, t) {
      const P = v.clEsp !== this.esp || v.clRaio !== this.raio ? posicoesClone(v) : this.pos || pos; this.pos = P; this.esp = v.clEsp; this.raio = v.clRaio;
      const k = [v.clEsp, v.clRaio, v.clVar, v.clGiro, v.clOnda, v.clOndaE, v.clProg, v.clOnda || v.clOndaE ? t : 0, v.clOndaF, v.clOndaV].join();
      if (k !== chave) {
        chave = k; const salto = curva('back.out(1.4)');
        for (let i = 0; i < n; i++) {
          const [x, y, z, a] = P[i], q = al[i], dist = Math.hypot(x, z), on = Math.sin(dist * v.clOndaF * 2 - t * v.clOndaV * 2 + q[3] * 0.4), od = v.clones === 'linha' || v.clones === 'espiral' ? i / Math.max(1, n - 1) : Math.hypot(x, y, z) / dmax;
          const pr = v.clProg >= 1 ? 1 : salto(limitar(v.clProg * 1.9 - od * 0.9)), e = Math.max(1e-4, pr * (1 - v.clVar * q[0] * 0.85) * (1 + on * v.clOndaE * 0.5));
          EU.set((q[1] - 0.5) * 6.28 * v.clGiro, a + (q[2] - 0.5) * 6.28 * v.clGiro, (q[3] - 0.5) * 6.28 * v.clGiro); M4.compose(P3.set(x, y + on * v.clOnda, z), Q.setFromEuler(EU), S3.set(e, e, e)); m.setMatrixAt(i, M4);
        }
        m.instanceMatrix.needsUpdate = true;
      }
      const kc = [v.cor, v.corEmis, v.clCor2, v.clCor, v.emis > 0].join();
      if (kc !== this.kc) { this.kc = kc; C1.set(v.emis > 0 ? v.corEmis : v.cor); C2.set(v.clCor2); for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color().copy(v.clCor > 0 ? C1 : new THREE.Color(1, 1, 1)).lerp(C2, v.clCor > 0 ? limitar(al[i][1] * v.clCor * 1.4 - (1 - v.clCor) * 0.2) : 0)); m.instanceColor.needsUpdate = true; }
      pint.aplicar(v.clCor > 0 ? { ...v, cor: v.emis > 0 ? v.cor : BRANCO, corEmis: BRANCO } : v, s, t);
    }, liberar() { g.dispose(); pint.liberar(); m.dispose(); } };
  },
});

/* ---- texto extrudado ---- */
const LETRAS = grupo('Animar letras', [num('an', 'Entrada', 1, 0, 1), num('sai', 'Saída', 0, 0, 1), opc('anEstilo', 'Estilo', 'subir', ESTILOS_LETRA), opc('anUni', 'Animar por', 'letra', UNIDADES), opc('anOrdem', 'Ordem', 'esq', ORDENS), num('anSobra', 'Defasagem entre letras', 1.4, 0, 8, 0.05), num('ondaL', 'Onda contínua', 0, 0, 1)]);
export const contarTexto = v => String(v.texto ?? '').replace(/\{n(?::(\d))?\}/g, (_, c) => Number(v.num || 0).toLocaleString('pt-BR', { minimumFractionDigits: +c || 0, maximumFractionDigits: +c || 0 }));
tipo('texto3d', {
  rot: 'Texto 3D', g: 'Texto', material: 'cromo', deforma: true, sombra: true,
  campos: [
    ...grupo('Texto', [txt('texto', 'Texto', 'MOTION', { area: true }), opc('fonte', 'Fonte', 'inter-tight', FONTES_OP, { refaz: true }), sim('caixa', 'Maiúsculas', false, { refaz: true }), num('tam', 'Tamanho', 1.6, 0.05, 20, 0.05), num('larg', 'Largura máxima', 9, 0.5, 60, 0.1, { refaz: true, fixo: true }), opc('alinha', 'Alinhar', 'centro', [['esquerda', 'Esquerda'], ['centro', 'Centro'], ['direita', 'Direita']], { refaz: true }), sim('ancora', 'Posição marca a borda do texto', false),
      num('espaco', 'Espaço entre letras', 0, -0.2, 1.5, 0.005, { refaz: true, fixo: true }), num('linha', 'Altura da linha', 1, 0.6, 2.5, 0.01, { refaz: true, fixo: true }), num('num', 'Número (use {n} no texto)', 0, -1e9, 1e9, 1), sim('cabe', 'Encolher para caber no lugar do original', true, { refaz: true })]),
    ...grupo('Volume', [num('prof', 'Profundidade', 0.28, 0.01, 6, 0.01, { refaz: true, fixo: true }), num('chanfro', 'Chanfro', 0.022, 0, 0.15, 0.001, { refaz: true, fixo: true }), num('inflar', 'Inflar', 0, 0, 0.09, 0.001, { refaz: true, fixo: true }), opc('lado', 'Laterais', 'igual', [['igual', 'Mesmo material'], ['cor', 'Outra cor'], ['luz', 'Luminosas'], ['escuro', 'Escuras']], { refaz: true }), cor('corLado', 'Cor das laterais', '@b')]),
    ...grupo('Destaque (*palavra*)', [cor('corDest', 'Cor do destaque', '@a'), num('emisDest', 'Luz do destaque', 0, 0, 20, 0.05)]), ...LETRAS,
  ],
  criar({ v, defs, formato, camada }) {
    const larg = v.larg * formato.k / v.tam, op = { fonte: v.fonte, espaco: v.espaco, linha: v.linha, largura: larg, alinha: v.alinha, caixa: v.caixa }, cabe = v.cabe && camada.texto0 ? alturaOriginal(camada.texto0, op, h => (h <= 1 ? 1.5 : h * 1.12)) : 0, montar = texto => comporLetras(texto, cabe ? { ...op, cabe } : op);
    const obj = new THREE.Group(), temNum = /\{n/.test(v.texto); let letras = [], chave = null, comp;
    const lado = v.lado === 'escuro' ? { cor: '#0b0c10', metal: 0.4, rug: 0.5, trans: 0, emis: 0, tex: '', base: '' } : v.lado === 'luz' ? { cor: '#0a0a0c', metal: 0, rug: 0.5, trans: 0, emis: 5, tex: '', base: '' } : v.lado === 'cor' ? { emis: 0, tex: '' } : null;
    const limpar = () => { letras.forEach(l => { obj.remove(l.eixo); l.ps.forEach(p => p.liberar()); l.g2?.dispose(); }); letras = []; };
    const refazer = texto => {
      limpar(); comp = montar(texto);
      comp.itens.forEach((c, i) => {
        let g = geoLetra(v.fonte, c.ch, v.prof, v.chanfro, v.inflar); if (!g) return; let g2 = null;
        if (defs.D_EXPL || defs.D_ARAME) g = g2 = acabar(g.clone(), defs, { cacos: Math.max(3, v.cacos / 4), semente: i + 1 });
        const p1 = new Pintura(v, defs), p2 = lado ? new Pintura({ ...v, ...lado }, defs) : p1, ps = lado ? [p1, p2] : [p1], m = new THREE.Mesh(g, lado ? [p1.m, p2.m] : p1.m), d = p1.profundidade(), eixo = new THREE.Group();
        if (d) m.customDepthMaterial = d; m.castShadow = v.sombra !== false; m.receiveShadow = v.recebe !== false; m.position.set(-c.w / 2, -comp.cap / 2, 0); eixo.add(m); obj.add(eixo);
        ps.forEach(p => { p.u.uDesl.value.set(c.x, c.y, 0); p.u.uFaixa.value.set(-0.02, comp.cap); });
        letras.push({ c, eixo, m, ps, g2, i });
      });
    };
    const inst = { obj, get comp() { return comp; }, aplicar(v, s, t) {
      const texto = temNum ? contarTexto(v) : v.texto; if (texto !== chave) { chave = texto; refazer(texto); }
      obj.scale.setScalar(v.tam * comp.escala); const borda = v.ancora ? (v.alinha === 'esquerda' ? comp.W / 2 : v.alinha === 'direita' ? -comp.W / 2 : 0) : 0, uni = v.anUni, n = uni === 'letra' ? letras.length : uni === 'palavra' ? comp.palavras : uni === 'linha' ? comp.linhas : 1;
      letras.forEach((l, j) => {
        const { c, eixo, m, ps } = l, i = uni === 'letra' ? j : uni === 'palavra' ? c.palavra : uni === 'linha' ? c.linha : 0, q = estadoLetra(v.anEstilo, v.an, v.sai, i, n, v.anOrdem, v.anSobra);
        // Por palavra ou linha, a unidade gira em torno do próprio centro.
        m.scale.x = 1; if (q.cifra && q.o > 0) { const ch = letraCifrada(t, i), h = geoLetra(v.fonte, ch, v.prof, v.chanfro, v.inflar); if (h && !l.g2) { m.geometry = h; m.scale.x = Math.min(1, c.w / larguraLetra(v.fonte, ch)); } } else if (!l.g2) { const h = geoLetra(v.fonte, c.ch, v.prof, v.chanfro, v.inflar); if (h && m.geometry !== h) m.geometry = h; }
        const on = v.ondaL ? Math.sin(t * 3 - j * 0.55) * v.ondaL * 0.22 : 0, vis = q.o > 0.003 && q.e > 0.002;
        eixo.visible = vis; if (!vis) return;
        eixo.position.set(borda + c.x + c.w / 2 + q.x + c.x * q.esp, c.y + comp.cap / 2 + q.y + on, q.z); eixo.rotation.set(q.rx * RAD, q.ry * RAD, q.rz * RAD); eixo.scale.setScalar(q.e);
        const vv = c.dest ? { ...v, cor: v.corDest, emis: Math.max(v.emis, v.emisDest), corEmis: v.emisDest ? v.corDest : v.corEmis } : v, op = v.op * q.o * (q.m ? limitar((1 + q.y / 1.1) * 1.6) : 1);
        ps[0].aplicar(vv, s, t, op); if (ps[1]) ps[1].aplicar({ ...vv, ...lado, ...(v.lado === 'escuro' ? {} : { cor: v.lado === 'luz' ? '#0a0a0c' : v.corLado, corEmis: v.corLado }) }, s, t, op);
      });
    }, liberar: limpar };
    return inst;
  },
});

/* ---- logo do usuário em 3D ---- */
export const iniciais = nome => { const p = String(nome || 'Sua Marca').trim().split(/\s+/); return /^[A-Z0-9]{2,3}$/.test(p[0]) ? p[0] : p.slice(0, 2).map(s => s[0]).join('').toUpperCase(); };
/** Símbolo de exemplo, enquanto a pessoa não envia a logo nem escreve o nome: um cata-vento de quatro quartos de círculo. */
export const SIMBOLO = { lado: 0.9, vao: 0.05 };
function formasSimbolo() {
  const { lado: s, vao: g } = SIMBOLO; return [0, 1, 2, 3].map(q => { const a = -q * Math.PI / 2, gira = (x, y) => new THREE.Vector2(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)), p = [gira(-g - s, g)]; for (let i = 0; i <= 22; i++) { const b = Math.PI / 2 * (1 - i / 22); p.push(gira(-g - s + Math.cos(b) * s, g + Math.sin(b) * s)); } return new THREE.Shape(p); });
}
export function formasLogo(v, k) {
  const img = v.logo || k.marca?.logo ? k.midias.imagem(v.logo || k.marca.logo) : null;
  if (img) { const r = formasDaImagem(img); if (r.formas.length) return r; }
  if (!v.sigla && !k.marca?.nome) { const L = 2 * (SIMBOLO.lado + SIMBOLO.vao); return { formas: formasSimbolo(), w: L, h: L }; }
  const c = comporLetras(v.sigla || iniciais(k.marca?.nome), { fonte: v.fonte || 'inter-tight' }), f = [], G0 = GLIFOS[v.fonte] || GLIFOS['inter-tight'], esc = Math.min(2 / c.W, 1.5 / c.H);
  c.itens.forEach(i => formasDe(G0.g[i.ch]?.[1] || []).forEach(s => f.push(deslocar(s, i.x, i.y, esc))));
  return { formas: f, w: c.W * esc, h: c.H * esc };
}
/** Copia uma forma deslocada e escalada. */
function deslocar(s, x, y, e) { const p = s.extractPoints(10), f = new THREE.Shape(p.shape.map(q => new THREE.Vector2((q.x + x) * e, (q.y + y) * e))); p.holes.forEach(h => f.holes.push(new THREE.Path(h.map(q => new THREE.Vector2((q.x + x) * e, (q.y + y) * e))))); return f; }
tipo('logo3d', {
  rot: 'Logo 3D', g: 'Texto', material: 'cromo', deforma: true, sombra: true,
  campos: [...grupo('Logo', [mid('logo', 'Sua logo (PNG ou SVG)', 'image/*'), txt('sigla', 'Sem logo, usar as letras', ''), opc('fonte', 'Fonte das letras', 'inter-tight', FONTES_OP, { refaz: true })]), ...grupo('Volume', [num('prof', 'Profundidade', 0.35, 0.02, 4, 0.01, { refaz: true, fixo: true }), num('chanfro', 'Chanfro', 0.035, 0, 0.2, 0.001, { refaz: true, fixo: true }), num('inflar', 'Inflar', 0, 0, 0.12, 0.001, { refaz: true, fixo: true })])],
  criar(k) {
    const { v, defs } = k, r = formasLogo(v, k), pint = new Pintura(v, defs), g = r.formas.length ? acabar(extrudar(r.formas, v.prof, v.chanfro, { centro: false, curva: 12, passos: v.inflar ? 9 : 5, fora: v.inflar }), defs, v) : new THREE.BufferGeometry(), m = malha(g, pint, v); m.scale.setScalar(1);
    if (g.boundingBox) pint.u.uFaixa.value.set(g.boundingBox.min.y, g.boundingBox.max.y);
    return { obj: m, pint, aplicar(v, s, t) { pint.aplicar(v, s, t); }, liberar() { g.dispose(); pint.liberar(); } };
  },
});

/* ---- partículas ---- */
tipo('particulas', {
  rot: 'Partículas', g: 'Efeitos', campos: [
    ...grupo('Partículas', [opc('modo', 'Tipo', 'poeira', PARTICULAS, { refaz: true }), num('n', 'Quantidade', 600, 1, 60000, 1, { refaz: true, fixo: true }), num('tam', 'Tamanho', 0.05, 0.001, 2, 0.001), num('tamVar', 'Variar tamanho', 1, 0, 1), opc('formaP', 'Forma', 'suave', FORMAS_PARTICULA, { refaz: true }), cor('c1', 'Cor 1', '@a'), cor('c2', 'Cor 2', '@b'), num('brilho', 'Brilho', 1.5, 0, 20, 0.05), sim('soma', 'Somar luz', true, { refaz: true }),
      num('vel', 'Velocidade', 1, -10, 10), num('cauda', 'Rastro (segundos)', 0.06, 0.005, 1, 0.005), num('prog', 'Progresso', 1, 0, 3), num('raio', 'Raio', 3, 0, 60, 0.05), num('turb', 'Turbulência', 1, 0, 8), num('vento', 'Vento', 1, 0, 10), num('ax', 'Área X', 14, 0.1, 200, 0.1), num('ay', 'Área Y', 8, 0.1, 200, 0.1), num('az', 'Área Z', 12, 0.1, 200, 0.1), num('semente', 'Semente', 1, 1, 999, 1, { refaz: true, fixo: true })]),
    ...grupo('Texto formado', [txt('texto', 'Texto', 'X'), opc('fonteP', 'Fonte', 'archivo-black', FONTES_OP, { refaz: true }), num('tamT', 'Tamanho do texto', 2, 0.1, 20, 0.05, { refaz: true, fixo: true }), num('largT', 'Largura máxima', 10, 1, 60, 0.1, { refaz: true, fixo: true }), sim('usarLogo', 'Usar a logo no lugar do texto', false, { refaz: true })])],
  criar(k) {
    const { v, formato, camada } = k; let alvos = null, raio = v.raio;
    if (v.modo === 'texto') {
      const lista = [];
      if (v.usarLogo) { const r = formasLogo({ fonte: v.fonteP }, k), e = v.tamT / 2; r.formas.forEach(f => lista.push({ f, e })); raio = r.w * e / 2; }
      else { const op = { fonte: v.fonteP, largura: v.largT * formato.k / v.tamT }, c = comporLetras(v.texto, camada.texto0 ? { ...op, cabe: alturaOriginal(camada.texto0, op, h => h * 1.3) } : op), e = v.tamT * c.escala; c.itens.forEach(i => formasDe((GLIFOS[v.fonteP] || GLIFOS['inter-tight']).g[i.ch]?.[1] || []).forEach(f => lista.push({ f, x: i.x * e, y: i.y * e, e }))); raio = c.W * e / 2; }
      alvos = pontosEmFormas(lista, Math.min(24000, Math.round(v.n)), 0.12 * v.tamT);
    }
    const p = criarParticulas(v, alvos), ap = p.aplicar; p.aplicar = (v, s, t, q) => ap(v.modo === 'texto' ? { ...v, raio } : v, s, t, q); return p;
  },
});

/* ---- luz, com feixe visível opcional ---- */
const FEIXE_F = `varying vec3 vN, vV; varying vec2 vUv; varying vec3 vP; uniform vec3 uCor; uniform float uInt, uT, uNev; ${RUIDO} void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 3.4); float l = 1. - vUv.y; float n = mix(1., .55 + .9*(fbm3(vP*.55 + vec3(uT*.12, -uT*.05, uT*.08)) + .35), uNev); gl_FragColor = vec4(uCor*uInt*f*pow(max(0., 1. - l), .9)*(.12 + .88*exp(-l*2.6))*smoothstep(0., .22, 1. - l)*n*1.5, 1.); }`;
export function feixe(raio, comp) {
  const g = new THREE.CylinderGeometry(raio * 0.05, raio, comp, 72, 1, true); g.translate(0, -comp / 2, 0); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ uniforms: { uCor: { value: new THREE.Color() }, uInt: { value: 1 }, uT: { value: 0 }, uNev: { value: 0.6 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vN, vV, vP; varying vec2 vUv; void main(){ vUv = uv; vN = normalMatrix*normal; vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; vec4 v = viewMatrix*w; vV = -v.xyz; gl_Position = projectionMatrix*v; }', fragmentShader: FEIXE_F });
  const o = new THREE.Mesh(g, m); o.renderOrder = 4; return o;
}
tipo('luz', {
  rot: 'Luz', g: 'Luz e câmera', soPos: true, campos: grupo('Luz', [opc('tipoLuz', 'Tipo', 'foco', [['direcional', 'Direcional (sol)'], ['foco', 'Refletor'], ['ponto', 'Lâmpada'], ['ambiente', 'Ambiente']], { refaz: true }), cor('cor', 'Cor', '#ffffff'), num('int', 'Intensidade', 3, 0, 100, 0.05), num('ax', 'Mira X', 0, -100, 100), num('ay', 'Mira Y', 0, -100, 100), num('az', 'Mira Z', 0, -100, 100), num('ang', 'Abertura (graus)', 35, 1, 85, 0.5), num('pen', 'Suavidade da borda', 0.7, 0, 1), num('queda', 'Queda com a distância', 0, 0, 3), sim('sombra', 'Projeta sombra', false, { refaz: true }), num('raioS', 'Alcance da sombra', 9, 1, 80, 0.5, { fixo: true }), num('feixe', 'Feixe visível', 0, 0, 5), num('feixeC', 'Comprimento do feixe', 12, 1, 60, 0.5, { refaz: true, fixo: true })]),
  criar({ v, palco }) {
    const T = { direcional: THREE.DirectionalLight, foco: THREE.SpotLight, ponto: THREE.PointLight, ambiente: THREE.HemisphereLight }[v.tipoLuz], l = new T(), obj = new THREE.Group(), alvo = new THREE.Object3D(); obj.add(l); l.target = l.target ? alvo : undefined;
    if (v.sombra && l.shadow) { l.castShadow = true; l.shadow.mapSize.setScalar(palco.render?.q.sombra || 1024); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.025; l.shadow.radius = 5; }
    const fx = v.tipoLuz === 'foco' ? feixe(1, 1) : null; if (fx) obj.add(fx);
    return { obj, luz: l, alvo: l.target ? alvo : null, aplicar(v, s, t) {
      l.color.set(v.cor); const i = v.int * s.brilho, W = P3.setFromMatrixPosition(obj.matrixWorld), d = Math.hypot(W.x - v.ax, W.y - v.ay, W.z - v.az) || 1; l.intensity = v.tipoLuz === 'ponto' || v.tipoLuz === 'foco' ? i * Math.PI * (v.queda ? d ** v.queda : 1) : i;
      if (l.isHemisphereLight) l.groundColor.set(v.cor).multiplyScalar(0.35); if ('decay' in l) { l.decay = v.queda; l.distance = 0; } if (l.isSpotLight) { l.angle = v.ang * RAD; l.penumbra = v.pen; }
      alvo.position.set(v.ax, v.ay, v.az); alvo.updateMatrixWorld();
      if (l.castShadow) { const c = l.shadow.camera; c.near = 0.5; c.far = d + v.raioS * 2.5; if (l.isDirectionalLight) { c.left = c.bottom = -v.raioS; c.right = c.top = v.raioS; } c.updateProjectionMatrix(); }
      if (fx) { fx.visible = v.feixe > 0.001; if (fx.visible) { const r = Math.tan(v.ang * RAD) * v.feixeC * 0.92; fx.scale.set(r, r, v.feixeC); fx.lookAt(v.ax, v.ay, v.az); const u = fx.material.uniforms; u.uCor.value.set(v.cor); u.uInt.value = v.feixe * i * 0.06; u.uT.value = t; } }
    }, liberar() { l.dispose?.(); if (fx) { fx.geometry.dispose(); fx.material.dispose(); } } };
  },
});

/* ---- câmera ---- */
tipo('camera', {
  rot: 'Câmera', g: 'Luz e câmera', soPos: true, campos: [...grupo('Câmera', [opc('tipoCam', 'Projeção', 'persp', [['persp', 'Perspectiva'], ['orto', 'Ortográfica']]), num('fov', 'Ângulo de visão', 35, 5, 120, 0.5), num('tamO', 'Altura vista (ortográfica)', 10, 0.5, 100, 0.1), num('ax', 'Mira X', 0, -100, 100), num('ay', 'Mira Y', 0, -100, 100), num('az', 'Mira Z', 0, -400, 400), num('rolo', 'Inclinação', 0, -180, 180, 0.5), num('orbita', 'Órbita (graus)', 0, -3600, 3600, 0.5)]),
    ...grupo('Foco', [num('abertura', 'Desfoque de profundidade', 0, 0, 6), num('distFoco', 'Distância do foco (0 = na mira)', 0, 0, 200, 0.05), num('desfMax', 'Tamanho máximo do desfoque', 18, 2, 40, 0.5)])],
  criar() {
    const obj = new THREE.Group(), p = new THREE.PerspectiveCamera(35, 1, 0.1, 400), o = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400); obj.add(p, o); const alvo = new THREE.Vector3(), pos = new THREE.Vector3();
    return { obj, camera: p, mira: alvo, aplicar(v, s, t, k) {
      const c = this.camera = v.tipoCam === 'orto' ? o : p, asp = k.w / k.h, f = k.formato.k; alvo.set(v.ax, v.ay, v.az);
      if (c === p) { p.fov = 2 * Math.atan(Math.tan(v.fov * RAD / 2) * (16 / 9) * f / asp) / RAD; p.aspect = asp; } else { const h = v.tamO / 2 * (16 / 9) * f / asp; o.top = h; o.bottom = -h; o.left = -h * asp; o.right = h * asp; }
      c.updateProjectionMatrix(); c.position.set(0, 0, 0); obj.updateWorldMatrix(true, false); pos.setFromMatrixPosition(obj.matrixWorld);
      if (v.orbita) { const a = v.orbita * RAD, dx = pos.x - alvo.x, dz = pos.z - alvo.z; pos.x = alvo.x + dx * Math.cos(a) + dz * Math.sin(a); pos.z = alvo.z - dx * Math.sin(a) + dz * Math.cos(a); c.position.copy(obj.worldToLocal(pos.clone())); }
      c.updateMatrixWorld(true); c.lookAt(alvo); c.rotateX(s.drx * RAD); c.rotateY(s.dry * RAD); c.rotateZ((v.rolo + s.drz) * RAD); c.updateMatrixWorld(true);
      this.foco = { forca: v.abertura, dist: v.distFoco || Math.max(0.1, pos.distanceTo(alvo)), max: v.desfMax };
    }, liberar() {} };
  },
});
tipo('grupo', { rot: 'Grupo', g: 'Luz e câmera', campos: [], criar: () => ({ obj: new THREE.Group(), aplicar() {}, liberar() {} }) });

/* ---- linha luminosa ---- */
const VIAS = {
  laco: ['Laço', t => { const a = t * 6.2832; return [Math.cos(a) * (1 + 0.35 * Math.cos(3 * a)) * 1.6, Math.sin(2 * a) * 0.7, Math.sin(a) * (1 + 0.35 * Math.cos(3 * a)) * 1.6]; }, 1],
  espiral: ['Espiral', t => { const a = t * 6.2832 * 4; return [Math.cos(a) * (0.3 + t * 1.5), (t - 0.5) * 2.4, Math.sin(a) * (0.3 + t * 1.5)]; }], onda: ['Onda', t => [(t - 0.5) * 9, Math.sin(t * 12.5) * 0.7 + Math.sin(t * 27) * 0.18, Math.cos(t * 9) * 0.6]],
  circulo: ['Círculo', t => [Math.cos(t * 6.2832), Math.sin(t * 6.2832), 0], 1], infinito: ['Infinito', t => { const a = t * 6.2832, d = 1 + Math.sin(a) ** 2; return [2 * Math.cos(a) / d, 1.6 * Math.sin(a) * Math.cos(a) / d, 0.3 * Math.sin(a)]; }, 1],
  quadro: ['Moldura', t => { const p = [[-1.6, 0.9], [1.6, 0.9], [1.6, -0.9], [-1.6, -0.9], [-1.6, 0.9]], u = Math.min(3.9999, t * 4), i = Math.floor(u), f = u - i; return [mistura(p[i][0], p[i + 1][0], f), mistura(p[i][1], p[i + 1][1], f), 0]; }, 1], triangulo: ['Triângulo', t => { const u = Math.min(2.9999, t * 3), i = Math.floor(u), f = u - i, q = j => [Math.sin(j * 2.0944), Math.cos(j * 2.0944)], a = q(i), b = q(i + 1); return [mistura(a[0], b[0], f), mistura(a[1], b[1], f), 0]; }, 1],
  reta: ['Reta', t => [(t - 0.5) * 6, 0, 0]], sorriso: ['Arco', t => { const a = (0.12 + t * 0.76) * Math.PI; return [-Math.cos(a) * 2, -Math.sin(a) * 1.1 + 0.6, 0]; }], assinatura: ['Rabisco', t => [(t - 0.5) * 6 + Math.sin(t * 25) * 0.45, Math.cos(t * 25) * 0.6 * (1 - t * 0.4) + Math.sin(t * 7) * 0.3, Math.sin(t * 11) * 0.2]], orbita: ['Órbita aleatória', (t, s) => { const a = t * 6.2832; return [Math.cos(a + s) * (1.6 + 0.3 * Math.sin(3 * a + s)), Math.sin(2 * a + s * 2) * 0.9, Math.sin(a + s * 0.7) * (1.6 + 0.3 * Math.cos(2 * a))]; }, 1],
};
tipo('linha', {
  rot: 'Linha luminosa', g: 'Efeitos', campos: grupo('Linha', [opc('via', 'Desenho', 'laco', Object.entries(VIAS).map(([k, d]) => [k, d[0]]), { refaz: true }), num('espL', 'Espessura', 0.03, 0.002, 0.6, 0.002, { refaz: true, fixo: true }), num('cn', 'Quantidade', 1, 1, 40, 1, { refaz: true, fixo: true }), num('abre', 'Afastamento', 0.12, 0, 2, 0.01, { refaz: true, fixo: true }), cor('c1', 'Cor 1', '@a'), cor('c2', 'Cor 2', '@b'), num('brilho', 'Brilho', 4, 0, 30, 0.05), num('ini0', 'Início do traço', 0, 0, 1), num('fim0', 'Fim do traço', 1, 0, 1), num('fluxo', 'Pulso de luz', 0.6, 0, 1), num('vel', 'Velocidade do pulso', 0.5, -5, 5), num('semente', 'Semente', 1, 1, 99, 1, { refaz: true, fixo: true })]),
  criar({ v }) {
    const obj = new THREE.Group(), u = { uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uB: { value: 1 }, uA: { value: 0 }, uZ: { value: 1 }, uF: { value: 0 }, uT: { value: 0 }, uOp: { value: 1 } }, [, f, fecha] = VIAS[v.via] || VIAS.laco, n = Math.round(v.cn), gs = [];
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, vertexShader: 'attribute float ord; varying vec2 vUv; varying float vO; void main(){ vUv = uv; vO = ord; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 uC1,uC2; uniform float uB,uA,uZ,uF,uT,uOp; varying vec2 vUv; varying float vO; void main(){ float x = vUv.x; if(x < uA - .0001 || x > uZ + .0001) discard; float p = fract(x - uT + vO*.37); float k = mix(1., .16 + 2.4*pow(p, 9.), uF); gl_FragColor = vec4(mix(uC1, uC2, smoothstep(0.,1.,fract(x + vO*.2)))*uB*k, uOp); }' });
    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * v.abre, s = v.semente + i * 0.31, g = tubo(t => { const p = f(t, s); return n > 1 ? [p[0] * (1 + o * 0.5) + ruido1(t * 3 + i, 1) * v.abre * 0.6, p[1] + o, p[2] * (1 + o * 0.5) + ruido1(t * 3 + i, 2) * v.abre * 0.6] : p; }, v.espL, ['quadro', 'triangulo'].includes(v.via) ? 600 : 260, 8, !!fecha && n === 1 && !['quadro', 'triangulo'].includes(v.via)); g.setAttribute('ord', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(i), 1)); gs.push(g); obj.add(new THREE.Mesh(g, m)); }
    return { obj, aplicar(v, s, t) { u.uC1.value.set(v.c1); u.uC2.value.set(v.c2); u.uB.value = v.brilho * s.brilho; u.uA.value = v.ini0; u.uZ.value = v.fim0; u.uF.value = v.fluxo; u.uT.value = t * v.vel; u.uOp.value = v.op; }, liberar() { gs.forEach(g => g.dispose()); m.dispose(); } };
  },
});

/* ---- metal ou vidro líquido (metabolas) ---- */
tipo('metabolas', {
  rot: 'Gotas líquidas', g: 'Orgânicos', material: 'cromo', sombra: true, campos: grupo('Gotas', [num('cn', 'Quantidade', 7, 2, 16, 1, { fixo: true }), num('raioB', 'Tamanho', 0.5, 0.05, 1.5), num('espalha', 'Espalhar', 1, 0, 2), num('vel', 'Velocidade', 0.5, 0, 5), num('res', 'Resolução', 56, 24, 96, 1, { refaz: true, fixo: true }), num('semente', 'Semente', 1, 1, 99, 1)]),
  criar({ v }) {
    const pint = new Pintura(v, {}), mc = new MarchingCubes(Math.round(v.res), pint.m, false, false, 60000); mc.isolation = 60; mc.castShadow = v.sombra !== false; mc.receiveShadow = true; mc.frustumCulled = false; const obj = new THREE.Group(); obj.add(mc); mc.scale.setScalar(1.7);
    return { obj, pint, aplicar(v, s, t) { mc.reset(); const n = Math.round(v.cn), T = t * v.vel, k = 0.24 * v.espalha; for (let i = 0; i < n; i++) { const q = i * 1.7 + v.semente * 5.3, f = 0.7 + (i % 3) * 0.23; mc.addBall(0.5 + Math.sin(T * f + q) * k, 0.5 + Math.cos(T * f * 0.83 + q * 1.4) * k * 0.9, 0.5 + Math.sin(T * f * 0.67 + q * 2.1) * k, v.raioB * (0.75 + 0.5 * ((i * 0.37) % 1)) * 1.4, 12); } mc.update(); pint.aplicar(v, s, t); }, liberar() { mc.geometry.dispose(); pint.liberar(); } };
  },
});
