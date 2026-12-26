// Gera a pasta “programa”: servidor em arquivos únicos, interface e a lista do que cada computador precisa baixar.
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { build as construirInterface } from 'vite';
const RAIZ = path.resolve(import.meta.dirname, '..'), P = path.join(RAIZ, 'programa'), em = (...p) => path.join(RAIZ, ...p);
fs.rmSync(P, { recursive: true, force: true });
await construirInterface({ configFile: em('interface/vite.config.ts'), logLevel: 'warn' });
await build({
  entryPoints: { servidor: em('servidor/index.ts'), 'exportar-trabalho': em('servidor/exportar-trabalho.ts'), 'quadros-trabalhador': em('servidor/quadros-trabalhador.ts'), 'processo-neural': em('servidor/vozes/processo-neural.ts'), preparar: em('servidor/preparar.ts') },
  outdir: P, outExtension: { '.js': '.mjs' }, bundle: true, platform: 'node', format: 'esm', target: 'node20', legalComments: 'none', external: ['@napi-rs/canvas', 'sherpa-onnx-node', 'ffmpeg-static'], logLevel: 'warning',
  banner: { js: "import { createRequire as __criar } from 'node:module'; const require = __criar(import.meta.url);" },
});
fs.copyFileSync(em('servidor/baixar-node.ps1'), path.join(P, 'baixar-node.ps1'));
// componentes com origem e integridade conferidas; os do npm vêm do package-lock
const trava = JSON.parse(fs.readFileSync(em('package-lock.json'), 'utf8')).packages, npm = (nome, extra) => { const x = trava[`node_modules/${nome}`]; if (!x?.integrity) throw new Error(`falta ${nome} no package-lock`); return { nome, versao: x.version, url: x.resolved, integridade: x.integrity, destino: `node_modules/${nome}`, tipo: 'pacote', ...extra }; };
const ff = (plataforma, arquitetura, sha, mb, exe) => ({ nome: 'ffmpeg', versao: 'b6.1.1', url: `https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-${plataforma}-${arquitetura}.gz`, integridade: `sha256-${Buffer.from(sha, 'hex').toString('base64')}`, destino: `programas/ffmpeg/${exe}`, tipo: 'programa', plataforma, arquitetura, para: 'Criação de MP4', mb });
fs.writeFileSync(path.join(P, 'componentes.json'), JSON.stringify([
  npm('@napi-rs/canvas', { para: 'Desenho dos quadros', mb: 0.1 }), npm('@napi-rs/canvas-win32-x64-msvc', { para: 'Desenho dos quadros', mb: 16, plataforma: 'win32', arquitetura: 'x64' }), npm('@napi-rs/canvas-win32-arm64-msvc', { para: 'Desenho dos quadros', mb: 15, plataforma: 'win32', arquitetura: 'arm64' }), npm('@napi-rs/canvas-linux-x64-gnu', { para: 'Desenho dos quadros', mb: 17, plataforma: 'linux', arquitetura: 'x64' }),
  ff('win32', 'x64', '8883a3dffbd0a16cf4ef95206ea05283f78908dbfb118f73c83f4951dcc06d77', 30, 'ffmpeg.exe'), ff('linux', 'x64', 'bfe8a8fc511530457b528c48d77b5737527b504a3797a9bc4866aeca69c2dffa', 30, 'ffmpeg'),
  npm('sherpa-onnx-node', { para: 'Vozes locais', mb: 0.1, opcional: true }), npm('sherpa-onnx-win-x64', { para: 'Vozes locais', mb: 9, plataforma: 'win32', arquitetura: 'x64', opcional: true }), npm('sherpa-onnx-linux-x64', { para: 'Vozes locais', mb: 9, plataforma: 'linux', arquitetura: 'x64', opcional: true }),
], null, 1));
const kb = (f) => `${Math.round(fs.statSync(path.join(P, f)).size / 1024)} KB`; console.log(`programa/ pronto: servidor ${kb('servidor.mjs')}, exportação ${kb('exportar-trabalho.mjs')}`);
