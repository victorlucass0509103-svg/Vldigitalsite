/* Motor do Motion Studio X: curvas, trilhas, composição, presets e biblioteca. Uso: node --test tests/estudio/motor.test.cjs */
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), os = require('node:os'), fs = require('node:fs');
require('../../estudio/js/nucleo.js');
const src = path.resolve(__dirname, '../../estudio/src'), { buildSync } = require('../../estudio/node_modules/esbuild');
const saida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'msx-')), 'motor.cjs');
buildSync({ stdin: { resolveDir: src, contents: `import './motor/elementos.js'; import './motor/mundos.js'; import './motor/objetos.js'; import './motor/camada2d.js'; import './motor/palco.js';
  export * from './base/curvas.js'; export * from './motor/animador.js'; export * from './motor/composicao.js'; export * from './motor/esquema.js'; export * from './biblioteca/modelos.js'; export * from './biblioteca/presets.js'; export * from './biblioteca/paletas.js'; export { comporLetras, estadoLetra, FONTES } from './motor/letras.js';` }, bundle: true, platform: 'node', format: 'cjs', outfile: saida, logLevel: 'error' });
const M = require(saida), perto = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) <= e, `${a} deveria ser ${b}`);

test('curvas começam em 0, terminam em 1 e seguem os nomes do GSAP', () => {
  for (const [c] of M.CURVAS) { assert.equal(M.curva(c)(0), 0, c); assert.equal(M.curva(c)(1), 1, c); }
  perto(M.curva('power1.out')(0.5), 0.75); perto(M.curva('power2.in')(0.5), 0.125); perto(M.curva('steps(4)')(0.6), 0.5); perto(M.curva('bezier(0.5,0,0.5,1)')(0.5), 0.5, 0.01);
  assert.ok(M.curva('back.out(1.7)')(0.6) > 1, 'back passa do alvo'); assert.ok(M.curva('elastic.out(1,0.35)')(0.15) > 1, 'elastic passa do alvo');
});
test('trilha: segura antes e depois, interpola, respeita "hold" e mistura cores', () => {
  const k = [{ t: 1, v: 10 }, { t: 2, v: 20, e: 'none' }, { t: 3, v: 50, e: 'hold' }];
  assert.equal(M.valorEm(k, 0), 10); perto(M.valorEm(k, 1.5), 15); assert.equal(M.valorEm(k, 2.9), 20); assert.equal(M.valorEm(k, 3), 50); assert.equal(M.valorEm(k, 9), 50);
  const c = M.valorEm([{ t: 0, v: '#000000' }, { t: 1, v: '#ffffff', e: 'none' }], 0.5); assert.match(c, /^#([0-9a-f]{2})\1\1$/); assert.equal(M.valorEm([{ t: 0, v: 'a' }, { t: 1, v: 'b' }], 0.9), 'a');
});
test('curva contínua passa por todos os pontos sem tranco', () => {
  const k = [{ t: 0, v: 0 }, { t: 1, v: 4, e: 'spline' }, { t: 2, v: 3, e: 'spline' }, { t: 3, v: 9, e: 'spline' }]; k.forEach(q => perto(M.valorEm(k, q.t), q.v));
  const vel = t => (M.valorEm(k, t + 1e-4) - M.valorEm(k, t - 1e-4)) / 2e-4; for (const t of [1, 2]) perto(vel(t - 2e-4), vel(t + 2e-4), 0.05);
});
test('mesma resposta indo para a frente, para trás ou pulando', () => {
  const c = M.criarDeModelo(M.MODELOS.find(m => m.id === 'glitch-protocol')), a = new M.Animador(c, M.completar), foto = t => JSON.stringify(a.avaliar(t).map(i => [i.v, i.soma, i.dentro]));
  const ts = [0, 0.31, 1.2, 2.05, 3.3, 5.9], ida = ts.map(foto), volta = [...ts].reverse().map(foto).reverse(); assert.deepEqual(ida, volta); assert.equal(foto(1.2), ida[2]);
});
test('cor da paleta com ajuste; texto com @ continua texto', () => {
  const p = { a: '#336699' }; assert.equal(M.resolverCor('@a', p), '#336699'); assert.notEqual(M.resolverCor('@a+40', p), '#336699'); assert.equal(M.resolverCor('@suamarca', p), '@suamarca'); assert.equal(M.resolverCor('#123456', p), '#123456');
});
const base = () => M.montar({ nome: 'x', duracao: 6 }, ({ poe }) => { poe('forma', 'A', {}, { y: [[0, 0], [1, 5], [5.5, 5], [6, 0]] }); poe('forma', 'B', {}, { x: [[0, 0], [1, 1]] }, { ini: 5, fim: 6 }); });
test('mudar a duração preserva entrada e saída', () => {
  const c = base(); M.mudarDuracao(c, 10); assert.equal(c.duracao, 10); const [a, b] = c.camadas; perto(a.trilhas.y[1].t, 1); perto(a.trilhas.y[2].t, 9.5); perto(a.trilhas.y[3].t, 10); perto(b.fim, 10); perto(b.fim - b.ini, 1, 0.8);
  const d = base(); M.mudarDuracao(d, 2); assert.equal(d.duracao, 2); perto(d.camadas[0].trilhas.y[3].t, 2); assert.ok(d.camadas.every(k => k.fim > k.ini));
});
test('mudar a velocidade acelera tudo por igual', () => { const c = base(); M.mudarVelocidade(c, 2); assert.equal(c.duracao, 3); perto(c.camadas[0].trilhas.y[1].t, 0.5); perto(c.camadas[1].ini, 2.5); assert.equal(c.ritmo, 2); });
test('keyframes próximos se fundem e ficam em ordem', () => { const c = base().camadas[0]; M.porChave(c, 'z', 2, 7); M.porChave(c, 'z', 1, 3); M.porChave(c, 'z', 2.005, 8); assert.deepEqual(c.trilhas.z.map(k => [k.t, k.v]), [[1, 3], [2, 8]]); M.tirarChave(c, 'z', 0); M.tirarChave(c, 'z', 0); assert.equal(c.trilhas.z, undefined); });
test('arquivo inválido é recusado e arquivo danificado é corrigido', () => {
  for (const x of [null, 5, {}, { camadas: 'x' }]) assert.throws(() => M.validar(x, M.TIPOS), /não é um projeto/);
  const c = M.validar({ nome: 'n', duracao: 'abc', fps: 17, formato: 'zz', camadas: [{ tipo: 'forma', id: 'a', trilhas: { y: [{ t: 2, v: 1 }, { t: 'x', v: 1 }, { t: 1, v: 0 }] } }, { tipo: 'naoexiste' }, { tipo: 'luz', id: 'a', pai: 'sumiu' }] }, M.TIPOS);
  assert.equal(c.camadas.length, 2); assert.deepEqual(c.camadas[0].trilhas.y.map(k => k.t), [1, 2]); assert.notEqual(c.camadas[0].id, c.camadas[1].id); assert.equal(c.camadas[1].pai, null); assert.deepEqual([c.duracao, c.fps, c.formato], [6, 30, 'h']);
});
test('texto quebra em linhas, encolhe palavra longa e mantém acentos', () => {
  const c = M.comporLetras('Ação que *encaixa* na tela', { largura: 5 }); assert.ok(c.linhas > 1); assert.ok(c.itens.filter(i => i.dest).length === 7); assert.ok(c.W <= 5.001); assert.ok(M.comporLetras('Superextraordinariamente', { largura: 3 }).escala < 1);
  const g = require('../../estudio/src/dados/glifos.json'); for (const f of Object.keys(M.FONTES)) for (const ch of 'ÁÂÃÀÉÊÍÓÔÕÚÇáâãàéêíóôõúç') assert.ok(g[f].g[ch] && g[f].g[ch][1].length, `${f} sem ${ch}`);
  for (const f of Object.keys(M.FONTES)) for (const [a, b] of ['ÂA', 'ÊE', 'ÔO', 'ÃA', 'ÕO', 'êe']) assert.ok(JSON.stringify(g[f].g[a][1]).length > JSON.stringify(g[f].g[b][1]).length, `${f}: ${a} perdeu o acento`);
});
test('letras: no fim da entrada todas estão no lugar; no começo, nenhuma aparece', () => {
  for (const e of ['subir', 'mascara', 'cair', 'surgir', 'elastico', 'girarX', 'espalhar', 'digitar', 'decifrar', 'carimbo', 'onda', 'abrir']) for (let i = 0; i < 6; i++) { const f = M.estadoLetra(e, 1, 0, i, 6, 'esq', 1.4), z = M.estadoLetra(e, 0, 0, i, 6, 'esq', 1.4); assert.deepEqual([f.x, f.y, f.z, f.e, f.o].map(v => +v.toFixed(6) + 0), [0, 0, 0, 1, 1], e); assert.ok(z.o === 0 || z.m || z.e === 0, `${e} aparece antes da hora`); }
});

const PEDIDAS = ['3D Typography', 'Logo Reveal', 'Liquid Glass', 'Chrome & Metal', 'Abstract 3D', 'Product Advertising', 'Cinematic Titles', 'Kinetic Typography', 'Sci-Fi HUD', 'Cyberpunk', 'Space Animation', 'Particle Effects', 'Isometric Worlds', 'Social Media Motion', 'Corporate Motion', 'Luxury Branding'];
test('biblioteca: mais de 40 templates nas 16 categorias pedidas', () => {
  assert.ok(M.MODELOS.length >= 40, `${M.MODELOS.length}`); assert.deepEqual([...M.CATEGORIAS], PEDIDAS); for (const c of PEDIDAS) assert.ok(M.MODELOS.filter(m => m.cat === c).length >= 3, `${c} tem poucos`);
  assert.equal(new Set(M.MODELOS.map(m => m.id)).size, M.MODELOS.length); assert.equal(new Set(M.MODELOS.map(m => m.nome)).size, M.MODELOS.length);
});
test('20 cenas cinematográficas com os nomes pedidos', () => {
  assert.deepEqual(M.CENAS.map(c => c.nome).sort(), ['Black Chrome Studio', 'Neon Cyber City', 'Infinite Space', 'Liquid Glass World', 'Golden Luxury Room', 'Holographic Chamber', 'Abstract Particle Universe', 'Futuristic Tunnel', 'Minimal Product Studio', 'Metallic Sculpture Room', 'Digital Grid World', 'Floating Geometry', 'Sci-Fi Laboratory', 'Deep Ocean', 'Volumetric Light Chamber', 'Infinite Mirror Room', 'Red Industrial World', 'Cosmic Portal', 'Isometric Miniature City', 'Liquid Metal Universe'].sort());
});
for (const m of [...M.MODELOS, ...M.CENAS]) test(`${m.nome}: composição real, animada e sem propriedade desconhecida`, () => {
  const c = M.criarDeModelo(m); assert.ok(m.desc.length > 15 && m.dur >= 3 && m.capa > 0 && m.capa < m.dur); assert.ok(c.camadas.length >= 3); assert.equal(c.camadas.filter(k => k.tipo === 'ambiente').length, 1); assert.ok(c.camadas.some(k => k.tipo === 'camera'));
  if (m.cena) assert.ok(c.camadas.some(k => k.tipo === 'luz') || ['Futuristic Tunnel', 'Digital Grid World', 'Abstract Particle Universe', 'Infinite Mirror Room'].includes(m.nome), 'cena sem luz');
  assert.ok(c.camadas.filter(k => Object.keys(k.trilhas).length || k.mods.length).length >= 2, 'pouca animação'); const ids = new Set(c.camadas.map(k => k.id));
  for (const k of c.camadas) {
    const d = M.TIPOS[k.tipo]; assert.ok(d, `tipo ${k.tipo}`); assert.ok(k.fim > k.ini && k.fim <= c.duracao + 1e-6, `${k.nome}: trecho`); assert.ok(!k.pai || ids.has(k.pai)); if (k.pai === null) assert.ok(true);
    for (const [p, v] of Object.entries(k.props)) { if (v === undefined) continue; const f = d.porId.get(p); assert.ok(f, `${k.nome} (${k.tipo}): propriedade "${p}" não existe`); if (f.tipo === 'num') assert.ok(Number.isFinite(v), `${k.nome}.${p} = ${v}`); if (f.tipo === 'opcao') assert.ok(f.op.some(o => o[0] === v), `${k.nome}.${p}: opção "${v}" não existe`); if (f.tipo === 'cor') assert.match(v, /^(#[0-9a-f]{6}|@[abctfg]([+-]\d+)?)$/i, `${k.nome}.${p}`); if (f.tipo === 'material') assert.ok(M.MATERIAIS[v], `material ${v}`); }
    for (const [p, ks] of Object.entries(k.trilhas)) { const f = d.porId.get(p); assert.ok(f, `${k.nome} (${k.tipo}): trilha "${p}" não existe`); assert.ok(!f.fixo, `${k.nome}: "${p}" não é animável`); for (const q of ks) { assert.ok(M.existeCurva(q.e), `${k.nome}.${p}: curva ${q.e}`); assert.ok(q.t >= 0 && q.v !== undefined); } }
    for (const q of k.mods) assert.ok(M.MODIFICADORES[q.tipo], `modificador ${q.tipo}`);
  }
  assert.deepEqual(JSON.parse(JSON.stringify(c)).camadas.length, c.camadas.length); assert.doesNotThrow(() => M.validar(JSON.parse(JSON.stringify(c)), M.TIPOS));
});
test('os 14 presets pedidos existem e alteram a camada', () => {
  const nomes = M.PRESETS.map(p => p.rot); for (const n of ['Smooth Entrance', 'Cinematic Reveal', 'Elastic Pop', 'Glitch', 'Morph', 'Explode', 'Assemble', 'Floating', 'Orbit', 'Camera Flythrough', 'Bounce', 'Fade', 'Spin', 'Liquid Transition']) assert.ok(nomes.includes(n), n);
  for (const p of M.PRESETS) for (const tipo of ['forma', 'texto3d', 'texto2d', 'camera', 'logo3d', 'forma2d', 'luz']) {
    const c = M.montar({ duracao: 6 }, ({ poe }) => poe(tipo, 'X', tipo === 'forma' ? { y: 1.5, e: 2 } : {})), k = c.camadas[0]; if (!p.serve(k)) { assert.equal(M.aplicarPreset(c, k, p.id), null); continue; }
    const antes = JSON.stringify(c.camadas); assert.ok(M.aplicarPreset(c, k, p.id)); assert.notEqual(JSON.stringify(c.camadas), antes, `${p.rot} em ${tipo}`);
    for (const x of c.camadas) for (const q of Object.keys(x.trilhas)) assert.ok(M.TIPOS[x.tipo].porId.has(q), `${p.rot}: ${q}`);
    if (p.quando === 'entrada' && tipo === 'forma') { const a = new M.Animador(c, M.completar).avaliar(5.9)[0].v; perto(a.y, 1.5, 0.01); perto(a.e, 2, 0.01); perto(a.op, 1, 0.01); }
  }
});
