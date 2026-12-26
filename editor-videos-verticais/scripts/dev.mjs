// Desenvolvimento: servidor e interface com recarga automática.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { createServer } from 'vite';
const RAIZ = path.resolve(import.meta.dirname, '..'), porta = process.env.EDITOR_PORTA ?? '4580'; process.env.EDITOR_PORTA = porta;
const s = spawn(process.execPath, ['--watch', path.join(RAIZ, 'servidor/index.ts'), '--sem-abrir', `--porta=${porta}`], { stdio: 'inherit' }), v = await createServer({ configFile: path.join(RAIZ, 'interface/vite.config.ts') }); await v.listen(); v.printUrls();
for (const x of ['SIGINT', 'SIGTERM']) process.on(x, () => { s.kill(); void v.close().then(() => process.exit(0)); });
