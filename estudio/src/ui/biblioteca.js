/* Biblioteca: início com destaque e trilhos, listas com filtros, favoritos, templates próprios e projetos. */
import { MODELOS, CENAS, CATEGORIAS as TODAS } from '../biblioteca/modelos.js';
import { FORMATOS } from '../motor/composicao.js';
import { PREVIAS, OBJETIVOS, capaDe, COLECOES, ORDENS, CORES, TONS, DURACOES, COM, doObjetivo, destaques, filtrar, buscar } from '../biblioteca/vitrine.js';
import { el, icone, bi, botao, seg, menu, janela, avisar, chips, toque, pequeno, naClaude } from './dom.js';
import { cartao, mural, trilho } from './cartao.js';
import { abrirPrevia } from './previa-janela.js';
import { formMarca } from './marca-form.js';
import { Destaque } from './destaque.js';
import { pararTodos, automatico } from './clipes.js';

const CATEGORIAS = TODAS.filter(c => MODELOS.some(m => m.cat === c));
const n0 = (n, s, p) => `${n} ${n === 1 ? s : p}`, espera = ms => new Promise(r => setTimeout(r, ms));
const NOTAS = { 'Full Commercials': 'Anúncios inteiros, com várias cenas, cortes de câmera e chamada final.', '3D Typography': 'Letras com volume, material e luz de verdade.', 'Logo Reveal': 'Assinaturas de marca. Sua logo entra sozinha.', 'Liquid Glass': 'Vidro, refração e transparência.', 'Chrome & Metal': 'Metal polido, reflexo e peso.', 'Abstract 3D': 'Formas em movimento para abertura e fundo.', 'Product Advertising': 'Produto em destaque, oferta e chamada.', 'Cinematic Titles': 'Aberturas com cara de cinema.', 'Kinetic Typography': 'A palavra é a cena.', 'Sci-Fi HUD': 'Interfaces, miras e painéis.', Cyberpunk: 'Neon, chuva e falha digital.', 'Space Animation': 'Planetas, órbitas e viagem espacial.', 'Particle Effects': 'Milhares de partículas com forma.', 'Isometric Worlds': 'Mundos em miniatura.', 'Social Media Motion': 'Prontos para Reels, Stories e feed.', 'Corporate Motion': 'Números, marcos e apresentação.', 'Luxury Branding': 'Ouro, mármore e pouca pressa.' };
export function quando(t) { const s = (Date.now() - t) / 1000; if (s < 60) return 'agora'; if (s < 3600) return `há ${Math.floor(s / 60)} min`; if (s < 86400) return `há ${Math.floor(s / 3600)} h`; if (s < 172800) return 'ontem'; return new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }); }
const semFiltro = () => ({ fmt: '', tom: '', cor: '', dur: '', com: new Set() }), quantos = f => +!!f.fmt + !!f.tom + !!f.cor + !!f.dur + f.com.size;

/** Repinta as capas com a marca da pessoa, uma por vez, só as que aparecem. */
class Pintor {
  constructor(app) { Object.assign(this, { app, feitas: new Map(), fila: [], ativo: false }); this.obs = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; this.obs.unobserve(e.target); this.fila.push(e.target); this.rodar(); }), { rootMargin: '240px' }); }
  cuidar(c, m) { c.modelo = m; c.classList.add('pintando'); this.obs.observe(c); }
  async rodar() {
    if (this.ativo) return; this.ativo = true;
    while (this.fila.length) {
      const { app } = this, c = this.fila.shift(), m = c.modelo; if (!c.isConnected || !app.naMarca || !app.marca) continue; if (app.previa.ativa) { this.fila.unshift(c); await espera(250); continue; }
      const k = [m.id, app.marca.cor, app.marca.nome, app.marca.logo].join('|'); let u = this.feitas.get(k); if (!u) { u = await app.previa.miniatura(app.compVista(m), PREVIAS[m.id]?.t ?? m.capa ?? m.dur / 2, 640).catch(() => null); if (!u) { if (!app.previa.ativa) { c.classList.remove('pintando'); continue; } this.fila.unshift(c); continue; } this.feitas.set(k, u); }
      const img = c.querySelector('img'); if (img) img.src = u; c.classList.remove('pintando'); await espera(0);
    } this.ativo = false;
  }
}

