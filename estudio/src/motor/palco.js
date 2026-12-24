/* Palco: transforma a composição em uma cena do Three.js e a coloca no instante pedido. */
import * as THREE from 'three';
import { num, cor, opc, mid, grupo, tipo, TIPOS, completar } from './esquema.js';
import { Animador } from './animador.js';
import { FORMATOS } from './composicao.js';
import { AMBIENTES, Ambientes } from './ambientes.js';
import { FUNDOS, Fundo } from './fundos.js';
import { TONS } from './render.js';
import { defsDe, MATERIAIS } from './materiais.js';
import { FONTES } from './letras.js';

const RAD = Math.PI / 180;
/* No celular em pé, o mesmo texto precisa ocupar mais do quadro para ser lido. */
const LETRA = { h: 1, q: 1.08, r: 1.16, v: 1.28 };
tipo('ambiente', {
  rot: 'Ambiente e efeitos', g: 'Cena', semTransf: true, campos: [
    ...grupo('Luz do ambiente', [opc('env', 'Ambiente (HDRI)', 'estudio', AMBIENTES), num('envInt', 'Intensidade', 1, 0, 6), num('envRot', 'Girar ambiente', 0, -360, 360, 1), mid('hdr', 'Arquivo .hdr', '.hdr', { refaz: false })]),
    ...grupo('Fundo', [opc('fundo', 'Tipo', 'brilho', FUNDOS), cor('f1', 'Cor 1', '@f'), cor('f2', 'Cor 2', '@g'), cor('f3', 'Cor 3', '@a'), num('fInt', 'Intensidade', 1, 0, 4), num('fEsc', 'Escala', 1, 0.05, 6), num('fAng', 'Ângulo', 0, -360, 360, 1), num('fVel', 'Velocidade', 1, -6, 6), num('fX', 'Centro X', 0, -1.5, 1.5), num('fY', 'Centro Y', 0, -1.5, 1.5)]),
    ...grupo('Névoa', [num('nevoa', 'Densidade', 0, 0, 0.5, 0.001), cor('nevoaCor', 'Cor da névoa', '@f')]),
    ...grupo('Imagem', [opc('tom', 'Tonalidade', 'aces', TONS), num('exposicao', 'Exposição', 1, 0, 6), num('contraste', 'Contraste', 1, 0.5, 1.8), num('sat', 'Saturação', 1, 0, 2), num('temp', 'Temperatura', 0, -1, 1)]),
    ...grupo('Efeitos', [num('bloom', 'Bloom', 0.35, 0, 3), num('bloomRaio', 'Bloom: alcance', 0.6, 0, 1), num('bloomLim', 'Bloom: limite', 1, 0, 6), num('raios', 'Raios de luz', 0, 0, 2), num('raiosX', 'Raios: origem X', 0, -2, 2), num('raiosY', 'Raios: origem Y', 0.3, -2, 2), num('aberr', 'Aberração cromática', 0.15, 0, 3), num('vinheta', 'Vinheta', 0.35, 0, 1), num('grao', 'Granulado de filme', 0.14, 0, 2), num('scan', 'Linhas de varredura', 0, 0, 1), num('glitch', 'Glitch na imagem', 0, 0, 1), num('flash', 'Clarão', 0, 0, 1), num('preto', 'Escurecer', 0, 0, 1)]),
  ],
  criar: () => ({ obj: new THREE.Group(), aplicar() {}, liberar() {} }),
});

