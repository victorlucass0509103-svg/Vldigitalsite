/* Controles montados a partir do esquema: o mesmo campo aparece no inspetor, na personalização e nos painéis. */
import { TIPOS, MATERIAIS, completar, trocarMaterial } from '../motor/esquema.js';
import { GEOS } from '../motor/geometria.js';
import { resolverCor } from '../motor/animador.js';
import { NOMES_COR } from '../motor/composicao.js';
import SPRITES from '../dados/sprites.json';
import { el, icone, bi, campoNum, campoCor, campoOpcao, campoSim, campoTexto, escolherArquivo, avisar, menu } from './dom.js';

/** Miniatura de um material, elemento, ambiente ou fundo. As folhas são geradas pelo próprio motor (ferramentas/miniaturas.cjs). */
export function sprite(g, id, rot = '') {
  const s = SPRITES[g], i = s ? s.ids.indexOf(id) : -1, e = el('span', { class: 'spr' + (i < 0 ? ' vazio' : ''), 'aria-hidden': 'true' }); if (i < 0) { e.append(rot.slice(0, 2)); return e; }
  const x = i % s.cols, y = Math.floor(i / s.cols), l = Math.ceil(s.ids.length / s.cols); e.style.cssText = `background-image:url(miniaturas/${g}.webp?${s.v});background-size:${s.cols * 100}% ${l * 100}%;background-position:${s.cols > 1 ? x / (s.cols - 1) * 100 : 0}% ${l > 1 ? y / (l - 1) * 100 : 0}%`; return e;
}
/* Trecho útil da barra de cada propriedade. Os limites de verdade são os do esquema. */
const G = [-180, 180], FAIXAS = { x: [-10, 10], y: [-6, 8], z: [-16, 12], rx: G, ry: G, rz: G, rot: G, envRot: G, orbita: G, fAng: G, angG: G, torcao: [-360, 360], rolo: [-45, 45], e: [0, 5], ex: [0, 3], ey: [0, 3], ez: [0, 3], esc: [0, 3], px: [-60, 60], py: [-60, 60], emis: [0, 6], env: [0, 3], int: [0, 12], ax: [-8, 8], ay: [-4, 8], az: [-12, 8], distFoco: [0, 30], fov: [10, 90], tamO: [2, 24], abertura: [0, 2], exposicao: [0, 3], bloom: [0, 1.5], envInt: [0, 3], texEsc: [0.1, 8], brilho: [0, 8], w: [20, 1920], h: [20, 1920], nevoa: [0, 0.12], raioC: [4, 80], num: [0, 1000], esp: [0, 4], disp: [0, 8], onda: [0, 1.5], ondaFreq: [0.1, 8], ondaVel: [-4, 4], expRaio: [0, 6], cacos: [4, 200], repX: [-600, 600], repY: [-600, 600], ecoY: [-400, 400], ecoX: [-400, 400], raioT: [1, 8], vel: [0, 4], fVel: [-3, 3] };
const POR_TIPO = { texto2d: { tam: [12, 420], larg: [10, 120], espaco: [-0.08, 0.6] }, texto3d: { tam: [0.2, 5], larg: [1, 18], espaco: [-0.1, 0.8] }, particulas: { ax: [1, 40], ay: [1, 24], az: [1, 40], tam: [0.005, 0.3], n: [20, 8000] }, tunel: { vel: [0, 20] }, terreno: { vel: [0, 12] }, forma2d: { traco: [0, 60], canto: [0, 200] } };
export const faixaDe = (tipo, f) => POR_TIPO[tipo]?.[f.id] || FAIXAS[f.id] || (f.max - f.min > 2000 ? null : [f.min, f.max]);

