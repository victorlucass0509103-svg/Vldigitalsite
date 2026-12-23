/* Desenho: texto animado, cartões, imagens, cursor e perspectiva em canvas. */
(function () {
  'use strict';
  const N = window.Nucleo;
  const { prog, curva, mistura, limitar, comAlfa } = N;

  const FONTES = {
    'inter-tight': { nome: 'Inter Tight', familia: 'Inter Tight', peso: 700, normal: 500, espaco: -0.035, linha: 1.04 },
    'manrope': { nome: 'Manrope', familia: 'Manrope', peso: 800, normal: 500, espaco: -0.035, linha: 1.1 },
    'space-grotesk': { nome: 'Space Grotesk', familia: 'Space Grotesk', peso: 700, normal: 500, espaco: -0.04, linha: 1.06 },
    'anton': { nome: 'Anton', familia: 'Anton', peso: 400, normal: 400, espaco: 0, linha: 1.14, apoio: 'Inter Tight', alta: true },
    'fraunces': { nome: 'Fraunces', familia: 'Fraunces', peso: 600, normal: 500, espaco: -0.03, linha: 1.1, apoio: 'Inter Tight' },
  };

  /* ---- imagens ---- */
  const imagens = new Map();
  let aoCarregar = () => {};
  function resolver(src) { return src && src.startsWith('demo:') ? (window.DEMO || {})[src.slice(5)] : src; }
  function carregar(src) {
    const url = resolver(src);
    if (!url) return Promise.resolve(null);
    if (!imagens.has(src)) {
      const img = new Image();
      const item = { img, ok: false };
      item.espera = new Promise(r => {
        img.onload = () => { item.ok = true; aoCarregar(); r(img); };
        img.onerror = () => r(null);
      });
      img.src = url;
      imagens.set(src, item);
    }
    return imagens.get(src).espera;
  }
  function imagem(src) {
    if (!src) return null;
    const it = imagens.get(src);
    if (!it) { carregar(src); return null; }
    return it.ok ? it.img : null;
  }

  /* ---- camadas ---- */
  const camadas = new Map();
  function camada(nome, w, h, esc) {
    let c = camadas.get(nome);
    if (!c) { c = document.createElement('canvas'); camadas.set(nome, c); }
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const x = c.getContext('2d');
    x.reset();
    x.setTransform(esc, 0, 0, esc, 0, 0);
    return x;
  }

  /* ---- texto ---- */
  let miudo = false;
  /** Roda `fn` e diz se algum texto encolheu a ponto de ficar ruim de ler no celular. */
  function temMiudo(fn) { miudo = false; fn(); return miudo; }
  const medidas = new Map();
  const limparMedidas = () => medidas.clear();
  function aplicarFonte(ctx, f, peso, tam, apoio) {
    const familia = apoio && f.apoio ? f.apoio : f.familia;
    ctx.font = `${peso} ${tam}px "${familia}", "Inter Tight", sans-serif`;
    ctx.letterSpacing = `${(apoio && f.apoio ? -0.02 : f.espaco) * tam}px`;
  }

  /** Quebra o texto em linhas e reduz o corpo até caber. *palavra* vira destaque. */
  function compor(g, str, o) {
    const f = g.fonte, apoio = !!o.apoio;
    const peso = o.peso || (apoio ? f.normal : f.peso);
    str = String(str || '').trim();
    if (f.alta && !apoio) str = str.toUpperCase();
    const chave = [str, o.tam, o.max, o.linhas, peso, apoio, f.familia].join('|');
    if (medidas.has(chave)) return medidas.get(chave);
    if (medidas.size > 1500) medidas.clear();
    const ctx = g.ctx;
    ctx.save();
    const partes = [];
    str.split('\n').forEach((lin, k) => {
      let dest = false;
      lin.split(/\s+/).filter(Boolean).forEach((w, j) => {
        if (w.startsWith('*')) { dest = true; w = w.slice(1); }
        const m = w.match(/^(.*)\*([.,!?:;]*)$/);
        partes.push({ s: m ? m[1] + m[2] : w, dest, quebra: k > 0 && j === 0 });
        if (m) dest = false;
      });
    });
    let tam = o.tam, linhas;
    for (;;) {
      aplicarFonte(ctx, f, peso, tam, apoio);
      const esp = (ctx.measureText('a a').width - ctx.measureText('aa').width) * 1.2;
      const larguras = partes.map(p => ctx.measureText(p.s).width);
      const quebrar = max => {
        const ls = [{ pal: [], w: 0 }];
        partes.forEach((p, i) => {
          const w = larguras[i];
          let l = ls[ls.length - 1];
          if (l.pal.length && (p.quebra || l.w + esp + w > max)) { l = { pal: [], w: 0 }; ls.push(l); }
          const x = l.pal.length ? l.w + esp : 0;
          l.pal.push({ s: p.s, dest: p.dest, x, w });
          l.w = x + w;
        });
        return ls;
      };
      const largo = larguras.some(w => w > o.max);
      linhas = quebrar(o.max);
      // Equilibra as linhas: estreita a coluna enquanto o número de linhas não muda.
      for (let m = o.max * 0.95; linhas.length > 1 && m > o.max * 0.5; m -= o.max * 0.05) {
        const l = quebrar(m);
        if (l.length !== linhas.length || larguras.some(w => w > m)) break;
        linhas = l;
      }
      if ((!largo && linhas.length <= (o.linhas || 3)) || tam < 16) break;
      tam *= 0.94;
    }
    ctx.restore();
    const lh = tam * (o.lh || (apoio ? 1.32 : f.linha));
    const r = { linhas, tam, lh, peso, alt: lh * linhas.length, larg: Math.max(...linhas.map(l => l.w)) };
    medidas.set(chave, r);
    return r;
  }

  /**
   * Escreve texto palavra por palavra. (x, y) é o centro, ou o topo com base:'topo'.
   * Devolve a caixa ocupada e as caixas das palavras em destaque.
   */
  function texto(g, str, o) {
    const ctx = g.ctx, b = compor(g, str, o), f = g.fonte;
    const topo = o.base === 'topo' ? o.y : o.y - b.alt / 2;
    const ini = o.ini === undefined ? -9 : o.ini, passo = o.passo === undefined ? 0.055 : o.passo, dur = o.dur || 0.65;
    // Sobre botões e balões o destaque sumiria no fundo: ali a palavra mantém a cor do texto.
    const cor = o.cor || g.pal.texto, corD = o.corDestaque || (o.cor && o.cor !== g.pal.fraco ? o.cor : g.pal.destaque);
    if (o.tam >= 34 && b.tam < 25) miudo = true;
    const destaques = [];
    let k = 0;
    ctx.save();
    aplicarFonte(ctx, f, b.peso, b.tam, o.apoio);
    ctx.textBaseline = 'alphabetic';
    const alfa = ctx.globalAlpha * (o.alfa === undefined ? 1 : o.alfa);
    b.linhas.forEach((l, i) => {
      const x0 = o.alinha === 'esquerda' ? o.x : o.x - l.w / 2;
      const y = topo + b.lh * (i + 0.5) + b.tam * 0.355;
      for (const p of l.pal) {
        const e = prog(g.t, ini + k * passo, dur);
        k++;
        if (p.dest) destaques.push({ x: x0 + p.x, y: topo + b.lh * i, w: p.w, h: b.lh, p: e });
        if (e <= 0) continue;
        ctx.globalAlpha = alfa * limitar(e * 1.6);
        const bl = (1 - e) * b.tam * 0.14 * g.esc;
        ctx.filter = bl > 0.4 ? `blur(${bl.toFixed(1)}px)` : 'none';
        ctx.fillStyle = p.dest ? corD : cor;
        ctx.fillText(p.s, x0 + p.x, y + (1 - e) * b.tam * 0.75);
      }
    });
    ctx.restore();
    const x = o.alinha === 'esquerda' ? o.x : o.x - b.larg / 2;
    return { x, y: topo, w: b.larg, h: b.alt, tam: b.tam, destaques };
  }

  /* ---- formas ---- */
  function caixa(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), Math.max(0, Math.min(r, w / 2, h / 2)));
  }
  function cartao(g, x, y, w, h, r, o = {}) {
    const ctx = g.ctx;
    ctx.save();
    if (o.sombra !== false) {
      ctx.shadowColor = g.pal.escuro ? 'rgba(0,0,0,.55)' : 'rgba(20,22,40,.16)';
      ctx.shadowBlur = 70 * g.esc; ctx.shadowOffsetY = 26 * g.esc;
    }
    ctx.fillStyle = o.cor || g.pal.cartao;
    caixa(ctx, x, y, w, h, r); ctx.fill();
    ctx.restore();
    if (o.borda !== false) {
      ctx.save(); ctx.strokeStyle = g.pal.linha; ctx.lineWidth = 2;
      caixa(ctx, x + 1, y + 1, w - 2, h - 2, r - 1); ctx.stroke(); ctx.restore();
    }
  }

  /** Imagem em 'cobrir' ou 'conter'. Sem imagem, mostra um espaço reservado discreto. */
  function foto(g, src, x, y, w, h, o = {}) {
    const ctx = g.ctx, img = imagem(src);
    ctx.save();
    caixa(ctx, x, y, w, h, o.r || 0); ctx.clip();
    if (img) {
      const iw = img.naturalWidth || 600, ih = img.naturalHeight || 600;
      const s = (o.modo === 'conter' ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih)) * (o.zoom || 1);
      ctx.imageSmoothingQuality = 'high';
      const dy = o.topo ? y - (ih * s - h) * (o.rolar || 0) : y + (h - ih * s) / 2;
      ctx.drawImage(img, x + (w - iw * s) / 2, dy, iw * s, ih * s);
    } else {
      ctx.fillStyle = g.pal.sutil; ctx.fillRect(x, y, w, h);
      const m = Math.min(w, h) * 0.13, cx = x + w / 2, cy = y + h / 2;
      ctx.strokeStyle = g.pal.fraco; ctx.lineWidth = Math.max(3, m * 0.09); ctx.lineJoin = 'round';
      caixa(ctx, cx - m, cy - m * 0.8, m * 2, m * 1.6, m * 0.3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - m * 0.75, cy + m * 0.5); ctx.lineTo(cx - m * 0.2, cy - m * 0.1);
      ctx.lineTo(cx + m * 0.2, cy + m * 0.3); ctx.lineTo(cx + m * 0.45, cy + m * 0.05); ctx.lineTo(cx + m * 0.75, cy + m * 0.4); ctx.stroke();
    }
    ctx.restore();
  }

  function check(ctx, cx, cy, r, p, cor, lw) {
    if (p <= 0) return;
    const pts = [[-0.45, 0.02], [-0.12, 0.34], [0.48, -0.32]].map(([a, b]) => [cx + a * r, cy + b * r]);
    const corte = 0.36;
    ctx.save(); ctx.strokeStyle = cor; ctx.lineWidth = lw || r * 0.17; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(...pts[0]);
    const a = limitar(p / corte), b = limitar((p - corte) / (1 - corte));
    ctx.lineTo(mistura(pts[0][0], pts[1][0], a), mistura(pts[0][1], pts[1][1], a));
    if (b > 0) ctx.lineTo(mistura(pts[1][0], pts[2][0], b), mistura(pts[1][1], pts[2][1], b));
    ctx.stroke(); ctx.restore();
  }

  /** Cursor que anda de `de` até `ate`, clica em tClique e deixa uma onda. */
  function cursor(g, de, ate, tIni, tClique) {
    const ctx = g.ctx, t = g.t;
    if (t < tIni) return;
    const p = prog(t, tIni, Math.max(0.2, tClique - tIni - 0.08), curva.entrarSair);
    const x = mistura(de[0], ate[0], p), y = mistura(de[1], ate[1], p) - Math.sin(p * Math.PI) * 50;
    const onda = prog(t, tClique, 0.55);
    ctx.save();
    if (onda > 0 && onda < 1) {
      ctx.strokeStyle = comAlfa(g.pal.escuro ? '#ffffff' : '#0b0b0c', 0.45 * (1 - onda)); ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(ate[0], ate[1], 20 + onda * 90, 0, 7); ctx.stroke();
    }
    ctx.globalAlpha = limitar((t - tIni) * 6) * (1 - prog(t, tClique + 0.45, 0.3, curva.linear));
    const aperto = 1 - 0.2 * Math.max(0, 1 - Math.abs(t - tClique) / 0.12);
    ctx.translate(x, y); ctx.scale(2.6 * aperto, 2.6 * aperto);
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 16 * g.esc; ctx.shadowOffsetY = 6 * g.esc;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 25); ctx.lineTo(6.2, 19.4); ctx.lineTo(10.4, 28.6);
    ctx.lineTo(14.6, 26.7); ctx.lineTo(10.5, 17.8); ctx.lineTo(18.6, 17.6); ctx.closePath();
    ctx.fillStyle = '#0b0b0c'; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.restore();
  }

  /** Desenha `fn` girado no eixo vertical, com perspectiva, em torno de (cx, cy). */
  function girar(g, ang, caixaRef, fn) {
    const { x, y, w, h } = caixaRef;
    if (Math.abs(ang) < 0.004) { fn(g); return; }
    const c = camada('giro', g.ctx.canvas.width, g.ctx.canvas.height, g.esc);
    fn(Object.assign(Object.create(g), { ctx: c }));
    // Percorre colunas inteiras de pixel no destino e busca a origem: sem emendas nas sombras.
    const e = g.esc, cx = x + w / 2, cy = y + h / 2, folga = 110, F = 2200;
    const cos = Math.cos(ang), sin = Math.sin(ang), cw = c.canvas.width, ch = c.canvas.height;
    const x0 = Math.max(0, x - folga), x1 = Math.min(g.W, x + w + folga);
    const y0 = Math.max(0, y - folga), y1 = Math.min(g.H, y + h + folga);
    const ida = v => (v - cx) * cos / (1 + (v - cx) * sin / F);
    const volta = d => d / (cos - d * sin / F);
    const d = camada('giro2', cw, ch, 1), PX = 2;
    const de = Math.max(0, Math.floor((cx + ida(x0)) * e)), ate = Math.min(cw, Math.ceil((cx + ida(x1)) * e));
    for (let X = de; X < ate; X += PX) {
      const a = volta(X / e - cx), b = volta((X + PX) / e - cx), s = 1 / (1 + (a + b) / 2 * sin / F);
      d.drawImage(c.canvas, (cx + a) * e, y0 * e, Math.max(0.5, (b - a) * e), (y1 - y0) * e, X, (cy + (y0 - cy) * s) * e, PX, (y1 - y0) * s * e);
    }
    g.ctx.drawImage(d.canvas, 0, 0, cw / e, ch / e);
  }

  /** Marca: logo enviada, ou monograma + nome quando não há logo. */
  function marca(g, cx, cy, alt, maxW, p = 1) {
    const ctx = g.ctx, m = g.marca, img = imagem(m.logo);
    if (m.logo && !img) return;
    ctx.save();
    if (img) {
      const iw = img.naturalWidth || 600, ih = img.naturalHeight || 300;
      const s = Math.min(maxW / iw, alt * 1.6 / ih), w = iw * s, h = ih * s;
      ctx.beginPath(); ctx.rect(cx - (w / 2 + 4) * p, cy - h, (w + 8) * p, h * 2); ctx.clip();
      if (m.logoUmaCor) {
        const c = camada('logo', Math.max(1, Math.ceil(w * g.esc)), Math.max(1, Math.ceil(h * g.esc)), g.esc);
        c.drawImage(img, 0, 0, w, h); c.globalCompositeOperation = 'source-in';
        c.fillStyle = g.pal.texto; c.fillRect(0, 0, w, h);
        ctx.drawImage(c.canvas, cx - w / 2, cy - h / 2, w, h);
      } else ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
    } else {
      const nome = m.nome || 'Sua marca', gap = alt * 0.28;
      const b = compor(g, nome, { tam: alt * 0.82, max: maxW - alt - gap, linhas: 1 });
      const lado = Math.min(alt, b.tam * 1.35), w = lado + gap + b.larg, x = cx - w / 2;
      ctx.beginPath(); ctx.rect(cx - (w / 2 + 8) * p, cy - alt, (w + 16) * p, alt * 2); ctx.clip();
      ctx.fillStyle = g.pal.texto; caixa(ctx, x, cy - lado / 2, lado, lado, lado * 0.28); ctx.fill();
      const pal = nome.trim().split(/\s+/);
      const ini = /^[A-Z0-9]{2,3}$/.test(pal[0]) ? pal[0] : pal.slice(0, 2).map(s => s[0]).join('').toUpperCase();
      texto(g, ini, { x: x + lado / 2, y: cy, tam: lado * 0.5, max: lado * 0.8, linhas: 1, cor: g.pal.inverso });
      texto(g, nome, { x: x + lado + gap, y: cy, tam: b.tam, max: maxW, linhas: 1, alinha: 'esquerda' });
    }
    ctx.restore();
  }

  window.Desenho = { FONTES, carregar, imagem, resolver, camada, limparMedidas, temMiudo, compor, texto, caixa, cartao, foto, check, cursor, girar, marca, aoCarregar: fn => { aoCarregar = fn; } };
})();