export class Palco {
  constructor({ render, midias, batidas = () => [] }) {
    Object.assign(this, { render, midias, batidas }); this.cena = new THREE.Scene(); this.fundo = new Fundo(); this.cena.add(this.fundo.obj); this.inst = new Map(); this.ambientes = render?.r ? new Ambientes(render.r, render.q.amb) : null;
    this.camPadrao = new THREE.PerspectiveCamera(35, 1, 0.1, 400); this.camPadrao.position.set(0, 0, 12); this.nevoa = new THREE.FogExp2(0, 0); this.erros = new Map(); this.camAtiva = null; this.t = 0;
  }
  usar(comp, formato = comp.formato) { this.comp = comp; this.formato = FORMATOS[formato] ? formato : 'h'; this.F = FORMATOS[this.formato]; this.ajuste2d = LETRA[this.formato] / LETRA[comp.desenho || comp.formato]; this.sincronizar(); }
  /** Compara cada camada com o objeto já montado e reconstrói só o que mudou. */
  sincronizar() {
    const { comp } = this, vivos = new Set(); this.anim = new Animador(comp, c => { const v = completar(c); for (const k in c.porFormato) if (c.porFormato[k][this.formato] !== undefined) v[k] = c.porFormato[k][this.formato]; return v; }, this.batidas(comp));
    for (const item of this.anim.itens) {
      const { c, v } = item, d = TIPOS[c.tipo]; if (!d) continue; vivos.add(c.id);
      const usa = p => !!v[p] || !!c.trilhas[p] || (p === 'glitch' && c.mods.some(m => m.tipo === 'glitch')), defs = d.deforma ? defsDe(v, usa) : {};
      const chave = c.tipo + JSON.stringify(d.refaz.map(k => (d.porId.get(k).tipo === 'midia' ? v[k] + this.midias.versao(v[k]) : v[k]))) + Object.keys(defs) + (d.material ? (v.base || '') + (v.trans > 0) + v.sombra + v.recebe : '') + (d.porFormato === false ? '' : this.formato) + (c.tipo === 'logo3d' || v.usarLogo || d.usaMarca ? comp.marca?.logo + '|' + comp.marca?.nome + this.midias.versao(comp.marca?.logo) : '');
      let i = this.inst.get(c.id);
      if (!i || i.chave !== chave) {
        if (i) this.tirar(c.id);
        i = { id: c.id, chave, tipo: c.tipo, raiz: new THREE.Group(), pivo: new THREE.Group(), mod: new THREE.Group() }; i.raiz.add(i.pivo); i.pivo.add(i.mod); i.pivo.rotation.order = i.mod.rotation.order = 'YXZ'; i.raiz.userData.camada = c.id;
        try { i.vivo = d.d2 ? { ...d.criar({ v, camada: c, palco: this, formato: this.F, midias: this.midias, marca: comp.marca }), obj: null } : d.criar({ v, defs, camada: c, palco: this, formato: this.F, midias: this.midias, marca: comp.marca, usa }); this.erros.delete(c.id); }
        catch (e) { console.error(`Camada "${c.nome}":`, e); this.erros.set(c.id, e.message); i.vivo = { obj: null, aplicar() {}, liberar() {} }; }
        if (i.vivo.obj) i.mod.add(i.vivo.obj); this.inst.set(c.id, i);
      }
      i.item = item;
    }
    for (const id of [...this.inst.keys()]) if (!vivos.has(id)) this.tirar(id);
    this.ordem = this.anim.itens.map(i => this.inst.get(i.c.id)).filter(Boolean);
    for (const i of this.ordem) { const pai = i.item.c.pai && this.inst.get(i.item.c.pai), alvo = pai && !this.circular(i.item.c) ? pai.mod : this.cena; if (i.raiz.parent !== alvo) alvo.add(i.raiz); }
    this.ambs = this.ordem.filter(i => i.tipo === 'ambiente'); this.amb = this.ambs[0]; this.temLuzPropria = null;
  }
  circular(c) { const v = new Set([c.id]); let p = c.pai; while (p) { if (v.has(p)) return true; v.add(p); p = this.inst.get(p)?.item.c.pai; } return false; }
  tirar(id) { const i = this.inst.get(id); if (!i) return; i.raiz.removeFromParent(); try { i.vivo.liberar(); } catch (e) { console.warn(e); } this.inst.delete(id); }

