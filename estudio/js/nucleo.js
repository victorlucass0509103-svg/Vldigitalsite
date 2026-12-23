/* Núcleo: matemática de tempo, cores e batidas. Sem DOM, testável no Node. */
(function (raiz) {
  'use strict';
  const T_TRANS = 0.5; // duração da transição, centrada no corte
  const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mistura = (a, b, p) => a + (b - a) * p;

  const curva = {
    linear: p => p,
    sair: p => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
    entrarSair: p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    forte: p => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? Math.pow(2, 20 * p - 10) / 2 : (2 - Math.pow(2, -20 * p + 10)) / 2),
    mola: p => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(9 * p)),
  };
  /** Progresso 0..1 de um trecho que começa em `ini` e dura `dur`. */
  const prog = (t, ini, dur, c = curva.sair) => c(limitar((t - ini) / dur));

  /** Instantes de corte e transições. A soma das durações é a duração do vídeo. */
  function linhaDoTempo(cenas) {
    let c = 0;
    const itens = cenas.map((cena, i) => {
      const ini = c;
      c += cena.duracao;
      return { i, ini, fim: c, trans: i ? cena.transicao || 'corte' : 'corte' };
    });
    return { itens, total: c };
  }

  /** O que aparece no instante t: cena atual e, durante a transição, a próxima. */
  function quadroEm(linha, t) {
    const { itens, total } = linha;
    if (!itens.length) return null;
    t = limitar(t, 0, total);
    const meia = T_TRANS / 2;
    for (let i = 1; i < itens.length; i++) {
      const b = itens[i];
      if (b.trans !== 'corte' && Math.abs(t - b.ini) < meia) {
        return { a: i - 1, b: i, p: (t - b.ini + meia) / T_TRANS, trans: b.trans };
      }
    }
    let k = itens.findIndex(x => t < x.fim);
    if (k < 0) k = itens.length - 1;
    return { a: k, b: null, p: 0, trans: null };
  }

  /** Tempo interno da cena: começa um pouco antes do corte quando há transição. */
  function tempoLocal(linha, i, t) {
    const it = linha.itens[i];
    const atraso = it.trans === 'corte' ? 0 : 0.05;
    return { t: t - it.ini + atraso, dur: it.fim - it.ini };
  }

  /* ---- cores ---- */
  function rgb(hex) {
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    const n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const hex = c => '#' + c.map(v => Math.round(limitar(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const misturaCor = (a, b, p) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => mistura(v, y[i], p))); };
  const comAlfa = (c, a) => `rgba(${rgb(c).join(',')},${a})`;
  function luminancia(c) {
    const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contraste(a, b) {
    const x = luminancia(a), y = luminancia(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  const textoSobre = c => (contraste(c, '#ffffff') >= 3 ? '#ffffff' : '#0b0b0c');

  /** RGBA para I420 em BT.709 faixa limitada, o padrão que players e redes esperam. */
  function paraI420(px, W, H, saida) {
    const cw = W >> 1, ch = H >> 1, iu = W * H, iv = iu + cw * ch, passo = W * 4;
    for (let i = 0, p = 0; i < iu; i++, p += 4) saida[i] = (11966 * px[p] + 40254 * px[p + 1] + 4064 * px[p + 2] + 1081344) >> 16;
    for (let y = 0, k = 0; y < ch; y++) {
      let p = y * 2 * passo;
      for (let x = 0; x < cw; x++, k++, p += 8) {
        const q = p + passo;
        const r = px[p] + px[p + 4] + px[q] + px[q + 4], g = px[p + 1] + px[p + 5] + px[q + 1] + px[q + 5], b = px[p + 2] + px[p + 6] + px[q + 2] + px[q + 6];
        saida[iu + k] = (-6596 * r - 22188 * g + 28784 * b + 33685504) >> 18;
        saida[iv + k] = (28784 * r - 26145 * g - 2639 * b + 33685504) >> 18;
      }
    }
    return saida;
  }

  /** Lê número digitado à brasileira: "1.500", "4,9" e também "4.9". */
  function numeroBr(txt) {
    const s = String(txt).trim();
    if (!/^-?\d[\d.,]*$/.test(s)) return { valor: NaN, casas: 0 };
    const milhar = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s), limpo = milhar ? s.replace(/\./g, '').replace(',', '.') : s.replace(',', '.');
    return { valor: Number(limpo), casas: (limpo.split('.')[1] || '').length };
  }

  /* ---- batidas ---- */
  /** Estima BPM e grade de batidas de um sinal mono. */
  function detectarBatidas(sinal, taxa) {
    const SALTO = 512, n = Math.floor(Math.min(sinal.length, taxa * 90) / SALTO);
    const duracao = sinal.length / taxa, fps = taxa / SALTO;
    if (n < fps * 3) return { bpm: 0, batidas: [] };
    const fluxo = new Float32Array(n);
    let ant = 0, soma = 0, lp = 0;
    for (let i = 0; i < n; i++) {
      let eg = 0, grave = 0;
      for (let j = i * SALTO; j < (i + 1) * SALTO; j++) {
        lp += 0.03 * (sinal[j] - lp);
        eg += sinal[j] * sinal[j]; grave += lp * lp;
      }
      const e = Math.log(1 + 100 * Math.sqrt(eg / SALTO)) + Math.log(1 + 300 * Math.sqrt(grave / SALTO));
      fluxo[i] = i ? Math.max(0, e - ant) : 0;
      ant = e; soma += fluxo[i];
    }
    const media = soma / n;
    if (media < 1e-5) return { bpm: 0, batidas: [] };
    for (let i = 0; i < n; i++) fluxo[i] -= media;

    let melhorLag = 0, melhor = -Infinity;
    for (let lag = Math.floor(fps * 60 / 180); lag <= Math.ceil(fps * 60 / 70); lag++) {
      let s = 0;
      for (let i = 0; i + lag < n; i++) s += fluxo[i] * Math.max(fluxo[i + lag], (fluxo[i + lag + 1] || 0));
      const bpm = 60 * fps / lag;
      s = s / (n - lag) * Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 0.9, 2));
      if (s > melhor) { melhor = s; melhorLag = lag; }
    }
    // Refinamento: período fracionário e fase, para a grade não escorregar.
    const em = x => { const i = Math.floor(x), f = x - i; return (fluxo[i] || 0) * (1 - f) + (fluxo[i + 1] || 0) * f; };
    let per = melhorLag, fase = 0; melhor = -Infinity;
    for (let p = melhorLag * 0.97; p <= melhorLag * 1.03; p += melhorLag * 0.0005) {
      for (let f = 0; f < p; f += 0.5) {
        let s = 0, q = 0;
        for (let x = f; x < n; x += p) { s += em(x); q++; }
        if (s / q > melhor) { melhor = s / q; per = p; fase = f; }
      }
    }
    const batidas = [];
    for (let x = (fase + 0.5) / fps; x < duracao; x += per / fps) batidas.push(x);
    return { bpm: Math.round(60 * fps / per), batidas };
  }

  /** Move cada corte para a batida mais próxima, respeitando a duração mínima. */
  function ajustarCortes(duracoes, batidas, minimo = 1.2) {
    let alvo = 0, anterior = 0;
    return duracoes.map(d => {
      alvo += d;
      let corte = null;
      for (const b of batidas) {
        if (b < anterior + minimo) continue;
        if (corte === null || Math.abs(b - alvo) < Math.abs(corte - alvo)) corte = b;
      }
      // Depois do fim da música não há batida por perto: mantém a duração pedida.
      if (corte === null || Math.abs(corte - alvo) > 1.5) corte = Math.max(alvo, anterior + minimo);
      const nova = corte - anterior;
      anterior = corte;
      return Math.round(nova * 1000) / 1000;
    });
  }

  const api = { T_TRANS, limitar, mistura, curva, prog, linhaDoTempo, quadroEm, tempoLocal, rgb, misturaCor, comAlfa, luminancia, contraste, textoSobre, paraI420, numeroBr, detectarBatidas, ajustarCortes };
  raiz.Nucleo = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
