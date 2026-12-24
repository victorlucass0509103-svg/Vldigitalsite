/* Peças de interface: elementos, ícones, campos, avisos e janelas. */
export function el(tag, props = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null) continue; if (k.startsWith('aria-') || k.startsWith('data-')) { e.setAttribute(k, v); continue; } if (v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k in e && !['list', 'form', 'width', 'height'].includes(k)) e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...filhos.flat(3).filter(f => f !== null && f !== undefined && f !== false)); return e;
}
const I = {
  play: 'M7 4.5v15l12.5-7.5z', pausa: 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z', inicio: 'M6 5v14M19 5v14L8.5 12z', fim: 'M18 5v14M5 5v14l10.5-7z', reverso: 'M17 4.5v15L4.5 12z', loop: 'M17 3l3.5 3.5L17 10M20 6.5H8a4.5 4.5 0 0 0-4.5 4.5v1M7 21l-3.5-3.5L7 14M4 17.5h12a4.5 4.5 0 0 0 4.5-4.5v-1',
  voltar: 'M15 5l-7 7 7 7', cima: 'M6 15l6-6 6 6', baixo: 'M6 9l6 6 6-6', direita: 'M9 5l7 7-7 7', mais: 'M12 5v14M5 12h14', menos: 'M5 12h14', x: 'M6 6l12 12M18 6L6 18', certo: 'M5 12.5l4.5 4.5L19 7.5', busca: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.3 15.3L20 20',
  desfazer: 'M8 5L4 9l4 4M4 9h10.5a5.5 5.5 0 0 1 0 11H9', refazer: 'M16 5l4 4-4 4M20 9H9.5a5.5 5.5 0 0 0 0 11H15', olho: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', olhoFora: 'M4 4l16 16M9.5 5.9A9.6 9.6 0 0 1 12 5.5C18 5.5 21.5 12 21.5 12a17 17 0 0 1-3 3.7M6.3 7.6A16 16 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4-1',
  cadeado: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', aberto: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 6.6-1.6', lixo: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', copiar: 'M9 9h11v11H9zM5 15V4h11', baixar: 'M12 4v11M7 11l5 5 5-5M5 20h14', enviar: 'M12 16V5M7 9l5-5 5 5M5 20h14', chave: 'M12 4.5l7.5 7.5-7.5 7.5L4.5 12z',
  mover: 'M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5', girar: 'M20 12a8 8 0 1 1-2.6-5.9M20 3.5V8h-4.5', escalar: 'M4 14v6h6M20 10V4h-6M4 20l7-7M20 4l-7 7', seta: 'M5.5 3.5l13 8-5.8 1.4L9.6 19z',
  camera: 'M3.5 7h11v10h-11zM14.5 10.5l6-3v9l-6-3z', luz: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', cubo: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5', texto: 'M5 6V4.5h14V6M12 4.5v15M9 19.5h6', material: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM8 9.5A5 5 0 0 1 12 7', animar: 'M3 17c4 0 4-10 9-10s5 10 9 10M12 7v0', midia: 'M4 5h16v14H4zM4 16l4.5-4.5 3.5 3.5 3-3 5 5M15.5 9.5v0', marca: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z', musica: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  janela: 'M3.5 5h17v14h-17zM3.5 9h17M6.4 7v0M8.8 7v0', celular: 'M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM10.5 18h3', sacola: 'M6 8h12l1 12.5H5zM9 8V7a3 3 0 0 1 6 0v1', etiqueta: 'M4 4h7.5L20 12.5 12.5 20 4 11.5zM8 8v0', vertical: 'M8.5 3.5h7A1.5 1.5 0 0 1 17 5v14a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19V5a1.5 1.5 0 0 1 1.5-1.5zM10.5 9.5v5l4-2.5z', megafone: 'M4 10v4h3l9 4.5v-13L7 10zM8 14.5l1 5h2.5l-1-4M19 9.5a4 4 0 0 1 0 5', grafico: 'M4 20h16M6.5 16v-5M11 16V7M15.5 16v-7M20 16V4', ondas: 'M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0',
  coracao: 'M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z', filtro: 'M4 6h16M7 12h10M10 18h4', casa: 'M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z', bussola: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z', pontos: 'M6.2 12a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0zM13.2 12a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0zM20.2 12a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0z',
  cena: 'M3.5 6.5h17v11h-17zM3.5 10h17M8 6.5L6 10M13 6.5L11 10M18 6.5L16 10', grade: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', pasta: 'M3.5 6h6l2 2.5h9V19h-17z', raio: 'M13 3L5 13.5h6L10 21l8.5-11h-6z', ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', efeito: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z', ima: 'M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4zM6 8h4M14 8h4', bandeira: 'M6 21V4h11l-2.5 4L17 12H6', tela: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', guias: 'M3.5 5h17v14h-17zM9.2 5v14M14.8 5v14M3.5 9.7h17M3.5 14.3h17', ajuda: 'M9 9a3 3 0 1 1 4.2 2.8c-.8.4-1.2 1-1.2 1.9v.3M12 17.5v0M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', salvar: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6', alvo: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 8v8M8 12h8', menu: 'M4 7h16M4 12h16M4 17h16', particulas: 'M6 7v0M12 5v0M18 8v0M8 13v0M14 11v0M19 15v0M5 18v0M12 18v0M16 20v0', painel: 'M4 5h16v11H4zM8 20h8M12 16v4', estrela: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z',
};
const CHEIO = new Set(['play', 'pausa', 'reverso', 'inicio', 'fim', 'pontos']);
export function icone(n, tam = 16) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', tam); s.setAttribute('height', tam); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'ic' + (CHEIO.has(n) ? ' cheio' : '')); p.setAttribute('d', I[n] || I.cubo); s.append(p); return s; }
export const bi = (n, rot, fn, x = {}) => el('button', { type: 'button', class: 'bi', title: rot, 'aria-label': rot, onclick: fn, ...x }, icone(n));
export const botao = (rot, fn, x = {}, ic) => el('button', { type: 'button', onclick: fn, ...x, class: 'bt ' + (x.class || '') }, ic && icone(ic), rot);
export const seg = v => v.toFixed(v % 1 ? 1 : 0).replace('.', ',') + ' s';
export const prop = f => ({ h: '16:9', v: '9:16', q: '1:1', r: '4:5' })[f];
let nId = 0; export const novoIdDom = () => 'u' + (++nId);

