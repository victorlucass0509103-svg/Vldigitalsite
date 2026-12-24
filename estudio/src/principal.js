/* Entrada do Motion Studio X: navegação entre biblioteca e editor, arquivos, marca e preferências. */
import './motor/elementos.js';
import './motor/mundos.js';
import './motor/objetos.js';
import './motor/camada2d.js';
import { Render } from './motor/render.js';
import { RenderReserva } from './motor/reserva.js';
import { Midias } from './motor/midias.js';
import { TIPOS } from './motor/esquema.js';
import { montar, duplicarComposicao, validar } from './motor/composicao.js';
import { MODELOS, CENAS, criarDeModelo } from './biblioteca/modelos.js';
import { converterRapido } from './biblioteca/converter.js';
import { novoId } from './base/nucleo.js';
import { Projeto } from './ui/projeto.js';
import { Biblioteca } from './ui/biblioteca.js';
import { Editor } from './ui/editor.js';
import { Previa } from './ui/previa.js';
import { paletaDaCor } from './biblioteca/direcao.js';
import { el, botao, janela, avisar, entregar, prepararEntrega, naClaude, deUrl, nomeArquivo, escolherArquivo, toque } from './ui/dom.js';

const raiz = document.getElementById('app'), B = window.Banco, CHAVE = 'msx-prefs', paraUrl = b => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => erro(r.error); r.readAsDataURL(b); });
/** Situação do WebGL 2: '' se está bom, 'lento' se é emulado por software, 'sem' se não existe. */
function situacaoWebgl() { try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); if (!g) return 'sem'; const d = g.getExtension('WEBGL_debug_renderer_info'), n = d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|software|basic render/i.test(n) ? 'lento' : ''; } catch (e) { return 'sem'; } }

