/* Motor do Motion Studio X: curvas, trilhas, composição, presets e biblioteca. Uso: node --test tests/estudio/motor.test.cjs */
const test = require('node:test'), assert = require('node:assert'), path = require('node:path'), os = require('node:os'), fs = require('node:fs');
require('../../estudio/js/nucleo.js');
const src = path.resolve(__dirname, '../../estudio/src'), { buildSync } = require('../../estudio/node_modules/esbuild');
const saida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'msx-')), 'motor.cjs');
buildSync({ stdin: { resolveDir: src, contents: `import './motor/elementos.js'; import './motor/mundos.js'; import './motor/objetos.js'; import './motor/camada2d.js'; import './motor/palco.js';
  export * from './base/curvas.js'; export * from './motor/animador.js'; export * from './motor/composicao.js'; export * from './motor/esquema.js'; export * from './biblioteca/modelos.js'; export * from './biblioteca/vitrine.js'; export * from './biblioteca/presets.js'; export * from './biblioteca/paletas.js'; export { comporLetras, estadoLetra, FONTES } from './motor/letras.js'; export { disporTexto } from './motor/camada2d.js'; export { GEOS, geometriaDe, triangulos } from './motor/geometria.js'; export { posicoesClone } from './motor/elementos.js'; export { ELEMENTOS, inserir, cameraEm } from './biblioteca/elementos.js'; export { LUZES, CAMERAS, aplicarLuzes, aplicarCamera, trocarCenario, ambienteDe, ambientesDe, distanciar, paletaDaCor } from './biblioteca/direcao.js'; export { deslocarTrilha } from './ui/projeto.js'; export { aplicarTrecho } from './ui/timeline.js'; export { medidas } from './motor/exportacao.js';` }, bundle: true, platform: 'node', format: 'cjs', outfile: saida, logLevel: 'error' });
const M = require(saida), perto = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) <= e, `${a} deveria ser ${b}`);

