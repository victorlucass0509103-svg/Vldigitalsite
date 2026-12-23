/* Visor: mostra a composição pela câmera ou em visão livre, seleciona e transforma objetos com o mouse. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { Palco } from '../motor/palco.js';
import { TIPOS, completar } from '../motor/esquema.js';
import { FORMATOS } from '../motor/composicao.js';
import { el, icone, bi, menu, avisar } from './dom.js';

const RAD = Math.PI / 180, V = () => new THREE.Vector3(), CIANO = '#2fe0f5', VIOLETA = '#a78bfa', r3 = v => +v.toFixed(3);
const VISTAS = [['camera', 'Câmera da cena', 'camera'], ['livre', 'Visão livre', 'cubo'], ['frente', 'Frente', 'grade'], ['topo', 'Topo', 'grade'], ['lado', 'Lado', 'grade']];
export class Visor {
  constructor(ed) {
    this.ed = ed; this.P = ed.P; const { app } = ed; Object.assign(this, { vista: 'camera', ferramenta: 'translate', guias: false, ima: false, qual: app.prefs.qualidade || 'auto', fator: 1, q: 0, limpos: [], pausado: false, lento: 0, bom: 0 });
    this.sobre = el('canvas', { class: 'sobre', tabIndex: 0, 'aria-label': 'Visor da cena. Clique para selecionar, arraste para mover.' }); this.ctx = this.sobre.getContext('2d');
    this.quadroEl = el('div', { class: 'quadro' }); this.aviso = el('div', { class: 'v-aviso', hidden: true, role: 'status' }); this.area = el('div', { class: 'v-area' }, this.quadroEl, this.aviso);
    this.barra = el('div', { class: 'v-barra' }); this.el = el('section', { class: 'visor', 'aria-label': 'Visor' }, this.barra, this.area); this.criarRender(); this.montarBarra();
    this.ro = new ResizeObserver(() => this.pintar()); this.ro.observe(this.area);
    this.sobre.addEventListener('pointerdown', e => this.aperta(e), true); this.sobre.addEventListener('pointermove', e => this.move(e)); this.sobre.addEventListener('pointerup', e => this.solta(e)); this.sobre.addEventListener('pointercancel', e => this.solta(e)); this.sobre.addEventListener('dblclick', e => this.duplo(e)); this.sobre.addEventListener('contextmenu', e => { e.preventDefault(); if (this.vista === 'camera') this.ed.menuCamada(e.clientX, e.clientY); });
  }
  criarRender() {
    const { app } = this.ed; this.render = app.criarRender({ qualidade: this.nivel() }); this.render.canvas.className = 'gl'; this.quadroEl.replaceChildren(this.render.canvas, this.sobre); this.palco = new Palco({ render: this.render, midias: app.midias, batidas: c => app.batidas(c) });
    this.render.aoPerder = () => this.avisar('A placa de vídeo reiniciou. Recuperando a cena…'); this.render.aoVoltar = () => { this.palco.liberar(); this.palco = new Palco({ render: this.render, midias: app.midias, batidas: c => app.batidas(c) }); this.avisar(''); this.abrir(); };
    if (this.render.reserva) return;
    this.persp = new THREE.PerspectiveCamera(45, 1, 0.05, 1000); this.orto = new THREE.OrthographicCamera(-8, 8, 5, -5, -500, 1000); this.persp.position.set(9, 6, 13); this.orbita = new OrbitControls(this.persp, this.sobre); this.orbita.enabled = false; this.orbita.zoomToCursor = true; this.orbita.addEventListener('change', () => this.pintar());
    this.gizmo = new TransformControls(this.persp, this.sobre); this.gizmo.setSize(0.85); this.aux = new THREE.Scene(); this.aux.add(this.gizmo.getHelper()); this.gizmo.addEventListener('change', () => this.pintar()); this.gizmo.addEventListener('dragging-changed', e => { this.orbita.enabled = !e.value && this.vista !== 'camera'; if (!e.value) this.P.soltar(); }); this.gizmo.addEventListener('objectChange', () => this.doGizmo());
    this.ajuda = new THREE.Group(); const g = new THREE.GridHelper(40, 40, 0x3a4256, 0x1d222e); g.material.transparent = true; g.material.opacity = 0.7; g.material.depthWrite = false; this.tronco = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(16 * 3), 3)), new THREE.LineBasicMaterial({ color: 0x8b5cf6 })); this.tronco.frustumCulled = false; this.ajuda.add(g, this.tronco);
    this.auxMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, u); }', transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  }
  nivel() { return this.qual === 'auto' ? 'media' : this.qual; }
  avisar(m) { this.aviso.hidden = !m; this.aviso.textContent = m; }
  async abrir() { const { P } = this; this.pausado = true; this.avisar('Preparando a cena…'); await new Promise(r => requestAnimationFrame(() => setTimeout(r))); try { this.palco.usar(P.comp); await this.palco.preparar(); } catch (e) { console.error(e); this.avisar('Não consegui montar esta cena: ' + e.message); this.pausado = false; return; } this.retomar(); }
  /** Volta a desenhar depois de carregar ou exportar, já com o que mudou nesse meio-tempo. */
  retomar() { this.pausado = false; this.avisar(''); this.atualizar(false); this.escolher(); }
  /** Chamado a cada mudança da composição. */
  atualizar(estrutura) { if (this.pausado) return; const { P } = this; if (this.palco.comp !== P.comp || this.palco.formato !== P.comp.formato) this.palco.usar(P.comp); else this.palco.sincronizar(); if (estrutura) { this.escolher(); this.palco.preparar().then(() => this.pintar()); } this.pintar(); }

  /* ---- barra ---- */
  montarBarra() {
    const T = [['translate', 'mover', 'Mover (W)'], ['rotate', 'girar', 'Girar (E)'], ['scale', 'escalar', 'Redimensionar (R)']], semGl = this.render.reserva; this.bV = el('button', { type: 'button', class: 'bt fino', 'aria-haspopup': 'menu', disabled: semGl, onclick: e => { const r = e.currentTarget.getBoundingClientRect(); menu(r.left, r.bottom + 4, VISTAS.map(([k, n, ic]) => [n, () => this.mudarVista(k), { ic: this.vista === k ? 'certo' : ic }])); } });
    this.bT = T.map(([k, ic, r]) => bi(ic, r, () => this.mudarFerramenta(k))); this.bG = bi('guias', 'Guias e área segura (G)', () => { this.guias = !this.guias; this.montarEstado(); this.pintar(); }); this.bI = bi('ima', 'Encaixar em passos ao mover', () => { this.ima = !this.ima; this.montarEstado(); }, { class: 'bi so-largo' }); this.bC = botaoTxt('Usar como câmera', 'camera', 'Leva a câmera da cena para esta visão', () => this.usarVista());
    this.bQ = el('select', { class: 'fino', 'aria-label': 'Qualidade da prévia', title: 'Qualidade da prévia. Não muda o vídeo exportado.', disabled: semGl, onchange: e => { this.qual = e.target.value; this.ed.app.guardarPref('qualidade', this.qual); this.fator = 1; this.render.qualidade(this.nivel()); this.pintar(); } }, [['auto', 'Automática'], ['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']].map(([v, r]) => el('option', { value: v, selected: v === this.qual }, r)));
    this.barra.replaceChildren(this.bV, el('span', { class: 'sep' }), ...this.bT, el('span', { class: 'sep' }), this.bI, this.bG, el('span', { class: 'esp' }), this.bC, this.bQ, bi('tela', 'Tela cheia (F)', () => this.telaCheia())); this.montarEstado();
  }
  montarEstado() { const [, n, ic] = VISTAS.find(v => v[0] === this.vista); this.bV.replaceChildren(icone(ic, 15), n, icone('baixo', 12)); ['translate', 'rotate', 'scale'].forEach((k, i) => this.bT[i].setAttribute('aria-pressed', this.ferramenta === k)); this.bG.setAttribute('aria-pressed', this.guias); this.bI.setAttribute('aria-pressed', this.ima); this.bG.disabled = this.vista !== 'camera'; this.bC.hidden = this.vista === 'camera'; if (this.gizmo) { this.gizmo.setTranslationSnap(this.ima ? 0.25 : null); this.gizmo.setRotationSnap(this.ima ? 15 * RAD : null); this.gizmo.setScaleSnap(this.ima ? 0.1 : null); } }
  mudarFerramenta(k) { this.ferramenta = k; this.escolher(); this.montarEstado(); this.pintar(); }
  mudarVista(k) {
    if (this.render.reserva) return; const cam = this.palco.camAtiva, alvo = V(); if (this.palco.camInst) alvo.copy(this.palco.camInst.vivo.mira); const p = V().setFromMatrixPosition(cam.matrixWorld), d = Math.max(4, p.distanceTo(alvo));
    if (k === 'livre' && this.vista === 'camera') { this.persp.position.copy(p).sub(alvo).multiplyScalar(1.35).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.45).add(alvo); this.persp.position.y += d * 0.22; this.orbita.object = this.persp; this.orbita.enableRotate = true; }
    else if (k === 'livre') { this.orbita.object = this.persp; this.orbita.enableRotate = true; }
    else if (k !== 'camera') { const o = this.orto, dir = { frente: [0, 0, 1], topo: [0, 1, 0.0001], lado: [1, 0, 0] }[k]; if (this.vista !== 'camera') alvo.copy(this.orbita.target); o.position.set(...dir).multiplyScalar(60).add(alvo); o.zoom = 1; this.altO = d * 0.9; this.orbita.object = o; this.orbita.enableRotate = false; }
    this.vista = k; const livre = k !== 'camera'; this.orbita.enabled = livre; if (livre) { this.orbita.target.copy(alvo); this.orbita.update(); this.palco.cena.add(this.ajuda); } else this.ajuda.removeFromParent(); this.el.classList.toggle('livre', livre); this.escolher(); this.montarEstado(); this.pintar();
  }
  /** Enquadra a seleção na visão livre. */
  focar() { if (this.vista === 'camera') return; const i = this.P.atual && this.palco.inst.get(this.P.atual.id), c = V(), b = i?.vivo.obj ? new THREE.Box3().setFromObject(i.vivo.obj) : null; let r = 5; if (b && !b.isEmpty()) { b.getCenter(c); r = Math.max(0.8, b.getSize(V()).length() / 2); } const cam = this.orbita.object, dir = cam.position.clone().sub(this.orbita.target).normalize(); this.orbita.target.copy(c); cam.position.copy(c).addScaledVector(dir, cam === this.persp ? r * 3.2 : 60); if (cam === this.orto) { this.altO = r * 2.8; cam.zoom = 1; } this.orbita.update(); this.pintar(); }
  usarVista() {
    const { P } = this, i = this.palco.camInst, c = i?.item.c; if (!c) { avisar('Esta composição não tem câmera. Adicione uma no painel Câmera.'); return; } const cam = this.orbita.object, p = cam.position.clone(), a = this.orbita.target.clone(); if (cam === this.orto) { const d = this.altO / cam.zoom / (2 * Math.tan(completar(c).fov * RAD / 2)); p.sub(a).normalize().multiplyScalar(d).add(a); }
    P.mudar('Câmera pela visão livre', () => { const k = P.camada(c.id), v = { x: r3(p.x), y: r3(p.y), z: r3(p.z), ax: r3(a.x), ay: r3(a.y), az: r3(a.z) }; if (P.gravando || P.chaveEm(k, 'x') >= 0 || P.chaveEm(k, 'z') >= 0) { delete k.trilhas.orbita; k.props.orbita = 0; for (const q in v) P.por(k, q, v[q]); } else { for (const q of [...Object.keys(v), 'orbita', 'rolo']) delete k.trilhas[q]; Object.assign(k.props, v, { orbita: 0, rolo: 0 }); delete k.porFormato; } }, { estrutura: true }); this.mudarVista('camera'); avisar(P.gravando ? 'Keyframe de câmera criado neste instante.' : 'Câmera reposicionada. O movimento anterior foi substituído.', { rot: 'Desfazer', fn: () => this.ed.desfazer() });
  }
  telaCheia() { if (document.fullscreenElement) document.exitFullscreen(); else this.area.requestFullscreen?.().catch(() => avisar('O navegador não permitiu a tela cheia.')); }

  /* ---- desenho ---- */
  pintar() { if (!this.q && !this.pausado) this.q = requestAnimationFrame(() => { this.q = 0; this.desenhar(); }); }
  medir() { const F = FORMATOS[this.P.comp.formato], cheia = document.fullscreenElement === this.area, m = cheia ? 0 : 20, W = Math.max(60, this.area.clientWidth - m), H = Math.max(60, this.area.clientHeight - m), livre = this.vista !== 'camera', k = Math.min(W / F.W, H / F.H); const w = livre ? this.area.clientWidth : F.W * k, h = livre ? this.area.clientHeight : F.H * k; if (this.cw !== w || this.ch !== h) { this.cw = w; this.ch = h; this.quadroEl.style.width = w + 'px'; this.quadroEl.style.height = h + 'px'; } return { w, h }; }
  desenhar() {
    if (this.pausado || !this.area.isConnected || this.render.perdido) return; const { w, h } = this.medir(), dpr = Math.min(2, devicePixelRatio || 1), k = dpr * (this.qual === 'baixa' ? 0.6 : 1) * (this.ed.relogio.ativo ? this.fator : 1), livre = this.vista !== 'camera', cam = livre ? this.orbita.object : null; this.dpr = dpr;
    if (cam === this.orto && cam) { const a = this.altO / 2; cam.top = a; cam.bottom = -a; cam.left = -a * w / h; cam.right = a * w / h; cam.updateProjectionMatrix(); }
    this.render.tamanho(w * k, h * k); if (livre) { this.prepararTronco(); this.ajuda.children[0].visible = !this.palco.ordem.some(i => ['chao', 'sala', 'terreno', 'cidade', 'miniCidade'].includes(i.tipo) && i.item.dentro); } try { this.render.quadro(this.palco, this.P.t, { camera: cam, sobrepor: !livre }); if (this.falhou) { this.falhou = false; this.avisar(''); } } catch (e) { console.error(e); this.falhou = true; this.avisar('A cena não pôde ser desenhada: ' + e.message); return; }
    if (this.gizmo?.object) this.desenharGizmo(); this.pintarSobre(w, h, dpr); this.ed.aoDesenhar?.();
  }
  desenharGizmo() { const { render: R, gizmo } = this, r = R.r; if (this.vista === 'camera' && !this.palco.anim.porId.get(this.P.atual?.id)?.dentro) return; gizmo.camera = this.palco.camAtiva;
    // O eixo que aponta para a câmera fica bem no meio do objeto: quem pegasse pelo centro empurraria para o fundo sem querer.
    const cam = gizmo.camera, o = gizmo.object, olho = cam.isOrthographicCamera ? cam.getWorldDirection(V()) : V().setFromMatrixPosition(cam.matrixWorld).sub(V().setFromMatrixPosition(o.matrixWorld)).normalize(), giro = o.getWorldQuaternion(new THREE.Quaternion()); for (const [k, e] of [['X', [1, 0, 0]], ['Y', [0, 1, 0]], ['Z', [0, 0, 1]]]) { const d = V().set(...e); if (gizmo.space === 'local') d.applyQuaternion(giro); gizmo['show' + k] = gizmo.mode === 'rotate' || Math.abs(d.dot(olho)) < 0.86; }
    gizmo.getHelper().updateMatrixWorld(true); if (!this.alvoAux || this.alvoAux.width !== R.w || this.alvoAux.height !== R.h) { this.alvoAux?.dispose(); this.alvoAux = new THREE.WebGLRenderTarget(R.w, R.h, { samples: 4, depthBuffer: false }); } r.setRenderTarget(this.alvoAux); r.setClearColor(0, 0); r.clear(); r.render(this.aux, this.palco.camAtiva); this.auxMat.uniforms.t.value = this.alvoAux.texture; R.tri_(this.auxMat, null); }
  prepararTronco() { const i = this.palco.camInst, p = this.tronco.geometry.attributes.position; this.tronco.visible = !!i; if (!i) return; const c = i.vivo.camera, o = V().setFromMatrixPosition(c.matrixWorld), F = FORMATOS[this.P.comp.formato], asp = F.W / F.H, d = Math.max(1, o.distanceTo(i.vivo.mira)), v = completar(i.item.c), hh = c.isOrthographicCamera ? (v.tamO / 2) * (16 / 9) * F.k / asp : d * Math.tan(v.fov * RAD / 2) * (16 / 9) * F.k / asp, cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => V().set(x * hh * asp, y * hh, -d).applyMatrix4(c.matrixWorld)), pts = []; cs.forEach((q, j) => pts.push(c.isOrthographicCamera ? V().set([-1, 1, 1, -1][j] * hh * asp, [-1, -1, 1, 1][j] * hh, 0).applyMatrix4(c.matrixWorld) : o, q, q, cs[(j + 1) % 4])); pts.forEach((q, j) => p.setXYZ(j, q.x, q.y, q.z)); this.tronco.geometry.setDrawRange(0, pts.length); p.needsUpdate = true; }
  tela(p) { const q = p.clone().project(this.palco.camAtiva); return { x: (q.x * 0.5 + 0.5) * this.cw, y: (0.5 - q.y * 0.5) * this.ch, atras: q.z > 1 || q.z < -1 }; }
  /** Retângulo na tela de um objeto 3D, ou null. */
  caixa3d(id) { const i = this.palco.inst.get(id); if (!i?.vivo.obj || !i.raiz.visible) return null; const b = new THREE.Box3().setFromObject(i.vivo.obj); if (b.isEmpty()) return null; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = 0; k < 8; k++) { const q = this.tela(V().set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z)); if (q.atras) return null; x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); } return { x0, y0, x1, y1 }; }
  /** Cantos de uma camada 2D em pixels do visor. */
  cantos2d(id) { const i = this.palco.inst.get(id), cx = i?.caixa; if (!cx || !i.item.dentro) return null; const e = this.cw / this.render.w, m = cx.m, P = (x, y) => ({ x: (m.a * x + m.c * y + m.e) * e, y: (m.b * x + m.d * y + m.f) * e }), w = cx.w / 2, h = cx.h / 2; return { c: P(0, 0), q: [P(-w, -h), P(w, -h), P(w, h), P(-w, h)], ang: Math.atan2(m.b, m.a), inteira: cx.inteira, m, e, w: cx.w, h: cx.h }; }
  pintarSobre(w, h, dpr) {
    const { ctx: c, P } = this, W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.sobre.width !== W || this.sobre.height !== H) { this.sobre.width = W; this.sobre.height = H; } c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); if (this.ed.relogio.ativo && this.vista === 'camera') return; c.lineWidth = 1; const linha = (a, b, x, y) => { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); };
    if (this.guias && this.vista === 'camera') {
      c.strokeStyle = 'rgba(255,255,255,.22)'; for (const f of [1 / 3, 2 / 3]) { linha(w * f, 0, w * f, h); linha(0, h * f, w, h * f); } c.strokeStyle = 'rgba(47,224,245,.55)'; linha(w / 2 - 8, h / 2, w / 2 + 8, h / 2); linha(w / 2, h / 2 - 8, w / 2, h / 2 + 8); c.setLineDash([5, 4]); c.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9); c.setLineDash([]);
      if (P.comp.formato === 'v') { c.fillStyle = 'rgba(255,80,110,.16)'; c.fillRect(0, 0, w, h * 0.13); c.fillRect(0, h * 0.8, w, h * 0.2); c.fillRect(w * 0.87, h * 0.45, w * 0.13, h * 0.35); c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '11px "Inter Tight"'; c.textAlign = 'center'; c.fillText('coberto pelo Instagram e TikTok', w / 2, h * 0.9); }
    }
    if (this.linhaIma) { c.strokeStyle = '#ff5fa2'; if (this.linhaIma.x) linha(w / 2, 0, w / 2, h); if (this.linhaIma.y) linha(0, h / 2, w, h / 2); }
    if (this.vista !== 'camera') this.icones3d(c);
    for (const k of P.selecionadas) {
      const d = TIPOS[k.tipo]; if (!d) continue; c.strokeStyle = CIANO; c.lineWidth = 1.4;
      if (d.d2) { if (this.vista !== 'camera') continue; const b = this.cantos2d(k.id); if (!b || b.inteira) continue; c.beginPath(); b.q.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); c.stroke(); if (P.sel.size === 1 && !k.trava) { const g = this.alca(b); linha(g.base.x, g.base.y, g.x, g.y); c.fillStyle = '#0b0d12'; for (const p of [...b.q, g]) { c.beginPath(); if (p === g) c.arc(p.x, p.y, 5, 0, 7); else c.rect(p.x - 4, p.y - 4, 8, 8); c.fill(); c.stroke(); } } }
      else if (!d.semTransf && !['camera', 'luz', 'grupo'].includes(k.tipo) && !d.cenario) { const b = this.caixa3d(k.id); if (!b) continue; const l = Math.min(14, (b.x1 - b.x0) / 3, (b.y1 - b.y0) / 3); c.beginPath(); for (const [x, y, a, z] of [[b.x0, b.y0, 1, 1], [b.x1, b.y0, -1, 1], [b.x1, b.y1, -1, -1], [b.x0, b.y1, 1, -1]]) { c.moveTo(x + l * a, y); c.lineTo(x, y); c.lineTo(x, y + l * z); } c.stroke(); }
    }
  }
  icones3d(c) {
    this.limpos = []; for (const i of this.palco.ordem) {
      if (!['luz', 'camera', 'grupo', 'particulas'].includes(i.tipo) || !i.item.dentro) continue; const p = this.tela(V().setFromMatrixPosition(i.tipo === 'camera' ? i.vivo.camera.matrixWorld : i.mod.matrixWorld)); if (p.atras) continue; const sel = this.P.sel.has(i.id), v = i.item.v; this.limpos.push({ id: i.id, x: p.x, y: p.y, r: 13 });
      if (sel && (i.tipo === 'camera' || ['foco', 'direcional'].includes(v.tipoLuz))) { const m = this.tela(V().set(v.ax, v.ay, v.az)); if (!m.atras) { c.strokeStyle = CIANO; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(m.x, m.y); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(m.x, m.y, 6, 0, 7); c.moveTo(m.x - 10, m.y); c.lineTo(m.x + 10, m.y); c.moveTo(m.x, m.y - 10); c.lineTo(m.x, m.y + 10); c.stroke(); this.limpos.unshift({ id: i.id, mira: true, x: m.x, y: m.y, r: 12 }); } }
      c.beginPath(); c.arc(p.x, p.y, 11, 0, 7); c.fillStyle = '#0d1017'; c.fill(); c.lineWidth = sel ? 2 : 1.2; c.strokeStyle = sel ? CIANO : i.tipo === 'luz' ? v.cor : VIOLETA; c.stroke(); c.fillStyle = c.strokeStyle; c.beginPath(); if (i.tipo === 'luz') c.arc(p.x, p.y, 4.5, 0, 7); else if (i.tipo === 'camera') { c.rect(p.x - 5, p.y - 3.5, 7, 7); c.moveTo(p.x + 2.5, p.y); c.lineTo(p.x + 6, p.y - 3); c.lineTo(p.x + 6, p.y + 3); } else for (const [x, y] of [[-3, -2], [3, -3], [0, 3]]) { c.moveTo(p.x + x + 1.6, p.y + y); c.arc(p.x + x, p.y + y, 1.6, 0, 7); } c.fill();
    }
  }
  alca(b) { const t = { x: (b.q[0].x + b.q[1].x) / 2, y: (b.q[0].y + b.q[1].y) / 2 }, dx = t.x - b.c.x, dy = t.y - b.c.y, l = Math.hypot(dx, dy) || 1; return { x: t.x + dx / l * 22, y: t.y + dy / l * 22, base: t }; }

  /* ---- seleção e gizmo ---- */
  escolher() {
    if (!this.gizmo) return; const { P } = this, k = P.sel.size === 1 ? P.atual : null, i = k && this.palco.inst.get(k.id), d = k && TIPOS[k.tipo], serve = i && !d.d2 && !d.semTransf && !k.trava && !(this.vista === 'camera' && k.tipo === 'camera'); if (!serve) { if (this.gizmo.object) this.gizmo.detach(); return; }
    if (this.gizmo.object !== i.pivo) this.gizmo.attach(i.pivo); this.gizmo.setMode(d.soPos ? 'translate' : this.ferramenta); this.gizmo.setSpace(this.ferramenta === 'translate' ? 'world' : 'local');
  }
  doGizmo() {
    const { P, gizmo } = this, k = P.atual, o = gizmo.object; if (!k || !o) return; const v = {}, m = gizmo.mode; if (m === 'translate') Object.assign(v, { x: r3(o.position.x), y: r3(o.position.y), z: r3(o.position.z) });
    else if (m === 'rotate') for (const [p, e] of [['rx', 'x'], ['ry', 'y'], ['rz', 'z']]) { const ant = P.valor(k, p), n = o.rotation[e] / RAD; v[p] = +(n + 360 * Math.round((ant - n) / 360)).toFixed(2); }
    else { const e = P.valor(k, 'e') || 1; if (gizmo.axis === 'XYZ') { const ant = e * P.valor(k, 'ex'); v.e = +Math.max(0.01, e * o.scale.x / ant).toFixed(4); } else for (const [p, a] of [['ex', 'x'], ['ey', 'y'], ['ez', 'z']]) v[p] = +Math.max(0.01, Math.abs(o.scale[a]) / e).toFixed(4); }
    const muda = Object.fromEntries(Object.entries(v).filter(([p, x]) => Math.abs(x - P.valor(k, p)) > 1e-4)); if (Object.keys(muda).length) P.editarVarios(k, muda, { rot: { translate: 'Mover', rotate: 'Girar', scale: 'Redimensionar' }[m], junta: 'gizmo' });
  }
  local(e) { const r = this.sobre.getBoundingClientRect(); return { x: (e.clientX - r.left) * this.cw / r.width, y: (e.clientY - r.top) * this.ch / r.height }; }
  /** Camada sob o ponto: 2D pequenas, depois objetos 3D, por fim camadas 2D que cobrem a tela. */
  sob(p) {
    const fundo = []; if (this.vista === 'camera') for (const i of [...this.palco.ordem].reverse()) { const { c } = i.item; if (!TIPOS[c.tipo].d2 || c.trava || c.tipo === 'transicao') continue; const b = this.cantos2d(c.id); if (!b || (i.item.v.op ?? 1) < 0.02) continue; const q = new DOMPoint(p.x / b.e, p.y / b.e).matrixTransform(b.m.inverse()), f = 8 / b.e; if (Math.abs(q.x) > b.w / 2 + f || Math.abs(q.y) > b.h / 2 + f) continue; const area = Math.abs((b.q[1].x - b.q[0].x) * (b.q[3].y - b.q[0].y)) / (this.cw * this.ch); if (area < 0.7) return c.id; fundo.push(c.id); }
    else { const i = this.limpos.find(q => Math.hypot(q.x - p.x, q.y - p.y) < q.r && !q.mira); if (i) return i.id; } return (this.render.reserva ? null : this.palco.acertar(p.x / this.cw * 2 - 1, 1 - p.y / this.ch * 2)) || fundo[0] || null;
  }
  aperta(e) {
    if (e.button || this.pausado) return; this.ed.relogio.parar(); this.sobre.focus({ preventScroll: true }); if (this.gizmo?.object) { this.gizmo.camera = this.palco.camAtiva; if (e.pointerType !== 'mouse') this.gizmo.pointerHover(this.gizmo._getPointer(e)); if (this.gizmo.axis) return; } const p = this.local(e), { P } = this, k = P.atual; this.g = null;
    if (this.vista === 'camera' && k && TIPOS[k.tipo].d2 && !k.trava && P.sel.size === 1) { const b = this.cantos2d(k.id); if (b && !b.inteira) { const a = this.alca(b), base = { k, p, b, esc: P.valor(k, 'esc'), rot: P.valor(k, 'rot') }; if (Math.hypot(a.x - p.x, a.y - p.y) < 10) this.g = { tipo: 'girar', ...base }; else if (b.q.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 10)) this.g = { tipo: 'escala', ...base }; if (this.g) { this.pegar(e); return; } } }
    const mira = this.vista !== 'camera' && this.limpos.find(q => q.mira && Math.hypot(q.x - p.x, q.y - p.y) < q.r); if (mira) { const c = P.camada(mira.id), w = V().set(P.valor(c, 'ax'), P.valor(c, 'ay'), P.valor(c, 'az')); this.g = { tipo: 'plano', k: c, p, w, props: ['ax', 'ay', 'az'], ini: w.clone(), andou: true }; this.orbita.enabled = false; this.pegar(e); return; }
    const id = this.sob(p); if (e.shiftKey && id) { P.selecionar(id, true); return; } const ja = id && P.sel.has(id); if (!id) { this.g = { tipo: 'nada', p }; return; } if (!ja) P.selecionar(id); const c = P.camada(id), d = TIPOS[c.tipo]; if (c.trava) return;
    if (d.d2) { if (c.tipo === 'cena2d') return; this.g = { tipo: 'mover2d', k: c, p, px: P.valor(c, 'px'), py: P.valor(c, 'py') }; this.pegar(e); } else if (!d.semTransf && !d.cenario && (this.vista === 'camera' || ja)) { const i = this.palco.inst.get(id), w = V().setFromMatrixPosition(i.pivo.matrixWorld); this.g = { tipo: 'plano', k: c, p, w, props: ['x', 'y', 'z'], ini: V().set(P.valor(c, 'x'), P.valor(c, 'y'), P.valor(c, 'z')), inv: i.raiz.matrixWorld.clone().invert() }; if (this.orbita.enabled) this.orbita.enabled = false; this.pegar(e); }
  }
  pegar(e) { this.sobre.setPointerCapture(e.pointerId); e.stopImmediatePropagation(); }
  move(e) {
    const p = this.local(e), g = this.g, { P } = this; if (!g) { if (!e.buttons && this.vista === 'camera' && P.atual && TIPOS[P.atual.tipo].d2) { const b = this.cantos2d(P.atual.id), a = b && this.alca(b); this.sobre.style.cursor = b && !b.inteira ? (Math.hypot(a.x - p.x, a.y - p.y) < 10 ? 'grab' : b.q.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 10) ? 'nwse-resize' : '') : ''; } return; } if (g.tipo === 'nada') return; if (!g.andou && Math.hypot(p.x - g.p.x, p.y - g.p.y) < 4) return; g.andou = true;
    if (g.tipo === 'mover2d') { let x = g.px + (p.x - g.p.x) / this.cw * 100, y = g.py + (p.y - g.p.y) / this.ch * 100; this.linhaIma = null; if (!e.altKey) { const ix = Math.abs(x) < 1, iy = Math.abs(y) < 0.8; if (ix) x = 0; if (iy) y = 0; if (ix || iy) this.linhaIma = { x: ix, y: iy }; } P.editarVarios(g.k, { px: +x.toFixed(2), py: +y.toFixed(2) }, { rot: 'Mover', junta: 'arrasta' }); }
    else if (g.tipo === 'escala') { const a = Math.hypot(g.p.x - g.b.c.x, g.p.y - g.b.c.y) || 1, z = Math.hypot(p.x - g.b.c.x, p.y - g.b.c.y); P.editar(g.k, 'esc', +Math.max(0.03, g.esc * z / a).toFixed(3), { rot: 'Redimensionar', junta: 'arrasta' }); }
    else if (g.tipo === 'girar') { const a = Math.atan2(p.y - g.b.c.y, p.x - g.b.c.x) - Math.atan2(g.p.y - g.b.c.y, g.p.x - g.b.c.x); let r = g.rot + a / RAD; if (e.shiftKey || this.ima) r = Math.round(r / 15) * 15; else if (Math.abs(r) < 2) r = 0; P.editar(g.k, 'rot', +r.toFixed(1), { rot: 'Girar', junta: 'arrasta' }); }
    else { const cam = this.palco.camAtiva, z = g.w.clone().project(cam).z, d = q => V().set(q.x / this.cw * 2 - 1, 1 - q.y / this.ch * 2, z).unproject(cam), a = d(g.p), b = d(p); if (g.inv) { a.applyMatrix4(g.inv); b.applyMatrix4(g.inv); } const n = g.ini.clone().add(b.sub(a)), q = v => (this.ima ? Math.round(v * 4) / 4 : r3(v)); P.editarVarios(g.k, { [g.props[0]]: q(n.x), [g.props[1]]: q(n.y), [g.props[2]]: q(n.z) }, { rot: 'Mover', junta: 'arrasta' }); }
  }
  solta(e) { const g = this.g; this.g = null; if (this.linhaIma) { this.linhaIma = null; this.pintar(); } if (this.orbita && this.vista !== 'camera') this.orbita.enabled = true; if (!g) return; if (g.tipo === 'nada') { const p = this.local(e); if (Math.hypot(p.x - g.p.x, p.y - g.p.y) < 4) this.P.selecionar(null); return; } if (g.andou) this.P.soltar(); }
  duplo(e) { const id = this.sob(this.local(e)); if (!id) return; this.P.selecionar(id); this.ed.focarTexto(id); }

  /** Miniatura do projeto, na câmera da cena, no instante de capa. */
  captura(larg = 360) {
    if (this.pausado || !this.render.w || this.render.perdido) return null; const F = FORMATOS[this.P.comp.formato], c = document.createElement('canvas'), k = larg / Math.max(F.W, F.H); c.width = Math.round(F.W * k); c.height = Math.round(F.H * k); const x = c.getContext('2d'); if (this.vista !== 'camera') return null; this.render.quadro(this.palco, this.P.t); x.imageSmoothingQuality = 'high'; x.drawImage(this.render.canvas, 0, 0, c.width, c.height); if (this.gizmo?.object) this.pintar(); return c.toDataURL('image/webp', 0.8);
  }
  /** Mede a fluidez durante a reprodução e ajusta a resolução da prévia automática. */
  medirFluidez(dt) { if (this.qual !== 'auto' || dt <= 0 || dt > 0.6) return; this.lento = this.lento * 0.9 + dt * 0.1; const agora = performance.now(); if (agora - this.bom < 700) return; if (this.lento > 0.036 && this.fator > 0.4) { this.fator = Math.max(0.4, this.fator * 0.8); this.bom = agora; } else if (this.lento < 0.0185 && this.fator < 1 && agora - this.bom > 4000) { this.fator = Math.min(1, this.fator * 1.15); this.bom = agora; } }
  destruir() { this.pausado = true; cancelAnimationFrame(this.q); this.ro.disconnect(); this.gizmo?.dispose(); this.orbita?.dispose(); this.alvoAux?.dispose(); this.palco.liberar(); this.render.liberar(); }
}
const botaoTxt = (rot, ic, dica, fn) => el('button', { type: 'button', class: 'bt fino', title: dica, onclick: fn }, icone(ic, 14), rot);
