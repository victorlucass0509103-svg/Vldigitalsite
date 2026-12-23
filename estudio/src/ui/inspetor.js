/* Inspetor: propriedades da camada selecionada, dos keyframes selecionados ou da composição. */
import { TIPOS, completar } from '../motor/esquema.js';
import { MODIFICADORES, padraoMod } from '../motor/animador.js';
import { FORMATOS, NOMES_COR } from '../motor/composicao.js';
import { CURVAS, curva } from '../base/curvas.js';
import { novoId } from '../base/nucleo.js';
import { el, icone, bi, botao, campoNum, campoCor, campoOpcao, campoSim, campoTexto, chips, secao, prop, novoIdDom, soLetras } from './dom.js';
import { controle, aparece, faixaDe } from './controles.js';
import { corTipo, iconeTipo, aplicarTrecho, tc } from './timeline.js';

/** Desenho de uma curva de velocidade. */
export function svgCurva(e, w = 44, h = 34) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), f = e === 'hold' ? q => (q >= 1 ? 1 : 0) : curva(e), n = 40; s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'curva');
  p.setAttribute('d', Array.from({ length: n + 1 }, (_, i) => `${i ? 'L' : 'M'}${(4 + i / n * (w - 8)).toFixed(1)} ${(h - 8 - f(i / n) * (h - 16)).toFixed(1)}`).join('')); s.append(p); return s;
}
const MODS_2D = ['flutuar', 'pulsar', 'balancar', 'tremer', 'piscar', 'girar'], MODS_LUZ = ['orbitar', 'flutuar', 'pulsar', 'piscar', 'tremer'], modsDe = c => (c.tipo === 'camera' ? ['tremer', 'flutuar'] : c.tipo === 'luz' ? MODS_LUZ : TIPOS[c.tipo].d2 ? MODS_2D : Object.keys(MODIFICADORES));
const FECHADAS = new Set(['Deformar', 'Sombra', 'Cópias', 'Repetir', 'Névoa', 'Volume', 'Camada', 'Foco', 'Destaque (*palavra*)']);