let tAviso;
export function avisar(msg, acao, erro = false) {
  document.querySelector('.aviso')?.remove(); clearTimeout(tAviso);
  const a = el('div', { class: 'aviso' + (erro ? ' erro' : ''), role: erro ? 'alert' : 'status' }, el('span', {}, msg), acao && el('button', { type: 'button', onclick: () => { a.remove(); acao.fn(); } }, acao.rot), el('button', { type: 'button', class: 'fecha', 'aria-label': 'Fechar aviso', onclick: () => a.remove() }, icone('x', 14)));
  (document.querySelector('dialog[open]') || document.body).append(a); tAviso = setTimeout(() => a.remove(), acao ? 8000 : erro ? 9000 : 4500);
}
export function janela(titulo, corpo, { classe = '', aoFechar = () => {}, podeFechar = () => true } = {}) {
  const d = el('dialog', { class: 'janela ' + classe, 'aria-label': titulo, oncancel: e => { if (!podeFechar()) e.preventDefault(); }, onclose: () => { aoFechar(); d.remove(); }, onpointerdown: e => { if (e.target === d && podeFechar()) d.close(); } },
    el('div', { class: 'jan-topo' }, el('h2', {}, titulo), bi('x', 'Fechar', () => { if (podeFechar()) d.close(); })), el('div', { class: 'jan-corpo' }, corpo));
  document.body.append(d); d.tabIndex = -1; d.showModal(); d.focus(); return d;
}
/** Menu flutuante. itens: [rótulo, ação, { ic, perigo, inativo }] ou null para divisória. */
export function menu(x, y, itens) {
  document.querySelector('.menu')?.remove(); const m = el('div', { class: 'menu', role: 'menu' }, itens.filter(i => i !== false).map(i => (i ? el('button', { type: 'button', role: 'menuitem', class: i[2]?.perigo ? 'perigo' : '', disabled: !!i[2]?.inativo, onclick: () => { fecha(); i[1](); } }, i[2]?.ic ? icone(i[2].ic, 15) : el('span', { class: 'semic' }), el('span', {}, i[0]), i[2]?.tecla && el('kbd', {}, i[2].tecla)) : el('hr'))));
  const fora = e => { if (!m.contains(e.target)) fecha(); }, tecla = e => { if (e.key === 'Escape') fecha(); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const b = [...m.querySelectorAll('button:not(:disabled)')], i = b.indexOf(document.activeElement); b[(i + (e.key === 'ArrowDown' ? 1 : b.length - 1)) % b.length]?.focus(); } }, fecha = () => { m.remove(); removeEventListener('pointerdown', fora, true); removeEventListener('keydown', tecla, true); };
  document.body.append(m); const r = m.getBoundingClientRect(); m.style.left = Math.min(x, innerWidth - r.width - 8) + 'px'; m.style.top = Math.min(y, innerHeight - r.height - 8) + 'px'; addEventListener('pointerdown', fora, true); addEventListener('keydown', tecla, true); m.querySelector('button:not(:disabled)')?.focus(); return fecha;
}

