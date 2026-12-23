/* Exportação: desenha quadro a quadro e grava um MP4 com WebCodecs. */
(function () {
  'use strict';
  const N = window.Nucleo;
  const NOMES = { avc1: 'avc', vp09: 'vp9', mp4a: 'aac', opus: 'opus' };
  const nome = cfg => NOMES[cfg.codec.slice(0, 4)];
  const COR = { primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false };
  const suportado = () => 'VideoEncoder' in window && 'filter' in CanvasRenderingContext2D.prototype;
  // MessageChannel não sofre a pausa que setTimeout tem em abas de fundo.
  const respirar = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });

  /** Primeira configuração que grava de verdade uma amostra: só perguntar se é suportada não basta em todo computador. */
  async function escolher(Classe, lista, amostra) {
    for (const cfg of lista) {
      try {
        if (!(await Classe.isConfigSupported(cfg)).supported) continue;
        let pedacos = 0, falha = null;
        const enc = new Classe({ output: () => { pedacos++; }, error: e => { falha = e; } });
        enc.configure(cfg); amostra(enc); await enc.flush(); enc.close();
        if (pedacos && !falha) return cfg;
      } catch (e) { /* tenta a próxima */ }
    }
    return null;
  }
  const imagemYuv = (yuv, F, i, fps) => new VideoFrame(yuv, { format: 'I420', codedWidth: F.W, codedHeight: F.H, colorSpace: COR, timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
  function escolherVideo(F, fps) {
    const base = { width: F.W, height: F.H, framerate: fps, bitrate: fps > 30 ? 20e6 : 14e6, latencyMode: 'quality' }, lista = [];
    // Por software primeiro: o resultado é igual em qualquer placa de vídeo.
    for (const hardwareAcceleration of ['prefer-software', 'no-preference']) for (const codec of ['avc1.64002A', 'avc1.4D002A', 'avc1.42002A']) lista.push({ ...base, codec, hardwareAcceleration, avc: { format: 'avc' } });
    lista.push({ ...base, codec: 'vp09.00.41.08' });
    const cinza = new Uint8Array(F.W * F.H * 3 / 2).fill(128);
    return escolher(VideoEncoder, lista, enc => { for (let i = 0; i < 2; i++) { const f = imagemYuv(cinza, F, i, fps); enc.encode(f); f.close(); } });
  }
  function escolherAudio() {
    if (!('AudioEncoder' in window)) return null;
    const lista = ['mp4a.40.2', 'opus'].map(codec => ({ codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }));
    return escolher(AudioEncoder, lista, enc => { const d = blocoSom(new Float32Array(9600), 0); enc.encode(d); d.close(); });
  }
  /** Bloco de som estéreo planar (esquerda inteira, depois direita). */
  const blocoSom = (dados, pos) => new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: dados.length / 2, numberOfChannels: 2, timestamp: Math.round(pos * 1e6 / 48000), data: dados });

  /** Devolve { blob, avisos }. `sinal` é um AbortSignal. */
  async function exportar(proj, { formato, fps = 30, desfoque = true, aoProgredir = () => {}, sinal }) {
    if (!suportado()) throw new Error('Este navegador não grava vídeo. Abra o estúdio no Chrome ou no Edge atualizado.');
    const cancelar = () => { if (sinal && sinal.aborted) throw new DOMException('Exportação cancelada', 'AbortError'); };
    const F = window.Motor.FORMATOS[formato], linha = N.linhaDoTempo(proj.cenas), avisos = [];
    const total = Math.max(1, Math.round(linha.total * fps));
    await window.Motor.preparar(proj);
    const v = await escolherVideo(F, fps);
    if (!v) throw new Error('Este navegador não tem um codificador de vídeo compatível. Use o Chrome ou o Edge atualizado.');
    if (nome(v) !== 'avc') avisos.push('Seu navegador não tem H.264, então o vídeo saiu em VP9. O Instagram pode recusar: exporte pelo Chrome no Windows ou no Mac.');

    let som = null, a = null;
    if (proj.musica) {
      som = await window.Som.mixar(proj.musica, linha.total);
      a = await escolherAudio();
      if (!a) { som = null; avisos.push('Este navegador não grava áudio: o vídeo saiu sem a música.'); }
      else if (nome(a) !== 'aac') avisos.push('Seu navegador não tem AAC, então a música saiu em Opus. Alguns aplicativos podem tocar sem som: exporte pelo Chrome no Windows ou no Mac.');
    }
    const alvo = new Mp4Muxer.ArrayBufferTarget();
    const mux = new Mp4Muxer.Muxer({
      target: alvo, fastStart: 'in-memory', firstTimestampBehavior: 'offset',
      video: { codec: nome(v), width: F.W, height: F.H, frameRate: fps },
      ...(som ? { audio: { codec: nome(a), numberOfChannels: 2, sampleRate: 48000 } } : {}),
    });
    let falha = null;
    const erro = e => { falha = falha || e; };
    // Um erro dentro da saída não chega ao `error` do codificador: sem isto, o arquivo sairia incompleto em silêncio.
    const saida = grava => (c, m) => { try { grava(c, m); } catch (e) { erro(e); } };
    const ve = new VideoEncoder({ output: saida((c, m) => mux.addVideoChunk(c, m)), error: erro });
    let ae = null, somDesde = null;
    try {
      ve.configure(v);
      if (som) {
        // O AAC tem um atraso interno e o primeiro bloco pode vir com tempo negativo, que o MP4 não aceita.
        ae = new AudioEncoder({ output: saida((c, m) => { somDesde ??= c.timestamp; mux.addAudioChunk(c, m, c.timestamp - somDesde); }), error: erro });
        ae.configure(a);
      }
      // O som entra junto com a imagem, para o arquivo sair intercalado.
      let pos = 0;
      const gravarSom = ate => {
        while (som && pos < som.length && pos / 48000 < ate) {
          const q = Math.min(4800, som.length - pos), dados = new Float32Array(q * 2);
          dados.set(som.getChannelData(0).subarray(pos, pos + q), 0); dados.set(som.getChannelData(1).subarray(pos, pos + q), q);
          const ad = blocoSom(dados, pos);
          ae.encode(ad); ad.close(); pos += q;
        }
      };
      const novo = () => { const c = document.createElement('canvas'); c.width = F.W; c.height = F.H; return c.getContext('2d', { alpha: false, willReadFrequently: false }); };
      const yuv = new Uint8Array(F.W * F.H * 3 / 2), quadro = novo(), soma = desfoque ? novo() : null;
      for (let i = 0; i < total; i++) {
        cancelar(); if (falha) throw falha;
        const t = i / fps;
        if (desfoque) {
          // Obturador de 180°: média de vários instantes, com mais amostras nas transições.
          const q = N.quadroEm(linha, t), n = q && q.b !== null ? 9 : 4;
          for (let k = 0; k < n; k++) {
            window.Motor.desenhar(quadro, proj, t + (k / n) * 0.5 / fps, formato, linha);
            soma.globalAlpha = 1 / (k + 1); soma.drawImage(quadro.canvas, 0, 0);
          }
        } else window.Motor.desenhar(quadro, proj, t, formato, linha);
        // Converter aqui garante as mesmas cores em qualquer computador: direto do canvas, alguns gravam em faixa completa.
        N.paraI420((soma || quadro).getImageData(0, 0, F.W, F.H).data, F.W, F.H, yuv);
        const vf = imagemYuv(yuv, F, i, fps);
        ve.encode(vf, { keyFrame: i % (fps * 2) === 0 }); vf.close();
        gravarSom((i + 1) / fps);
        aoProgredir((i + 1) / total);
        do { await respirar(); } while (ve.encodeQueueSize > 4 && !falha && !(sinal && sinal.aborted));
      }
      await ve.flush();
      gravarSom(Infinity);
      if (ae) await ae.flush();
      cancelar(); if (falha) throw falha;
      mux.finalize();
      return { blob: new Blob([alvo.buffer], { type: 'video/mp4' }), avisos };
    } finally {
      if (ve.state !== 'closed') ve.close();
      if (ae && ae.state !== 'closed') ae.close();
    }
  }
  window.Exportador = { exportar, suportado };
})();
