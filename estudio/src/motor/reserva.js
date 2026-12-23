/* Renderizador de reserva, sem WebGL: projeta os triângulos na CPU e pinta em Canvas 2D.
   Mostra formas, textos 3D e todas as camadas 2D. Não tem reflexo, sombra, vidro, partículas nem efeitos de lente. */
import * as THREE from 'three';
import { QUALIDADES, limparTela } from './render.js';
import { paraI420, comAlfa } from '../base/nucleo.js';
import { acaso } from '../base/ruido.js';

const LUZ1 = new THREE.Vector3(-0.45, 0.7, 0.55).normalize(), LUZ2 = new THREE.Vector3(0.8, 0.1, 0.35).normalize(), MAX = 60000;
const sr = v => Math.round(255 * Math.min(1, Math.max(0, v) ** (1 / 2.2)));
export class RenderReserva {
  constructor({ canvas = document.createElement('canvas') } = {}) { Object.assign(this, { canvas, reserva: true, q: QUALIDADES.baixa, maxLado: 4096, w: 0, h: 0, perdido: false }); this.ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true }); this.sobre = document.createElement('canvas'); this.ctx2 = this.sobre.getContext('2d'); }
  qualidade() {}
  tamanho(w, h) { w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); if (w === this.w && h === this.h) return; Object.assign(this, { w, h }); this.canvas.width = this.sobre.width = w; this.canvas.height = this.sobre.height = h; }
  fundo(v, t) {
    const { ctx: c, w, h } = this, d = Math.hypot(w, h) / 2, X = w * (0.5 + v.fX * 0.5), Y = h * (0.5 - v.fY * 0.5), rad = (x, y, r, a, b) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    c.fillStyle = v.f1; c.fillRect(0, 0, w, h); const cheio = f => { c.fillStyle = f; c.fillRect(0, 0, w, h); };
    if (v.fundo === 'degrade' || v.fundo === 'ceu') { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, v.f2); g.addColorStop(1, v.f1); cheio(g); }
    else if (['brilho', 'estudio', 'sintetico', 'raios', 'agua'].includes(v.fundo)) cheio(rad(X, Y, d * 1.1 * Math.max(0.2, v.fEsc), v.f2, v.f1));
    else if (v.fundo !== 'cor') { cheio(rad(w * (0.3 + 0.1 * Math.sin(t * 0.3 * v.fVel)), h * 0.3, d, comAlfa(v.f2, 0.9), comAlfa(v.f2, 0))); cheio(rad(w * (0.75 + 0.1 * Math.cos(t * 0.25 * v.fVel)), h * 0.75, d * 0.9, comAlfa(v.f3, 0.55), comAlfa(v.f3, 0))); }
    if (v.fundo === 'estrelas' || v.fundo === 'nebulosa') { c.fillStyle = '#ffffff'; for (let i = 0; i < 160; i++) { c.globalAlpha = 0.25 + 0.6 * acaso(i, 3); c.fillRect(acaso(i, 1) * w, acaso(i, 2) * h, 1.4, 1.4); } c.globalAlpha = 1; }
  }
  quadro(palco, t, { camera = null, sobrepor = true } = {}) {
    if (!this.w) return; const { ctx: c, w, h } = this, cam = palco.atualizar(t, { w, h, camera }), e = palco.efeitos(); palco.cena.updateMatrixWorld(true); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = 'none'; this.fundo(e, t);
    const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), olho = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), M = new THREE.Matrix4(), I = new THREE.Matrix4(), faces = [], P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), meio = new THREE.Vector3(), V4 = new THREE.Vector4(), corI = new THREE.Color();
    palco.cena.traverseVisible(o => {
      const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!o.isMesh || !m || m.isShaderMaterial || o === palco.fundo.obj || o.userData.ignorar || (m.opacity ?? 1) < 0.02) return;
      const g = o.geometry, pos = g.attributes.position, ix = g.index, k = Math.min(g.drawRange.count, ix ? ix.count : pos.count), copias = o.isInstancedMesh ? o.count : 1, passo = Math.max(1, Math.ceil(k * copias / 3 / MAX)); if (!pos || !k) return;
      const cor = m.color || corI.set('#ffffff'), metal = m.metalness || 0, vidro = m.transmission || 0, op = (m.opacity ?? 1) * (1 - vidro * 0.6), em = m.emissive || null, ei = m.emissiveIntensity || 0, dupla = m.side === THREE.DoubleSide;
      for (let j = 0; j < copias; j++) {
        M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(j, I); M.multiply(I); } const ci = o.instanceColor ? corI.fromArray(o.instanceColor.array, j * 3) : null;
        for (let i = 0; i + 2 < k; i += 3 * passo) {
          let prof = 0, fora = false; const xy = [];
          for (let q = 0; q < 3; q++) { const id = ix ? ix.getX(i + q) : i + q; P[q].fromBufferAttribute(pos, id).applyMatrix4(M); V4.set(P[q].x, P[q].y, P[q].z, 1).applyMatrix4(vp); if (V4.w < 0.05) { fora = true; break; } xy.push((V4.x / V4.w * 0.5 + 0.5) * w, (0.5 - V4.y / V4.w * 0.5) * h); prof += V4.z / V4.w; }
          if (fora) continue; const ar = (xy[2] - xy[0]) * (xy[5] - xy[1]) - (xy[4] - xy[0]) * (xy[3] - xy[1]); if ((ar >= 0 && !dupla) || Math.abs(ar) < 0.15) continue;
          n.crossVectors(a.subVectors(P[1], P[0]), b.subVectors(P[2], P[0])).normalize(); if (ar > 0) n.negate(); meio.copy(P[0]).sub(olho).normalize(); const r = meio.clone().reflect(n), dif = 0.3 + 0.62 * Math.max(0, n.dot(LUZ1)) + 0.22 * Math.max(0, n.dot(LUZ2)), esp = Math.max(0, r.dot(LUZ1)) ** 24, ceu = 0.1 + 0.95 * THREE.MathUtils.smoothstep(r.y, 0.02, 0.5) * (1 - 0.45 * THREE.MathUtils.smoothstep(r.y, 0.75, 1)) + 0.35 * THREE.MathUtils.smoothstep(Math.abs(r.x), 0.72, 0.95), l = dif * (1 - metal) + ceu * metal;
          const f = q => { const base = cor[q] * (ci ? ci[q] : 1); return base * l + (em ? em[q] * Math.min(1.4, ei) : 0) + esp * (0.35 + metal * 0.6); }; faces.push([prof, xy, `rgb(${sr(f('r'))},${sr(f('g'))},${sr(f('b'))})`, op]);
        }
      }
    });
    faces.sort((x, y) => y[0] - x[0]); c.lineWidth = 0.8; c.lineJoin = 'round';
    for (const [, p, cor, op] of faces) { c.globalAlpha = op; c.fillStyle = cor; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.lineTo(p[4], p[5]); c.closePath(); c.fill(); if (op > 0.99) { c.strokeStyle = cor; c.stroke(); } }
    c.globalAlpha = 1; if (sobrepor) { limparTela(this.ctx2); if (palco.sobrepor(this.ctx2, w, h)) c.drawImage(this.sobre, 0, 0); }
    if (e.vinheta > 0) { const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.56); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${e.vinheta * 0.8})`); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    for (const [v, cor] of [[e.flash, '#ffffff'], [e.preto, '#000000']]) if (v > 0) { c.globalAlpha = v; c.fillStyle = cor; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
  }
  pixels(palco, t, op) { this.quadro(palco, t, op); return this.ctx.getImageData(0, 0, this.w, this.h); }
  yuv(palco, t, op, saida) { paraI420(this.pixels(palco, t, op).data, this.w, this.h, saida); return saida; }
  mostrar() {}
  liberar() { this.canvas.width = this.sobre.width = 1; }
}
