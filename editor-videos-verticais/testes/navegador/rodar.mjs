// node testes/navegador/rodar.mjs [parte do nome]…  Cada cenário usa seu próprio servidor e navegador.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const quer = process.argv.slice(2), cs = fs.readdirSync(import.meta.dirname).filter((f) => f.endsWith('.mjs') && !['apoio.mjs', 'rodar.mjs'].includes(f) && (!quer.length || quer.some((q) => f.includes(q)))), t0 = Date.now(); let ruins = 0;
const um = async (f) => { const m = await import(path.join(import.meta.dirname, f)), t = Date.now(); try { await m.default(); console.log(`✓ ${m.nome} (${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { ruins++; console.log(`✗ ${m.nome}\n    ${(e.stack ?? String(e)).split('\n').slice(0, 7).join('\n    ')}`); } };
// um cenário por núcleo: acima disso, as exportações disputam o processador e as esperas estouram
const fila = [...cs]; await Promise.all(Array.from({ length: Math.max(2, os.availableParallelism()) }, async () => { while (fila.length) await um(fila.shift()); }));
console.log(`${cs.length - ruins} de ${cs.length} cenários em ${((Date.now() - t0) / 1000).toFixed(1)} s`); process.exit(ruins ? 1 : 0);
