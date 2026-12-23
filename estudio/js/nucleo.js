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

  /* ---- batidas da música ---- */
  const SALTO = 512, JANELA = 2048, FAIXAS = 40;

  /** Força dos ataques a cada SALTO amostras: quanto cada faixa de frequência cresceu, em dB.
      Medir por faixa é essencial: numa música mixada o volume geral mal sobe no bumbo, e às vezes sobe entre as batidas. */
  function ataques(sinal, taxa) {
    const n = Math.floor((sinal.length - JANELA) / SALTO) + 1, meia = JANELA / 2;
    if (n < 4) return new Float32Array(0);
    const hann = new Float32Array(JANELA), cos = new Float64Array(meia), sen = new Float64Array(meia), troca = new Uint16Array(JANELA);
    for (let i = 0; i < JANELA; i++) { hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / JANELA); troca[i] = (troca[i >> 1] >> 1) | (i & 1 ? meia : 0); }
    for (let i = 0; i < meia; i++) { cos[i] = Math.cos(2 * Math.PI * i / JANELA); sen[i] = -Math.sin(2 * Math.PI * i / JANELA); }
    // Faixas na escala mel, que segue a audição: estreitas no grave, largas no agudo.
    const mel = f => 1127 * Math.log(1 + f / 700), m0 = mel(30), m1 = mel(Math.min(11000, taxa * 0.45));
    const lim = Array.from({ length: FAIXAS + 1 }, (_, i) => Math.max(1, Math.round(700 * (Math.exp((m0 + (m1 - m0) * i / FAIXAS) / 1127) - 1) * JANELA / taxa)));
    const re = new Float64Array(JANELA), im = new Float64Array(JANELA), energia = new Float32Array(n * FAIXAS);
    let maior = 0;
    for (let q = 0; q < n; q += 2) {
      // Uma transformada de Fourier resolve dois trechos: um na parte real, o seguinte na imaginária.
      const a = q * SALTO, b = a + SALTO, par = q + 1 < n;
      for (let i = 0; i < JANELA; i++) { const r = troca[i]; re[r] = sinal[a + i] * hann[i]; im[r] = par ? sinal[b + i] * hann[i] : 0; }
      for (let tam = 2; tam <= JANELA; tam <<= 1) {
        const m = tam >> 1, passo = JANELA / tam;
        for (let i = 0; i < JANELA; i += tam) for (let j = 0, k = 0; j < m; j++, k += passo) {
          const u = i + j, v = u + m, x = re[v] * cos[k] - im[v] * sen[k], y = re[v] * sen[k] + im[v] * cos[k];
          re[v] = re[u] - x; im[v] = im[u] - y; re[u] += x; im[u] += y;
        }
      }
      for (let f = 0; f < FAIXAS; f++) {
        const ate = Math.max(lim[f] + 1, lim[f + 1]);
        let ea = 0, eb = 0;
        for (let k = lim[f]; k < ate; k++) {
          const z = JANELA - k;
          ea += (re[k] + re[z]) ** 2 + (im[k] - im[z]) ** 2; eb += (im[k] + im[z]) ** 2 + (re[z] - re[k]) ** 2;
        }
        energia[q * FAIXAS + f] = ea /= ate - lim[f]; maior = Math.max(maior, ea);
        if (par) { energia[(q + 1) * FAIXAS + f] = eb /= ate - lim[f]; maior = Math.max(maior, eb); }
      }
    }
    const forca = new Float32Array(n);
    if (maior < 1e-6) return forca;
    for (let i = 0; i < energia.length; i++) energia[i] = 10 * Math.log10(Math.max(1e-8, energia[i] / maior));
    // O chimbal costuma marcar o contratempo: os agudos valem metade.
    const peso = lim.map(k => (k * taxa / JANELA > 4000 ? 0.5 : 1));
    for (let q = 2; q < n; q++) {
      let s = 0;
      for (let f = 0; f < FAIXAS; f++) s += peso[f] * Math.max(0, energia[q * FAIXAS + f] - energia[(q - 2) * FAIXAS + f]);
      forca[q] = s / FAIXAS;
    }
    return forca;
  }

  /** Acha as batidas de uma música. O andamento vem da autocorrelação dos ataques; as posições, de programação dinâmica
      (Ellis, 2007), que acompanha pequenas variações em vez de supor uma grade perfeita.
      `clareza` vai de 0 a 1: perto de 0 o pulso é fraco e o resultado merece ser conferido de ouvido. */
  function detectarBatidas(sinal, taxa) {
    const nada = { bpm: 0, batidas: [], clareza: 0 }, fps = taxa / SALTO, forca = ataques(sinal, taxa), n = forca.length;
    if (n < fps * 3) return nada;
    // Só interessa o que passa da média ao redor, na mesma escala do início ao fim.
    const viz = Math.round(fps), ate = new Float64Array(n + 1), x = new Float32Array(n);
    for (let i = 0; i < n; i++) ate[i + 1] = ate[i] + forca[i];
    let media = 0, quad = 0;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - viz), b = Math.min(n, i + viz + 1);
      x[i] = Math.max(0, forca[i] - (ate[b] - ate[a]) / (b - a)); media += x[i] / n; quad += x[i] * x[i] / n;
    }
    const escala = Math.sqrt(quad);
    if (escala < 0.02) return nada;

    // Andamento: um período só vale se os seus múltiplos também combinarem. Isso evita achar 2/3 ou 4/3 do real.
    const maxLag = Math.min(n - 1, Math.ceil(fps * 60 / 60 * 4) + 1), corr = new Float64Array(maxLag + 2);
    for (let l = 0; l <= maxLag; l++) { let s = 0; for (let i = 0; i + l < n; i++) s += (x[i] - media) * (x[i + l] - media); corr[l] = s / (n - l); }
    const em = l => { const i = Math.floor(l), f = l - i; return corr[i] * (1 - f) + corr[i + 1] * f; };
    let bpm = 120, melhor = -Infinity;
    for (let b = 60; b <= 190; b += 0.25) {
      const l = fps * 60 / b;
      let s = 0, p = 0;
      for (const [vezes, w] of [[1, 1], [2, 0.5], [4, 0.5]]) if (l * vezes < maxLag) { s += w * em(l * vezes); p += w; }
      s = s / p / corr[0] * Math.exp(-0.5 * (Math.log2(b / 115) / 0.7) ** 2);
      if (s > melhor) { melhor = s; bpm = b; }
    }

    // Posições: a melhor sequência é a que soma ataques fortes com intervalos próximos do período.
    const per = fps * 60 / bpm, r = Math.ceil(per / 8), y = new Float32Array(n), total = new Float64Array(n), veio = new Int32Array(n);
    for (let i = 0; i < n; i++) for (let j = Math.max(-r, -i); j <= r && i + j < n; j++) y[i] += x[i + j] / escala * Math.exp(-0.5 * (j * 32 / per) ** 2);
    const d0 = Math.round(per / 2), d1 = Math.round(per * 2), multa = Float64Array.from({ length: d1 + 1 }, (_, d) => -100 * Math.log(Math.max(1, d) / per) ** 2);
    for (let i = 0; i < n; i++) {
      let m = 0, k = -1;
      for (let d = d0; d <= d1 && d <= i; d++) { const s = total[i - d] + multa[d]; if (s > m) { m = s; k = i - d; } }
      total[i] = y[i] + m; veio[i] = k;
    }
    let fim = n - 1;
    for (let i = Math.max(0, n - Math.round(per)); i < n; i++) if (total[i] > total[fim]) fim = i;
    const batidas = [];
    for (let i = fim; i >= 0; i = veio[i]) batidas.push((i * SALTO + JANELA / 2) / taxa);
    batidas.reverse();
    if (batidas.length < 4) return nada;
    return { bpm: Math.round(60 * (batidas.length - 1) / (batidas.at(-1) - batidas[0])), batidas, clareza: limitar(melhor) };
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