test('curvas começam em 0, terminam em 1 e seguem os nomes do GSAP', () => {
  for (const [c] of M.CURVAS) { assert.equal(M.curva(c)(0), 0, c); assert.equal(M.curva(c)(1), 1, c); }
  perto(M.curva('power1.out')(0.5), 0.75); perto(M.curva('power2.in')(0.5), 0.125); perto(M.curva('steps(4)')(0.6), 0.5); perto(M.curva('bezier(0.5,0,0.5,1)')(0.5), 0.5, 0.01);
  assert.ok(M.curva('back.out(1.7)')(0.6) > 1, 'back passa do alvo'); assert.ok(M.curva('elastic.out(1,0.35)')(0.15) > 1, 'elastic passa do alvo');
});
test('nenhuma camada mostra o nome interno da forma, sem acento', () => {
  const internos = new Map(Object.entries(M.GEOS).filter(([k, g]) => !g.rot.toLowerCase().startsWith(k.toLowerCase())).map(([k, g]) => [k.toLowerCase(), g.rot]));
  for (const m of [...M.MODELOS, ...M.CENAS]) for (const c of M.criarDeModelo(m).camadas) assert.ok(!internos.has(String(c.nome).toLowerCase()), `${m.id}: "${c.nome}" deveria ser "${internos.get(String(c.nome).toLowerCase())}"`);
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
test('biblioteca: mais de 40 templates nas 16 categorias pedidas, mais os comerciais completos', () => {
  assert.ok(M.MODELOS.length >= 40, `${M.MODELOS.length}`); assert.deepEqual([...M.CATEGORIAS], ['Full Commercials', ...PEDIDAS]); for (const c of M.CATEGORIAS) assert.ok(M.MODELOS.filter(m => m.cat === c).length >= 3, `${c} tem poucos`);
  assert.equal(new Set(M.MODELOS.map(m => m.id)).size, M.MODELOS.length); assert.equal(new Set(M.MODELOS.map(m => m.nome)).size, M.MODELOS.length);
});
test('20 cenas cinematográficas com os nomes pedidos', () => {
  assert.deepEqual(M.CENAS.map(c => c.nome).sort(), ['Black Chrome Studio', 'Neon Cyber City', 'Infinite Space', 'Liquid Glass World', 'Golden Luxury Room', 'Holographic Chamber', 'Abstract Particle Universe', 'Futuristic Tunnel', 'Minimal Product Studio', 'Metallic Sculpture Room', 'Digital Grid World', 'Floating Geometry', 'Sci-Fi Laboratory', 'Deep Ocean', 'Volumetric Light Chamber', 'Infinite Mirror Room', 'Red Industrial World', 'Cosmic Portal', 'Isometric Miniature City', 'Liquid Metal Universe'].sort());
});
for (const m of [...M.MODELOS, ...M.CENAS]) test(`${m.nome}: composição real, animada e sem propriedade desconhecida`, () => {
  const c = M.criarDeModelo(m); assert.ok(m.desc.length > 15 && m.dur >= 3 && m.capa > 0 && m.capa < m.dur); assert.ok(c.camadas.length >= 3); const ambs = c.camadas.filter(k => k.tipo === 'ambiente'), cams = c.camadas.filter(k => k.tipo === 'camera'); assert.ok(cams.length); if (m.cat !== 'Full Commercials') assert.equal(ambs.length, 1);
  else { assert.ok(ambs.length >= 3, `${ambs.length} cenas`); assert.equal(cams.length, ambs.length); for (const l of [ambs, cams]) { l.sort((a, b) => a.ini - b.ini); perto(l[0].ini, 0); perto(l.at(-1).fim, c.duracao); for (let i = 1; i < l.length; i++) perto(l[i].ini, l[i - 1].fim); } } // uma cena termina exatamente onde a outra começa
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

test('texto trocado por um bem maior continua dentro do quadro, nos quatro formatos', () => {
  const LETRA = { h: 1, q: 1.08, r: 1.16, v: 1.28 }, ruins = []; for (const m of M.MODELOS) for (const f of 'hvqr') {
    const c = M.criarDeModelo(m), F = M.FORMATOS[f], aj = LETRA[f] / LETRA[m.formato]; for (const k of c.camadas) {
      if (k.tipo !== 'texto2d' || /\{n/.test(k.props.texto) || k.trilhas.px) continue; const v = { ...M.completar(k) }; for (const p in k.porFormato) if (k.porFormato[p][f] !== undefined) v[p] = k.porFormato[p][f]; const L = k.layout[f] || {}, caixa = t => { const l = M.disporTexto(v, k, L, F.W, aj, t), T = v.tam * l.escala * (L.e ?? 1) * aj, w = l.W * T / F.W * 100, cx = v.px + (L.x || 0); return v.alinha === 'esquerda' ? [cx, cx + w] : v.alinha === 'direita' ? [cx - w, cx] : [cx - w / 2, cx + w / 2]; };
      const [a0, z0] = caixa(k.texto0), [a, z] = caixa(k.texto0 + ' e mais algumas palavras no fim'); if (a0 >= -50 && z0 <= 50 && (a < -50.5 || z > 50.5)) ruins.push(`${m.nome} ${f} "${k.nome}" ${a.toFixed(0)}..${z.toFixed(0)}`);
    } } assert.deepEqual(ruins, []);
});
test('título 3D maior encolhe em vez de invadir o que está embaixo', () => { const op = { fonte: 'unbounded', largura: 5 }, a = M.comporLetras('CHROME', op), b = M.comporLetras('CHROME DE VERÃO NA CIDADE', { ...op, cabe: 1.5 }); assert.ok(b.linhas * b.escala <= 1.501); assert.ok(b.W * b.escala <= 5.001); assert.equal(M.comporLetras('CHROME', { ...op, cabe: 1.5 }).escala, a.escala); });
for (const e of M.ELEMENTOS) if (['Formas 3D', 'Estruturas', 'Letras 3D', 'Planetas', 'Produtos', 'Luzes', 'Transições', 'Partículas'].includes(e.g) && /esfera|cubo|0$|terra|perfume|foco|liquido|galaxia/.test(e.id)) test(`elemento ${e.rot}: entra na mira da câmera`, () => {
  const c = M.montar({ duracao: 6 }, k => { k.amb({}); k.cam({ x: 5, y: 3, z: 20, ax: 5, ay: 3 }); }), n = M.inserir(c, e, 2); assert.ok(c.camadas.includes(n)); if (['forma', 'texto3d', 'planeta', 'produto'].includes(e.tipo)) assert.deepEqual([n.props.x, n.props.y], [5, 3]); if (e.dur) assert.ok(n.ini === 2 && n.fim === 2 + e.dur); const o = M.inserir(c, e, 2); assert.notEqual(o.nome, n.nome); assert.doesNotThrow(() => M.validar(JSON.parse(JSON.stringify(c)), M.TIPOS));
});
test('esquemas de luz e movimentos de câmera servem a qualquer template', () => {
  for (const m of [M.MODELOS.find(x => x.id === 'chrome-headline'), M.MODELOS.find(x => x.id === 'mini-city'), M.CENAS[0]]) { for (const id in M.LUZES) { const c = M.criarDeModelo(m); M.aplicarLuzes(c, id); assert.equal(c.camadas.filter(k => k.tipo === 'luz').length, M.LUZES[id][4].length); assert.ok(c.camadas.every(k => Object.values(k.props).every(v => typeof v !== 'number' || Number.isFinite(v)))); }
    for (const id in M.CAMERAS) { const c = M.criarDeModelo(m), antes = M.cameraEm(c, c.duracao * 0.62), k = M.aplicarCamera(c, id), v = M.completar(k); assert.ok([v.x, v.y, v.z, v.fov].every(Number.isFinite), id); assert.deepEqual(antes.alvo.map(q => +q.toFixed(3)), [v.ax, v.ay, v.az].map(q => +q.toFixed(3)), `${id} perdeu a mira`); for (const ks of Object.values(k.trilhas)) assert.ok(ks.every(q => Number.isFinite(q.v) && q.t <= c.duracao + 1e-6), id); } }
});
test('trocar cenário mantém textos e logo em qualquer combinação', () => { for (const m of M.MODELOS.filter((_, i) => i % 5 === 0)) for (const s of M.CENAS) { const c = M.criarDeModelo(m), nomes = c.camadas.filter(k => ['texto2d', 'texto3d', 'logo3d', 'produto'].includes(k.tipo)).map(k => k.id); M.trocarCenario(c, s.id.slice(5)); assert.ok(nomes.every(i => c.camadas.some(k => k.id === i))); assert.equal(c.camadas.filter(k => k.tipo === 'ambiente').length, 1); assert.ok(c.camadas.every(k => k.fim <= c.duracao + 1e-6 && (!k.pai || c.camadas.some(p => p.id === k.pai)))); } });
test('editar propriedade animada desloca a animação inteira', () => { const pos = [{ t: 0, v: -3 }, { t: 1, v: 0 }]; M.deslocarTrilha(pos, { min: -200, max: 200 }, 0, 2); assert.deepEqual(pos.map(k => k.v), [-1, 2]); const esc = [{ t: 0, v: 0 }, { t: 1, v: 1 }]; M.deslocarTrilha(esc, { min: 0, max: 100 }, 1, 1.5); assert.deepEqual(esc.map(k => k.v), [0, 1.5]); const cor = [{ t: 0, v: '@a' }, { t: 1, v: '#ffffff' }, { t: 2, v: '@a' }]; M.deslocarTrilha(cor, {}, '@a', '#ff0000'); assert.deepEqual(cor.map(k => k.v), ['#ff0000', '#ffffff', '#ff0000']); });
test('puxar a borda de uma camada leva a entrada ou a saída junto', () => { const b = { ini: 0, fim: 6, trilhas: { op: [{ t: 0, v: 0 }, { t: 1, v: 1 }, { t: 5.5, v: 1 }, { t: 6, v: 0 }] } }, c = { ...b }; M.aplicarTrecho(c, b, 2, 6); assert.deepEqual(c.trilhas.op.map(k => k.t), [0, 1, 3.5, 4]); M.aplicarTrecho(c, b, 2, 6, true); assert.deepEqual(c.trilhas.op.map(k => k.t), [-2, -1, 3.5, 4]); });
test('medidas de exportação: largura múltipla de 8 e altura par', () => { for (const f of 'hvqr') for (const r of [720, 1080, 2160]) { const { W, H } = M.medidas(f, r); assert.ok(W % 8 === 0 && H % 2 === 0, `${W}x${H}`); assert.equal(Math.min(W, H), r); } assert.deepEqual(M.medidas('v', 2160), { W: 2160, H: 3840 }); });
test('paleta criada a partir de qualquer cor tem contraste entre texto e fundo', () => { const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }; for (const cor of ['#ff0000', '#00ff00', '#3355ff', '#808080', '#ffffff', '#000000', '#f2b84b']) for (const claro of [false, true]) { const p = M.paletaDaCor(cor, claro); for (const k of 'abctfg') assert.match(p[k], /^#[0-9a-f]{6}$/, `${cor} ${k}`); const [a, b] = [lum(p.t), lum(p.f)].sort((x, y) => y - x); assert.ok((a + 0.05) / (b + 0.05) > 7, `${cor} ${claro}`); } });

test('projeto recebido de fora: valor errado volta ao padrão e nada busca a internet', () => {
  const c = M.validar({ nome: 'x', paleta: { a: 'javascript:1', b: '#112233' }, marca: { nome: 'M', logo: 'https://espiao.example/p.png' }, musica: { ref: 'https://x.example/a.mp3' }, camadas: [
    { tipo: 'imagem', id: 'i', props: { arquivo: '//espiao.example/a.png', w: 'grande', op: 0.5 } }, { tipo: 'forma', id: 'f', props: { geo: 'esfera', mat: 'cromo', x: null, y: 2, cor: 'red', clones: 'infinito', inventada: 1 }, trilhas: { y: [{ t: 0, v: 'a' }, { t: 1, v: 3 }], geo: [{ t: 0, v: 'cubo' }], nada: [{ t: 0, v: 1 }] }, mods: [{ tipo: 'girar', vy: NaN }, { tipo: 'flutuar', amp: 1 }] }, { tipo: 'cena2d', id: 'c', props: { cena: { tipo: 'tela', dados: { imagem: 'https://espiao.example/x.png' } } } }] }, M.TIPOS);
  assert.ok(!JSON.stringify(c).includes('example')); const [i, f, d] = c.camadas; assert.deepEqual(i.props, { op: 0.5 }); assert.deepEqual(f.props, { geo: 'esfera', mat: 'cromo', y: 2 }); assert.deepEqual(f.trilhas, { y: [{ t: 1, v: 3, e: 'power2.out' }] }); assert.deepEqual(f.mods.map(m => m.tipo), ['flutuar']); assert.deepEqual(d.props, {}); assert.equal(c.paleta.a, M.PALETA.a); assert.equal(c.paleta.b, '#112233'); assert.equal(c.musica, null);
  for (const m of [...M.MODELOS, ...M.CENAS]) { const a = M.criarDeModelo(m), b = M.validar(JSON.parse(JSON.stringify(a)), M.TIPOS); assert.deepEqual(b.camadas.map(k => [k.props, k.trilhas, k.mods, k.layout, k.texto0, k.porFormato]), JSON.parse(JSON.stringify(a.camadas.map(k => [k.props, k.trilhas, k.mods, k.layout, k.texto0, k.porFormato]))).map((l, j) => l.map((x, n) => (x === null ? [a.camadas[j].props, 0, 0, 0, a.camadas[j].texto0, a.camadas[j].porFormato][n] : x))), `${m.nome} perdeu algo ao reabrir`); }
});

/* ---- vídeos de várias cenas ---- */
const site = () => M.criarDeModelo(M.MODELOS.find(m => m.id === 'ad-site')), resto = (c, i, f) => c.camadas.filter(k => !(k.ini > i - 0.06 && k.fim < f + 0.06)).map(k => k.id);
test('vídeo de várias cenas: a luz e o cenário mudam só na cena em que o cursor está', () => {
  for (const id of ['cyberCity', 'produto', 'oceano']) { const c = site(), a = M.ambienteDe(c, 7), [i, f] = [a.ini, a.fim], fora = JSON.stringify(c.camadas.filter(k => k.fim <= i + 0.06 || k.ini >= f - 0.06)), textos = c.camadas.filter(k => k.tipo === 'texto2d').map(k => k.id), quantos = M.ambientesDe(c).length, ordem = resto(c, i, f);
    M.trocarCenario(c, id, 7); assert.equal(M.ambientesDe(c).length, quantos, id); const n = M.ambienteDe(c, 7); assert.notEqual(n.id, a.id); perto(n.ini, i); perto(n.fim, f); assert.equal(JSON.stringify(c.camadas.filter(k => k.fim <= i + 0.06 || k.ini >= f - 0.06)), fora, 'outras cenas mudaram'); assert.ok(textos.every(t => c.camadas.some(k => k.id === t))); assert.deepEqual(resto(c, i, f), ordem);
    const cam = c.camadas.filter(k => k.tipo === 'camera' && k.ini < 7 && k.fim > 7); assert.equal(cam.length, 1); assert.ok(c.camadas.every(k => k.fim > k.ini && Object.values(k.props).every(v => typeof v !== 'number' || Number.isFinite(v)))); assert.equal(new Set(c.camadas.map(k => k.id)).size, c.camadas.length); }
  const c = site(), a = M.ambienteDe(c, 7), antes = c.camadas.filter(k => k.tipo === 'luz' && (k.fim <= a.ini || k.ini >= a.fim)).map(k => k.id); M.aplicarLuzes(c, 'neon', 7); assert.deepEqual(c.camadas.filter(k => k.tipo === 'luz' && (k.fim <= a.ini || k.ini >= a.fim)).map(k => k.id), antes); assert.equal(c.camadas.filter(k => k.tipo === 'luz' && k.ini < 7 && k.fim > 7).length, M.LUZES.neon[4].length);
});
test('sem dizer o instante, trocar cenário refaz o vídeo inteiro com um mundo só', () => { const c = site(); M.trocarCenario(c, 'espaco'); assert.equal(M.ambientesDe(c).length, 1); perto(M.ambientesDe(c)[0].fim, c.duracao); });
test('comerciais: esticar ou acelerar mantém as cenas coladas', () => {
  for (const m of M.MODELOS.filter(x => x.cat === 'Full Commercials')) for (const mexe of [c => M.mudarDuracao(c, m.dur * 1.6), c => M.mudarDuracao(c, m.dur * 0.6), c => M.mudarVelocidade(c, 1.5)]) { const c = M.criarDeModelo(m); mexe(c); const l = M.ambientesDe(c).sort((a, b) => a.ini - b.ini); perto(l[0].ini, 0); perto(l.at(-1).fim, c.duracao, 0.01); for (let i = 1; i < l.length; i++) perto(l[i].ini, l[i - 1].fim, 0.002); }
});

/* ---- vitrine da biblioteca ---- */
test('curadoria só cita templates que existem, e todo objetivo tem opções', () => {
  const ids = new Set([...M.MODELOS, ...M.CENAS].map(m => m.id)), fonte = fs.readFileSync(path.join(src, 'biblioteca/vitrine.js'), 'utf8'), uso = /const USO = \{([\s\S]*?)\n\};/.exec(fonte)[1]; for (const [, l] of uso.matchAll(/'([^']+)'/g)) for (const i of l.split(' ')) assert.ok(ids.has(i), `objetivo cita "${i}"`);
  for (const i of [...M.DESTAQUES, ...M.NOVOS]) assert.ok(ids.has(i), i); for (const i of /const PRIMEIROS = \[([^\]]+)\]/.exec(fonte)[1].match(/[a-z][\w-]+/g)) assert.ok(ids.has(i), `ordem cita "${i}"`);
  for (const [, a, b] of /const PALAVRAS = \{([\s\S]*?)\n\};/.exec(fonte)[1].matchAll(/(?:'([\w-]+)'|(\w+)): '/g)) assert.ok(ids.has(a || b), `palavras de "${a || b}"`);
  for (const o of M.OBJETIVOS) { assert.ok(M.doObjetivo(o.id).length >= 5, o.rot); assert.equal(M.capaDe(o), o.capa); } for (const c of M.COLECOES) assert.ok(c.itens().length >= 4, c.nome); assert.equal(M.destaques().length, M.DESTAQUES.length);
});
test('todo template e toda cena tem capa e clipe gerados, com os dados que os filtros usam', () => {
  const raiz = path.resolve(src, '..'); for (const m of [...M.MODELOS, ...M.CENAS]) { const p = M.PREVIAS[m.id]; assert.ok(p, `${m.id} sem prévia`); for (const f of [`miniaturas/${m.id}.webp`, `previas/${m.id}.mp4`]) assert.ok(fs.statSync(path.join(raiz, f)).size > 3000, f); assert.ok(p.c && p.p && /^#[0-9a-f]{6}$/.test(p.m) && p.t > 0 && p.t < m.dur && Array.isArray(p.h), m.id); assert.ok(['claro', 'escuro', 'vivo'].includes(M.tomDe(m)), m.id); }
  for (const i of M.DESTAQUES) for (const k of ['g', 'r']) { assert.ok(M.PREVIAS[i][k], `${i} sem versão ${k}`); assert.ok(fs.existsSync(path.join(raiz, `previas/${k}-${i}.mp4`))); }
  const sobra = fs.readdirSync(path.join(raiz, 'previas')).map(f => f.replace('.mp4', '')).filter(f => !M.PREVIAS[f] && !M.DESTAQUES.some(i => f === `g-${i}` || f === `r-${i}`)); assert.deepEqual(sobra, []);
});
test('busca entende o jeito de falar, com e sem acento', () => {
  const acha = q => M.todos.filter(m => M.casaBusca(m, q)).map(m => m.id); for (const [q, id] of [['site', 'ad-site'], ['agenda', 'ad-agenda'], ['promoção', 'ad-oferta'], ['promocao', 'flash-sale'], ['ouro', 'gold-monogram'], ['líquido', 'liquid-glass-title'], ['reels', 'reels-hook'], ['depoimento', 'testimonial'], ['NEON', 'neon-sign'], ['cinema', 'epic-trailer'], ['barbearia', 'ad-servico'], ['whatsapp', 'chat-story'], ['antes e depois', 'antes-depois'], ['black friday', 'ad-oferta'], ['página de vendas', 'ad-vendas'], ['atualização', 'update-app'], ['aniversário', 'gold-celebration']]) { const r = acha(q); assert.ok(r.length, `"${q}" não acha nada`); if (id) assert.ok(r.includes(id), `"${q}" não acha ${id}`); } assert.deepEqual(acha('zzzz'), []);
  const perto1 = M.buscar(M.todos, 'barbeiro'); assert.ok(perto1.aprox && perto1.itens.some(m => m.id === 'ad-servico')); assert.ok(M.buscar(M.todos, 'logo vertical').itens.length); assert.equal(M.buscar(M.todos, 'logo').aprox, false); assert.deepEqual(M.buscar(M.todos, 'zzzz').itens, []);
});
test('filtros combinam e nunca escondem o que serve', () => {
  const nada = { fmt: '', tom: '', cor: '', dur: '', com: new Set() }, f = o => M.filtrar(M.MODELOS, { ...nada, ...o }); assert.equal(f({}).length, M.MODELOS.length); for (const [k, ops] of [['fmt', ['h', 'v', 'q', 'r']], ['tom', ['claro', 'escuro', 'vivo']], ['cor', Object.keys(M.CORES)], ['dur', Object.keys(M.DURACOES)]]) { for (const v of ops) assert.ok(f({ [k]: v }).length >= 2, `${k}=${v}: ${f({ [k]: v }).length}`); if (k !== 'cor') assert.equal(ops.reduce((s, v) => s + f({ [k]: v }).length, 0), M.MODELOS.length, k); }
  for (const k of Object.keys(M.COM)) assert.ok(f({ com: new Set([k]) }).length >= 3, k); assert.ok(f({ fmt: 'v', com: new Set(['logo']) }).every(m => m.formato === 'v' && M.infoDe(m).logo));
});
test('textos para experimentar na prévia apontam para a camada certa', () => {
  for (const m of M.MODELOS) for (const t of M.textosDe(m)) { const c = M.criarDeModelo(m), k = c.camadas[t.i]; assert.ok(['texto2d', 'texto3d', 'particulas', 'produto'].includes(k.tipo), m.id); assert.equal(M.completar(k)[t.campo], t.valor, m.id); assert.match(t.valor, /\p{L}{2}|R\$/u); assert.ok(!t.valor.includes('{n'), m.id); } for (const m of M.MODELOS) { const p = M.parecidos(m, 6); assert.equal(p.length, 6); assert.ok(!p.includes(m)); }
});
test('nenhuma camada de cópias passa do que um celular desenha', () => {
  const leve = (v, n) => M.triangulos(M.geometriaDe(v.geo, v, {}, n)) * n, pesados = []; for (const m of [...M.MODELOS, ...M.CENAS]) for (const k of M.criarDeModelo(m).camadas) { if (k.tipo !== 'forma') continue; const v = M.completar(k); if (v.clones === 'nao') continue; const t = leve(v, M.posicoesClone(v).length); if (t > 7e5) pesados.push(`${m.id} "${k.nome}": ${Math.round(t / 1000)} mil`); } assert.deepEqual(pesados, []);
  for (const geo of Object.keys(M.GEOS)) { const v = M.completar({ tipo: 'forma', props: { geo } }), um = M.triangulos(M.geometriaDe(geo, v, {})), mil = M.triangulos(M.geometriaDe(geo, v, {}, 1000)); assert.ok(mil <= um, geo); assert.equal(M.triangulos(M.geometriaDe(geo, v, {})), um, `${geo}: o detalhe não voltou ao normal`); }
});
test('o estilo da biblioteca não alcança o editor', () => {
  const ler = f => fs.readFileSync(path.resolve(src, '../css', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), classes = s => new Set([...s.replace(/url\([^)]*\)|"[^"]*"/g, '').matchAll(/\.([a-zA-Z][\w-]*)/g)].map(m => m[1])), editor = classes(ler('msx.css')), vazam = [];
  for (const [, seletores] of ler('biblioteca.css').matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const s of seletores.split(',').map(x => x.trim())) { const c = [...classes(s)]; if (c.length && !s.startsWith('@') && !/^\.mods?\b/.test(s) && c.every(x => editor.has(x)) && !s.startsWith('[data-fav]')) vazam.push(s); } assert.deepEqual(vazam, []); // cartões (.mod) são os mesmos nos dois
});