/* Campos que só fazem sentido com certas opções. */
const geo = (v, i) => !!(GEOS[v.geo] || GEOS.esfera).params[i], cl = v => v.clones !== 'nao';
const SE = {
  forma: { g1: v => geo(v, 0), g2: v => geo(v, 1), g3: v => geo(v, 2), morph: v => !!v.morfAlvo, cn: cl, cny: v => v.clones === 'grade', cnz: v => v.clones === 'grade', clEsp: v => ['linha', 'grade', 'espiral'].includes(v.clones), clRaio: v => cl(v) && !['linha', 'grade'].includes(v.clones), clVar: cl, clGiro: cl, clCor: cl, clCor2: v => cl(v) && v.clCor > 0, clOnda: cl, clOndaF: cl, clOndaV: cl, clOndaE: cl, clProg: cl, semente: cl },
  texto3d: { corLado: v => v.lado === 'cor' || v.lado === 'luz', num: v => /\{n\}/.test(v.texto), corDest: v => /\*[^*]+\*/.test(v.texto), emisDest: v => /\*[^*]+\*/.test(v.texto) },
  texto2d: { num: v => /\{n\}/.test(v.texto), corDest: v => /\*[^*]+\*/.test(v.texto), corCont: v => v.contorno > 0, corFita: v => v.fita, cantoF: v => v.fita, folga: v => v.fita, ecoY: v => v.eco > 0, ecoX: v => v.eco > 0, ecoOp: v => v.eco > 0, ecoCont: v => v.eco > 0 },
  logo3d: { sigla: v => !v.logo, fonte: v => !v.logo },
  particulas: { texto: v => v.modo === 'texto' && !v.usarLogo, fonteP: v => v.modo === 'texto' && !v.usarLogo, tamT: v => v.modo === 'texto', largT: v => v.modo === 'texto', usarLogo: v => v.modo === 'texto', prog: v => ['texto', 'explosao'].includes(v.modo), raio: v => ['galaxia', 'vortice', 'esfera', 'anel', 'explosao', 'faiscas', 'velocidade'].includes(v.modo), cauda: v => v.formaP === 'risco', vento: v => ['chuva', 'neve', 'poeira', 'faiscas', 'bolhas'].includes(v.modo), ax: v => ['poeira', 'chuva', 'neve', 'bolhas', 'ondas'].includes(v.modo), ay: v => ['poeira', 'chuva', 'neve', 'bolhas'].includes(v.modo), az: v => ['poeira', 'chuva', 'neve', 'bolhas', 'ondas', 'velocidade'].includes(v.modo) },
  luz: { ax: v => ['foco', 'direcional'].includes(v.tipoLuz), ay: v => ['foco', 'direcional'].includes(v.tipoLuz), az: v => ['foco', 'direcional'].includes(v.tipoLuz), ang: v => v.tipoLuz === 'foco', pen: v => v.tipoLuz === 'foco', feixe: v => v.tipoLuz === 'foco', feixeC: v => v.tipoLuz === 'foco' && v.feixe > 0, queda: v => ['foco', 'ponto'].includes(v.tipoLuz), sombra: v => v.tipoLuz !== 'ambiente', raioS: v => v.sombra && v.tipoLuz === 'direcional' },
  camera: { fov: v => v.tipoCam !== 'orto', tamO: v => v.tipoCam === 'orto', distFoco: v => v.abertura > 0, desfMax: v => v.abertura > 0 },
  dispositivo: { abreN: v => v.aparelho === 'notebook', imagemT: v => v.tela === 'imagem', rolar: v => v.tela === 'imagem', cena: v => v.tela === 'cena', titulo: v => !['imagem', 'cena'].includes(v.tela), subT: v => !['imagem', 'cena'].includes(v.tela) },
  sala: { corLz: v => v.abertura !== 'nao', luzA: v => v.abertura !== 'nao' }, transicao: { c2: v => v.nCor > 1, c3: v => v.nCor > 2 }, planeta: { corAn: v => v.aneis, inclAn: v => v.aneis, corAt: v => v.atm > 0 },
  chao: { gradeE: v => v.gradeI > 0, gradeC: v => v.gradeI > 0, borrar: v => v.reflexo > 0 }, produto: { corE: v => v.etiqueta }, forma2d: { h: v => v.forma !== 'linha', canto: v => v.forma === 'retangulo', cor2: v => v.grad > 0, angG: v => v.grad > 0, repX: v => v.rep > 1, repY: v => v.rep > 1, repR: v => v.rep > 1, repE: v => v.rep > 1, repO: v => v.rep > 1 }, imagem: { arquivo: v => !v.daMarca, revD: v => v.rev < 1, cor: v => v.umaCor || v.brilho2 > 0 },
  ambiente: { hdr: v => v.env === 'arquivo', f2: v => v.fundo !== 'cor', f3: v => !['cor', 'degrade', 'brilho', 'estudio'].includes(v.fundo), fEsc: v => v.fundo !== 'cor', fInt: v => v.fundo !== 'cor', fAng: v => ['degrade', 'linhas', 'raios', 'pontos', 'malha'].includes(v.fundo), fVel: v => !['cor', 'degrade', 'brilho', 'estudio'].includes(v.fundo), fX: v => !['cor', 'degrade'].includes(v.fundo), fY: v => !['cor', 'degrade'].includes(v.fundo), nevoaCor: v => v.nevoa > 0, bloomRaio: v => v.bloom > 0, bloomLim: v => v.bloom > 0, raiosX: v => v.raios > 0, raiosY: v => v.raios > 0 },
};
const COM_VIDRO = new Set(['ior', 'esp', 'disp']), COM_TEX = new Set(['texEsc', 'relevo', 'cor2']);
/** Uma propriedade animada aparece sempre, mesmo que o valor de agora a esconda. */
export function aparece(c, f, v = completar(c)) { if (c.trilhas[f.id]) return true; if (COM_VIDRO.has(f.id) && f.g === 'Material') return v.trans > 0; if (COM_TEX.has(f.id) && f.g === 'Material') return !!v.tex; if (f.id === 'corEmis') return v.emis > 0; if (f.id === 'cabe') return !!c.texto0; return SE[c.tipo]?.[f.id]?.(v) ?? true; }

