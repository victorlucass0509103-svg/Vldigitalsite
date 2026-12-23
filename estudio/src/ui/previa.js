/* Prévia animada: um único contexto de vídeo compartilhado por todos os cartões, pela janela de prévia e pelas miniaturas. */
import { Palco } from '../motor/palco.js';
import { FORMATOS } from '../motor/composicao.js';

export class Previa {
  constructor(app) { Object.assign(this, { app, vez: 0, ativa: null, q: 0 }); this.passo = this.passo.bind(this); }
  garantir() { if (this.render && !this.render.perdido) return; this.render = this.app.criarRender({ qualidade: 'baixa' }); this.render.canvas.className = 'previa-cv'; this.palco = new Palco({ render: this.render, midias: this.app.midias, batidas: c => this.app.batidas(c) }); }
  /** Toca uma composição dentro de `caixa`. `comp` pode ser uma função, para só montar quando for usar. */
  async tocar(comp, caixa, { formato, qualidade = 'baixa', escala = 1, t = 0, rodando = true, aoTempo = () => {}, aoPronto = () => {} } = {}) {
    const vez = ++this.vez; cancelAnimationFrame(this.q); this.ativa = null;
    try {
      this.garantir(); const c = typeof comp === 'function' ? comp() : comp; this.palco.usar(c, formato || c.formato); await this.palco.preparar(); if (vez !== this.vez) return null;
      const a = this.ativa = { comp: c, caixa, formato: formato || c.formato, escala, t, rodando, aoTempo, ant: performance.now(), lento: 0, fator: 1 }; if (this.qual !== qualidade) this.render.qualidade(this.qual = qualidade); this.medir(); this.render.quadro(this.palco, a.t); caixa.append(this.render.canvas); caixa.classList.add('tocando'); aoPronto(); aoTempo(a.t, c.duracao); this.q = requestAnimationFrame(this.passo); return a;
    } catch (e) { console.error('Prévia:', e); if (vez === this.vez) this.parar(); return null; }
  }
  medir() { const a = this.ativa, F = FORMATOS[a.formato], W = Math.max(120, a.caixa.clientWidth), H = Math.max(80, a.caixa.clientHeight), e = Math.min(W / F.W, H / F.H), k = e * Math.min(2, devicePixelRatio || 1) * a.escala * a.fator, s = this.render.canvas.style; s.width = Math.round(F.W * e) + 'px'; s.height = Math.round(F.H * e) + 'px'; this.render.tamanho(F.W * k, F.H * k); } // o tamanho na tela não muda com a resolução
  passo(agora) {
    const a = this.ativa; if (!a) return; if (!a.caixa.isConnected) { this.parar(); return; } this.q = requestAnimationFrame(this.passo); if (!a.rodando) { a.ant = agora; return; } const dt = Math.min(0.12, (agora - a.ant) / 1000); a.ant = agora; a.t = (a.t + dt) % a.comp.duracao;
    // Computador lento: diminui a resolução em vez de engasgar.
    a.lento = a.lento * 0.85 + dt * 0.15; if (a.lento > 0.05 && a.fator > 0.45) { a.fator *= 0.75; a.lento = 0; this.medir(); } this.render.quadro(this.palco, a.t); a.aoTempo(a.t, a.comp.duracao);
  }
  ir(t) { const a = this.ativa; if (!a) return; a.t = Math.max(0, Math.min(a.comp.duracao, t)); this.render.quadro(this.palco, Math.min(a.t, a.comp.duracao - 1e-3)); a.aoTempo(a.t, a.comp.duracao); }
  parar(caixa) { if (caixa && this.ativa?.caixa !== caixa && this.ativa) return; this.vez++; cancelAnimationFrame(this.q); this.ativa?.caixa.classList.remove('tocando'); this.render?.canvas.remove(); this.ativa = null; }
  /** Miniatura de uma composição como data URL. */
  async miniatura(comp, t, larg = 480) { this.parar(); const vez = this.vez; this.garantir(); this.palco.usar(comp); await this.palco.preparar(); if (vez !== this.vez) return null; const F = FORMATOS[comp.formato], k = larg / Math.max(F.W, F.H); this.render.tamanho(F.W * k, F.H * k); const px = this.render.pixels(this.palco, t), c = document.createElement('canvas'); c.width = px.width; c.height = px.height; c.getContext('2d').putImageData(px, 0, 0); return c.toDataURL('image/webp', 0.82); }
  /** Libera a placa de vídeo, por exemplo durante uma exportação. */
  soltar() { this.parar(); this.palco?.liberar(); this.render?.liberar(); this.render = this.palco = null; this.qual = null; }
}
