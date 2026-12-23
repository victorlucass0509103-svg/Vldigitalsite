/* Gravação do MP4: som em AAC e falhas no meio do caminho.
   O Chromium do Playwright não codifica AAC. Aqui um codificador simulado devolve quadros AAC reais,
   feitos no ffmpeg, com o primeiro bloco em tempo negativo. Roda no exportador do Modo rápido e no do Motion Studio X.
   Uso: node tests/estudio/gravacao.e2e.js [pasta do estúdio]   (precisa de playwright, ffmpeg e ffprobe) */
const { chromium } = require('playwright'), { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url');
const pasta = path.resolve(process.argv[2] || path.join(__dirname, '../../estudio')), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'estudio-'));
let falhas = 0;
const conferir = (c, m) => { console.log(`${c ? 'ok' : 'FALHOU'}: ${m}`); if (!c) falhas++; };

(async () => {
  const wav = path.join(tmp, 'som.wav'), aac = path.join(tmp, 'som.aac'), mp4 = path.join(tmp, 'saida.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', "aevalsrc='0.6*sin(2*PI*440*t)*exp(-18*mod(t,0.5))|0.6*sin(2*PI*660*t)*exp(-18*mod(t,0.5))':s=48000:d=4", wav]);
  execFileSync('ffmpeg', ['-v', 'error', '-i', wav, '-c:a', 'aac', '-b:a', '192k', '-f', 'adts', aac]);
  const nav = await chromium.launch(), lote = path.join(tmp, 'lab.js'); require(path.join(pasta, 'node_modules/esbuild')).buildSync({ entryPoints: [path.join(pasta, 'src/laboratorio.js')], bundle: true, format: 'iife', outfile: lote, logLevel: 'error' });
  for (const qual of ['Modo rápido', 'Motion Studio X']) {
  const p = await nav.newPage(), novo = qual !== 'Modo rápido', ok = (c, m) => conferir(c, `${qual}: ${m}`);
  await p.goto(pathToFileURL(path.join(pasta, 'rapido.html')).href); if (novo) await p.addScriptTag({ path: lote });
  await p.evaluate(([aac, wav, novo]) => {
    const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), d = bytes(aac), quadros = [];
    for (let i = 0; i < d.length;) { const n = ((d[i + 3] & 3) << 11) | (d[i + 4] << 3) | (d[i + 5] >> 5); quadros.push(d.slice(i + 7, i + n)); i += n; }
    window.AudioEncoder = class {
      static async isConfigSupported(config) { return { supported: config.codec === 'mp4a.40.2', config }; }
      constructor(o) { this.o = o; this.n = 0; this.amostras = 0; this.state = 'unconfigured'; }
      configure() { this.state = 'configured'; }
      solta() {
        const k = this.n++, meta = k ? {} : { decoderConfig: { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, description: new Uint8Array([0x11, 0x90]) } };
        const bloco = new EncodedAudioChunk({ type: 'key', timestamp: Math.round((k - 1) * 1024e6 / 48000), duration: 21333, data: quadros[k] });
        // Como no navegador, um erro dentro da saída não interrompe quem chamou encode().
        try { this.o.output(bloco, meta); } catch (e) { reportError(e); }
      }
      encode(x) { this.amostras += x.numberOfFrames; while ((this.n + 1) * 1024 <= this.amostras) this.solta(); }
      async flush() { if (this.n * 1024 < this.amostras) this.solta(); }
      close() { this.state = 'closed'; }
    };
    window.gravar = async comSom => {
      if (novo) {
        const L = window.LAB, c = L.criarDeModelo(L.MODELOS.find(m => m.id === 'kinetic-stack')), render = new L.Render({ qualidade: 'baixa' }), musica = comSom ? await Som.criar(new File([bytes(wav)], 'som.wav', { type: 'audio/wav' })) : null; c.duracao = 2; c.camadas.forEach(k => { k.fim = Math.min(2, k.fim); if (k.ini >= 2) k.ini = 0; });
        try { return await L.exportacao.exportarMp4({ comp: c, midias: new L.Midias(null), render, batidas: () => [], musica, formato: 'q', curto: 720, fps: 30, amostras: 1 }); } finally { render.liberar(); }
      }
      const pr = Modelos.novoProjeto('app');
      pr.cenas = [Modelos.novaCena('frase', { fundo: 'escuro', texto: 'Agora' }, 1), Modelos.novaCena('frase', { fundo: 'claro', texto: 'Depois' }, 1)];
      if (comSom) pr.musica = await Som.criar(new File([bytes(wav)], 'som.wav', { type: 'audio/wav' }));
      return Exportador.exportar(pr, { formato: 'q', desfoque: false });
    };
  }, [fs.readFileSync(aac).toString('base64'), fs.readFileSync(wav).toString('base64'), novo]);

  const desce = p.waitForEvent('download', { timeout: 40000 }).catch(() => null);
  const r = await p.evaluate(async () => {
    try {
      const { blob, avisos } = await window.gravar(true), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'saida.mp4'; a.click(); return { avisos };
    } catch (e) { return { erro: e.message }; }
  });
  ok(!r.erro && r.avisos.length === 0, `exporta com AAC sem avisos ${r.erro || r.avisos}`);
  if (!r.erro) {
    await (await desce).saveAs(mp4);
    const s = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', mp4])).streams, som = s.find(x => x.codec_type === 'audio') || {};
    ok(som.codec_name === 'aac' && Math.abs(som.duration - 2) < 0.05 && +som.start_time === 0, `trilha de som: ${som.codec_name}, ${som.duration} s, começa em ${som.start_time}`);
    ok(execFileSync('sh', ['-c', 'ffmpeg -v warning -i "$1" -f null - 2>&1', '-', mp4]).toString() === '', 'o arquivo abre sem nenhum aviso');
  }
  const f = await p.evaluate(async () => {
    const M = Mp4Muxer.Muxer.prototype, original = M.addVideoChunk; let n = 0;
    M.addVideoChunk = function (...a) { if (++n === 5) throw new Error('defeito de teste'); return original.apply(this, a); };
    try { await window.gravar(false); return 'terminou como se estivesse tudo certo'; } catch (e) { return e.message; } finally { M.addVideoChunk = original; }
  });
  ok(f === 'defeito de teste', `falha ao gravar aparece para quem exporta: ${f}`);
  await p.close();
  }
  await nav.close(); fs.rmSync(tmp, { recursive: true });
  process.exitCode = falhas ? 1 : 0;
})();