/** Botão de losango: mostra se a propriedade é animada e cria ou remove o keyframe do instante atual. */
function botaoChave(ed, id, f) {
  const { P } = ed, C = () => P.camada(id), b = el('button', { type: 'button', class: 'kf', onclick: () => { const c = C(); if (P.t < c.ini - 1e-6 || P.t > c.fim + 1e-6) { avisar('O cursor está fora do trecho desta camada.'); return; } P.alternarChave(c, f.id); }, oncontextmenu: e => { e.preventDefault(); const c = C(), ks = c.trilhas[f.id]; menu(e.clientX, e.clientY, [['Keyframe anterior', () => ed.irChave(-1, c, f.id), { ic: 'inicio', inativo: !ks }], ['Próximo keyframe', () => ed.irChave(1, c, f.id), { ic: 'fim', inativo: !ks }], null, ['Remover a animação', () => { const v = P.bruto(c, f.id); P.mudar('Remover animação', () => { const k = C(); delete k.trilhas[f.id]; k.props[f.id] = v; }, { estrutura: true }); }, { ic: 'lixo', perigo: true, inativo: !ks }]]); } }, icone('chave', 13));
  return { b, ler() { const c = C(); if (!c) return; const tem = !!c.trilhas[f.id], aqui = tem && P.chaveEm(c, f.id) >= 0; b.className = 'kf' + (tem ? ' tem' : '') + (aqui ? ' aqui' : ''); b.title = aqui ? 'Remover este keyframe' : tem ? 'Propriedade animada. Criar keyframe aqui' : 'Animar: criar keyframe aqui'; b.setAttribute('aria-label', `${b.title}: ${f.rot}`); } };
}
/** Grade flutuante de escolha com miniaturas. grupos: [[nome, [[id, rótulo], ...]], ...] */
export function grade(folha, grupos, atual, escolher) { return el('div', { class: 'grade-esc' }, grupos.map(([g, l]) => [g && el('h4', {}, g), el('div', { class: 'gr-i' }, l.map(([id, rot]) => el('button', { type: 'button', class: 'it', 'aria-pressed': id === atual, title: rot, onclick: () => escolher(id) }, sprite(folha, id, rot), el('span', {}, rot))))])); }
export const porGrupo = obj => { const m = new Map(); for (const [k, d] of Object.entries(obj)) (m.get(d.g) || m.set(d.g, []).get(d.g)).push([k, d.rot]); return [...m]; };
export function flutuante(ancora, titulo, corpo) {
  document.querySelector('.flut')?.fechar(); const d = el('div', { class: 'flut', role: 'dialog', 'aria-label': titulo }, el('div', { class: 'flut-t' }, el('strong', {}, titulo), bi('x', 'Fechar', () => d.fechar())), el('div', { class: 'flut-c' }, corpo)), r = ancora.getBoundingClientRect();
  const fora = e => { if (!d.contains(e.target) && !ancora.contains(e.target)) d.fechar(); }, tecla = e => { if (e.key === 'Escape') { e.stopPropagation(); d.fechar(); ancora.focus(); } }; d.fechar = () => { d.remove(); removeEventListener('pointerdown', fora, true); removeEventListener('keydown', tecla, true); };
  document.body.append(d); const b = d.getBoundingClientRect(), dir = r.left > innerWidth / 2; d.style.left = Math.max(8, Math.min(innerWidth - b.width - 8, dir ? r.left - b.width - 10 : r.right + 10)) + 'px'; d.style.top = Math.max(8, Math.min(innerHeight - b.height - 8, r.top - 40)) + 'px'; addEventListener('pointerdown', fora, true); addEventListener('keydown', tecla, true); d.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'center' }); return d;
}
export function escolherMaterial(ancora, atual, fn) { const d = flutuante(ancora, 'Materiais', grade('materiais', porGrupo(MATERIAIS), atual, id => { fn(id); d.fechar(); })); return d; }
export function escolherForma(ancora, atual, fn) { const g = new Map(); for (const [k, d] of Object.entries(GEOS)) (g.get(d.g) || g.set(d.g, []).get(d.g)).push(['geo-' + k, d.rot]); const d = flutuante(ancora, 'Formas 3D', grade('elementos', [...g], 'geo-' + atual, id => { fn(id.slice(4)); d.fechar(); })); return d; }

