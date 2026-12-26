// node testes/iphone/rodar.mjs [parte do nome]…  Precisa do site gerado: npm run iphone
import fs from 'node:fs';
import path from 'node:path';
import { fecharNavegador } from './apoio.mjs';
const quer = process.argv.slice(2), arquivos = fs.readdirSync(import.meta.dirname).filter((f) => f.endsWith('.mjs') && f !== 'apoio.mjs' && f !== 'rodar.mjs' && (!quer.length || quer.some((q) => f.includes(q))));
let ruins = 0; const t0 = Date.now();
for (const f of arquivos) {
  const m = await import(path.join(import.meta.dirname, f)), t = Date.now();
  try { await m.default(); console.log(`✓ ${m.nome} (${((Date.now() - t) / 1000).toFixed(1)} s)`); }
  catch (e) { ruins++; console.log(`✗ ${m.nome}\n    ${(e.stack ?? String(e)).split('\n').slice(0, 6).join('\n    ')}`); }
}
await fecharNavegador();
console.log(`${arquivos.length - ruins} de ${arquivos.length} cenários em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(ruins ? 1 : 0);
