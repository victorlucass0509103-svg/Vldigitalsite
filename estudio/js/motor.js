/* Motor: desenha qualquer instante do projeto. Prévia e exportação usam a mesma função. */
(function () {
  'use strict';
  const N = window.Nucleo, D = window.Desenho, { limitar, curva, mistura, comAlfa } = N;
  const FORMATOS = {
    v: { nome: 'Vertical', prop: '9:16', W: 1080, H: 1920, uso: 'Reels, Stories, TikTok' },
    q: { nome: 'Quadrado', prop: '1:1', W: 1080, H: 1080, uso: 'Feed' },
    h: { nome: 'Horizontal', prop: '16:9', W: 1920, H: 1080, uso: 'YouTube, site' },
  };
  const TRANSICOES = [['deslizar', 'Deslizar'], ['circulo', 'Círculo'], ['zoom', 'Zoom'], ['faixa', 'Faixa da marca'], ['corte', 'Corte seco']];

  function paleta(fundo, cor) {
    // Se a cor da marca some no fundo, o destaque usa a cor do texto.
    if (fundo === 'marca') {
      const tx = N.textoSobre(cor), claro = tx === '#ffffff';
      return { fundo: cor, texto: tx, inverso: cor, fraco: N.misturaCor(tx, cor, 0.2), destaque: tx, sobreDestaque: cor, cartao: N.misturaCor(cor, claro ? '#ffffff' : '#000000', 0.12), sutil: N.misturaCor(cor, claro ? '#ffffff' : '#000000', 0.2), linha: comAlfa(tx, 0.16), balao: N.misturaCor(cor, claro ? '#000000' : '#ffffff', 0.25), escuro: claro };
    }
    if (fundo === 'escuro') {
      const d = N.contraste(cor, '#09090b') >= 2.4 ? cor : '#ffffff';
      return { fundo: '#09090b', texto: '#ffffff', inverso: '#09090b', fraco: '#a3a3ad', destaque: d, sobreDestaque: N.textoSobre(d), cartao: '#17171b', sutil: '#26262c', linha: 'rgba(255,255,255,.12)', balao: '#26262c', escuro: true };
    }
    const d = N.contraste(cor, '#ffffff') >= 1.9 ? cor : '#0b0b0c';
    return { fundo: '#ffffff', texto: '#0b0b0c', inverso: '#ffffff', fraco: '#6a6a74', destaque: d, sobreDestaque: N.textoSobre(d), cartao: '#ffffff', sutil: '#eeeef1', linha: 'rgba(11,11,12,.08)', balao: '#e6e6ea', escuro: false };
  }

  function pintarFundo(g, tipo, cor, t) {
    const { ctx, W, H, pal } = g, M = Math.max(W, H);
    ctx.fillStyle = pal.fundo; ctx.fillRect(0, 0, W, H);
    if (tipo === 'claro') {
      const l = ctx.createLinearGradient(0, 0, 0, H);
      l.addColorStop(0, '#dcdce1'); l.addColorStop(0.24, '#ffffff'); l.addColorStop(0.68, '#ffffff'); l.addColorStop(1, '#d3d3da');
      ctx.fillStyle = l; ctx.fillRect(0, 0, W, H);
    } else {
      const x = W * (0.5 + 0.22 * Math.sin(t * 0.5)), y = tipo === 'escuro' ? H * 1.02 : H * 0.2;
      const r = ctx.createRadialGradient(x, y, 0, x, y, M * 0.6);
      const c = tipo === 'escuro' ? cor : N.misturaCor(cor, '#ffffff', 0.4);
      r.addColorStop(0, comAlfa(c, tipo === 'escuro' ? 0.34 : 0.45)); r.addColorStop(1, comAlfa(c, 0));
      ctx.fillStyle = r; ctx.fillRect(0, 0, W, H);
    }
  }

  function desenharCena(ctx, proj, linha, i, t, F, formato, esc) {
    const cena = proj.cenas[i], def = window.Cenas[cena.tipo], lt = N.tempoLocal(linha, i, t);
    const cor = proj.marca.cor, fundo = cena.dados.fundo || 'claro';
    const g = { ctx, W: F.W, H: F.H, t: lt.t, dur: lt.dur, pal: paleta(fundo, cor), fonte: D.FONTES[proj.marca.fonte] || D.FONTES['inter-tight'], marca: proj.marca, esc, formato };
    pintarFundo(g, fundo, cor, t);
    ctx.save(); def.desenhar(g, cena.dados); ctx.restore();
  }

  /** Desenha o instante t em ctx. O canvas deve ter a proporção do formato. */
  function desenhar(ctx, proj, t, formato, linha) {
    const F = FORMATOS[formato], cw = ctx.canvas.width, ch = ctx.canvas.height, esc = cw / F.W;
    linha = linha || N.linhaDoTempo(proj.cenas);
    ctx.setTransform(esc, 0, 0, esc, 0, 0);
    ctx.globalAlpha = 1; ctx.filter = 'none';
    const q = N.quadroEm(linha, t);
    if (!q) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, F.W, F.H); return; }
    if (q.b === null) { desenharCena(ctx, proj, linha, q.a, t, F, formato, esc); return; }
    const A = D.camada('cenaA', cw, ch, esc), B = D.camada('cenaB', cw, ch, esc), { W, H } = F, p = q.p;
    desenharCena(A, proj, linha, q.a, t, F, formato, esc);
    desenharCena(B, proj, linha, q.b, t, F, formato, esc);
    const pinta = (c, x = 0, y = 0, z = 1, a = 1) => {
      ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2 + x, H / 2 + y); ctx.scale(z, z);
      ctx.drawImage(c.canvas, -W / 2, -H / 2, W, H); ctx.restore();
    };
    if (q.trans === 'deslizar') {
      const e = curva.forte(p), hz = formato === 'h';
      pinta(A, hz ? -W * e : 0, hz ? 0 : -H * e); pinta(B, hz ? W * (1 - e) : 0, hz ? 0 : H * (1 - e));
    } else if (q.trans === 'circulo') {
      pinta(A); ctx.save(); ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.hypot(W, H) / 2 * curva.entrarSair(p) + 1, 0, 7); ctx.clip(); pinta(B); ctx.restore();
    } else if (q.trans === 'zoom') {
      const e = curva.entrarSair(p);
      pinta(B); pinta(A, 0, 0, 1 + e * 0.9, 1 - limitar(e * 1.5 - 0.25));
    } else {
      const e = curva.entrarSair(p), dy = mistura(H, -H, e);
      if (dy > 0) pinta(A); else { pinta(B); }
      if (dy > 0) { ctx.fillStyle = proj.marca.cor; ctx.fillRect(0, dy, W, H); }
      else { ctx.fillStyle = proj.marca.cor; ctx.fillRect(0, dy, W, H); }
    }
  }

  /** Garante fontes e imagens prontas antes de exportar. */
  async function preparar(proj) {
    const f = D.FONTES[proj.marca.fonte] || D.FONTES['inter-tight'], fam = new Set([f.familia, f.apoio || f.familia, 'Inter Tight']);
    await Promise.all([...fam].map(x => document.fonts.load(`700 40px "${x}"`)));
    const srcs = new Set([proj.marca.logo]);
    for (const c of proj.cenas) {
      srcs.add(c.dados.imagem);
      if (Array.isArray(c.dados.itens)) c.dados.itens.forEach(i => srcs.add(i.imagem));
    }
    await Promise.all([...srcs].filter(Boolean).map(D.carregar));
    D.limparMedidas();
  }
  window.Motor = { FORMATOS, TRANSICOES, desenhar, preparar, paleta };
})();
