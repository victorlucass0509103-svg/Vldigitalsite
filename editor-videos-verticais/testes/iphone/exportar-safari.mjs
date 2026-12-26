// A exportação completa no motor do Safari: o exemplo vira MP4 com imagem e som, e o arquivo é conferido por fora (ffprobe).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { certo, servirSite } from './apoio.mjs';
import { abrirSafari, disponivel } from './webkit/motor.mjs';
export const nome = 'Safari: exporta o exemplo completo; o MP4 tem imagem de 1080×1920, som e duração certa';
export default async function () {
  if (!disponivel()) { console.log('    (pulado: defina WEBKIT=1 e instale WebKitWebDriver)'); return; }
  const site = await servirSite();
  const navegador = await abrirSafari(site.url, { largura: 1280, altura: 900 });
  try {
    const { exec, esperar, clicarTexto } = navegador;
    await esperar("() => !!document.querySelector('h1')", 60000);
    await clicarTexto('Experimentar com um exemplo');
    await esperar("() => !!document.querySelector('.editor')", 60000);
    await clicarTexto('Exportar'); await esperar("() => [...document.querySelectorAll('.dialogo button')].some((b) => b.innerText.includes('Exportar MP4'))", 30000);
    await clicarTexto('Exportar MP4');
    // a exportação no Safari leva minutos: mostra o andamento a cada 15 s, para quem acompanha o teste
    const t0 = Date.now(); let ultimo = '';
    for (;;) {
      const atual = (await exec("return (document.querySelector('.item-fila')?.innerText ?? '').replace(/\\n+/g, ' | ')")).slice(0, 160);
      if (atual !== ultimo) { console.log(`    ${((Date.now() - t0) / 1000).toFixed(0)} s: ${atual}`); ultimo = atual; }
      if (/Pronto|Não concluído/.test(atual) || Date.now() - t0 > 900000) break;
      await new Promise((r) => setTimeout(r, 15000));
    }
    const texto = await exec("return document.querySelector('.item-fila')?.innerText ?? ''");
    certo(/Pronto/.test(texto), `a exportação deveria terminar: ${texto.replace(/\n/g, ' | ')}`);
    // o MP4 sai do armazenamento do navegador em pedaços (o transporte aguenta arquivos grandes)
    await exec(`window.__mp4 = null; (async () => { const bd = await new Promise((ok, nao) => { const r = indexedDB.open('editor-de-videos-iphone'); r.onsuccess = () => ok(r.result); r.onerror = () => nao(r.error); }); const t = bd.transaction('arquivos'); const g = t.objectStore('arquivos').openCursor(); const chaves = []; await new Promise((ok) => { g.onsuccess = () => { const c = g.result; if (c) { if (String(c.key).startsWith('saidas/') && String(c.key).endsWith('.mp4')) chaves.push(c.key); c.continue(); } else ok(); }; }); const r = bd.transaction('arquivos').objectStore('arquivos').get(chaves[0]); const b = await new Promise((ok) => { r.onsuccess = () => ok(r.result); }); const bytes = new Uint8Array(b.bytes); let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); window.__mp4 = btoa(s); window.__mp4Tam = bytes.length; })()`);
    await esperar("() => window.__mp4 ? true : null", 300000);
    const tam = await exec('return window.__mp4Tam');
    const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'safari-mp4-')), arq = path.join(pasta, 'exemplo-safari.mp4');
    const pedacos = []; const T = 3_000_000;
    for (let i = 0; i * T < tam * 4 / 3; i++) pedacos.push(await exec(`return window.__mp4.slice(${i * T}, ${(i + 1) * T})`));
    fs.writeFileSync(arq, Buffer.from(pedacos.join(''), 'base64'));
    console.log(`    arquivo do Safari: ${(fs.statSync(arq).size / 1e6).toFixed(1)} MB em ${arq}`);
    const info = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,profile,width,height,r_frame_rate,sample_rate,channels:format=duration', '-of', 'json', arq]).stdout.toString();
    const j = JSON.parse(info), v = j.streams.find((s) => s.codec_type === 'video'), a = j.streams.find((s) => s.codec_type === 'audio');
    console.log(`    vídeo: ${v?.codec_name} ${v?.profile} ${v?.width}×${v?.height} ${v?.r_frame_rate} · som: ${a?.codec_name} ${a?.sample_rate} Hz ${a?.channels} canais · duração ${Number(j.format.duration).toFixed(2)} s`);
    certo(v?.codec_name === 'h264' && v.width === 1080 && v.height === 1920, 'vídeo H.264 1080×1920');
    certo(a?.codec_name === 'aac', 'som AAC');
    certo(Math.abs(Number(j.format.duration) - 20) < 0.25, `duração de 20 s (veio ${j.format.duration})`);
    site.fechar && await site.fechar();
  } finally { await navegador.fechar(); await site.fechar(); }
}