/** Campo de arquivo: mostra o que está em uso, troca e remove. */
export function campoArquivo(ed, rot, { valor, mudar, aceita = 'image/*' }) {
  const caixa = el('div', { class: 'arq' }), pega = async () => { const [a] = await escolherArquivo(aceita); if (a) { const ref = await ed.app.guardar(a); if (ref) mudar(ref); } };
  const ler = async () => {
    const ref = valor(); if (caixa.dataset.ref === String(ref)) return; caixa.dataset.ref = String(ref); caixa.replaceChildren(el('button', { type: 'button', class: 'arq-b', onclick: pega }, icone('enviar', 15), ref ? 'Trocar arquivo' : 'Escolher arquivo'), ref ? bi('lixo', 'Remover arquivo', () => mudar('')) : ''); if (!ref) return;
    const reg = ref.startsWith('m:') ? await ed.app.midias.registro(ref) : null, nome = reg?.nome || (ref.startsWith('demo:') ? 'Imagem de exemplo' : 'Imagem'); if (caixa.dataset.ref !== String(ref)) return; const img = aceita.startsWith('image') || aceita.includes('svg') ? await ed.app.midias.carregar(ref) : null; if (caixa.dataset.ref !== String(ref)) return;
    caixa.prepend(el('div', { class: 'arq-n' }, img ? el('img', { src: img.src, alt: '' }) : icone('midia', 18), el('span', {}, reg || !ref.startsWith('m:') ? nome : 'Arquivo não encontrado neste navegador')));
  }; ler(); return { el: el('div', { class: 'cp arqc' }, el('span', { class: 'rot' }, rot), caixa), ler };
}
/** Formulário de uma das 12 cenas 2D, montado com os campos que ela declara. */
export function camposCena(ed, ler0, mudar0) {
  const Cs = window.Cenas || {}, caixa = el('div', { class: 'cena2d' }), dados = () => { const v = ler0() || {}; return { ...(Cs[v.tipo]?.padrao || {}), ...(v.dados || {}) }; }, poe = (k, x) => { const v = ler0(); mudar0({ ...v, dados: { ...v.dados, [k]: x } }); }; let leitores = [], marca = '';
  const campo = (f, val, por) => {
    if (f.tipo === 'opcoes') return campoOpcao(f.rot, { op: f.op, valor: val, mudar: v => { por(v); if (f.refaz) ler(true); } });
    if (f.tipo === 'imagem') return campoArquivo(ed, f.rot, { valor: () => val() || '', mudar: por });
    return campoTexto(f.rot, { valor: val, mudar: por, area: f.tipo === 'area', dica: f.dica });
  };
  const ler = (forca = false) => {
    const v = ler0() || {}, def = Cs[v.tipo], d = dados(), m = v.tipo + JSON.stringify(def?.campos.map(f => (f.tipo === 'lista' ? (d[f.id] || []).length : !f.se || f.se(d)))); if (!def) { caixa.replaceChildren(el('p', { class: 'dica' }, 'Cena 2D indisponível.')); return; } if (m === marca && !forca) { leitores.forEach(l => l.ler()); return; } marca = m; leitores = [];
    const junta = c => { leitores.push(c); return c.el; };
    caixa.replaceChildren(...def.campos.filter(f => !f.se || f.se(d)).map(f => {
      if (f.tipo !== 'lista') return junta(campo(f, () => dados()[f.id], x => poe(f.id, x))); const itens = () => dados()[f.id] || [];
      return el('div', { class: 'lista' }, el('span', { class: 'rot' }, f.rot), itens().map((_, i) => el('div', { class: 'lista-i' }, el('div', { class: 'lista-t' }, `${f.item} ${i + 1}`, bi('lixo', `Remover ${f.item.toLowerCase()} ${i + 1}`, () => { poe(f.id, itens().filter((__, j) => j !== i)); ler(true); }, { disabled: itens().length < 2 })), f.sub.map(s => junta(campo(s, () => itens()[i]?.[s.id], x => poe(f.id, itens().map((q, j) => (j === i ? { ...q, [s.id]: x } : q)))))))), el('button', { type: 'button', class: 'bt fino', onclick: () => { poe(f.id, [...itens(), { ...itens().at(-1) }]); ler(true); } }, icone('mais', 14), `Adicionar ${f.item.toLowerCase()}`));
    }));
  }; ler(true); return { el: caixa, ler };
}

