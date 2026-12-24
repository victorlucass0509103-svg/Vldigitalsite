/* Carrossel do topo da biblioteca: um template por vez, em tela larga, avançando quando o clipe termina. */
import { FORMATOS } from '../motor/composicao.js';
import { PREVIAS, infoDe } from '../biblioteca/vitrine.js';
import { el, icone, bi, seg, pequeno, calmo } from './dom.js';
import { video, automatico } from './clipes.js';

export class Destaque {
  constructor(app, itens, { usar, previa }) {
    Object.assign(this, { app, itens, usar, previa, i: -1, clipe: null, pausado: !automatico(app), fora: false, t0: 0 }); this.palco = el('div', { class: 'dest-m' }); this.texto = el('div', { class: 'dest-t' }); this.bp = bi('pausa', 'Pausar destaques', () => this.pausar(!this.pausado), { class: 'bi dest-pausa' });
    this.marcas = itens.map((m, k) => el('button', { type: 'button', 'aria-label': `Destaque ${k + 1}: ${m.nome}`, onclick: () => this.mostrar(k) }, el('i')));
    this.el = el('section', { class: 'dest', role: 'group', 'aria-roledescription': 'carrossel', 'aria-label': 'Templates em destaque' }, this.palco, el('div', { class: 'dest-v' }), this.texto, el('div', { class: 'dest-p' }, this.marcas, this.bp));
    this.obs = new IntersectionObserver(([e]) => { this.fora = !e.isIntersecting; this.estado(); }, { threshold: 0.15 }); this.obs.observe(this.el); let x = null; this.el.addEventListener('pointerdown', e => { x = e.pointerType === 'mouse' ? null : e.clientX; }); this.el.addEventListener('pointerup', e => { if (x === null) return; const d = e.clientX - x; x = null; if (Math.abs(d) > 50) this.mostrar(this.i + (d < 0 ? 1 : -1)); });
    this.passo = this.passo.bind(this); this.pausar(this.pausado); this.mostrar(0);
  }
  mostrar(k) {
    const n = this.itens.length; this.i = (k + n) % n; const m = this.itens[this.i], p = PREVIAS[m.id] || {}, F = FORMATOS[m.formato], cenas = infoDe(m).cenas, velho = this.palco.lastElementChild, nome = pequeno() ? (p.r ? `r-${m.id}` : m.id) : p.g ? `g-${m.id}` : m.id;
    this.solta(); const camada = el('div', { class: 'dest-c', style: `--fundo:${p.m || '#0c0e14'}` }, el('img', { src: `miniaturas/${m.id}.webp`, alt: '' })); this.palco.append(camada); if (velho) setTimeout(() => velho.remove(), 900); this.t0 = performance.now();
    if (p.p && !calmo()) { const v = this.clipe = video(nome, { t: 0, loop: false }); v.addEventListener('playing', () => { if (this.clipe === v) camada.classList.add('com-clipe'); }, { once: true }); v.addEventListener('ended', () => { if (this.clipe === v) this.mostrar(this.i + 1); }); v.addEventListener('error', () => { if (this.clipe === v) this.clipe = null; }, { once: true }); camada.append(v); v.pronto.then(() => this.estado()).catch(() => { if (this.clipe === v) this.clipe = null; }); }
    this.texto.replaceChildren(el('p', { class: 'dest-cat' }, m.cat), el('h1', {}, m.nome), el('p', { class: 'dest-d' }, m.desc), el('p', { class: 'dest-f' }, [F.prop, seg(m.dur), cenas > 1 && `${cenas} cenas`].filter(Boolean).join('  ·  ')), el('div', { class: 'dest-a' }, el('button', { type: 'button', class: 'bt pri', onclick: () => this.usar(m) }, 'USE TEMPLATE'), el('button', { type: 'button', class: 'bt vidro', onclick: () => this.previa(m) }, icone('play', 14), 'PREVIEW'))); this.texto.classList.remove('entra'); void this.texto.offsetWidth; this.texto.classList.add('entra');
    this.marcas.forEach((b, j) => { b.setAttribute('aria-current', String(j === this.i)); b.firstChild.style.transform = `scaleX(${j < this.i ? 1 : 0})`; }); this.estado();
  }
  estado() { const vai = !this.pausado && !this.fora && this.el.isConnected !== false; cancelAnimationFrame(this.q); if (this.clipe) (vai ? this.clipe.play().catch(() => {}) : this.clipe.pause()); if (vai) { this.ant = performance.now(); this.q = requestAnimationFrame(this.passo); } }
  passo() { const v = this.clipe, agora = performance.now(); let p; if (v && v.duration) p = v.currentTime / v.duration; else { this.parado = (this.parado || 0) + agora - this.ant; p = Math.min(1, (agora - this.t0) / 7000); if (p >= 1 && !v) { this.mostrar(this.i + 1); return; } } this.ant = agora; this.marcas[this.i].firstChild.style.transform = `scaleX(${p})`; this.q = requestAnimationFrame(this.passo); }
  pausar(v) { this.pausado = v; this.bp.replaceChildren(icone(v ? 'play' : 'pausa', 14)); this.bp.title = v ? 'Continuar destaques' : 'Pausar destaques'; this.bp.setAttribute('aria-label', this.bp.title); this.estado(); }
  solta() { const v = this.clipe; this.clipe = null; if (v) { v.pause(); setTimeout(() => { v.removeAttribute('src'); v.load(); }, 950); } }
  destruir() { cancelAnimationFrame(this.q); this.obs.disconnect(); this.solta(); this.pausado = true; }
}
