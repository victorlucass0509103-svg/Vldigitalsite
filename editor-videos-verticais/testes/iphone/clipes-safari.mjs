// Três tomadas no motor do Safari: entram na ordem certa, a montagem tem 19 s, e o clarão e o bipe de cada tomada
// saem no MP4 no mesmo instante (diferença medida em milissegundos).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { certo, servirSite, tomadasDeTeste } from './apoio.mjs';
import { abrirSafari, disponivel } from './webkit/motor.mjs';
export const nome = 'Safari: três tomadas de 6, 7 e 6 s viram 19 s; clarão e bipe de cada uma saem juntos no MP4';
export default async function () {
  if (!disponivel()) { console.log('    (pulado: defina WEBKIT=1 e instale WebKitWebDriver)'); return; }
  const tomadas = tomadasDeTeste(), site = await servirSite(), n = await abrirSafari(site.url, { largura: 1280, altura: 900, porta: 9193, tela: ':93' });
  try {
    const { exec, esperar, clicarTexto, enviarArquivos, achar } = n;
    await esperar("() => !!document.querySelector('h1')", 60000);
    // o seletor de arquivos é controlado pelo teste: a página marca o campo e o teste envia os arquivos
    await exec("const c = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') { this.id = 'escolha-teste'; return; } return c.call(this); };");
    await (await achar('textarea')) && exec("document.querySelector('textarea').focus()");
    await enviarArquivos('textarea', ['']).catch(() => {});
    await exec("const t = document.querySelector('textarea'); const v = 'Tenho um suporte dobrável para celular. Mostre como o suporte abre e como dá para mudar a inclinação.'; const s = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; s.call(t, v); t.dispatchEvent(new Event('input', { bubbles: true }));");
    await exec("document.querySelector('.materiais-area').click()");
    await exec("[...document.querySelectorAll('.formato input')][2].click()");
    await enviarArquivos('#escolha-teste', [tomadas.arquivos[2].f, tomadas.arquivos[0].f, tomadas.arquivos[1].f]);
    await esperar("() => document.querySelectorAll('.mini-midia-img img').length === 3", 120000);
    await clicarTexto('Montar a ficha'); await esperar("() => !!document.querySelector('.ficha')", 60000);
    await exec("[...document.querySelectorAll('input[type=radio]')].find((x) => x.closest('label')?.innerText.trim() === '1')?.click()");
    await clicarTexto('Criar versão'); await esperar("() => !!document.querySelector('.proposta')", 120000);
    await clicarTexto('Editar'); await esperar("() => !!document.querySelector('.editor')", 60000);
    const relogio = await esperar("() => document.querySelector('.relogio')?.innerText.includes('0:19') ? document.querySelector('.relogio').innerText : null", 120000).catch(() => '');
    console.log('    montagem:', relogio.replace(/\n/g, ' '));
    await clicarTexto('Exportar'); await esperar("() => [...document.querySelectorAll('.dialogo button')].some((b) => b.innerText.includes('Exportar MP4'))", 30000);
    await clicarTexto('Exportar MP4');
    await esperar("() => /Pronto|Não concluído/.test(document.querySelector('.item-fila')?.innerText ?? '')", 900000);
    const texto = await exec("return document.querySelector('.item-fila')?.innerText ?? ''");
    certo(/Pronto/.test(texto), `a exportação deveria terminar: ${texto.replace(/\n/g, ' | ')}`);
    await exec(`window.__mp4 = null; (async () => { const bd = await new Promise((ok, nao) => { const r = indexedDB.open('editor-de-videos-iphone'); r.onsuccess = () => ok(r.result); r.onerror = () => nao(r.error); }); const g = bd.transaction('arquivos').objectStore('arquivos').openCursor(); const chaves = []; await new Promise((ok) => { g.onsuccess = () => { const c = g.result; if (c) { if (String(c.key).startsWith('saidas/') && String(c.key).endsWith('.mp4')) chaves.push(c.key); c.continue(); } else ok(); }; }); const b = await new Promise((ok) => { const r = bd.transaction('arquivos').objectStore('arquivos').get(chaves[0]); r.onsuccess = () => ok(r.result); }); const bytes = new Uint8Array(b.bytes); let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); window.__mp4 = btoa(s); window.__mp4Tam = bytes.length; })()`);
    await esperar("() => window.__mp4 ? true : null", 300000);
    const tam = await exec('return window.__mp4Tam');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'safari-clipes-')), arq = path.join(dir, 'clipes-safari.mp4'), pedacos = [];
    for (let i = 0; i * 3e6 < tam * 4 / 3; i++) pedacos.push(await exec(`return window.__mp4.slice(${i * 3e6}, ${(i + 1) * 3e6})`));
    fs.writeFileSync(arq, Buffer.from(pedacos.join(''), 'base64'));
    const j = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels:format=duration', '-of', 'json', arq]).stdout.toString());
    const v = j.streams.find((s) => s.codec_type === 'video'), a = j.streams.find((s) => s.codec_type === 'audio');
    console.log(`    arquivo: ${arq}`);
    console.log(`    vídeo ${v?.codec_name} ${v?.width}×${v?.height} ${v?.r_frame_rate} · som ${a?.codec_name} ${a?.sample_rate} Hz · duração ${Number(j.format.duration).toFixed(2)} s`);
    certo(Math.abs(Number(j.format.duration) - 19) < 0.25, `duração de 19 s (veio ${j.format.duration})`);
    certo(v?.codec_name === 'h264' && v.width === 1080 && v.height === 1920 && a?.codec_name === 'aac', 'H.264 1080×1920 com AAC');
    // clarões no vídeo (luminância) e bipes no som (energia), medidos no próprio arquivo
    const luz = spawnSync('ffmpeg', ['-v', 'error', '-i', arq, '-vf', 'scale=9:16,format=gray', '-f', 'rawvideo', '-']).stdout;
    const quadros = luz.length / 144, claros = []; for (let i = 1; i < quadros; i++) { let s = 0; for (let k = 0; k < 144; k++) s += luz[i * 144 + k]; const m = s / 144, antes = (() => { let t = 0; for (let k = 0; k < 144; k++) t += luz[(i - 1) * 144 + k]; return t / 144; })(); if (m > 215 && antes <= 215) claros.push(+(i / 30).toFixed(3)); }
    // o limite padrão de saída (1 MB) cortaria o áudio no meio: 20 s de som mono a 48 kHz ocupam cerca de 3,8 MB
    const som = spawnSync('ffmpeg', ['-v', 'error', '-i', arq, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], { maxBuffer: 64 * 1024 * 1024 }).stdout, x = new Float32Array(som.buffer.slice(som.byteOffset, som.byteOffset + som.length));
    // início de cada bipe: primeiro bloco de 10 ms acima de 0,1 depois de 100 ms abaixo de 0,1 (o som não fica em silêncio digital entre os bipes)
    const bloco = 480, niveis = [];
    for (let i = 0; i * bloco < x.length; i++) { const a = i * bloco, b = Math.min(x.length, a + bloco); let s2 = 0; for (let k = a; k < b; k++) s2 += x[k] * x[k]; niveis.push(Math.sqrt(s2 / (b - a))); }
    const bipes = [];
    for (let i = 10; i < niveis.length; i++) if (niveis[i] > 0.1 && niveis.slice(i - 10, i).every((r) => r < 0.1)) bipes.push(+(i * bloco / 48000).toFixed(4));
    console.log(`    clarões (s): ${claros.join(', ')} · bipes (s): ${bipes.join(', ')}`);
    const esperados = tomadas.arquivos.map((t) => t.inicio + t.quando);
    certo(claros.length === 3 && claros.every((c, i) => Math.abs(c - esperados[i]) < 0.04), `clarões nos instantes certos: ${claros.join(', ')} (esperado ${esperados.join(', ')})`);
    certo(bipes.length === 3, `três bipes (achei ${bipes.length})`);
    // o AAC do Safari atrasa o som cerca de 30 ms (início da trilha em 30,7 ms, sem compensação): o teste pede que as três tomadas tenham o mesmo atraso e que ele fique em até 60 ms
    const atrasos = bipes.map((b, i) => Math.round((b - claros[i]) * 1000));
    console.log(`    atraso do som em relação à imagem, por tomada (ms): ${atrasos.join(', ')}`);
    certo(Math.max(...atrasos) - Math.min(...atrasos) <= 10, 'mesmo atraso nas três tomadas (diferença de até 10 ms)');
    certo(atrasos.every((a) => a >= 0 && a <= 60), `atraso de até 60 ms (medido: ${atrasos.join(', ')} ms; limiar de percepção ≈ 45 ms)`);
  } finally { await n.fechar(); await site.fechar(); }
}
