// Voz grátis (lado da página) e exportação rápida, sem gravar em tempo real.
const VOICES = { pm_alex: 'Alex, homem', pm_santa: 'Santa, homem maduro', pf_dora: 'Dora, mulher' }, MIXES = { '': 'Nenhuma', am_fenrir: 'Fenrir, mais intenso', am_puck: 'Puck, mais solto', am_michael: 'Michael, mais encorpado', im_nicola: 'Nicola, mais grave', af_heart: 'Heart, mais doce', af_bella: 'Bella, mais viva' };
const free = (id, name, base, mix, mixp, pitch, speed, expr, pause, tone) => ({ id, name, engine: 'gratis', base, mix, mixp, pitch, speed, expr, pause, pace: 2.7, tone });
BUILTIN.narrations.unshift(
  free('g-causo', 'Contador de causo (grátis)', 'pm_alex', 'am_fenrir', 35, 0, 104, 100, 100, 'Narrador que conta um causo engraçado. Frases curtas, pausas antes da graça, verbos no passado, como: "Os amigos contavam piada. E lá estava a xícara. Firme."'),
  free('g-amiga', 'Amiga animada (grátis)', 'pf_dora', 'af_heart', 35, 0, 106, 100, 90, 'Conversa próxima e animada, frases curtas.'),
  free('g-pai', 'Paizão desconfiado (grátis)', 'pm_alex', 'im_nicola', 45, -1.5, 98, 90, 110, 'Voz grave, resmungona e seca.'),
  free('g-jovem', 'Jovem empolgado (grátis)', 'pm_santa', 'am_puck', 40, 1.5, 112, 120, 75, 'Rápido, empolgado, exclama bastante.'),
  free('g-vo', 'Vovó sincera (grátis)', 'pf_dora', '', 0, -2, 90, 110, 120, 'Calma, carinhosa e direta.'),
  free('g-vizinha', 'Vizinha curiosa (grátis)', 'pf_dora', 'af_bella', 45, 1.2, 110, 120, 80, 'Curiosa, faz perguntas, exagera na surpresa.'),
  free('g-vendedor', 'Vendedor ligeiro (grátis)', 'pm_alex', 'am_puck', 45, .6, 114, 110, 70, 'Ágil e simpático, vai direto ao ponto.'));
for (const x of BUILTIN.narrations) x.engine ||= 'eleven';
Object.entries({ leo: 'g-jovem', marta: 'g-amiga', osvaldo: 'g-pai', jurema: 'g-vo', duda: 'g-vizinha', beto: 'g-vendedor' }).forEach(([k, v]) => BUILTIN.cast.find(c => c.id === k).voice = v);
SCHEMA.narrations.fields = [['name', 'Nome do estilo', 'text'], ['tone', 'Como o texto deve soar', 'area'], ['pace', 'Palavras por segundo', 'num', 'Entre 2 (calmo) e 3,2 (rápido)'], ['engine', 'Motor da voz', 'sel', { gratis: 'Grátis, no navegador', eleven: 'ElevenLabs, gasta créditos' }],
  ['base', 'Grátis: voz base', 'sel', VOICES], ['mix', 'Grátis: misturar com', 'sel', MIXES], ['mixp', 'Grátis: quanto misturar (%)', 'num', 'Entre 0 e 50. Muito alto traz sotaque estrangeiro.'], ['pitch', 'Grátis: tom', 'num', 'De -4 (mais grave) a 4 (mais agudo)'], ['speed', 'Grátis: velocidade (%)', 'num', 'Entre 80 e 125'], ['expr', 'Grátis: expressividade (%)', 'num', 'De 0 (reta) a 200 (teatral)'], ['pause', 'Grátis: pausas (%)', 'num', 'De 50 (corrido) a 160 (dramático)'],
  ['voiceName', 'ElevenLabs: nome da voz', 'text'], ['voiceId', 'ElevenLabs: ID da voz', 'text'], ['tag', 'ElevenLabs: direção de atuação', 'text', 'Opcional, em inglês: [excited], [whispering]']];
