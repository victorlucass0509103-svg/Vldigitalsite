/* Janela de prévia: a página de cada template. Começa pelo clipe, na hora, e passa para a composição 3D de verdade assim que ela fica pronta (no celular, quando a pessoa muda algo).
   Dá para experimentar o próprio texto, as cores, a marca e o formato antes de abrir; USE TEMPLATE leva tudo isso para o editor. */
import { PALETAS } from '../biblioteca/paletas.js';
import { FORMATOS } from '../motor/composicao.js';
import { PREVIAS, infoDe, textosDe, parecidos } from '../biblioteca/vitrine.js';
import { el, icone, bi, seg, chips, calmo, soLetras, pequeno } from './dom.js';
import { video, temClipe, pararTodos } from './clipes.js';
import { favorito } from './cartao.js';
import { formMarca } from './marca-form.js';

export function abrirPrevia(app, m0, usar, { lista = [], duplicar } = {}) {
  let m, est, vivo = false, pedindo = 0, clipe = null, rodando = true, quadro = 0, espera = 0, fechado = false; const itens = lista.length ? lista : [m0];
  const d = el('dialog', { class: 'janela prev', onclose: () => { fechado = true; cancelAnimationFrame(quadro); clearTimeout(espera); app.previa.parar(); soltaClipe(); d.remove(); }, onpointerdown: e => { if (e.target === d) d.close(); } }); d.tabIndex = -1;
  const palco = el('div', { class: 'pv-palco' }), tempo = el('span', { class: 'mono' }), bt = bi('pausa', 'Pausar', () => rodar(!rodando), { class: 'bi grande' }), barra = el('input', { type: 'range', min: 0, step: 0.01, value: 0, 'aria-label': 'Posição no tempo', oninput: e => { rodar(false); ir(+e.target.value); } });
  const ant = bi('voltar', 'Template anterior (←)', () => pular(-1), { class: 'bi prev-nav ant' }), prox = bi('direita', 'Próximo template (→)', () => pular(1), { class: 'bi prev-nav prox' }), lado = el('aside', { class: 'pv-d' }), pe = el('footer', { class: 'prev-pe' });
  d.append(el('div', { class: 'prev-g' }, el('section', { class: 'prev-e' }, palco, ant, prox, el('div', { class: 'pv-barra' }, bt, barra, tempo)), el('div', { class: 'prev-d' }, bi('x', 'Fechar', () => d.close(), { class: 'bi prev-x' }), lado, pe)));

  /* ---- reprodução: clipe ou composição viva ---- */
  const D = () => (vivo ? app.previa.ativa?.comp.duracao : clipe?.duration) || m.dur, agora = () => (vivo ? app.previa.ativa?.t : clipe?.currentTime) || 0;
  const pinta = () => { const t = agora(), T = D(); barra.max = T; if (document.activeElement !== barra || rodando) barra.value = t; barra.style.setProperty('--p', `${t / T * 100}%`); tempo.textContent = `${t.toFixed(1).replace('.', ',')} / ${seg(m.dur)}`; }, ciclo = () => { if (fechado) return; pinta(); quadro = requestAnimationFrame(ciclo); };
  const rodar = v => { rodando = v; if (app.previa.ativa) app.previa.ativa.rodando = v; if (clipe && !vivo) (v ? clipe.play().catch(() => {}) : clipe.pause()); bt.replaceChildren(icone(v ? 'pausa' : 'play')); bt.title = v ? 'Pausar' : 'Tocar'; bt.setAttribute('aria-label', bt.title); }, ir = t => { if (vivo) app.previa.ir(t); else if (clipe) clipe.currentTime = t; };
  const soltaClipe = () => { if (!clipe) return; const v = clipe; clipe = null; v.pause(); v.removeAttribute('src'); v.load(); v.remove(); };
  const comp = () => { const c = app.compDe(m); c.formato = est.formato; if (est.marca && app.marca) app.pintarMarca(c); else if (est.paleta) c.paleta = { ...est.paleta }; for (const [k, t] of est.textos) { const [i, campo] = k.split(':'); c.camadas[+i].props[campo] = t; } return c; };
  /** Passa para a composição de verdade no mesmo instante em que o clipe está. */
  const viver = async () => {
    const vez = ++pedindo, t = agora(); palco.classList.add('carregando'); palco.style.setProperty('--prop', `${FORMATOS[est.formato].W}/${FORMATOS[est.formato].H}`); await new Promise(r => setTimeout(r, 0)); if (vez !== pedindo || fechado) return;
    const a = await app.previa.tocar(comp, palco, { formato: est.formato, qualidade: 'media', t, rodando }); if (vez !== pedindo || fechado) return; palco.classList.remove('carregando'); if (a) { vivo = true; clipe?.pause(); }
  };
  const mudou = (ms = 0) => { clearTimeout(espera); espera = setTimeout(viver, ms); };

  /* ---- conteúdo de um template ---- */
  const secao = (rot, ...f) => el('section', { class: 'prev-s' }, el('h3', {}, rot), ...f);
  function mostrar(novo) {
    pedindo++; clearTimeout(espera); app.previa.parar(); soltaClipe(); vivo = false; m = novo; est = { formato: m.formato, paleta: null, marca: !!(app.naMarca && app.marca), textos: new Map() }; const info = infoDe(m), p = PREVIAS[m.id] || {}, F = FORMATOS[m.formato], base = m.pal?.a ? { ...PALETAS[0][1], ...m.pal } : m.comp?.paleta || PALETAS[0][1];
    d.setAttribute('aria-label', m.nome); d.style.setProperty('--fundo', p.m || '#11141b'); palco.style.setProperty('--prop', `${F.W}/${F.H}`); palco.replaceChildren(el('img', { src: m.mini || `miniaturas/${m.id}.webp`, alt: '' })); palco.classList.remove('com-clipe', 'carregando');
    const i = itens.indexOf(m); ant.hidden = i <= 0; prox.hidden = i < 0 || i >= itens.length - 1;
    const pals = el('div', { class: 'pals' }), pintaPals = () => pals.replaceChildren(...[['Original', base, true], ...PALETAS].map(([nome, q, orig]) => el('button', { type: 'button', class: 'pal', title: nome, 'aria-label': `Paleta ${nome}`, 'aria-pressed': !est.marca && (orig ? !est.paleta : est.paleta === q), onclick: () => { est.paleta = orig ? null : q; est.marca = false; pintaPals(); mudou(); } }, ['f', 'a', 'b', 'c'].map(k => el('i', { style: `background:${q[k] || '#888'}` })))));
    const btMarca = el('button', { type: 'button', class: 'bt largo marca-b', onclick: async () => { if (!app.marca && !(await formMarca(app))) return; est.marca = !est.marca; pintaMarca(); pintaPals(); mudou(); } }), pintaMarca = () => { btMarca.setAttribute('aria-pressed', est.marca); btMarca.replaceChildren(app.marca ? el('i', { class: 'bola', style: `background:${app.marca.cor}` }) : icone('marca', 16), app.marca ? (est.marca ? `Nas cores de ${app.marca.nome}` : `Pintar com ${app.marca.nome}`) : 'Ver com a minha marca'); }; pintaMarca(); pintaPals();
    const campos = textosDe(m).map(t => { const id = `pv-t${t.i}`; return el('div', { class: 'cp' }, el('label', { htmlFor: id }, t.nome), el('input', { type: 'text', id, value: t.valor.replace(/\n/g, ' '), onkeydown: soLetras, oninput: e => { est.textos.set(`${t.i}:${t.campo}`, e.target.value); mudou(260); } })); });
    const viz = parecidos(m, 6);
    lado.replaceChildren(...[el('header', {}, el('p', { class: 'mod-cat' }, m.cat), el('h2', {}, m.nome), el('p', { class: 'pv-desc' }, m.desc)),
      el('dl', { class: 'ficha' }, ...[['Duração', seg(m.dur)], ['Proporção original', F.prop], info.cenas > 1 && ['Cenas', String(info.cenas)], ['Camadas editáveis', String(info.camadas)]].filter(Boolean).map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b)))),
      campos.length ? secao('Teste com o seu texto', ...campos, textosDe(m).some(t => /\*/.test(t.valor)) ? el('p', { class: 'dica' }, 'O que fica entre *asteriscos* sai na cor de destaque.') : '') : null, secao('Cores', pals, btMarca), secao('Formato', chips(Object.entries(FORMATOS).map(([k, f]) => [k, f.prop]), { valor: () => est.formato, mudar: f => { est.formato = f; mudou(); }, rot: 'Formato' }).el),
      viz.length ? secao('Combina com este', el('div', { class: 'viz' }, viz.map(x => el('button', { type: 'button', title: x.nome, onclick: () => mostrar(x) }, el('img', { src: `miniaturas/${x.id}.webp`, alt: '', loading: 'lazy' }), el('span', {}, x.nome))))) : null].filter(Boolean)); lado.scrollTop = 0; lado.parentElement.scrollTop = 0; d.scrollTop = 0;
    pe.replaceChildren(...[el('button', { type: 'button', class: 'bt pri', onclick: () => { const c = comp(); d.close(); usar(m, c); } }, 'USE TEMPLATE'), duplicar && el('button', { type: 'button', class: 'bt', title: 'Criar uma cópia em Meus templates', onclick: () => duplicar(m) }, icone('copiar', 16), 'DUPLICATE'), favorito(app, m.id, m.nome, 'bt fav-b')].filter(Boolean));
    rodar(!calmo() || !temClipe(m.id));
    if (!m.comp && temClipe(m.id) && !est.marca) { clipe = video(m.id, { t: p.t }); const v = clipe; v.addEventListener('playing', () => { if (clipe === v) palco.classList.add('com-clipe'); }, { once: true }); palco.append(v); v.pronto.then(() => { if (clipe === v && rodando) v.play().catch(() => {}); }).catch(() => {}); if (app.webgl === '' && !pequeno()) mudou(500); /* no celular o clipe basta, e poupa bateria: a composição viva entra quando a pessoa muda algo */ } else mudou();
  }
  const pular = q => { const i = itens.indexOf(m) + q; if (itens[i]) mostrar(itens[i]); };

  d.addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return; if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); rodar(!rodando); } if (e.target.type === 'range') return; if (e.key === 'ArrowLeft') pular(-1); if (e.key === 'ArrowRight') pular(1); });
  let toque = null; palco.addEventListener('pointerdown', e => { toque = { x: e.clientX, y: e.clientY }; }); palco.addEventListener('pointerup', e => { if (!toque) return; const dx = e.clientX - toque.x, dy = e.clientY - toque.y; toque = null; if (Math.abs(dx) > 56 && Math.abs(dy) < 60 && e.pointerType !== 'mouse') pular(dx < 0 ? 1 : -1); else if (Math.hypot(dx, dy) < 8) rodar(!rodando); });
  pararTodos(); document.body.append(d); mostrar(m0); d.showModal(); d.focus(); ciclo(); return d;
}
