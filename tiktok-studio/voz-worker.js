// Voz grátis que roda no navegador: Kokoro (Apache 2.0) + espeak-ng (GPL 3) para os fonemas.
import * as ort from './voz/ort.mjs';
import espeak from './voz/espeak-ng.js';
const PARTS = ['modelo0.bin', 'modelo1.bin', 'modelo2.bin', 'modelo3.bin'];
let S, V, M, E, given; const init = new Promise(ok => given = ok), bytes = async f => (await init)[f]; // a página baixa e entrega os arquivos
const ready = (async () => {
  const [w, es, meta, vz, ...ps] = await Promise.all([bytes('ort.wasm'), bytes('espeak-ng.wasm'), bytes('vocab.json'), bytes('vozes.bin'), ...PARTS.map(bytes)]);
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = w.slice().buffer; ort.env.logLevel = 'error';
  M = JSON.parse(new TextDecoder().decode(meta)); V = new Float32Array(vz.slice().buffer); E = await WebAssembly.compile(es);
  const m = new Uint8Array(ps.reduce((a, x) => a + x.length, 0)); let o = 0; for (const p of ps) { m.set(p, o); o += p.length; }
  S = await ort.InferenceSession.create(m, { executionProviders: ['wasm'] });
})();
async function phon(s) {
  const m = await espeak({ instantiateWasm(i, ok) { WebAssembly.instantiate(E, i).then(x => ok(x)); return {}; }, preRun: [m => m.FS.writeFile('i', s)], arguments: ['--phonout', 'o', '-q', '-b', '1', '--ipa', '-v', 'pt-br', '-f', 'i'], print() { }, printErr() { } });
  return m.FS.readFile('o', { encoding: 'utf8' }).replace(/[\u200d_]/g, '').replace(/\([a-z-]+\)/g, '').trim().replace(/\s+/g, ' ');
}
const cache = new Map();
async function phonemes(text) {
  if (cache.has(text)) return cache.get(text); let out = '';
  for (const p of text.split(/([.,!?:;…—]+)/)) { if (!p.trim()) continue; out += /^[.,!?:;…—]+$/.test(p) ? p.replace(/\.{2,}/, '…')[0] + ' ' : (await phon(p.trim())); }
  out = out.trim(); cache.set(text, out); return out;
}
function style(v, n) {
  const at = (name, j) => V[(M.names.indexOf(name) * 510 + Math.min(n, 509)) * 256 + j], o = new Float32Array(256), k = M.names.includes(v.mix) ? Math.min(.6, Math.max(0, v.mixp || 0)) : 0, base = M.names.includes(v.base) ? v.base : 'pm_alex';
  for (let j = 0; j < 256; j++) { const q = j < 128 ? k : Math.min(.65, k * 1.5); o[j] = at(base, j) * (1 - q) + (q ? at(v.mix, j) * q : 0); } return o;
}
async function say({ text, voice, speed, pitch }) {
  const ids = [...await phonemes(text)].map(c => M.vocab[c]).filter(x => x !== undefined).slice(0, 508); if (!ids.length) return new Float32Array(2400);
  const r = 2 ** (pitch / 12), out = await S.run({ input_ids: new ort.Tensor('int64', BigInt64Array.from([0, ...ids, 0], BigInt), [1, ids.length + 2]), style: new ort.Tensor('float32', style(voice, ids.length), [1, 256]), speed: new ort.Tensor('float32', new Float32Array([Math.min(1.6, Math.max(.6, speed / r))]), [1]) });
  const a = Object.values(out)[0].data; let i = 0, j = a.length - 1; while (i < j && Math.abs(a[i]) < .012) i++; while (j > i && Math.abs(a[j]) < .012) j--; i = Math.max(0, i - 480); j = Math.min(a.length - 1, j + 960);
  const n = Math.floor((j - i) / r), o = new Float32Array(n); for (let q = 0; q < n; q++) { const x = i + q * r, f = Math.floor(x); o[q] = a[f] + ((a[f + 1] ?? 0) - a[f]) * (x - f); }
  for (let q = 0; q < 240 && q < n; q++) { o[q] *= q / 240; o[n - 1 - q] *= q / 240; } return o;
}
let line = Promise.resolve();
onmessage = e => { if ('init' in e.data) { given(e.data.init); return; } line = line.then(async () => { try { await ready; const pcm = await say(e.data); postMessage({ id: e.data.id, pcm }, [pcm.buffer]); } catch (x) { postMessage({ id: e.data.id, error: String(x?.message || x) }); } }); };
