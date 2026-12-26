// Exporta o exemplo direto pela linha de comando. Uso: node scripts/exportar-exemplo.ts [saida.mp4]
import fs from 'node:fs';
import path from 'node:path';
import { criarExemplo, type VozDoExemplo } from '../motor/exemplo/caneca.ts';
import { RECURSOS } from '../servidor/caminhos.ts';
import { exportar } from '../servidor/exportar-trabalho.ts';

const base = path.join(RECURSOS, 'exemplo'), pr = criarExemplo(JSON.parse(fs.readFileSync(path.join(base, 'vozes.json'), 'utf8')) as Record<string, VozDoExemplo>);
const saida = path.resolve(process.argv[2] ?? 'exemplo.mp4'), t0 = performance.now();
const r = await exportar({ projeto: pr, versaoId: pr.versoes[0].id, pasta: base, saida }, (a) => { if (a.tipo === 'progresso' && a.etapa === 'imagem' && a.feito % 150 === 1) console.log(`quadro ${a.feito}/${a.total}`); });
console.log(`${saida} | ${r.duracao} s | ${(r.bytes / 1e6).toFixed(2)} MB | ${((performance.now() - t0) / 1000).toFixed(1)} s para gerar`);