export class Biblioteca {
  constructor(app) { Object.assign(this, { app, sec: 'inicio', busca: '', f: semFiltro(), ordem: 'destaque', rolagem: {} }); this.pintor = new Pintor(app); }
  async montar(raiz) {
    const { app } = this; this.raiz = raiz; await this.carregar(); const novo = e => { const r = e.currentTarget.getBoundingClientRect(); menu(Math.max(8, r.right - 250), r.bottom + 6, Object.entries(FORMATOS).map(([k, f]) => [`${f.nome} ${f.prop} · ${f.uso}`, () => app.novo(k), { ic: 'mais' }])); };
    this.campo = el('input', { type: 'search', placeholder: pequeno() ? 'Buscar templates' : 'Buscar: site, oferta, logo, neon…', 'aria-label': 'Buscar templates e cenas', value: this.busca, enterKeyHint: 'search', oninput: e => { this.busca = e.target.value; this.main.scrollTop = 0; this.pintar(); } }); this.bMarca = el('button', { type: 'button', class: 'bt marca-t', onclick: () => this.alternarMarca() });
    this.nav = el('nav', { class: 'bib-nav', 'aria-label': 'Biblioteca' }); this.main = el('main', { class: 'bib-main', id: 'conteudo', tabIndex: -1 }); this.abas = el('nav', { class: 'bib-abas', 'aria-label': 'Navegação' });
    const mais = bi('pontos', 'Mais ações', e => { const r = e.currentTarget.getBoundingClientRect(); menu(r.right - 240, r.bottom + 6, [['Importar projeto', () => app.importar(), { ic: 'enviar' }], [app.naMarca ? 'Voltar às cores originais' : 'Ver com a minha marca', () => this.alternarMarca(), { ic: 'marca' }], ['Editar minha marca', () => this.editarMarca(), { ic: 'ajustes' }], !naClaude && ['Modo rápido (2D)', () => { location.href = 'rapido.html'; }, { ic: 'raio' }]].filter(Boolean)); }, { class: 'bi so-cel-b' });
    raiz.replaceChildren(el('div', { class: 'bib' }, el('header', { class: 'topo' }, el('button', { type: 'button', class: 'marca-x', title: 'Início', 'aria-label': 'Motion Studio X, início', onclick: () => this.ir('inicio') }, icone('raio', 18), el('div', {}, el('strong', {}, 'MOTION STUDIO X'), el('span', {}, 'Professional Motion Design Suite'))), el('label', { class: 'busca' }, icone('busca', 17), this.campo, el('kbd', {}, '/')),
      el('div', { class: 'topo-d' }, naClaude && el('claude-share'), this.bMarca, botao('Importar', () => app.importar(), { title: 'Abrir um arquivo de projeto', class: 'so-larga' }, 'enviar'), !naClaude && el('a', { class: 'bt so-larga', href: 'rapido.html', title: 'O estúdio original, em 2D, com formulário por cena' }, icone('raio', 16), 'Modo rápido'), botao('Novo projeto', novo, { class: 'pri novo-b' }, 'mais'), mais)), this.nav, this.main, this.abas));
    this.teclas ||= e => { if (e.key === '/' && app.tela === this && !document.querySelector('dialog[open]') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); this.campo.focus(); } }; document.addEventListener('keydown', this.teclas); this.main.addEventListener('scroll', () => { this.rolagem[this.chave()] = this.main.scrollTop; }, { passive: true }); this.lerMarca(); this.pintar(true);
  }
  chave() { return this.busca.trim() ? 'busca' : this.sec; }
  async carregar() { const B = window.Banco, l = async s => { try { return await B.listar(s); } catch (e) { this.erroBanco = e; return []; } }; [this.projetos, this.meus, this.antigos] = (await Promise.all([l('composicoes'), l('meusModelos'), l('projetos')])).map((lista, i) => lista.filter(r => (i < 2 ? Array.isArray(r?.comp?.camadas) : Array.isArray(r?.cenas)))) /* um registro estragado não derruba a tela */; this.projetos.sort((a, b) => b.alterado - a.alterado); this.meus.sort((a, b) => b.criado - a.criado); this.antigos.sort((a, b) => (b.alterado || 0) - (a.alterado || 0)); }
  /** Vai para uma seção. O endereço acompanha, para o botão voltar do celular funcionar. */
  ir(s, { anotar = true } = {}) { if (s !== this.sec) this.f = semFiltro(); this.sec = s; this.busca = this.campo.value = ''; this.app.previa.parar(); if (anotar) this.app.endereco('pushState', s === 'inicio' ? location.pathname + location.search : `#b=${encodeURIComponent(s)}`); this.rolagem[s] = 0; this.pintar(); this.main.scrollTop = 0; }

  /* ---- marca ---- */
  lerMarca() { const { app } = this, m = app.marca; this.bMarca.setAttribute('aria-pressed', !!app.naMarca); this.bMarca.title = 'Mostra todos os templates com as suas cores, seu nome e sua logo'; this.bMarca.replaceChildren(m ? el('i', { class: 'bola', style: `background:${m.cor}` }) : icone('marca', 16), app.naMarca ? 'Na minha marca' : 'Ver com a minha marca'); }
  async alternarMarca() { const { app } = this; if (!app.naMarca && !app.marca && !(await formMarca(app))) return; app.naMarca = !app.naMarca; this.lerMarca(); this.pintar(true); }
  async editarMarca() { if (!(await formMarca(this.app))) return; this.lerMarca(); this.pintar(true); }

  /* ---- navegação ---- */
  navegar() {
    const q = this.busca.trim(), it = (id, rot, n, ic) => el('button', { type: 'button', 'data-s': id, 'aria-current': !q && this.sec === id ? 'page' : undefined, onclick: () => this.ir(id) }, ic && icone(ic, 17), el('span', {}, rot), n !== undefined && el('i', {}, String(n)));
    this.nav.replaceChildren(it('inicio', 'Início', undefined, 'casa'), it('favoritos', 'Favoritos', this.app.favoritos.size || undefined, 'coracao'), it('projetos', 'Meus projetos', this.projetos.length + this.antigos.length || undefined, 'pasta'), it('meus', 'Meus templates', this.meus.length || undefined, 'estrela'), el('h2', {}, 'Explorar'), it('todos', 'Todos os templates', MODELOS.length, 'grade'), it('cenas', 'Cenas cinematográficas', CENAS.length, 'cena'), el('h2', {}, 'Categorias'), ...CATEGORIAS.map(c => it(c, c, MODELOS.filter(m => m.cat === c).length)));
    const aba = (id, rot, ic, ativa) => el('button', { type: 'button', 'data-aba': id, 'aria-current': ativa ? 'page' : undefined, onclick: () => this.ir(id) }, icone(ic, 21), el('span', {}, rot)), s = q ? 'todos' : this.sec; this.abas.replaceChildren(aba('inicio', 'Início', 'casa', s === 'inicio'), aba('todos', 'Explorar', 'bussola', !['inicio', 'favoritos', 'projetos', 'meus'].includes(s)), aba('favoritos', 'Favoritos', 'coracao', s === 'favoritos'), aba('projetos', 'Meus', 'pasta', ['projetos', 'meus'].includes(s)));
  }
  acoes(lista) { const { app } = this, usar = (m, c) => app.usar(m, c || app.compVista(m)), duplicar = m => this.duplicar(m), previa = m => abrirPrevia(app, m, usar, { lista, duplicar }); return { usar, previa, duplicar }; }
  /** Cartões de uma lista, já na marca da pessoa quando ela pede. */
  cartoes(lista, op = {}) { const a = this.acoes(lista); return lista.map(m => { const c = cartao(this.app, m, { ...a, ...op }); if (this.app.naMarca && this.app.marca) this.pintor.cuidar(c, m); return c; }); }
  pintar(manter = false) {
    const y = manter ? this.rolagem[this.chave()] || 0 : 0; this.destaque?.destruir(); this.destaque = null; pararTodos(); this.pintor.fila = []; this.navegar(); const q = this.busca.trim(), s = this.sec;
    if (q) this.telaBusca(q); else if (s === 'inicio') this.telaInicio(); else if (s === 'projetos') this.telaProjetos(); else if (s === 'meus') this.telaMeus(); else this.telaLista();
    if (y) requestAnimationFrame(() => requestAnimationFrame(() => { this.main.scrollTop = y; }));
  }

  /* ---- telas ---- */
  bloco(titulo, nota, corpo, sec, n) { return el('section', { class: 'bl' }, el('header', {}, el('div', {}, el('h2', {}, titulo), nota && el('p', {}, nota)), sec && el('button', { type: 'button', class: 'mais-t', onclick: () => this.ir(sec) }, n ? `Ver ${n}` : 'Ver tudo', icone('direita', 14))), corpo); }
  telaInicio() {
    const { app } = this, a = this.acoes(destaques()), ps = []; if (app.naMarca && app.marca) ps.push(this.faixaMarca()); else { this.destaque = new Destaque(app, destaques(), a); ps.push(this.destaque.el); }
    if (this.projetos.length) ps.push(this.bloco('Continuar de onde parou', '', trilho(this.projetos.slice(0, 10).map(p => this.projeto(p)), { nome: 'projetos' }), 'projetos', this.projetos.length > 4 ? this.projetos.length : 0));
    ps.push(this.bloco('O que você quer criar?', '', el('div', { class: 'objs-g' }, OBJETIVOS.map(o => el('button', { type: 'button', class: 'obj', 'data-uso': o.id, onclick: () => this.ir('uso:' + o.id) }, el('img', { src: `miniaturas/${capaDe(o)}.webp`, alt: '', loading: 'lazy' }), icone(o.ic, 20), el('strong', {}, o.rot))))));
    for (const c of COLECOES) { const its = c.itens(); if (its.length < 2) continue; const alto = its.every(m => ['v', 'r'].includes(m.formato)), l = trilho(this.cartoes(its.slice(0, 16)), { grande: c.grande, nome: c.nome }); if (alto) l.firstChild.classList.add('alto'); ps.push(this.bloco(c.nome, c.nota, l, c.sec, its.length > 3 ? its.length : 0)); }
    ps.push(this.bloco('Explore por categoria', '', el('div', { class: 'cats-g' }, CATEGORIAS.map(c => { const ms = MODELOS.filter(m => m.cat === c); return el('button', { type: 'button', class: 'cat-b', onclick: () => this.ir(c) }, el('span', { class: 'cat-i' }, ms.slice(0, 3).map(m => el('img', { src: `miniaturas/${m.id}.webp`, alt: '', loading: 'lazy' }))), el('strong', {}, c), el('small', {}, n0(ms.length, 'template', 'templates'))); }))));
    ps.push(el('footer', { class: 'bib-fim' }, el('button', { type: 'button', class: 'bt grande-b', onclick: () => this.ir('todos') }, `Ver os ${MODELOS.length} templates`)));
    this.main.replaceChildren(el('div', { class: 'bib-c inicio' }, ps));
  }
  faixaMarca() { const { app } = this, m = app.marca; return el('section', { class: 'fx-marca', style: `--cor:${m.cor}` }, el('div', {}, el('p', {}, 'Biblioteca na sua marca'), el('h1', {}, m.nome), el('p', { class: 'fx-n' }, 'As capas estão sendo repintadas com as suas cores, seu nome e sua logo. Ao usar um template, ele já abre assim.')), el('div', { class: 'acoes' }, botao('Editar marca', () => this.editarMarca(), { class: 'vidro' }, 'ajustes'), botao('Ver cores originais', () => this.alternarMarca(), { class: 'vidro' }))); }
  telaLista() {
    const s = this.sec, uso = /^uso:(.+)$/.exec(s)?.[1], ob = uso && OBJETIVOS.find(o => o.id === uso); let itens, titulo, nota = '';
    if (s === 'cenas') { itens = CENAS; titulo = 'Cenas cinematográficas'; nota = 'Câmera, luz, objetos, materiais e animação já configurados. Comece por uma e acrescente o seu conteúdo.'; } else if (s === 'favoritos') { itens = [...this.meus, ...MODELOS, ...CENAS].filter(m => this.app.favoritos.has(m.id)); titulo = 'Favoritos'; nota = 'Ficam guardados neste aparelho.'; } else if (ob) { itens = doObjetivo(uso); titulo = ob.rot; } else if (CATEGORIAS.includes(s)) { itens = MODELOS.filter(m => m.cat === s); titulo = s; nota = NOTAS[s] || ''; } else { itens = MODELOS; titulo = 'Todos os templates'; nota = 'Cada um é um projeto de verdade: troque texto, logo, cores, materiais e câmera.'; }
    if (s === 'favoritos' && !itens.length) { this.main.replaceChildren(el('div', { class: 'bib-c' }, this.cabeca(titulo, ''), this.vazio('coracao', 'Nenhum favorito ainda', 'Toque no coração de qualquer template para encontrar rápido depois.', botao('Ver templates', () => this.ir('todos'), { class: 'pri' })))); return; }
    this.lista(titulo, nota, itens, s === 'todos' || CATEGORIAS.includes(s));
  }
  telaBusca(q) { const { itens, aprox } = buscar([...this.meus, ...MODELOS, ...CENAS], q); if (itens.length) { this.lista(aprox ? `Parecidos com “${q}”` : `Resultados para “${q}”`, aprox ? 'Nada tem exatamente isso. Estes são os que chegam mais perto.' : '', itens, false); return; } this.main.replaceChildren(el('div', { class: 'bib-c' }, this.cabeca(`Resultados para “${q}”`, ''), this.vazio('busca', 'Nada encontrado', 'Tente uma palavra mais simples ou uma destas:', el('div', { class: 'chips' }, ['site', 'agenda', 'oferta', 'logo', 'neon', 'ouro', 'depoimento', 'vertical'].map(t => el('button', { type: 'button', onclick: () => { this.busca = this.campo.value = t; this.pintar(); } }, t)))))); }
  cabeca(titulo, nota, n) { return el('header', { class: 'bib-cab' }, el('div', {}, el('h1', {}, titulo, n !== undefined && el('small', {}, String(n))), nota && el('p', {}, nota))); }
  vazio(ic, titulo, txt, ...acoes) { return el('div', { class: 'vazio' }, icone(ic, 30), el('strong', {}, titulo), el('p', {}, txt), ...acoes); }
  /** Lista com filtros, ordem e mural. */
  lista(titulo, nota, itens, comCats) {
    const { f } = this, corpo = el('div'), conta = el('small', {}), barra = el('div', { class: 'filtros' }), muda = () => { desenhar(); }, cab = el('header', { class: 'bib-cab' }, el('div', {}, el('h1', {}, titulo, conta), nota && el('p', {}, nota)), !pequeno() && el('label', { class: 'ord' }, 'Ordenar', this.controles(muda).ordem));
    const desenhar = () => {
      const l = filtrar(itens, f).slice().sort(ORDENS[this.ordem][1]), n = quantos(f); conta.textContent = l.length === itens.length ? String(l.length) : `${l.length} de ${itens.length}`; pararTodos(); barra.replaceChildren(...this.filtros(itens, muda, n));
      corpo.replaceChildren(l.length ? mural(this.cartoes(l), { min: pequeno() ? 150 : 268 }) : this.vazio('filtro', 'Nada com esses filtros', 'Afrouxe um deles para ver mais opções.', botao('Limpar filtros', () => { Object.assign(f, semFiltro()); muda(); }, { class: 'pri' })));
    }; const cats = comCats && el('div', { class: 'cats-c', role: 'group', 'aria-label': 'Categorias' }, [['todos', 'Tudo'], ...CATEGORIAS.map(c => [c, c]), ['cenas', 'Cenas']].map(([k, r]) => el('button', { type: 'button', 'aria-pressed': String(this.sec === k), onclick: () => this.ir(k) }, r)));
    this.main.replaceChildren(el('div', { class: 'bib-c' }, [cab, cats, barra, corpo].filter(Boolean))); desenhar(); cats && requestAnimationFrame(() => cats.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' }));
  }
  /** Os mesmos controles servem à barra do computador e à folha do celular. */
  controles(muda) {
    const { f } = this, fmt = el('div', { class: 'chips fmt-c', role: 'group', 'aria-label': 'Formato' }, [['', 'Todos'], ...Object.entries(FORMATOS).map(([k, x]) => [k, x.prop])].map(([k, r]) => el('button', { type: 'button', 'data-v': k, 'aria-pressed': String(f.fmt === k), onclick: () => { f.fmt = k; muda(); } }, k && el('i', { class: 'prop', style: `aspect-ratio:${FORMATOS[k].W}/${FORMATOS[k].H}` }), r)));
    const sel = (rot, k, op) => el('select', { class: 'fino', 'aria-label': rot, onchange: e => { f[k] = e.target.value; muda(); } }, el('option', { value: '' }, rot), Object.entries(op).map(([v, r]) => el('option', { value: v, selected: f[k] === v }, Array.isArray(r) ? r[0] : r)));
    const cores = el('div', { class: 'cores-c', role: 'group', 'aria-label': 'Cor' }, Object.entries(CORES).map(([k, [r, c]]) => el('button', { type: 'button', title: r, 'aria-label': r, 'aria-pressed': String(f.cor === k), style: `--c:${c}`, onclick: () => { f.cor = f.cor === k ? '' : k; muda(); } })));
    const com = el('div', { class: 'chips', role: 'group', 'aria-label': 'Precisa ter' }, Object.entries(COM).map(([k, r]) => el('button', { type: 'button', 'aria-pressed': String(f.com.has(k)), onclick: () => { if (f.com.has(k)) f.com.delete(k); else f.com.add(k); muda(); } }, r)));
    const ordem = el('select', { class: 'fino', 'aria-label': 'Ordenar', onchange: e => { this.ordem = e.target.value; muda(); } }, Object.entries(ORDENS).map(([k, [r]]) => el('option', { value: k, selected: this.ordem === k }, r))); return { fmt, tom: sel('Estilo', 'tom', TONS), dur: sel('Duração', 'dur', DURACOES), cores, com, ordem };
  }
  filtros(itens, muda, n) {
    const { f } = this, limpar = n > 0 && botao('Limpar', () => { Object.assign(f, semFiltro()); muda(); }, { class: 'fino limpa' }, 'x'); if (!pequeno()) { const c = this.controles(muda); return [c.fmt, c.tom, c.dur, c.cores, c.com, limpar].filter(Boolean); }
    return [botao(n ? `Filtros · ${n}` : 'Filtros', () => { const caixa = el('div', { class: 'folha-f' }), ver = el('button', { type: 'button', class: 'bt pri largo', onclick: () => d.close() }), refaz = () => { muda(); monta(); }, monta = () => { const c = this.controles(refaz); caixa.replaceChildren(...[['Formato', c.fmt], ['Estilo', c.tom], ['Cor', c.cores], ['Duração', c.dur], ['Precisa ter', c.com]].map(([r, e]) => el('div', { class: 'cp' }, el('span', { class: 'rot' }, r), e))); ver.textContent = `Ver ${n0(filtrar(itens, f).length, 'template', 'templates')}`; }, d = janela('Filtros', el('div', {}, caixa, ver), { classe: 'folha' }); monta(); }, { class: n ? 'com' : '' }, 'filtro'), limpar, el('span', { class: 'esp' }), this.controles(muda).ordem].filter(Boolean);
  }
  segmentos(ativo) { return el('div', { class: 'abas seg-b', role: 'tablist' }, [['projetos', 'Projetos', this.projetos.length + this.antigos.length], ['meus', 'Templates', this.meus.length]].map(([k, r, n]) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(k === ativo), onclick: () => this.ir(k) }, r, n ? el('small', {}, String(n)) : null))); }
  telaMeus() {
    const extras = m => [['Editar este template', () => this.app.editarModelo(m), { ic: 'ajustes' }], ['Renomear', () => this.renomear(m, 'meusModelos'), { ic: 'texto' }], ['Baixar arquivo', () => this.app.baixarProjeto(m.comp), { ic: 'baixar' }], ['Apagar', () => this.apagar(m, 'meusModelos'), { ic: 'lixo', perigo: true }]];
    this.main.replaceChildren(el('div', { class: 'bib-c' }, this.segmentos('meus'), this.cabeca('Meus templates', 'Cópias suas. Mude à vontade: o original da biblioteca continua igual.', this.meus.length || undefined), this.meus.length ? mural(this.cartoes(this.meus, { extras }), { min: pequeno() ? 150 : 268 }) : this.vazio('estrela', 'Você ainda não tem templates próprios', 'Use DUPLICATE em qualquer template da biblioteca, ou “Salvar como template” no editor.', botao('Ver templates', () => this.ir('todos'), { class: 'pri' }))));
  }
  projeto(p) {
    const { app } = this, F = FORMATOS[p.comp.formato], abre = () => app.abrirProjeto(p.id), itens = () => [['Abrir', abre, { ic: 'play' }], ['Duplicar', async () => { await app.duplicarProjeto(p); await this.atualizar(); }, { ic: 'copiar' }], ['Renomear', () => this.renomear(p, 'composicoes'), { ic: 'texto' }], ['Salvar como template', async () => { await app.salvarComoModelo(p.comp, p.mini); await this.atualizar(); }, { ic: 'estrela' }], ['Baixar arquivo', () => app.baixarProjeto(p.comp), { ic: 'baixar' }], null, ['Apagar', () => this.apagar(p, 'composicoes'), { ic: 'lixo', perigo: true }]];
    return el('article', { class: 'mod proj', 'data-id': p.id, style: `--r:${(F.H / F.W).toFixed(4)}` }, el('div', { class: 'mod-tela', style: `--prop:${F.W}/${F.H}` }, p.mini ? el('img', { src: p.mini, alt: '', class: 'pronta' }) : el('span', { class: 'sem-mini' }, p.nome), el('button', { type: 'button', class: 'mod-abre', 'aria-label': `Abrir ${p.nome}`, onclick: abre }), el('div', { class: 'mod-num' }, el('span', { class: 'mod-fmt' }, F.prop), el('span', { class: 'mod-dur' }, seg(p.comp.duracao))), el('div', { class: 'mod-sobre' }, el('div', { class: 'mod-acoes' }, el('button', { type: 'button', class: 'bt pri', onclick: abre }, 'Abrir')))), el('div', { class: 'mod-info' }, el('div', {}, el('h3', {}, p.nome), el('p', { class: 'mod-cat' }, `Alterado ${quando(p.alterado)}`)), bi('pontos', 'Mais opções', e => { const r = e.currentTarget.getBoundingClientRect(); menu(r.right - 220, r.bottom + 4, itens()); }, { class: 'bi mini' })));
  }
  telaProjetos() {
    const { app } = this; this.main.replaceChildren(el('div', { class: 'bib-c' }, [this.segmentos('projetos'), this.cabeca('Meus projetos', 'Salvos só neste navegador, neste aparelho. Para levar a outro, baixe o arquivo do projeto e use Importar.', this.projetos.length || undefined), this.projetos.length ? mural(this.projetos.map(p => this.projeto(p)), { min: pequeno() ? 150 : 268 }) : this.erroBanco ? this.vazio('ajuda', 'Armazenamento bloqueado', `Este navegador não deixou guardar projetos (${this.erroBanco.message || this.erroBanco.name}). Baixe o arquivo antes de sair.`) : this.vazio('pasta', 'Nenhum projeto ainda', 'Escolha um template para começar. Tudo se salva sozinho enquanto você edita.', botao('Ver templates', () => this.ir('todos'), { class: 'pri' }), botao('Importar um projeto', () => app.importar(), {}, 'enviar')),
      this.antigos.length ? el('section', { class: 'antigos' }, el('h2', {}, 'Vídeos do Modo rápido'), el('p', {}, 'Continuam funcionando no Modo rápido. Se quiser, traga uma cópia para o editor novo.'), el('ul', {}, this.antigos.map(p => el('li', {}, el('strong', {}, p.nome), el('span', {}, `${n0(p.cenas.length, 'cena', 'cenas')} · ${quando(p.alterado || p.criado)}`), botao('Trazer para cá', () => app.converter(p)))))) : null].filter(Boolean)));
  }

  /* ---- ações ---- */
  async atualizar() { await this.carregar(); this.pintar(true); }
  async duplicar(m) { const r = await this.app.duplicarModelo(m); if (!r) return; await this.carregar(); if (this.sec === 'meus' && !this.busca) this.pintar(true); else this.navegar(); avisar(`Cópia de “${m.nome}” salva em Meus templates.`, { rot: 'Ver', fn: () => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); this.ir('meus'); } }); }
  renomear(r, loja) { const i = el('input', { type: 'text', value: r.nome, id: 'novo-nome' }), salva = async () => { const nome = i.value.trim(); if (!nome) return; r.nome = nome; if (r.comp) r.comp.nome = nome; await window.Banco.salvar(loja, r); d.close(); await this.atualizar(); }, d = janela('Renomear', el('form', { class: 'form', onsubmit: e => { e.preventDefault(); salva(); } }, el('label', { htmlFor: 'novo-nome' }, 'Nome'), i, el('div', { class: 'jan-pe' }, botao('Cancelar', () => d.close()), el('button', { type: 'submit', class: 'bt pri' }, 'Salvar')))); i.select(); }
  async apagar(r, loja) { await window.Banco.apagar(loja, r.id); await this.atualizar(); avisar(`“${r.nome}” apagado.`, { rot: 'Desfazer', fn: async () => { await window.Banco.salvar(loja, r); await this.atualizar(); } }); }
  aoFavoritar() { if (this.sec === 'favoritos' && !this.busca) this.pintar(true); else this.navegar(); }
  desmontar() { document.removeEventListener('keydown', this.teclas); this.destaque?.destruir(); this.destaque = null; pararTodos(); this.pintor.fila = []; this.app.previa.parar(); }
}