/** Dentro de um quadro protegido o navegador pode recusar mudar o endereço; o estúdio segue sem ele. */
const endereco = (modo, url) => { try { history[modo](null, '', url); } catch (e) { /* sem endereço próprio */ } if (naClaude) try { sessionStorage.setItem('msx-rota', location.hash); } catch (e) { /* sem memória da aba */ } };
const app = {
  prefs: (() => { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { return {}; } })(), midias: new Midias(B), marca: null, webgl: situacaoWebgl(), tela: null, naMarca: false, endereco,
  guardarPref(k, v) { this.prefs[k] = v; try { localStorage.setItem(CHAVE, JSON.stringify(this.prefs)); } catch (e) { /* sem armazenamento: vale só nesta visita */ } },
  /* ---- favoritos ---- */
  get favoritos() { return this._favoritos ||= new Set(Array.isArray(this.prefs.favoritos) ? this.prefs.favoritos : []); },
  favoritar(id) { const f = this.favoritos; if (f.has(id)) f.delete(id); else f.add(id); this.guardarPref('favoritos', [...f]); document.querySelectorAll(`[data-fav="${CSS.escape(id)}"]`).forEach(b => b.ler?.()); this.bib?.aoFavoritar(); },
  criarRender(op) { if (this.webgl !== 'sem') { try { return new Render(op); } catch (e) { console.warn('WebGL:', e); this.webgl = 'sem'; this.avisarReserva(); } } return new RenderReserva(op); },
  batidas: comp => (comp.musica ? window.Som.batidasDoVideo(comp.musica) : []),
  avisarReserva() { avisar('Modo de reserva: este navegador está sem WebGL 2. Textos, formas e camadas 2D funcionam; reflexos, vidro, partículas e efeitos de lente não aparecem.', null, true); },

  /* ---- composições ---- */
  compDe(m) { const c = m.comp ? duplicarComposicao(m.comp, m.nome) : criarDeModelo(m); if (this.marca) c.marca = { ...this.marca, ...(m.comp?.marca?.logo ? m.comp.marca : {}) }; return c; },
  /** Cores da marca numa composição. Templates claros continuam claros. */
  pintarMarca(c) { if (!this.marca) return c; const n = parseInt((c.paleta.f || '#000000').slice(1), 16), claro = (n >> 16 & 255) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 > 140; c.paleta = paletaDaCor(this.marca.cor, claro); return c; },
  /** A composição como a biblioteca a mostra: nas cores da marca, quando a pessoa pede. */
  compVista(m) { const c = this.compDe(m); return this.naMarca ? this.pintarMarca(c) : c; },
  async usar(m, pronta) { const c = pronta || this.compDe(m); c.id = novoId(); c.criado = Date.now(); await this.abrir(new Projeto(c, this), `#novo=${m.id}`); },
  async novo(formato) { const c = montar({ nome: 'Sem título', formato, desenho: formato, duracao: 6, marca: this.marca }, k => { k.amb({ env: 'estudio', fundo: 'brilho' }); k.cam({ z: 12, y: 0.4 }); k.luz('Luz principal', { tipoLuz: 'direcional', int: 2.2, x: -5, y: 7, z: 6, sombra: true }); }); await this.abrir(new Projeto(c, this), '#'); this.tela.painel?.('elementos'); },
  async abrir(p, hash) { this.tela?.desmontar?.(); this.tela?.destruir?.(); window.Som.parar(); this.projeto = p; if (location.hash !== hash) endereco('pushState', hash); const e = this.tela = new Editor(this, p); await e.montar(raiz); p.em('salvo', m => { if (p.modelo || !/^Salvo/.test(m)) return; const h = `#p=${p.comp.id}`; if (location.hash !== h) endereco('replaceState', h); }); return e; },
  async abrirProjeto(id) { let r = null; try { r = await B.obter('composicoes', id); } catch (e) { console.warn(e); } if (!r) { avisar('Este projeto não está neste aparelho.', null, true); await this.casa(true); return; } try { const p = new Projeto(validar(r.comp, TIPOS), this); p.registro = r; p.mini = r.mini; await this.abrir(p, `#p=${id}`); } catch (e) { console.error(e); avisar(`Não consegui abrir o projeto: ${e.message}`, null, true); await this.casa(true); } },
  /** Editar um template próprio: as mudanças são gravadas nele, e não em Meus projetos. */
  async editarModelo(m) { const p = new Projeto(validar(m.comp, TIPOS), this); p.modelo = m; p.mini = m.mini; p.gravar = (comp, mini) => B.salvar('meusModelos', Object.assign(m, { comp, nome: comp.nome, dur: comp.duracao, formato: comp.formato, mini: mini || m.mini })); await this.abrir(p, `#modelo=${m.id}`); },
  miniatura(comp, p) { const e = this.tela, agora = performance.now(); if (!(e instanceof Editor) || e.P !== p || e.relogio.ativo) return null; if (p.mini && agora - (p.capturada || 0) < 8000) return null; p.capturada = agora; return e.visor.captura(); },
  erroSalvar(e) { avisar(e?.name === 'QuotaExceededError' ? 'O espaço deste navegador acabou. Baixe o arquivo do projeto e apague projetos ou mídias antigas.' : 'O navegador não deixou salvar. Baixe o arquivo do projeto para não perder o trabalho.', { rot: 'Baixar', fn: () => this.baixarProjeto(this.projeto.comp) }, true); },
  async casa(substituir, sec) { if (this.projeto) await this.projeto.salvar(); this.projeto = null; this.tela?.destruir?.(); this.tela?.desmontar?.(); window.Som.parar(); document.title = 'Motion Studio X | VL Digital'; this.bib ||= new Biblioteca(this); if (sec) this.bib.sec = sec; const h = this.bib.sec === 'inicio' ? '' : `#b=${encodeURIComponent(this.bib.sec)}`; if (location.hash !== h) endereco(substituir ? 'replaceState' : 'pushState', h || location.pathname + location.search); this.tela = this.bib; await this.bib.montar(raiz); },

  /* ---- arquivos ---- */
  async guardar(arq) {
    if (arq.size > 150e6) { avisar('Arquivo grande demais: o limite é 150 MB.', null, true); return null; } let a = arq; const nome = arq.name;
    if (arq.type.startsWith('image/') && !/svg/.test(arq.type)) { try { const b = await createImageBitmap(arq), k = 3000 / Math.max(b.width, b.height); if (k < 1) { const c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); a = await new Promise(ok => c.toBlob(ok, 'image/webp', 0.93)) || arq; } b.close(); } catch (e) { avisar(`Não consegui ler “${nome}” como imagem.`, null, true); return null; } }
    try { return await this.midias.guardar(a, nome); } catch (e) { this.erroSalvar(e); return null; }
  },
  async salvarComoModelo(comp, mini) {
    const nome = el('input', { type: 'text', id: 'mod-n', value: comp.nome, required: true }), desc = el('input', { type: 'text', id: 'mod-d', maxLength: 140, placeholder: 'Para que serve' }), d = janela('Salvar como template', el('form', { class: 'form', onsubmit: async e => { e.preventDefault(); const c = duplicarComposicao(comp, nome.value.trim() || comp.nome); await B.salvar('meusModelos', { id: 'meu-' + c.id, nome: c.nome, cat: 'Meus templates', desc: desc.value.trim() || 'Template próprio.', dur: c.duracao, formato: c.formato, capa: c.duracao * 0.5, comp: c, mini: mini || await this.previa.miniatura(c, c.duracao * 0.5), criado: Date.now() }).then(() => avisar(`“${c.nome}” está em Meus templates.`)).catch(q => this.erroSalvar(q)); d.close(); } }, el('label', { htmlFor: 'mod-n' }, 'Nome'), nome, el('label', { htmlFor: 'mod-d' }, 'Descrição'), desc, el('div', { class: 'jan-pe' }, botao('Cancelar', () => d.close()), el('button', { type: 'submit', class: 'bt pri' }, 'Salvar template')))); nome.select(); return new Promise(ok => d.addEventListener('close', () => ok()));
  },
  async duplicarModelo(m) { try { const nomes = new Set((await B.listar('meusModelos')).map(x => x.nome)); let nome = `${m.nome} (cópia)`, i = 2; while (nomes.has(nome)) nome = `${m.nome} (cópia ${i++})`; const c = m.comp ? duplicarComposicao(m.comp, nome) : Object.assign(criarDeModelo(m), { nome }), r = { id: 'meu-' + novoId(), nome, cat: 'Meus templates', desc: m.desc, dur: c.duracao, formato: c.formato, capa: m.capa ?? c.duracao * 0.5, comp: c, mini: m.mini || `miniaturas/${m.id}.webp`, criado: Date.now() }; await B.salvar('meusModelos', r); return r; } catch (e) { this.erroSalvar(e); return null; } },
  async duplicarProjeto(p) { const c = duplicarComposicao(p.comp); await B.salvar('composicoes', { id: c.id, nome: c.nome, criado: c.criado, alterado: Date.now(), mini: p.mini, comp: c }); avisar(`“${c.nome}” criado.`); },
  /** Arquivo .msx: a composição e, junto, todo arquivo que ela usa. */
  async baixarProjeto(comp) { const refs = [...new Set(JSON.stringify(comp).match(/m:[a-z0-9-]+/g) || [])], midias = []; for (const id of refs) { const r = await this.midias.registro(id).catch(() => null); if (r) midias.push({ id, nome: r.nome, tipo: r.tipo || r.blob.type, dados: await paraUrl(r.blob) }); } if (await entregar(new Blob([JSON.stringify({ formato: 'motion-studio-x', versao: 1, composicao: comp, midias })], { type: 'application/json' }), nomeArquivo(comp.nome, naClaude ? 'json' : 'msx'))) avisar(refs.length > midias.length ? 'Arquivo baixado, mas alguma mídia não estava neste aparelho e ficou de fora.' : 'Projeto salvo em arquivo. Para abrir em outro aparelho, use Importar.'); },
  async importar(arq) {
    if (!arq) [arq] = await escolherArquivo('.msx,.json,application/json'); if (!arq) return;
    try { let d; try { d = JSON.parse(await arq.text()); } catch (e) { throw new Error('o arquivo está incompleto ou não é um projeto.'); } if (d.formato !== 'motion-studio-x') throw new Error('o arquivo não é um projeto do Motion Studio X.'); const c = validar(d.composicao, TIPOS); for (const m of Array.isArray(d.midias) ? d.midias : []) { if (!/^m:[a-z0-9-]+$/.test(m.id) || !/^data:/.test(m.dados) || await B.obter('midias', m.id)) continue; await B.salvar('midias', { id: m.id, nome: String(m.nome), tipo: m.tipo, blob: deUrl(m.dados), criado: Date.now() }); } c.id = novoId(); await B.salvar('composicoes', { id: c.id, nome: c.nome, criado: Date.now(), alterado: Date.now(), mini: null, comp: c }); await this.abrirProjeto(c.id); avisar(`“${c.nome}” importado.`); }
    catch (e) { console.warn(e); avisar(`Não consegui importar: ${e.message}`, null, true); }
  },
  async converter(p) { try { const c = await converterRapido(p, this.midias); await B.salvar('composicoes', { id: c.id, nome: c.nome, criado: Date.now(), alterado: Date.now(), mini: null, comp: c }); await this.abrirProjeto(c.id); avisar('Cópia criada. O vídeo original continua no Modo rápido.'); } catch (e) { console.error(e); avisar(`Não consegui trazer este vídeo: ${e.message}`, null, true); } },

  /* ---- marca padrão ---- */
  // Fica no banco, junto da marca: o localStorage pode perder uma gravação feita logo antes de recarregar.
  async definirMarca(m) { for (const x of await B.listar('marcas')) if (x.padrao && x.id !== m?.id) await B.salvar('marcas', { ...x, padrao: false }); if (!m) { this.marca = null; return; } let logo = m.logo; if (/^m:/.test(logo)) { const r = await this.midias.registro(logo); logo = r ? await paraUrl(r.blob) : ''; } await B.salvar('marcas', { fonte: 'inter-tight', logoUmaCor: false, ...m, logo, padrao: true }); this.marca = { id: m.id, nome: m.nome, cor: m.cor, logo: m.logo }; },
  async carregarMarca() { try { const m = (await B.listar('marcas')).find(x => x.padrao); if (!m) return; let { logo } = m; if (/^data:/.test(logo)) { const id = 'm:marca-' + m.id, novo = deUrl(logo), r = await B.obter('midias', id); if (!r || r.blob.size !== novo.size) await B.salvar('midias', { id, nome: `Logo ${m.nome}`, tipo: novo.type, blob: novo, criado: Date.now() }); logo = id; } this.marca = { id: m.id, nome: m.nome, cor: m.cor, logo }; } catch (e) { console.warn(e); } },
};
app.previa = new Previa(app); app.midias.aoCarregar = () => { if (app.tela instanceof Editor) app.tela.visor.atualizar(false); };

