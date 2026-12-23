/* Música: leitura, batidas, prévia e mixagem para o arquivo final. */
(function () {
  'use strict';
  let ctx, fonte, ganho, base = null, vez = 0;
  const prontos = new WeakMap();
  const contexto = () => ctx || (ctx = new AudioContext({ sampleRate: 48000 }));

  async function ler(arquivo) {
    if (!prontos.has(arquivo)) prontos.set(arquivo, await contexto().decodeAudioData(await arquivo.arrayBuffer()));
    return prontos.get(arquivo);
  }
  async function criar(arquivo) {
    const buf = await ler(arquivo), mono = new Float32Array(buf.length);
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) mono[i] += d[i] / buf.numberOfChannels; }
    const { bpm, batidas, clareza } = window.Nucleo.detectarBatidas(mono, buf.sampleRate);
    return { nome: arquivo.name, arquivo, duracao: buf.duration, bpm, batidas, clareza, meia: false, volume: 0.8, inicio: 0 };
  }
  /** Batidas no tempo do vídeo, descontando o ponto de início da música. Com `meia`, valem os pontos entre uma batida e outra. */
  function batidasDoVideo(m) {
    if (!m) return [];
    const grade = m.meia ? m.batidas.slice(1).map((b, i) => (b + m.batidas[i]) / 2) : m.batidas;
    return grade.filter(b => b >= m.inicio).map(b => b - m.inicio);
  }

  function envelope(g, m, t0, deslocado, total) {
    // Saída suave no fim do vídeo ou da música, o que vier antes.
    const fim = Math.min(total, m.duracao - m.inicio), queda = Math.max(0, fim - 1.2);
    const em = t => (t < queda ? m.volume : m.volume * Math.max(0, (fim - t) / 1.2));
    g.gain.setValueAtTime(em(deslocado), t0);
    if (queda > deslocado) g.gain.setValueAtTime(m.volume, t0 + queda - deslocado);
    if (fim > deslocado) g.gain.linearRampToValueAtTime(0, t0 + fim - deslocado);
  }
  function parar() { vez++; base = null; if (fonte) { try { fonte.stop(); } catch (e) { /* já parou */ } fonte.disconnect(); ganho.disconnect(); fonte = null; } }
  async function tocar(m, t, total) {
    parar();
    const minha = vez, buf = await ler(m.arquivo), c = contexto();
    await c.resume();
    if (minha !== vez) return; // pausaram ou pularam enquanto o áudio carregava
    if (m.inicio + t >= buf.duration) return;
    fonte = c.createBufferSource(); ganho = c.createGain();
    fonte.buffer = buf; fonte.connect(ganho).connect(c.destination);
    envelope(ganho, m, c.currentTime, t, total);
    fonte.start(0, m.inicio + t);
    base = { em: c.currentTime, t };
  }
  /** Tempo do vídeo segundo o relógio do áudio, ou null se não há música tocando. */
  const tempo = () => (base ? Math.max(base.t, base.t + ctx.currentTime - base.em - (ctx.outputLatency || 0)) : null);
  async function mixar(m, total) {
    const buf = await ler(m.arquivo), off = new OfflineAudioContext(2, Math.ceil(total * 48000), 48000);
    const f = off.createBufferSource(), g = off.createGain();
    f.buffer = buf; f.connect(g).connect(off.destination);
    envelope(g, m, 0, 0, total);
    f.start(0, m.inicio);
    return off.startRendering();
  }
  /** Picos por segundo, para desenhar a forma de onda. */
  async function picos(arquivo, porSeg = 60) {
    const buf = await ler(arquivo), d = buf.getChannelData(0), passo = buf.sampleRate / porSeg, r = new Float32Array(Math.ceil(d.length / passo));
    for (let i = 0; i < r.length; i++) { let m = 0; for (let j = Math.floor(i * passo), f = Math.min(d.length, j + passo); j < f; j += 4) m = Math.max(m, Math.abs(d[j])); r[i] = m; }
    return r;
  }
  window.Som = { criar, batidasDoVideo, tocar, parar, tempo, mixar, picos, ler, contexto };
})();
