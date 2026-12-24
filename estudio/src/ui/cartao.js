/* Cartão de template: capa nítida, clipe que toca sozinho quando aparece e as três ações. Usado na biblioteca e nos painéis do editor. */
import { FORMATOS } from '../motor/composicao.js';
import { PREVIAS, NOVOS, infoDe } from '../biblioteca/vitrine.js';
import { el, icone, bi, menu, seg, calmo, toqueLongo } from './dom.js';
import { observar, tocarClipe, pararClipe, temClipe, automatico } from './clipes.js';

/** Botão de favorito. Os iguais na tela acompanham. */
export function favorito(app, id, nome, classe = 'fav') {
  const b = el('button', { type: 'button', class: classe, 'data-fav': id, onclick: e => { e.stopPropagation(); app.favoritar(id); } }, icone('coracao', 17)), ler = () => { const s = app.favoritos.has(id); b.setAttribute('aria-pressed', s); b.title = s ? 'Tirar dos favoritos' : 'Favoritar'; b.setAttribute('aria-label', `${b.title}: ${nome}`); }; b.ler = ler; ler(); return b;
}
/** Itens do menu “Mais opções” de um template. */
export const itensDoMenu = (app, m, { usar, previa, duplicar, extras }) => [['USE TEMPLATE', () => usar(m), { ic: 'play' }], ['PREVIEW', () => previa(m), { ic: 'olho' }], duplicar && ['DUPLICATE', () => duplicar(m), { ic: 'copiar' }], [app.favoritos.has(m.id) ? 'Tirar dos favoritos' : 'Favoritar', () => app.favoritar(m.id), { ic: 'coracao' }], ...(extras ? [null, ...extras(m)] : [])].filter(i => i !== false && i !== undefined);

export function cartao(app, m, { usar, previa, duplicar, extras, compacto = false } = {}) {
  const F = FORMATOS[m.formato], p = PREVIAS[m.id] || {}, clipe = !m.comp && temClipe(m.id), acoes = { usar, previa, duplicar, extras }, selo = NOVOS.has(m.id) ? 'Novo' : '', cenas = m.cat === 'Full Commercials' ? infoDe(m).cenas : 0;
  const ab = (classe, rot, ic, fn) => el('button', { type: 'button', class: 'bt ' + classe, title: rot, onclick: e => { e.stopPropagation(); fn(m); } }, ic && icone(ic, 16), el('span', { class: ic ? 'leitor' : '' }, rot));
  const botoes = el('div', { class: 'mod-acoes' }, ab('pri', 'USE TEMPLATE', '', usar), ab('ico', 'PREVIEW', 'olho', previa), duplicar && ab('ico', 'DUPLICATE', 'copiar', duplicar));
  const tela = el('div', { class: 'mod-tela', style: `--prop:${F.W}/${F.H};--fundo:${p.m || '#10131a'}`, 'data-clipe': clipe ? m.id : undefined },
    el('img', { src: m.mini || `miniaturas/${m.id}.webp`, alt: '', loading: 'lazy', decoding: 'async', onload: e => e.target.classList.add('pronta'), onerror: e => e.target.replaceWith(el('span', { class: 'sem-mini' }, m.nome)) }),
    el('button', { type: 'button', class: 'mod-abre', 'aria-label': `Ver ${m.nome} em movimento`, onclick: () => previa(m) }),
    el('div', { class: 'mod-selos' }, selo && el('span', { class: 'selo novo' }, selo), cenas > 1 && el('span', { class: 'selo' }, `${cenas} cenas`)), !compacto && favorito(app, m.id, m.nome),
    el('div', { class: 'mod-num' }, el('span', { class: 'mod-fmt' }, F.prop), el('span', { class: 'mod-dur' }, seg(m.dur))),
    !compacto && el('div', { class: 'mod-sobre' }, el('p', { class: 'mod-desc' }, m.desc), botoes)); // na coluna do editor os botões ficam sempre à vista, embaixo do nome
  let espera = 0; const abreMenu = (x, y) => menu(x, y, itensDoMenu(app, m, acoes));
  tela.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse' || calmo()) return; clearTimeout(espera); espera = setTimeout(() => { if (clipe && !app.naMarca) tocarClipe(tela); else app.previa.tocar(() => app.compVista(m), tela, { formato: m.formato }); }, 140); });
  tela.addEventListener('pointerleave', () => { clearTimeout(espera); app.previa.parar(tela); if (clipe && (!automatico(app) || app.naMarca)) pararClipe(tela); });
  tela.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') toqueLongo(e, tela, abreMenu); }); tela.addEventListener('contextmenu', e => { e.preventDefault(); if (e.pointerType !== 'touch') abreMenu(e.clientX, e.clientY); });
  if (clipe) observar(app, tela);
  return el('article', { class: 'mod' + (compacto ? ' compacto' : ''), 'data-id': m.id, style: `--r:${(F.H / F.W).toFixed(4)}` }, tela, el('div', { class: 'mod-info' }, el('div', {}, el('h3', {}, m.nome), el('p', { class: 'mod-cat' }, m.cat)), bi('pontos', 'Mais opções', e => { const r = e.currentTarget.getBoundingClientRect(); abreMenu(r.right - 220, r.bottom + 4); }, { class: 'bi mini' })), compacto && botoes);
}

/** Grade em colunas que respeita a proporção de cada capa, sem buracos. */
export function mural(cartoes, { min = 270 } = {}) {
  const caixa = el('div', { class: 'mural' }); let n = 0; const montar = () => {
    const L = caixa.clientWidth; if (!L) return; const q = Math.max(2, Math.floor((L + 20) / (min + 20))); if (q === n) return; n = q; const cols = Array.from({ length: n }, () => [0, el('div', { class: 'col' })]);
    for (const c of cartoes) { const m = cols.reduce((a, b) => (b[0] < a[0] - 0.02 ? b : a)); m[1].append(c); m[0] += parseFloat(c.style.getPropertyValue('--r')) + 0.2; } caixa.style.setProperty('--n', n); caixa.replaceChildren(...cols.map(c => c[1]));
  }; const ro = new ResizeObserver(montar); ro.observe(caixa); requestAnimationFrame(montar); caixa.cartoes = cartoes; return caixa;
}
/** Fileira horizontal com encaixe, setas no computador e deslize no celular. */
export function trilho(cartoes, { grande = false, nome = '' } = {}) {
  const l = el('div', { class: 'tr-l' + (grande ? ' grande' : ''), tabIndex: -1 }, cartoes), ir = d => l.scrollBy({ left: d * l.clientWidth * 0.82, behavior: calmo() ? 'auto' : 'smooth' }), a = bi('voltar', `Voltar em ${nome}`, () => ir(-1), { class: 'bi tr-seta ant' }), b = bi('direita', `Avançar em ${nome}`, () => ir(1), { class: 'bi tr-seta prox' }), ler = () => { a.hidden = l.scrollLeft < 8; b.hidden = l.scrollLeft + l.clientWidth > l.scrollWidth - 8; };
  l.addEventListener('scroll', ler, { passive: true }); new ResizeObserver(ler).observe(l); requestAnimationFrame(ler); return el('div', { class: 'tr-c' }, l, a, b);
}