async function rota() {
  const h = location.hash, b = /^#b=(.+)$/.exec(h), m = /^#(p|novo|modelo)=(.+)$/.exec(h); if (!m) { await app.casa(true, b ? decodeURIComponent(b[1]) : 'inicio'); return; } const [, k, id] = m; if (k === 'p') { await app.abrirProjeto(id); return; }
  if (k === 'novo') { const q = [...MODELOS, ...CENAS].find(x => x.id === id) || await B.obter('meusModelos', id).catch(() => null); if (q) { await app.usar(q); return; } } else { const q = await B.obter('meusModelos', id).catch(() => null); if (q) { await app.editarModelo(q); return; } } await app.casa(true);
}
addEventListener('popstate', async () => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); document.querySelector('.menu')?.remove(); if (app.projeto) await app.projeto.salvar(); rota(); }); addEventListener('pagehide', () => app.projeto?.salvar()); document.addEventListener('visibilitychange', () => { if (document.hidden) app.projeto?.salvar(); });
addEventListener('beforeunload', e => { if (app.projeto?.falhou) { e.preventDefault(); e.returnValue = ''; } }); // só quando o navegador não conseguiu salvar
const vistos = new Set(), falhou = e => { const m = String(e?.message || e); if (vistos.has(m) || /ResizeObserver|AbortError|play\(\)/.test(m)) return; vistos.add(m); avisar(`Algo deu errado: ${m}. Seu projeto continua salvo.`, null, true); }; addEventListener('error', e => falhou(e.error || e.message)); addEventListener('unhandledrejection', e => falhou(e.reason));
if (app.prefs.tl) document.documentElement.style.setProperty('--tl', `${app.prefs.tl}px`);
window.MSX = app; prepararEntrega();
/* No link do Claude o endereço não guarda qual projeto estava aberto. Se a página recarregar (o celular fechou a aba em segundo plano ou saiu uma versão nova), voltamos a ele. */
if (naClaude && !location.hash) try { const r = sessionStorage.getItem('msx-rota'); if (/^#(p|b|novo|modelo)=/.test(r)) history.replaceState(null, '', r); } catch (e) { /* começa pela biblioteca */ }
/* Celular: o teclado cobre metade da tela. A altura acompanha a parte visível e, ao digitar, só ficam o vídeo e o campo. */
{
  const h = document.documentElement, v = globalThis.visualViewport, alto = () => v?.height ?? innerHeight; let livre = 0, larg = 0, sai = 0, aberto = false;
  // Dentro de um aplicativo, a página nem sempre fica sabendo do teclado: nesse caso o vídeo e o campo sobem para a metade de cima.
  const medir = () => { if (innerWidth !== larg) { larg = innerWidth; livre = 0; } livre = Math.max(livre, alto()); const cheio = alto() > livre * 0.82; h.classList.toggle('sem-ajuste', toque() && cheio); if (!h.classList.contains('digitando')) aberto = false; else if (!cheio) aberto = true; else if (aberto) { aberto = false; document.activeElement?.blur?.(); } /* no Android, o botão voltar fecha o teclado sem sair do campo */ };
  const ajusta = () => { if (v && v.scale <= 1.05) { h.style.setProperty('--alt', `${Math.round(v.height)}px`); if (innerHeight - v.height > 120) scrollTo(0, 0); } medir(); }; v?.addEventListener('resize', ajusta); v?.addEventListener('scroll', ajusta); addEventListener('resize', ajusta); ajusta();
  const campo = e => e.target.matches?.('.ed-pn :is(textarea, input:not([type="range"], [type="checkbox"], [type="color"], [type="file"]))'), centra = e => e.target.scrollIntoView({ block: 'center' });
  addEventListener('focusin', e => { clearTimeout(sai); if (!campo(e)) { h.classList.remove('digitando'); return; } h.classList.add('digitando'); medir(); centra(e); setTimeout(() => { if (document.activeElement === e.target) centra(e); }, 320); }); addEventListener('focusout', () => { clearTimeout(sai); sai = setTimeout(() => h.classList.remove('digitando'), 120); });
}
app.carregarMarca().then(rota).then(() => { document.documentElement.dataset.pronto = '1'; if (app.webgl === 'sem') app.avisarReserva(); else if (app.webgl === 'lento' && !app.prefs.avisoLento) { app.guardarPref('avisoLento', 1); avisar('Seu navegador está desenhando 3D sem a placa de vídeo, então a prévia fica lenta. Ligue a “aceleração gráfica” nas configurações do navegador. A exportação funciona, só demora mais.', null, true); } });