const sgn = v => { const n = num(String(v ?? '').replace('-', '')); return /^\s*-/.test(String(v ?? '')) ? -n : n; }, pct = (v, d) => (v === undefined || v === '' ? d : num(v)) / 100;

let pool = [], vid = 0, onVoiceLoad = null; const vp = new Map(), waiting = [];
const poolSize = () => clamp(Math.floor((navigator.hardwareConcurrency || 2) / 2), 1, (navigator.deviceMemory || 8) >= 8 ? 3 : 2);
function addWorker(init) {
  const w = new Worker('voz-worker.js', { type: 'module' }), me = { w, job: null }; pool.push(me);
  w.onmessage = e => { const d = e.data; const p = vp.get(d.id); vp.delete(d.id); me.job = null; d.error ? p?.no(Error('A voz grátis falhou: ' + d.error)) : p?.ok(d.pcm); feed(); };
  w.onerror = () => { pool = pool.filter(x => x !== me); w.terminate(); if (me.job && pool.length) { waiting.unshift(me.job); return feed(); } if (!pool.length) { waiting.length = 0; for (const p of vp.values()) p.no(Error('Não consegui abrir a voz grátis neste navegador. Tente o Chrome no computador ou envie um áudio gravado.')); vp.clear(); } };
  w.postMessage({ init });
}
function feed() { for (const x of pool) if (!x.job && waiting.length) { x.job = waiting.shift(); x.w.postMessage(x.job); } }
const speak = m => new Promise((ok, no) => { const id = ++vid; vp.set(id, { ok, no }); waiting.push({ id, ...m }); if (pool.length) return feed(); voiceFiles().then(f => { while (pool.length < poolSize()) addWorker(f); feed(); }, e => { waiting.length = 0; for (const p of vp.values()) p.no(e); vp.clear(); }); });
let filesP; const voiceFiles = () => filesP ||= (async () => {
  const names = ['ort.wasm', 'espeak-ng.wasm', 'vocab.json', 'vozes.bin', 'modelo0.bin', 'modelo1.bin', 'modelo2.bin', 'modelo3.bin'], total = 126757973, out = {}; let got = 0;
  await Promise.all(names.map(async f => { const r = await fetch('voz/' + f); if (!r.ok) throw Error('Um arquivo da voz não carregou. Confira a internet e tente de novo.'); const rd = r.body.getReader(), ps = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; ps.push(value); n += value.length; got += value.length; onVoiceLoad?.(Math.min(1, got / total)); } const b = new Uint8Array(n); let o = 0; for (const x of ps) { b.set(x, o); o += x.length; } out[f] = b; }));
  return out;
})().catch(e => { filesP = null; throw e; });
// Números e símbolos como se fala
const spell = s => String(s).replace(/R\$\s*(\d[\d.]*)(?:,(\d{2}))?/g, (m, a, b) => a.replace(/\./g, '') + (a === '1' ? ' real' : ' reais') + (b && +b ? ' e ' + +b + ' centavos' : '')).replace(/(\d),(\d)/g, '$1 vírgula $2').replace(/%/g, ' por cento').replace(/\bTikTok\b/gi, 'tiquitóqui').replace(/\bShop\b/gi, 'chópi').replace(/[“”"«»*_#()[\]]/g, ' ').replace(/\s-\s/g, ', ').replace(/\s+/g, ' ').trim();
const sentences = s => (String(s).trim().match(/[^.!?…]+(?:[.!?…]+["”']?|$)/g) || []).map(x => x.trim()).filter(x => /[\p{L}\d]/u.test(x));
// Direção de fala: pergunta sobe, exclamação ganha energia, frase curtinha de efeito desacelera.
function direct(t, n, i, last) {
  const e = pct(n.expr, 100), q = /\?/.test(t), x = /!/.test(t), few = toks(t).length <= 3, sway = [0, .5, -.4, .25][i % 4];
  return { speed: clamp(pct(n.speed, 100) * (1 + e * ((x ? .05 : 0) + (q ? .02 : 0) - (few ? .1 : 0) - (last ? .03 : 0) + sway * .05)), .7, 1.4), pitch: clamp(sgn(n.pitch) + e * ((q ? .9 : 0) + (x ? .8 : 0) - (few && !q && !x ? .5 : 0) + sway * .8), -6, 6), gap: pct(n.pause, 100) * (few ? .42 : q ? .36 : x ? .28 : .3) };
}
async function makeVoice(v, pickVoice, onStep) {
  const units = []; v.scenes.forEach((s, si) => sentences(s.say).forEach((t, i, a) => units.push({ t, si, i, last: i === a.length - 1, n: pickVoice(s) }))); if (!units.length) throw Error('Escreva as falas primeiro.');
  const SR = 24000, parts = [], words = []; let at = .05 * SR;
  let made = 0; onStep?.(0, units.length); const jobs = units.map((u, k) => { const d = direct(u.t, u.n, k, u.last); return speak({ text: spell(u.t), voice: { base: u.n.base || 'pm_alex', mix: u.n.mix || '', mixp: pct(u.n.mixp, 0) }, speed: d.speed, pitch: d.pitch }).then(pcm => { onStep?.(++made, units.length); return { d, pcm }; }); }), done = await Promise.all(jobs);
  for (const [k, u] of units.entries()) { const { d, pcm } = done[k];
    const w = toks(u.t), len = pcm.length / SR - .05, wt = w.map(x => x.length + 1.5 + (/[,;:]$/.test(x) ? 4 : 0)), sum = wt.reduce((a, b) => a + b, 0); let q = at / SR + .02;
    w.forEach((x, j) => { const z = len * wt[j] / sum; words.push({ text: x, start: +q.toFixed(3), end: +(q + z * (/[,;:]$/.test(x) ? .7 : .96)).toFixed(3) }); q += z; });
    parts.push([Math.round(at), pcm]); at += pcm.length + d.gap * SR + (u.last ? .06 * SR : 0);
  }
  const all = new Float32Array(Math.ceil(at + .35 * SR)); let pk = 0; for (const [o, p] of parts) all.set(p, o); for (const x of all) pk = Math.max(pk, Math.abs(x)); const g = pk ? .92 / pk : 1;
  const b = new DataView(new ArrayBuffer(44 + all.length * 2)), str = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); b.setUint32(4, 36 + all.length * 2, true); str(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, SR, true); b.setUint32(28, SR * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); str(36, 'data'); b.setUint32(40, all.length * 2, true);
  all.forEach((x, i) => b.setInt16(44 + i * 2, clamp(x * g, -1, 1) * 32767, true)); return { blob: new Blob([b], { type: 'audio/wav' }), words };
}

// ---------- Exportação rápida (MP4 H.264 + AAC) ----------
function mixAudio(ac, dest, r, t0, sfx) {
  const src = []; for (const [buf, vol, loop] of [[r.voice, 1, false], [r.music, .14, true]]) if (buf) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.loop = loop; g.gain.value = vol; s.connect(g).connect(dest); s.start(t0); src.push(s); }
  if (r.anim && sfx) r.tl.scenes.forEach((s, i) => { const o = ac.createOscillator(), g = ac.createGain(), q = t0 + s.start, hi = s.type === 'virada' || s.type === 'cta'; o.type = hi ? 'triangle' : 'sine'; o.frequency.setValueAtTime(hi ? 520 : 240 + i % 3 * 60, q); o.frequency.exponentialRampToValueAtTime(hi ? 1250 : 560, q + .1); g.gain.setValueAtTime(.0001, q); g.gain.exponentialRampToValueAtTime(.13, q + .015); g.gain.exponentialRampToValueAtTime(.0001, q + .2); o.connect(g).connect(dest); o.start(q); o.stop(q + .22); src.push(o); });
  return src;
}
let muxP; const loadMuxer = () => muxP ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'voz/mp4-muxer.js'; s.onload = () => ok(window.Mp4Muxer); s.onerror = () => { muxP = null; no(Error('muxer')); }; document.head.append(s); });
async function fastCodec() { // null = este navegador não gera MP4 aceito pelo TikTok por este caminho
  if (!window.VideoEncoder || !window.AudioEncoder) return null; const vb = { width: W, height: H, bitrate: 8e6, framerate: 30 }, ok = async (E, c) => { try { return (await E.isConfigSupported(c)).supported; } catch { return false; } };
  const au = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }; let vc = null;
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) if (await ok(VideoEncoder, { codec, ...vb })) { vc = { codec, ...vb }; break; }
  if (vc && await ok(AudioEncoder, au)) return { v: vc, a: au, mv: 'avc', ma: 'aac' };
  return window.__testCodec ? { v: { codec: 'vp09.00.40.08', ...vb }, a: { ...au, codec: 'opus' }, mv: 'vp9', ma: 'opus' } : null;
}
async function renderFast(r, sfx, onStep, stopped) {
  const k = await fastCodec(); if (!k) return null; const { Muxer, ArrayBufferTarget } = await loadMuxer(), dur = r.tl.dur + .25, N = Math.ceil(dur * 30); let bad = null;
  const oc = new OfflineAudioContext(2, Math.ceil(dur * 48000), 48000); mixAudio(oc, oc.destination, r, 0, sfx); const pcm = await oc.startRendering();
  const target = new ArrayBufferTarget(), mux = new Muxer({ target, video: { codec: k.mv, width: W, height: H, frameRate: 30 }, audio: { codec: k.ma, numberOfChannels: 2, sampleRate: 48000 }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
  const ae = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error: e => bad = e }), ve = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: e => bad = e }); ae.configure(k.a); ve.configure(k.v);
  const L = pcm.getChannelData(0), Q = pcm.getChannelData(1); for (let i = 0; i < L.length; i += 4800) { const n = Math.min(4800, L.length - i), d = new Float32Array(n * 2); d.set(L.subarray(i, i + n)); d.set(Q.subarray(i, i + n), n); const a = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / 48000 * 1e6), data: d }); ae.encode(a); a.close(); }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), clips = [...new Set([r.char, ...Object.values(r.media)])].filter(x => x instanceof HTMLVideoElement), rr = { ...r, safe: false };
  try {
    for (let i = 0; i < N; i++) {
      if (bad) throw bad; if (stopped?.()) throw Error('Parado.'); const t = i / 30;
      for (const x of clips) { x.pause(); await Promise.race([wait0(1500), new Promise(ok => { x.onseeked = ok; x.currentTime = t % Math.max(.1, x.duration - .05); })]); }
      drawFrame(c, Math.min(t, r.tl.dur - .001), rr); const f = new VideoFrame(cv, { timestamp: Math.round(t * 1e6), duration: 33333 }); ve.encode(f, { keyFrame: i % 60 === 0 }); f.close();
      while (ve.encodeQueueSize > 6) await new Promise(ok => { const z = setTimeout(ok, 200); ve.addEventListener('dequeue', () => { clearTimeout(z); ok(); }, { once: true }); }); if (i % 10 === 0) { onStep?.(i / N); await wait0(0); }
    }
    await Promise.all([ve.flush(), ae.flush()]); if (bad) throw bad; mux.finalize(); return new Blob([target.buffer], { type: 'video/mp4' });
  } finally { for (const x of [ve, ae]) if (x.state !== 'closed') x.close(); }
}
const wait0 = ms => new Promise(r => setTimeout(r, ms));