/* Digitar em um campo não aciona os atalhos do editor; combinações com Ctrl passam, para Ctrl+S e Ctrl+E funcionarem em qualquer lugar. */
export const soLetras = e => { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); };
/* ---- campos ----
   Cada campo devolve { el, ler } : `ler` atualiza o que aparece quando o valor muda por fora (keyframe, desfazer, arrastar na cena). */
const fmt = (v, passo) => { const c = passo >= 1 ? 0 : passo >= 0.1 ? 1 : passo >= 0.01 ? 2 : 3; return String(+(+v).toFixed(c)).replace('.', ','); };
const lerNum = s => { const v = parseFloat(String(s).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(v) ? v : null; };
/** Número: barra + caixa. `faixa` é o trecho da barra; `min` e `max` são os limites de verdade. Arrastar o rótulo também muda o valor. */
export function campoNum(rot, { min, max, faixa, passo = 0.01, valor, mudar, solta = () => {}, chave, fim = '' }) {
  const id = novoIdDom(), cx = el('input', { type: 'text', inputMode: 'decimal', id, class: 'num', autocomplete: 'off' }), [a, z] = faixa || [min, max], bar = faixa !== null ? el('input', { type: 'range', min: a, max: z, step: passo, tabIndex: -1, 'aria-hidden': 'true' }) : null; let v = 0;
  const lim = n => Math.min(max, Math.max(min, n)), pinta = () => { if (document.activeElement !== cx) cx.value = fmt(v, passo) + fim; if (bar) { bar.value = v; bar.style.setProperty('--p', `${Math.min(100, Math.max(0, (v - bar.min) / (bar.max - bar.min) * 100))}%`); } };
  const poe = (n, final) => { v = lim(+n.toFixed(5)); pinta(); mudar(v); if (final) solta(); };
  cx.addEventListener('focus', () => { cx.value = fmt(v, passo); cx.select(); }); cx.addEventListener('blur', () => { const n = lerNum(cx.value); if (n !== null && fmt(n, passo) !== fmt(v, passo)) poe(n, true); setTimeout(pinta); });
  cx.addEventListener('keydown', e => { soLetras(e); if (e.key === 'Enter') cx.blur(); if (e.key === 'Escape') { cx.value = fmt(v, passo); cx.blur(); } if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const base = Math.max(passo, (z - a) / 200); poe(v + (e.key === 'ArrowUp' ? 1 : -1) * base * (e.shiftKey ? 10 : 1), true); cx.value = fmt(v, passo); } });
  if (bar) { bar.addEventListener('input', () => poe(+bar.value)); bar.addEventListener('change', () => solta()); bar.addEventListener('dblclick', () => cx.focus()); }
  const rotulo = el('label', { htmlFor: id, class: 'arrasta', title: 'Arraste para os lados para mudar' }, rot); let x0 = null, v0 = 0, andou = false; const porPx = Math.max(passo, (z - a) / 400);
  rotulo.addEventListener('pointerdown', e => { if (e.button) return; x0 = e.clientX; v0 = v; andou = false; rotulo.setPointerCapture(e.pointerId); }); rotulo.addEventListener('pointermove', e => { if (x0 === null || (!andou && Math.abs(e.clientX - x0) < 3)) return; andou = true; poe(Math.round((v0 + (e.clientX - x0) * porPx * (e.shiftKey ? 5 : 1)) / passo) * passo); });
  rotulo.addEventListener('pointerup', () => { if (andou) solta(); x0 = null; }); rotulo.addEventListener('click', e => { if (andou) e.preventDefault(); });
  const ler = () => { const n = valor(); if (!Number.isFinite(n)) return; v = n; if (bar) { bar.min = Math.min(a, n); bar.max = Math.max(z, n); } pinta(); }; ler();
  return { el: el('div', { class: 'cp num' }, el('div', { class: 'cp-l' }, chave, rotulo, cx), bar), ler };
}
export function campoCor(rot, { valor, mudar, chave, paleta, solta = () => {} }) {
  const id = novoIdDom(), c = el('input', { type: 'color', id, oninput: e => mudar(e.target.value), onchange: () => solta() }), t = el('input', { type: 'text', class: 'hex', maxLength: 7, 'aria-label': rot + ', código', onchange: e => { let v = e.target.value.trim(); if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v; if (/^#[0-9a-f]{6}$/i.test(v)) { mudar(v.toLowerCase()); solta(); } else ler(); } }); let resolvida = '#ffffff';
  const toks = paleta ? el('div', { class: 'toks', role: 'group', 'aria-label': 'Cores da paleta' }, Object.keys(paleta().cores).map(k => el('button', { type: 'button', title: paleta().nomes[k] + ' (segue a paleta)', 'aria-label': paleta().nomes[k], 'data-k': k, onclick: () => { mudar('@' + k); solta(); ler(); } }))) : null;
  const ler = () => { const r = valor(); resolvida = r.cor; c.value = /^#[0-9a-f]{6}$/i.test(r.cor) ? r.cor : '#ffffff'; if (document.activeElement !== t) t.value = r.cor; if (toks) toks.querySelectorAll('button').forEach(b => { b.style.background = paleta().cores[b.dataset.k]; b.setAttribute('aria-pressed', r.bruto === '@' + b.dataset.k); }); }; ler();
  return { el: el('div', { class: 'cp cor' }, el('div', { class: 'cp-l' }, chave, el('label', { htmlFor: id }, rot), t, c), toks), ler, get cor() { return resolvida; } };
}
export function campoOpcao(rot, { op, valor, mudar, grupos }) {
  const id = novoIdDom(), s = el('select', { id, onchange: e => mudar(e.target.value) }, grupos ? grupos.map(([g, l]) => el('optgroup', { label: g }, l.map(([v, r]) => el('option', { value: v }, r)))) : op.map(([v, r]) => el('option', { value: v }, r))), ler = () => { s.value = valor(); }; ler();
  return { el: el('div', { class: 'cp op' }, el('label', { htmlFor: id }, rot), s), ler };
}
export function campoSim(rot, { valor, mudar }) { const c = el('input', { type: 'checkbox', role: 'switch', onchange: e => mudar(e.target.checked) }), ler = () => { c.checked = !!valor(); }; ler(); return { el: el('label', { class: 'cp sim' }, el('span', {}, rot), c), ler }; }
export function campoTexto(rot, { valor, mudar, area, dica, solta = () => {} }) {
  const id = novoIdDom(), t = el(area ? 'textarea' : 'input', { id, ...(area ? { rows: 2 } : { type: 'text' }), oninput: e => mudar(e.target.value), onchange: () => solta(), onkeydown: soLetras }), ler = () => { if (document.activeElement !== t) t.value = valor() ?? ''; }; ler();
  return { el: el('div', { class: 'cp tx' }, el('label', { htmlFor: id }, rot), t, dica && el('p', { class: 'dica' }, dica)), ler };
}
export function chips(op, { valor, mudar, rot }) { const c = el('div', { class: 'chips', role: 'group', 'aria-label': rot }, op.map(([v, r, ic]) => el('button', { type: 'button', 'data-v': v, onclick: () => { mudar(v); ler(); } }, ic && icone(ic, 14), r))), ler = () => c.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(valor?.() ?? '') === b.dataset.v)); ler(); return { el: c, ler }; }
export function secao(titulo, filhos, { aberta = true, acoes } = {}) { return el('details', { class: 'sec', open: aberta }, el('summary', {}, icone('direita', 13), el('span', {}, titulo), acoes), el('div', { class: 'sec-c' }, filhos)); }
export function escolherArquivo(aceita, varios = false) { return new Promise(ok => { const i = el('input', { type: 'file', accept: toque() && /\.(msx|glb|hdr)/.test(aceita) ? undefined /* o celular esconde extensões que não conhece */ : aceita, multiple: varios, class: 'oculto', onchange: () => { ok([...i.files]); i.remove(); }, oncancel: () => { ok([]); i.remove(); } }); document.body.append(i); i.click(); }); }
/** Tela de celular, em pé ou deitado: a interface troca a disposição. */
export const pequeno = () => matchMedia('(max-width: 760px), (max-height: 520px)').matches;
/** Aparelho de toque, sem mouse. */
export const toque = () => matchMedia('(hover: none)').matches;
/* Aberto como link do Claude, o navegador não deixa a página baixar arquivos sozinha: quem salva é o próprio aplicativo. */
export const naClaude = typeof globalThis.claude?.use === 'function';
let salvador = null; export const prepararEntrega = () => { if (naClaude) salvador ||= Promise.resolve(globalThis.claude.use('downloads')).catch(() => null); };
const RECUSAS = { declined: '', host_unavailable: 'Este aplicativo não salva arquivos. Abra o mesmo link no navegador do celular para salvar.', too_large: 'O arquivo é grande demais para salvar por aqui. Exporte em 720p ou com qualidade menor.', rate_limited: 'Já existe um pedido para salvar aberto. Conclua-o e tente de novo.' };
/** Entrega um arquivo à pessoa: baixa no navegador ou pede ao aplicativo. Devolve se deu certo. */
export async function entregar(blob, nome) {
  if (!naClaude) { baixar(blob, nome); return true; } prepararEntrega(); const s = await Promise.race([salvador, new Promise(r => setTimeout(r, 8000))]); if (!s) { avisar('Não consegui salvar por aqui. Abra o mesmo link no navegador e tente de novo.', null, true); return false; }
  try { await s.save({ filename: nome, data: blob }); return true; } catch (e) { const m = RECUSAS[e?.code] ?? 'Não consegui salvar o arquivo. Tente de novo.'; if (m) avisar(m, null, true); return false; }
}
/** iPhone e iPad: ao salvar, o sistema abre a própria lista de destinos. */
export const maca = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
/** Abre a folha de compartilhar do aparelho (Instagram, WhatsApp, Fotos), se ele aceitar o arquivo. */
export const podeCompartilhar = (blob, nome) => { try { return !naClaude && toque() && !!navigator.canShare?.({ files: [new File([blob], nome, { type: blob.type })] }); } catch (e) { return false; } };
export async function compartilhar(blob, nome) { try { await navigator.share({ files: [new File([blob], nome, { type: blob.type })] }); } catch (e) { if (e.name !== 'AbortError') avisar('O aparelho não deixou compartilhar. Use o botão de salvar.', null, true); } }
/** Data URL para Blob sem usar a rede. */
export function deUrl(u) { const i = u.indexOf(','), c = u.slice(5, i), tipo = c.split(';')[0] || 'application/octet-stream'; if (!/;base64/.test(c)) return new Blob([decodeURIComponent(u.slice(i + 1))], { type: tipo }); const b = atob(u.slice(i + 1)), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k); return new Blob([a], { type: tipo }); }
/** No toque não existe botão direito: segurar o dedo parado faz o mesmo. */
export function toqueLongo(e, alvo, fn) { if (e.pointerType === 'mouse') return; const x = e.clientX, y = e.clientY, outro = q => { if (q.pointerId !== e.pointerId) para(); }, para = () => { clearTimeout(t); for (const n of ['pointerup', 'pointercancel']) alvo.removeEventListener(n, para); alvo.removeEventListener('pointermove', move); alvo.removeEventListener('pointerdown', outro); }, move = q => { if (Math.hypot(q.clientX - x, q.clientY - y) > 9) para(); }, t = setTimeout(() => { para(); navigator.vibrate?.(12); fn(x, y); }, 480); for (const n of ['pointerup', 'pointercancel']) alvo.addEventListener(n, para); alvo.addEventListener('pointermove', move); alvo.addEventListener('pointerdown', outro); }
export function baixar(blob, nome) { const u = URL.createObjectURL(blob); el('a', { href: u, download: nome }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
export const nomeArquivo = (s, ext) => (String(s || 'video').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'video') + '.' + ext;
export const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
