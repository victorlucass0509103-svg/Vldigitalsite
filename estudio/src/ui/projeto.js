/* Projeto aberto: seleção, desfazer/refazer e salvamento automático. Tudo que altera a composição passa por `mudar`. */
import { validar, porChave } from '../motor/composicao.js';
import { TIPOS, completar } from '../motor/esquema.js';
import { valorEm } from '../motor/animador.js';

/** Leva uma trilha inteira de um valor para outro sem mudar o movimento: soma em posições e giros, proporção em tamanhos e intensidades. */
export function deslocarTrilha(ks, campo, de, para) {
  if (typeof para !== 'number' || typeof de !== 'number') { const alvo = ks.some(k => k.v === de) ? de : ks.at(-1).v; ks.forEach(k => { if (k.v === alvo) k.v = para; }); return; }
  const prop = campo && campo.min >= 0 && Math.abs(de) > 1e-4, lim = v => (campo ? Math.min(campo.max, Math.max(campo.min, v)) : v);
  ks.forEach(k => { k.v = +lim(prop ? k.v * para / de : k.v + para - de).toFixed(5); });
}

export class Projeto {
  constructor(comp, app) { this.app = app; this.comp = comp; this.sel = new Set(); this.passado = []; this.futuro = []; this.ouvintes = new Map(); this.t = 0; this.sujo = false; this.junta = null; this.gravando = false; }
  em(ev, fn) { (this.ouvintes.get(ev) || this.ouvintes.set(ev, new Set()).get(ev)).add(fn); return () => this.ouvintes.get(ev).delete(fn); }
  emitir(ev, d) { this.ouvintes.get(ev)?.forEach(f => f(d)); }
  /** Altera a composição. Mudanças seguidas com o mesmo `junta` viram um só passo do desfazer. */
  mudar(rot, fn, { junta = null, estrutura = false } = {}) {
    const agora = performance.now(), mesma = junta && this.junta?.k === junta && agora - this.junta.t < 900;
    if (!mesma) { this.passado.push({ rot, comp: structuredClone(this.comp), sel: [...this.sel] }); if (this.passado.length > 120) this.passado.shift(); this.futuro = []; }
    this.junta = junta ? { k: junta, t: agora } : null; const r = fn(this.comp); this.sujo = true; this.emitir('comp', { estrutura }); this.agendar(); return r;
  }
  soltar() { this.junta = null; }
  passo(de, para) { const p = de.pop(); if (!p) return false; para.push({ rot: p.rot, comp: this.comp, sel: [...this.sel] }); this.comp = p.comp; this.sel = new Set(p.sel.filter(i => this.comp.camadas.some(c => c.id === i))); this.junta = null; this.emitir('comp', { estrutura: true, historia: true }); this.emitir('sel'); this.agendar(); return p.rot; }
  desfazer() { return this.passo(this.passado, this.futuro); }
  refazer() { return this.passo(this.futuro, this.passado); }

  camada(id) { return this.comp.camadas.find(c => c.id === id); }
  get atual() { return this.sel.size ? this.camada([...this.sel].at(-1)) : null; }
  get selecionadas() { return this.comp.camadas.filter(c => this.sel.has(c.id)); }
  selecionar(ids, somar = false) { const l = [].concat(ids || []).filter(Boolean); if (!somar) this.sel = new Set(l); else l.forEach(i => (this.sel.has(i) ? this.sel.delete(i) : this.sel.add(i))); this.emitir('sel'); }
  /** Valor que a propriedade tem agora, contando keyframes. `bruto` mantém a referência de paleta. */
  valor(c, p) { const ks = c.trilhas[p]; if (ks?.length) return valorEm(ks, this.t - c.ini); const v = c.porFormato?.[p]?.[this.comp.formato]; return v ?? completar(c)[p]; }
  /** Valor bruto (sem resolver a paleta) da chave que vale agora. */
  bruto(c, p) { const ks = c.trilhas[p]; if (!ks?.length) return this.valor(c, p); const t = this.t - c.ini + 1e-4; return (ks.filter(k => k.t <= t).at(-1) || ks[0]).v; }
  /** Muda uma propriedade. Sem trilha: valor fixo. Com trilha: em cima de um keyframe, muda aquele keyframe; gravando, cria um; senão, desloca a animação inteira. */
  editar(c, p, v, op = {}) { this.editarVarios(c, { [p]: v }, { junta: c.id + p, ...op }); }
  editarVarios(c, vs, op = {}) { this.mudar(op.rot || 'Editar', () => { const k = this.camada(c.id); if (k) for (const [p, v] of Object.entries(vs)) this.por(k, p, v, op.tudo); }, { junta: op.junta ?? null, estrutura: op.estrutura }); }
  por(k, p, v, tudo = false) {
    const ks = k.trilhas[p]; if (!ks?.length) { k.props[p] = v; if (k.porFormato?.[p]) delete k.porFormato[p][this.comp.formato]; return; }
    const i = tudo ? -1 : this.chaveEm(k, p); if (i >= 0) { ks[i].v = v; return; }
    if (this.gravando && !tudo) { porChave(k, p, Math.max(0, this.t - k.ini), v, 'power2.inOut', this.comp.fps); return; }
    deslocarTrilha(ks, TIPOS[k.tipo]?.porId.get(p), typeof v === 'number' ? this.valor(k, p) : this.bruto(k, p), v);
  }
  chaveEm(c, p) { const ks = c.trilhas[p]; if (!ks) return -1; const t = this.t - c.ini; return ks.findIndex(k => Math.abs(k.t - t) < 0.5 / this.comp.fps); }
  alternarChave(c, p) {
    const i = this.chaveEm(c, p), v = this.valor(c, p);
    this.mudar(i >= 0 ? 'Remover keyframe' : 'Criar keyframe', () => { const k = this.camada(c.id); if (i >= 0) { k.trilhas[p].splice(i, 1); if (!k.trilhas[p].length) { delete k.trilhas[p]; k.props[p] = v; } } else porChave(k, p, Math.max(0, this.t - k.ini), v, 'power2.inOut', this.comp.fps); }, { estrutura: true });
  }
  /** Onde o projeto é gravado. Um template próprio troca este método para gravar nele mesmo. */
  gravar(comp, mini) { return window.Banco.salvar('composicoes', { id: comp.id, nome: comp.nome, alterado: Date.now(), criado: comp.criado, mini: mini || this.mini || null, comp }); }
  agendar() { this.emitir('salvo', 'Salvando…'); clearTimeout(this.tempo); this.tempo = setTimeout(() => this.salvar(), 900); }
  async salvar() {
    clearTimeout(this.tempo); this.tempo = 0; if (!this.sujo) return; this.sujo = false; const comp = structuredClone(this.comp); let mini = null; try { mini = this.app.miniatura?.(comp, this); } catch (e) { console.warn(e); }
    try { await this.gravar(comp, mini); this.mini = mini || this.mini; this.falhou = false; navigator.storage?.persist?.()?.catch?.(() => {}); this.emitir('salvo', 'Salvo neste aparelho'); }
    catch (e) { this.sujo = this.falhou = true; this.emitir('salvo', 'Não foi possível salvar'); this.app.erroSalvar?.(e); }
  }
}
export const abrirRegistro = r => validar(r.comp, TIPOS);
