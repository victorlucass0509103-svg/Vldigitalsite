/* Empacota src/ em um único script clássico: funciona em qualquer servidor e também abrindo o arquivo com dois cliques. */
import { build, context } from 'esbuild';
import { fileURLToPath } from 'node:url';
const raiz = new URL('..', import.meta.url);
const opcoes = {
  absWorkingDir: fileURLToPath(raiz),
  entryPoints: { msx: 'src/principal.js' },
  outdir: 'dist', bundle: true, format: 'iife', target: ['chrome110', 'edge110', 'firefox115', 'safari16'],
  minify: true, legalComments: 'eof', loader: { '.glsl': 'text' }, logLevel: 'info',
};
if (process.argv.includes('--observar')) await (await context(opcoes)).watch();
else await build(opcoes);