  /** Coloca tudo no instante t e devolve a câmera. `camera` substitui a da composição (visão livre). */
  atualizar(t, { w, h, camera = null } = {}) {
    this.t = t; this.anim.avaliar(t); const k = { w, h, formato: this.F, palco: this, comp: this.comp, alturaPx: h, t }, T = t * this.anim.ritmo; let cam = null;
    for (const i of this.ordem) {
      const { v, c, soma: s, dentro } = i.item, L = c.layout?.[this.formato] || {}, d = TIPOS[i.tipo]; i.raiz.visible = dentro && (v.op ?? 1) > 0.002; if (!dentro || d.d2) continue;
      i.raiz.position.set(L.x || 0, L.y || 0, L.z || 0); i.raiz.scale.setScalar(Math.max(1e-5, L.e ?? 1));
      if (!d.semTransf) {
        i.pivo.position.set(v.x, v.y, v.z); i.pivo.rotation.set((v.rx || 0) * RAD, (v.ry || 0) * RAD, (v.rz || 0) * RAD); const e = v.e ?? 1; i.pivo.scale.set(Math.max(1e-5, e * (v.ex ?? 1)), Math.max(1e-5, e * (v.ey ?? 1)), Math.max(1e-5, e * (v.ez ?? 1)));
        i.mod.position.set(s.dx, s.dy, s.dz); if (d.soPos) i.mod.rotation.set(0, 0, 0); else i.mod.rotation.set(s.drx * RAD, s.dry * RAD, s.drz * RAD); i.mod.scale.setScalar(s.de);
      }
      if (i.tipo === 'camera') cam = i;
    }
    this.cena.updateMatrixWorld(true);
    for (const i of this.ordem) if (i.item.dentro && !TIPOS[i.tipo].d2 && i.raiz.visible) { try { i.vivo.aplicar(i.item.v, i.item.soma, i.item.lt * this.anim.ritmo, k, T); } catch (e) { if (!this.erros.has(i.id)) { console.error(`Camada "${i.item.c.nome}":`, e); this.erros.set(i.id, e.message); } } }
    this.camInst = cam; let ativa = camera || cam?.vivo.camera || this.camPadrao;
    if (ativa === this.camPadrao) { ativa.aspect = w / h; ativa.updateProjectionMatrix(); }
    if (camera) { camera.aspect = w / h; camera.updateProjectionMatrix?.(); camera.updateMatrixWorld(); }
    // Cada cena pode ter o seu ambiente: vale o último que estiver no ar.
    if (this.ambs.length > 1) { this.amb = this.ambs[0]; for (const i of this.ambs) if (i.item.dentro) this.amb = i; }
    this.livre = !!camera; this.camAtiva = ativa; const a = this.v = this.amb?.item.v || (this.vazio ||= completar({ tipo: 'ambiente', props: { f1: '#07080c', f2: '#141826', f3: '#2fe0f5', nevoaCor: '#07080c' } }));
    this.fundo.aplicar(a, T, w / h);
    if (this.ambientes) { const p = this.comp.paleta; this.cena.environment = this.ambientes.obter(a.env === 'arquivo' && !this.midias.dado(a.hdr, 'hdr') ? 'estudio' : a.env, p.a, p.b, p.c, a.env === 'arquivo' ? this.midias.dado(a.hdr, 'hdr') : null); this.cena.environmentIntensity = a.envInt; this.cena.environmentRotation.set(0, a.envRot * RAD, 0); }
    this.cena.fog = a.nevoa > 0 ? this.nevoa : null; this.nevoa.color.set(a.nevoaCor); this.nevoa.density = a.nevoa;
    return ativa;
  }
  /** Passos que precisam acontecer antes da cena principal, como o reflexo do chão. */
  antes(render, cam) { for (const i of this.ordem) if (i.raiz.visible && i.item.dentro && i.vivo.antes) i.vivo.antes(render, cam, this); }
  foco() { const f = !this.livre && this.camInst?.vivo.foco; return f || { forca: 0, dist: 10, max: 16 }; }
  efeitos() { return this.v; }
  /** Camadas 2D, na ordem da lista: a última fica na frente. */
  sobrepor(ctx, w, h) {
    let tem = false; const curto = Math.min(this.F.W, this.F.H), u = Math.min(w, h) / curto;
    for (const i of this.ordem) {
      const d = TIPOS[i.tipo], { v, c, soma, dentro, lt } = i.item; if (!d?.d2 || !dentro || (v.op ?? 1) <= 0.002) continue; tem = true; ctx.save(); ctx.setTransform(u, 0, 0, u, w / 2, h / 2);
      const k = { v, s: soma, t: lt * this.anim.ritmo, W: this.F.W, H: this.F.H, w, h, u, aj: this.ajuste2d, camada: c, comp: this.comp, palco: this, formato: this.formato, midias: this.midias, L: c.layout?.[this.formato] || {}, dur: c.fim - c.ini };
      try { i.vivo.desenhar(ctx, k); i.caixa = k.saida && k.matriz ? { ...k.saida, m: k.matriz } : { w, h, m: new DOMMatrix([1, 0, 0, 1, w / 2, h / 2]), inteira: true }; }
      catch (e) { if (!this.erros.has(i.id)) { console.error(`Camada "${c.nome}":`, e); this.erros.set(i.id, e.message); } }
      ctx.restore();
    }
    return tem;
  }
  /** Espera fontes e arquivos usados pela composição. */
  async preparar() {
    const { comp } = this, esperas = [], fontes = new Set(['Inter Tight']);
    for (const c of comp.camadas) {
      const d = TIPOS[c.tipo]; if (!d) continue; const v = completar(c);
      for (const f of d.campos) if (f.tipo === 'midia' && v[f.id]) esperas.push(this.midias.carregar(v[f.id], f.leitor || (f.aceita === '.hdr' ? 'hdr' : f.aceita.startsWith('.glb') ? 'glb' : 'imagem')));
      for (const k of ['fonte', 'fonteP']) if (v[k] && FONTES[v[k]]) fontes.add(FONTES[v[k]].familia); if (d.preparar) esperas.push(d.preparar(c, comp));
    }
    if (comp.marca?.logo) esperas.push(this.midias.carregar(comp.marca.logo));
    if (globalThis.document?.fonts) for (const f of fontes) esperas.push(document.fonts.load(`700 40px "${f}"`), document.fonts.load(`500 40px "${f}"`));
    await Promise.all(esperas); this.sincronizar();
  }
  /** Camada sob um ponto da tela (-1..1), ou null. */
  acertar(x, y) {
    const r = new THREE.Raycaster(); r.params.Points.threshold = 0.06; r.setFromCamera(new THREE.Vector2(x, y), this.camAtiva); const achou = [];
    for (const i of this.ordem) if (i.raiz.visible && i.vivo.obj && !TIPOS[i.tipo].semSelecao) { const h = r.intersectObject(i.vivo.obj, true).find(q => !q.object.userData.ignorar); if (h) achou.push({ id: i.id, d: h.distance, chao: !!TIPOS[i.tipo].cenario }); }
    achou.sort((a, b) => a.chao - b.chao || a.d - b.d); return achou.filter(a => !this.inst.get(a.id).item.c.trava)[0]?.id || null;
  }
  liberar() { [...this.inst.keys()].forEach(id => this.tirar(id)); this.fundo.liberar(); this.ambientes?.liberar(); }
}
export { MATERIAIS };