export class Inspetor {
  constructor(ed) { this.ed = ed; this.P = ed.P; this.el = el('aside', { class: 'insp', 'aria-label': 'Propriedades' }); this.leitores = []; this.abertas = new Map(); }
  ler() { const at = document.activeElement; if (!this.el.isConnected) return; for (const l of this.leitores) { try { l.ler(); } catch (e) { console.warn(e); } } if (at && at !== document.activeElement && at.isConnected) at.focus(); }
  sec(nome, filhos, extra = {}) { const s = secao(nome, filhos, { aberta: this.abertas.get(nome) ?? !FECHADAS.has(nome), ...extra }); s.addEventListener('toggle', () => this.abertas.set(nome, s.open)); return s; }
  junta(c) { this.leitores.push(c); return c.el; }
  refazer() {
    const { P } = this, rol = this.el.scrollTop; this.leitores = []; const cs = P.selecionadas, ks = this.ed.tl.chaves; const partes = ks.length ? [this.chaves(ks)] : []; if (cs.length === 1) partes.push(...this.camada(cs[0])); else if (cs.length > 1) partes.push(this.varias(cs)); else partes.push(...this.composicao()); this.el.replaceChildren(...partes); this.el.scrollTop = rol;
  }
  /* ---- keyframes ---- */
  chaves(ks) {
    const { P, ed } = this, tl = ed.tl, um = ks.length === 1 ? ks[0] : null, c0 = P.camada(ks[0].id), f = um && TIPOS[c0.tipo].porId.get(um.prop), curvas = el('div', { class: 'curvas', role: 'group', 'aria-label': 'Curva de velocidade' }, CURVAS.map(([v, r]) => el('button', { type: 'button', title: r, 'aria-label': r, 'data-v': v, onclick: () => tl.curvar(v) }, svgCurva(v)))), l = { el: curvas, ler: () => { const v = ks.every(q => q.k.e === ks[0].k.e) ? ks[0].k.e : null; curvas.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); } }; l.ler();
    const tempo = ks.every(q => q.k.t === ks[0].k.t) && this.junta(campoNum('Tempo', { min: 0, max: P.comp.duracao, passo: 0.01, faixa: null, fim: ' s', valor: () => c0.ini + ks[0].k.t, mudar: v => P.mudar('Mover keyframes', () => { ks.forEach(q => { q.k.t = Math.max(0, +(v - P.camada(q.id).ini).toFixed(4)); P.camada(q.id).trilhas[q.prop].sort((a, b) => a.t - b.t); }); }, { junta: 'chave-t' }), solta: () => P.soltar() }));
    let valor = null; if (um && f?.tipo === 'num') valor = this.junta(campoNum(f.rot, { min: f.min, max: f.max, passo: f.passo, faixa: faixaDe(c0.tipo, f), valor: () => um.k.v, mudar: v => P.mudar('Valor do keyframe', () => { um.k.v = v; }, { junta: 'chave-v' }), solta: () => P.soltar() })); if (um && f?.tipo === 'cor') valor = this.junta(campoCor(f.rot, { valor: () => ({ bruto: um.k.v, cor: um.k.v[0] === '@' ? P.comp.paleta[um.k.v[1]] : um.k.v }), mudar: v => P.mudar('Cor do keyframe', () => { um.k.v = v; }, { junta: 'chave-v' }), paleta: () => ({ cores: P.comp.paleta, nomes: NOMES_COR }) }));
    return el('section', { class: 'sec-ch' }, el('header', {}, icone('chave', 14), el('strong', {}, um ? f?.rot || um.prop : `${ks.length} keyframes`), bi('lixo', 'Apagar keyframes (Delete)', () => tl.apagarChaves())), tempo, valor, el('span', { class: 'rot' }, 'Como chega até aqui'), this.junta(l));
  }
  /* ---- camada ---- */
  camada(c) {
    const { P, ed } = this, d = TIPOS[c.tipo], C = () => P.camada(c.id), v = completar(c), grupos = new Map(); for (const f of d.campos) { if (!aparece(c, f, v)) continue; (grupos.get(f.g) || grupos.set(f.g, []).get(f.g)).push(f); }
    const nome = el('input', { type: 'text', class: 'insp-nome', value: c.nome, 'aria-label': 'Nome da camada', onkeydown: e => { soLetras(e); if (e.key === 'Enter') e.target.blur(); }, onchange: e => { const n = e.target.value.trim(); if (n) P.mudar('Renomear camada', () => { C().nome = n; }, { estrutura: true }); } });
    const topo = el('header', { class: 'insp-topo' }, el('i', { class: 'tipo', style: `color:${corTipo(c.tipo)}` }, icone(iconeTipo(c.tipo), 18)), el('div', {}, nome, el('span', {}, d.rot)), bi('copiar', 'Duplicar (Ctrl D)', () => ed.duplicar()), bi('lixo', 'Apagar (Delete)', () => ed.apagar()));
    const partes = [topo]; if (P.gravando) partes.push(el('p', { class: 'nota rec' }, 'Gravando: mudar uma propriedade animada cria um keyframe em ', el('b', { class: 'mono' }, tc(P.t, P.comp.fps)), '.')); if (ed.visor.palco.erros.has(c.id)) partes.push(el('p', { class: 'nota erro' }, 'Esta camada não pôde ser desenhada: ' + ed.visor.palco.erros.get(c.id)));
    if (['texto3d', 'texto2d'].includes(c.tipo)) partes.push(el('p', { class: 'dica' }, 'Use *asteriscos* para destacar uma palavra e {n} para um número animado.'));
    for (const [g, fs] of grupos) partes.push(this.sec(g, fs.map(f => this.junta(controle(ed, c.id, f)))));
    if (!['ambiente', 'transicao', 'cena2d'].includes(c.tipo)) partes.push(this.movimento(c)); if (!d.semTransf && c.tipo !== 'transicao' && c.tipo !== 'cena2d') partes.push(this.porFormato(c)); partes.push(this.sobreCamada(c)); return partes;
  }
  movimento(c) {
    const { P } = this, C = () => P.camada(c.id), livres = modsDe(c).filter(t => !c.mods.some(m => m.tipo === t)), blocos = c.mods.map(m => { const def = MODIFICADORES[m.tipo], M = () => C()?.mods.find(q => q.id === m.id); if (!def) return null; return el('div', { class: 'mod-c' }, el('div', { class: 'lista-t' }, def.rot, bi('lixo', `Remover ${def.rot}`, () => P.mudar('Remover movimento', () => { C().mods = C().mods.filter(q => q.id !== m.id); }, { estrutura: true }))), Object.entries(def.campos).filter(([k]) => !(TIPOS[c.tipo].d2 && ['vx', 'vy'].includes(k))).map(([k, [rot, , min, max]]) => this.junta(k === 'batida' ? campoSim(rot, { valor: () => M()?.batida, mudar: x => P.mudar(def.rot, () => { M().batida = x ? 1 : 0; }) }) : campoNum(rot, { min, max, passo: max - min > 90 ? 1 : 0.01, valor: () => M()?.[k], mudar: x => P.mudar(def.rot, () => { M()[k] = x; }, { junta: m.id + k }), solta: () => P.soltar() })))); });
    const id = novoIdDom(); return this.sec('Movimento contínuo', [...blocos, livres.length ? el('div', { class: 'cp op' }, el('label', { htmlFor: id }, 'Adicionar'), el('select', { id, onchange: e => { const t = e.target.value; if (t) P.mudar('Adicionar movimento', () => C().mods.push({ id: novoId(), tipo: t, ...padraoMod(t), ...(TIPOS[c.tipo].d2 && t === 'girar' ? { vy: 0, vz: 30 } : {}) }), { estrutura: true }); } }, el('option', { value: '' }, 'Escolha um movimento'), livres.map(t => el('option', { value: t }, MODIFICADORES[t].rot)))) : null]);
  }
  porFormato(c) {
    const { P } = this, F = P.comp.formato, d2 = TIPOS[c.tipo].d2, L = () => P.camada(c.id)?.layout?.[F] || {}, campo = (k, rot, min, max, padrao, passo = 0.05) => this.junta(campoNum(rot, { min, max, passo, valor: () => L()[k] ?? padrao, mudar: v => P.mudar('Ajuste do formato', () => { const q = P.camada(c.id); q.layout[F] = { ...q.layout[F], [k]: v }; }, { junta: 'lay' + k }), solta: () => P.soltar() }));
    return this.sec(`Ajuste só no ${prop(F)}`, [el('p', { class: 'dica' }, 'Muda esta camada apenas neste formato. Os outros ficam como estão.'), campo('x', 'Deslocar X', d2 ? -100 : -20, d2 ? 100 : 20, 0, d2 ? 0.5 : 0.05), campo('y', 'Deslocar Y', d2 ? -100 : -20, d2 ? 100 : 20, 0, d2 ? 0.5 : 0.05), campo('e', 'Escala', 0, 4, 1, 0.01)], { aberta: this.abertas.get(`Ajuste só no ${prop(F)}`) ?? false });
  }
  sobreCamada(c) {
    const { P } = this, C = () => P.camada(c.id), trecho = (lado, rot) => this.junta(campoNum(rot, { min: 0, max: P.comp.duracao * 2, passo: 0.01, faixa: [0, P.comp.duracao], fim: ' s', valor: () => C()?.[lado], mudar: v => P.mudar('Ajustar trecho', () => { const k = C(), b = { ini: k.ini, fim: k.fim, trilhas: k.trilhas }; aplicarTrecho(k, b, lado === 'ini' ? Math.min(v, k.fim - 0.05) : k.ini, lado === 'fim' ? Math.max(v, k.ini + 0.05) : k.fim); }, { junta: 'trecho' + lado }), solta: () => P.soltar() }));
    const pais = P.comp.camadas.filter(k => k.id !== c.id && !TIPOS[k.tipo].d2 && !TIPOS[k.tipo].semTransf && k.pai !== c.id); return this.sec('Camada', [trecho('ini', 'Começa em'), trecho('fim', 'Termina em'), !TIPOS[c.tipo].d2 && !TIPOS[c.tipo].semTransf && this.junta(campoOpcao('Preso a', { op: [['', 'Nenhuma'], ...pais.map(k => [k.id, k.nome])], valor: () => C()?.pai || '', mudar: v => P.mudar('Prender camada', () => { C().pai = v || null; }, { estrutura: true }) }))]);
  }
  varias(cs) { const { ed } = this; return el('section', { class: 'sec-ch' }, el('header', {}, icone('grade', 14), el('strong', {}, `${cs.length} camadas selecionadas`)), el('div', { class: 'acoes' }, botao('Duplicar', () => ed.duplicar(), {}, 'copiar'), botao('Agrupar', () => ed.agrupar(), { disabled: cs.filter(c => !TIPOS[c.tipo].d2 && !TIPOS[c.tipo].semTransf).length < 2 }, 'pasta'), botao('Entradas em sequência', () => ed.escalonar(), { title: 'Atrasa cada camada um pouco em relação à anterior' }, 'animar'), botao('Apagar', () => ed.apagar(), { class: 'perigo' }, 'lixo')), el('ul', { class: 'lst' }, cs.map(c => el('li', {}, el('button', { type: 'button', onclick: () => this.P.selecionar(c.id) }, el('i', { style: `color:${corTipo(c.tipo)}` }, icone(iconeTipo(c.tipo), 14)), c.nome))))); }
  composicao() {
    const { P, ed } = this, F = () => FORMATOS[P.comp.formato]; return [el('header', { class: 'insp-topo' }, el('i', { class: 'tipo' }, icone('cena', 18)), el('div', {}, el('strong', { class: 'insp-nome' }, 'Composição'), el('span', {}, `${F().W} × ${F().H} · ${P.comp.camadas.length} camadas`))),
      this.sec('Projeto', [this.junta(campoTexto('Nome', { valor: () => P.comp.nome, mudar: v => { P.mudar('Renomear projeto', c => { c.nome = v; }, { junta: 'nome' }); ed.lerTopo(); } })), el('div', { class: 'cp' }, el('span', { class: 'rot' }, 'Formato'), this.junta(chips(Object.entries(FORMATOS).map(([k, f]) => [k, f.prop]), { valor: () => P.comp.formato, mudar: f => ed.formato(f), rot: 'Formato' }))), this.junta(campoNum('Duração', { min: 0.5, max: 600, passo: 0.1, faixa: [1, 60], fim: ' s', valor: () => P.comp.duracao, mudar: v => ed.duracao(v, true), solta: () => P.soltar() }))]),
      el('p', { class: 'dica' }, 'Clique em um objeto no visor ou na linha do tempo para editar suas propriedades.'), (() => { const a = P.comp.camadas.find(c => c.tipo === 'ambiente'); return a && botao('Editar ambiente e efeitos', () => P.selecionar(a.id), {}, 'efeito'); })()];
  }
}