/** Controle completo de uma propriedade de camada. Devolve { el, ler }. `tudo` ignora keyframes e ajusta a animação inteira. */
export function controle(ed, id, f, { tudo = false, rot, semChave = false } = {}) {
  const { P } = ed, C = () => P.camada(id), chave = f.fixo || semChave ? null : botaoChave(ed, id, f), junta = (c, extra) => ({ el: c.el, ler() { if (!C()) return; chave?.ler(); c.ler(); extra?.(); } }), muda = (v, op) => { const c = C(); if (c) P.editar(c, f.id, v, { rot: f.rot, tudo, ...op }); }, valor = () => { const c = C(); return c ? P.valor(c, f.id) : f.padrao; }, nome = rot || f.rot; let r;
  if (f.tipo === 'num') { const c = C(); let R = nome, F = f; if (c.tipo === 'forma' && /^g[123]$/.test(f.id)) { const p = (GEOS[completar(c).geo] || GEOS.esfera).params[f.id[1] - 1]; if (p) { R = p[0]; F = { ...f, min: p[2], max: p[3], passo: p[4] || 0.01, padrao: p[1] }; } } r = junta(campoNum(R, { min: F.min, max: F.max, passo: F.passo, faixa: F === f ? faixaDe(c.tipo, f) : [F.min, F.max], valor: () => valor() ?? F.padrao, mudar: v => muda(v), solta: () => P.soltar(), chave: chave?.b })); }
  else if (f.tipo === 'cor') r = junta(campoCor(nome, { valor: () => { const c = C(), b = c ? P.bruto(c, f.id) : f.padrao; return { bruto: b, cor: resolverCor(c?.trilhas[f.id] ? P.valor(c, f.id) : b, P.comp.paleta) }; }, mudar: v => muda(v), solta: () => P.soltar(), chave: chave?.b, paleta: () => ({ cores: P.comp.paleta, nomes: NOMES_COR }) }));
  else if (f.tipo === 'opcao') r = junta(campoOpcao(nome, { op: f.op, valor, mudar: v => muda(v, { estrutura: true, junta: null }) }));
  else if (f.tipo === 'sim') r = junta(campoSim(nome, { valor, mudar: v => muda(v, { estrutura: true, junta: null }) }));
  else if (f.tipo === 'texto') r = junta(campoTexto(nome, { valor, mudar: v => muda(v), solta: () => P.soltar(), area: f.area || f.id === 'texto' }));
  else if (f.tipo === 'midia') r = junta(campoArquivo(ed, nome, { valor, mudar: v => muda(v, { estrutura: true, junta: null }), aceita: f.aceita }));
  else if (f.tipo === 'material') { const b = el('button', { type: 'button', class: 'esc-b', onclick: () => escolherMaterial(b, valor(), m => P.mudar('Trocar material', () => trocarMaterial(C(), m), { estrutura: true })) }); r = junta({ el: el('div', { class: 'cp' }, el('span', { class: 'rot' }, nome), b), ler() { const m = valor(); if (b.dataset.m === m) return; b.dataset.m = m; b.replaceChildren(sprite('materiais', m, MATERIAIS[m]?.rot), el('span', {}, MATERIAIS[m]?.rot || m), icone('baixo', 13)); } }); }
  else if (f.tipo === 'geo') { const b = el('button', { type: 'button', class: 'esc-b', onclick: () => escolherForma(b, valor(), g => P.mudar('Trocar forma', () => trocarForma(C(), g), { estrutura: true })) }); r = junta({ el: el('div', { class: 'cp' }, el('span', { class: 'rot' }, nome), b), ler() { const m = valor(); if (b.dataset.m === m) return; b.dataset.m = m; b.replaceChildren(sprite('elementos', 'geo-' + m, GEOS[m]?.rot), el('span', {}, GEOS[m]?.rot || m), icone('baixo', 13)); } }); }
  else if (f.tipo === 'cena2d') { const cenas = Object.entries(window.Cenas || {}), corpo = camposCena(ed, valor, v => muda(v)); r = junta({ el: el('div', { class: 'cp' }, campoOpcao(nome, { op: cenas.map(([k, d]) => [k, d.nome || k]), valor: () => valor()?.tipo, mudar: t => { muda({ tipo: t, dados: {} }, { junta: null }); corpo.ler(true); } }).el, corpo.el), ler: () => corpo.ler() }); }
  else r = { el: el('div'), ler() {} };
  r.ler(); return r;
}
/** Troca a geometria e descarta os parâmetros da anterior, que tinham outro significado. */
export function trocarForma(c, g) { c.props.geo = g; for (const p of ['g1', 'g2', 'g3']) delete c.props[p]; if (c.props.morfAlvo === g) c.props.morfAlvo = ''; }
export const campoDoTipo = (tipo, id) => TIPOS[tipo].porId.get(id);
