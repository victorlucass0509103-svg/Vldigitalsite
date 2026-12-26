// Testes da versão para iPhone: o site inteiro é servido como arquivos estáticos (sem o programa do computador).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

export const RAIZ = path.resolve(import.meta.dirname, '../..');
export const SITE = path.join(RAIZ, 'versao-iphone');
const pw = createRequire(import.meta.url)('playwright');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.flac': 'audio/flac', '.ttf': 'font/ttf', '.wav': 'audio/wav', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.mp4': 'video/mp4' };
export const FFMPEG = process.env.FFMPEG_CAMINHO ?? 'ffmpeg';
export const ff = (...a) => { const r = spawnSync(FFMPEG, ['-hide_banner', '-v', 'error', '-y', ...a], { maxBuffer: 1 << 28 }); if (r.status) throw new Error(r.stderr.toString()); };
export function certo(ok, texto) { if (!ok) throw new Error(`Não confere: ${texto}`); }
export const igual = (a, b, texto) => certo(JSON.stringify(a) === JSON.stringify(b), `${texto}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

/** Serve a pasta do site num endereço local, como um servidor de hospedagem simples. */
export function servirSite(pasta = SITE) {
  const srv = http.createServer((req, res) => {
    let caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (caminho.endsWith('/')) caminho += 'index.html';
    const f = path.join(pasta, caminho);
    if (!f.startsWith(pasta) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('não encontrado'); return; }
    res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, fechar: () => new Promise((r) => { srv.closeAllConnections(); srv.close(() => r()); }) })));
}

let navegador = null;
/** Abre o site num navegador limpo: cada teste tem seu próprio armazenamento. */
export async function iniciar({ viewport = { width: 1440, height: 900 }, mobile = false, pasta } = {}) {
  const site = await servirSite(pasta);
  navegador ??= await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'], env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  const c = await navegador.newContext({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, locale: 'pt-BR', acceptDownloads: true, permissions: ['camera', 'microphone', 'clipboard-read', 'clipboard-write'] });
  const p = await c.newPage(), erros = [];
  p.on('pageerror', (e) => erros.push(`[página] ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erros.push(`[console] ${m.text()}`); });
  return { p, c, erros, base: site.url, fechar: async () => { await c.close(); await site.fechar(); } };
}
export async function fecharNavegador() { if (navegador) { await navegador.close(); navegador = null; } }

/** Mídias de teste: uma foto com rótulo, um vídeo de 6 s com clarão e bipe marcados, e um áudio. */
export function midiasDeTeste(dir = fs.mkdtempSync(path.join(os.tmpdir(), 'iphone-midias-'))) {
  const foto = path.join(dir, 'garrafa.jpg');
  ff('-f', 'lavfi', '-i', 'color=c=0x2a7f62:s=900x1200,drawbox=x=300:y=380:w=300:h=440:color=0xf5efe0:t=fill,drawbox=x=360:y=520:w=180:h=40:color=0xc1121f:t=fill', '-frames:v', '1', foto);
  const video = path.join(dir, 'Tomada 1.mov');
  ff('-f', 'lavfi', '-i', "color=c=0x8a5a3c:s=720x1280:r=30:d=6,drawbox=color=white:t=fill:enable='between(t,2,2.1)'", '-f', 'lavfi', '-i', "sine=frequency=300:duration=6", '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', video);
  return { dir, foto, video };
}

/** Três tomadas de 6, 7 e 6 s, cada uma com um clarão e um bipe no mesmo instante, para medir a sincronia depois. */
export function tomadasDeTeste(dir = fs.mkdtempSync(path.join(os.tmpdir(), 'iphone-tomadas-'))) {
  const tomadas = [['Tomada 1.mov', 6, 2, 'red', 440], ['Tomada 2.mov', 7, 3, 'green', 660], ['Tomada 3.mov', 6, 4.5, 'blue', 550]];
  const arquivos = tomadas.map(([nome, d, quando, cor, freq]) => {
    const f = path.join(dir, nome);
    ff('-f', 'lavfi', '-i', `color=c=${cor}:s=720x1280:r=30:d=${d},drawbox=color=white:t=fill:enable='between(t,${quando},${quando}+0.1)'`, '-f', 'lavfi', '-i', `aevalsrc='if(between(t,${quando},${quando}+0.25),0.6*sin(2*PI*${freq}*t),0)':d=${d}:s=48000`, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', f);
    return { nome, f, quando: quando, inicio: tomadas.slice(0, tomadas.findIndex((x) => x[0] === nome)).reduce((a, x) => a + x[1], 0) };
  });
  return { dir, arquivos };
}
