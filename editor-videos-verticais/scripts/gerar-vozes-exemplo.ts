// Regrava a narração do exemplo com as vozes locais. Uso: node scripts/gerar-vozes-exemplo.ts <pasta-das-vozes>
import fs from 'node:fs';
import path from 'node:path';
import { RECURSOS } from '../servidor/caminhos.ts';
import { rodar } from '../servidor/ffmpeg.ts';
import { fecharNeural, sintetizarNeural } from '../servidor/vozes/neural.ts';
import { vozDeAmostras } from '../servidor/voz-pronta.ts';

const base = path.resolve(process.argv[2] ?? 'vozes-locais'), dest = path.join(RECURSOS, 'exemplo');
fs.mkdirSync(dest, { recursive: true });
const FALAS: [string, string, string, number][] = [
  ['1', 'Posso pegar meu café?', 'kokoro:alex', 1], ['2', 'Se tirar a caneca, cai a receita!', 'kokoro:dora', 1.04], ['3', 'Tá dando reflexo.', 'kokoro:dora', 0.96],
  ['4', 'E a caneca?', 'kokoro:dora', 0.92], ['5', 'Agora ela só trabalha com café.', 'kokoro:alex', 1.06],
];
const mapa: Record<string, unknown> = {};
for (const [k, texto, voz, vel] of FALAS) {
  const a = await sintetizarNeural(texto, voz, vel, 1, base), w = path.join(dest, `voz-${k}.wav`), v = await vozDeAmostras(a.x, a.sr, w);
  await rodar(['-v', 'error', '-y', '-i', w, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', path.join(dest, `voz-${k}.flac`)]).fim;
  fs.unlinkSync(w);
  mapa[k] = { arquivo: `voz-${k}.flac`, duracao: +v.duracao.toFixed(3), envelope: v.envelope };
  console.log(k, v.duracao.toFixed(2), 's', texto);
}
fs.writeFileSync(path.join(dest, 'vozes.json'), JSON.stringify(mapa));
fecharNeural();
