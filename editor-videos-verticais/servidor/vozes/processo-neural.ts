// Processo separado para a síntese: se a memória faltar ou o modelo falhar, o editor continua aberto.
import { createRequire } from 'node:module';
import path from 'node:path';
import { RAIZ } from '../caminhos.ts';

interface Pedido { id: number; motor: 'kokoro' | 'piper'; pasta: string; modelo: string; locutor: number; texto: string; velocidade: number }
const exigir = createRequire(path.join(RAIZ, 'package.json'));
const motores = new Map<string, any>();

function abrir(p: Pedido) {
  // caminhos relativos: a biblioteca não entende acentos no caminho completo do Windows (C:\\Users\\João…)
  process.chdir(p.pasta);
  let m = motores.get(p.pasta);
  if (m) return m;
  const s = exigir('sherpa-onnx-node');
  const modelo = p.motor === 'kokoro'
    ? { kokoro: { model: p.modelo, voices: 'voices.bin', tokens: 'tokens.txt', dataDir: 'espeak-ng-data', dictDir: 'dict', lexicon: 'lexicon-us-en.txt', lang: 'pt-br' } }
    : { vits: { model: p.modelo, tokens: 'tokens.txt', dataDir: 'espeak-ng-data' } };
  m = new s.OfflineTts({ model: { ...modelo, numThreads: 3, provider: 'cpu', debug: false }, maxNumSentences: 1 });
  motores.set(p.pasta, m);
  return m;
}

process.on('message', (p: Pedido) => {
  try {
    const a = abrir(p).generate({ text: p.texto, sid: p.locutor, speed: p.velocidade, enableExternalBuffer: false });
    const x = Float32Array.from(a.samples as Float32Array);
    process.send!({ id: p.id, sr: a.sampleRate, amostras: Buffer.from(x.buffer).toString('base64') });
  } catch (e) { process.send!({ id: p.id, erro: (e as Error).message }); }
});
process.on('disconnect', () => process.exit(0));
