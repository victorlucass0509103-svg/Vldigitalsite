// Monta os ZIPs de entrega. `--completo` inclui os programas do Windows e abre sem baixar nada.
import { Zip, ZipDeflate, ZipPassThrough } from 'fflate';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const RAIZ = path.resolve(import.meta.dirname, '..'), PASTA = 'editor-de-videos-verticais', completo = process.argv.includes('--completo'), extra = process.argv.find((a) => a.startsWith('--windows='))?.slice(10);
const r = spawnSync(process.execPath, [path.join(RAIZ, 'scripts/construir.mjs')], { stdio: 'inherit' }); if (r.status) process.exit(1);
const FORA = new Set(['node_modules', 'projetos', 'videos-prontos', 'vozes-locais', 'temporarios', 'programas', 'pacote', '.git']), itens = [];
const varrer = (base, rel = '') => { for (const x of fs.readdirSync(path.join(base, rel), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) { if (!rel && FORA.has(x.name)) continue; const q = rel ? `${rel}/${x.name}` : x.name; if (x.isDirectory()) varrer(base, q); else if (x.isFile() && !/\.(log|parcial)$/.test(x.name)) itens.push([path.join(base, q), q]); } };
varrer(RAIZ);
if (completo) { if (!extra) { console.error('Informe a pasta com node_modules e programas do Windows: --windows=PASTA'); process.exit(1); } varrer(path.resolve(extra), 'node_modules'); varrer(path.resolve(extra), 'programas'); }
fs.mkdirSync(path.join(RAIZ, 'pacote'), { recursive: true }); const alvo = path.join(RAIZ, 'pacote', `${PASTA}${completo ? '-windows-completo' : ''}.zip`), fd = fs.openSync(alvo, 'w');
await new Promise((ok, nao) => { const z = new Zip((e, d, fim) => { if (e) return nao(e); fs.writeSync(fd, d); if (fim) ok(); }); for (const [arq, nome] of itens) { const pronto = /\.(flac|png|jpg|mp4|gz)$/.test(nome), f = pronto ? new ZipPassThrough(`${PASTA}/${nome}`) : new ZipDeflate(`${PASTA}/${nome}`, { level: 7 }); f.mtime = new Date(2026, 0, 1); z.add(f); const b = fs.readFileSync(arq); for (let i = 0; i < b.length; i += 1 << 22) f.push(new Uint8Array(b.subarray(i, i + (1 << 22))), i + (1 << 22) >= b.length); if (!b.length) f.push(new Uint8Array(0), true); } z.end(); });
fs.closeSync(fd); console.log(`${path.relative(RAIZ, alvo)}: ${itens.length} arquivos, ${(fs.statSync(alvo).size / 1e6).toFixed(1)} MB`);
