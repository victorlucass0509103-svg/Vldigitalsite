/* Teste de ponta a ponta pela interface, abrindo o estúdio direto do disco.
   Precisa de playwright, ffmpeg e ffprobe. Uso: node fluxo.e2e.js <v|q|h> [pasta de saída] */
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');

const formato = process.argv[2] || 'v';
const saida = process.argv[3] || fs.mkdtempSync(path.join(os.tmpdir(), 'estudio-'));
const caso = { v: { modelo: 0, W: 1080, H: 1920 }, q: { modelo: 1, W: 1080, H: 1080 }, h: { modelo: 2, W: 1920, H: 1080 } }[formato];
const URL_APP = 'file://' + path.resolve(__dirname, '../../estudio/rapido.html');
const ok = msg => console.log(`[${formato}] ok: ${msg}`);

/** WAV com cliques a 120 BPM começando em 0,25 s. */
function musica(arq, seg = 20, taxa = 44100) {
  const n = seg * taxa, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(taxa, 24); b.writeUInt32LE(taxa * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const d = (i / taxa - 0.25) % 0.5, s = i / taxa < 0.25 || d > 0.1 ? 0 : Math.sin(d * 700) * Math.exp(-d * 40);
    b.writeInt16LE(Math.round(s * 26000), 44 + i * 2);
  }
  fs.writeFileSync(arq, b);
}
const lerProjetos = p => p.evaluate(() => Banco.listar('projetos'));

(async () => {
  const wav = path.join(saida, `m-${formato}.wav`); musica(wav);
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'perfil-'));
  const abrir = () => chromium.launchPersistentContext(perfil, { viewport: { width: 1400, height: 860 }, acceptDownloads: true });
  let ctx = await abrir(), p = await ctx.newPage();
  const erros = [];
  const vigiar = x => { x.on('pageerror', e => erros.push(e.message)); x.on('console', m => m.type() === 'error' && erros.push(m.text())); };
  vigiar(p);
  await p.goto(URL_APP);

  // Só olhar um modelo não cria projeto.
  await p.locator('.modelo').nth(caso.modelo).click(); await p.waitForSelector('.cenas li');
  await p.getByLabel('Voltar para os vídeos').click(); await p.waitForSelector('.modelo');
  assert.equal((await lerProjetos(p)).length, 0); ok('abrir e voltar não cria projeto');

  await p.locator('.modelo').nth(caso.modelo).click(); await p.waitForSelector('.cenas li');
  await p.getByLabel('Nome do vídeo').fill(`Teste de ação ${formato}`);

  // Apagar e desfazer; depois deixa só as duas primeiras cenas, curtas.
  const total = await p.locator('.cenas li').count();
  await p.locator('.cena').last().click(); await p.getByLabel('Apagar cena').click();
  assert.equal(await p.locator('.cenas li').count(), total - 1);
  await p.getByRole('button', { name: 'Desfazer' }).click();
  assert.equal(await p.locator('.cenas li').count(), total); ok('apagar cena e desfazer');
  while (await p.locator('.cenas li').count() > 2) { await p.locator('.cena').last().click(); await p.getByLabel('Apagar cena').click(); }
  for (const i of [0, 1]) { await p.locator('.cena').nth(i).click(); await p.getByLabel('Duração').fill('1.4'); }

  // Imagem enviada pelo usuário (contamina o canvas se for mal carregada).
  await p.locator('.cena').nth(1).click(); await p.getByRole('button', { name: 'Adicionar cena' }).click();
  await p.locator('.tipos button', { hasText: 'Produto em destaque' }).click();
  await p.getByLabel('Foto').setInputFiles(path.resolve(__dirname, '../../apple-touch-icon.png'));
  await p.waitForSelector('.imagem img'); await p.getByLabel('Duração').fill('1.6'); ok('imagem enviada');

  await p.locator('.formato button').nth('vqh'.indexOf(formato)).click();
  assert.equal(await p.locator('.formato button[aria-pressed=true]').count(), 1);

  await p.locator('[data-aba=musica]').click(); await p.getByLabel('Arquivo de música').setInputFiles(wav);
  await p.waitForSelector('.faixa'); assert.match(await p.locator('.faixa').innerText(), /120 BPM/);
  await p.waitForFunction(() => document.querySelector('.salvo').textContent.startsWith('Salvo'));
  let proj = (await lerProjetos(p))[0], c = 0;
  for (const cena of proj.cenas) { c += cena.duracao; const f = (c - 0.25) / 0.5; assert.ok(Math.abs(f - Math.round(f)) * 0.5 < 0.03, `corte em ${c}`); }
  ok(`cortes na batida: ${proj.cenas.map(x => x.duracao).join(' + ')} s`);
  const duracoes = async () => (await lerProjetos(p))[0].cenas.map(x => x.duracao), cortes = l => l.map((_, i) => l.slice(0, i + 1).reduce((a, b) => a + b, 0));
  const antes = await duracoes(); await p.getByRole('button', { name: 'Deslocar meia batida' }).click(); await p.waitForTimeout(900);
  const meia = await duracoes(); assert.ok(cortes(meia).every((c, i) => Math.abs(c - cortes(antes)[i] - 0.25) < 0.03), `meia batida: ${antes} -> ${meia}`);
  await p.getByRole('button', { name: 'Deslocar meia batida' }).click(); await p.waitForTimeout(900);
  assert.ok((await duracoes()).every((d, i) => Math.abs(d - antes[i]) < 0.03), 'deslocar de novo volta ao que era');
  ok('desloca meia batida e volta');

  // Cancelar no meio volta para as opções.
  await p.getByRole('button', { name: 'Exportar', exact: true }).click(); await p.getByRole('button', { name: 'Exportar MP4' }).click();
  await p.waitForFunction(() => document.querySelector('progress')?.value > 0.02); await p.getByRole('button', { name: 'Cancelar' }).click();
  await p.getByRole('button', { name: 'Exportar MP4' }).waitFor(); ok('cancelar exportação');

  // O desfoque é igual nos três formatos e custa caro sem placa de vídeo: testado só no quadrado.
  if (formato !== 'q') await p.getByLabel(/Desfoque de movimento/).uncheck();
  const t0 = Date.now();
  await p.getByRole('button', { name: 'Exportar MP4' }).click();
  await p.locator('.pronto').waitFor({ timeout: 240000 });
  const seg = (Date.now() - t0) / 1000;
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Baixar', exact: true }).click()]);
  const mp4 = path.join(saida, dl.suggestedFilename()); await dl.saveAs(mp4);
  assert.match(path.basename(mp4), /^teste-de-acao-[vqh]-\d+x\d+\.mp4$/);

  const inf = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-count_frames', '-of', 'json', mp4]));
  const v = inf.streams.find(s => s.codec_type === 'video'), a = inf.streams.find(s => s.codec_type === 'audio');
  assert.deepEqual([v.codec_name, v.width, v.height, v.r_frame_rate, v.pix_fmt, v.color_range, v.color_space], ['h264', caso.W, caso.H, '30/1', 'yuv420p', 'tv', 'bt709']);
  assert.equal(+v.nb_read_frames, Math.round(c * 30)); assert.ok(a, 'sem áudio');
  assert.ok(Math.abs(+a.duration - c) < 0.1, `áudio ${a.duration} vs ${c}`);
  ok(`MP4 ${v.width}x${v.height}, ${v.nb_read_frames} quadros, áudio ${a.codec_name}, ${(inf.format.size / 1e6).toFixed(1)} MB em ${seg.toFixed(0)} s`);
  console.log(`[${formato}] aviso mostrado: ${await p.locator('.corpo .alerta').allInnerTexts()}`);

  // O quadro gravado tem que ser igual ao desenhado (cores e posição).
  for (const q of [Math.round(proj.cenas[0].duracao * 30 * 0.72), Math.round((c - 0.35) * 30)]) {
    const url = await p.evaluate(async ([q, W, H]) => {
      const pr = (await Banco.listar('projetos'))[0], cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      await Motor.preparar(pr); Motor.desenhar(cv.getContext('2d'), pr, (q + 0.2) / 30, pr.formato); return cv.toDataURL('image/png');
    }, [q, caso.W, caso.H]);
    const ref = path.join(saida, `ref-${formato}.png`), qd = path.join(saida, `quadro-${formato}-${q}.png`);
    fs.writeFileSync(ref, Buffer.from(url.split(',')[1], 'base64'));
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-vf', `select=eq(n\\,${q})`, '-frames:v', '1', qd]);
    const log = execFileSync('bash', ['-c', `ffmpeg -i "$1" -i "$2" -lavfi "[0]format=rgb24[a];[1]format=rgb24[b];[a][b]psnr" -f null - 2>&1 | grep -o 'average:[0-9.inf]*'`, '_', ref, qd]).toString();
    const db = parseFloat(log.split(':')[1].replace('inf', '99'));
    assert.ok(db > 28, `quadro ${q}: ${db} dB`); ok(`quadro ${q} confere com a prévia (${db.toFixed(1)} dB)`);
  }

  // Fechar o navegador e abrir de novo: tudo continua lá, inclusive música e imagem.
  await ctx.close(); ctx = await abrir(); p = await ctx.newPage(); vigiar(p);
  await p.goto(URL_APP); await p.locator('.projeto').first().click(); await p.waitForSelector('.cenas li');
  assert.equal(await p.locator('.cenas li').count(), 3); await p.locator('[data-aba=musica]').click(); assert.match(await p.locator('.faixa').innerText(), /120 BPM/);
  proj = (await lerProjetos(p))[0]; assert.ok(proj.cenas[2].dados.imagem.startsWith('data:image/webp')); ok('projeto continua salvo ao reabrir');

  // Marca nova fica disponível para outros vídeos.
  await p.locator('[data-aba=marca]').click(); await p.getByLabel('Marca deste vídeo').selectOption('+');
  await p.waitForFunction(() => document.querySelector('#sel-marca').selectedOptions[0].text === 'Nova marca');
  await p.locator('.painel').getByLabel('Nome', { exact: true }).fill('Barbearia do Zé'); // sai na hora, sem esperar o salvamento automático
  await p.getByLabel('Voltar para os vídeos').click(); await p.waitForSelector('.marca-sel');
  assert.deepEqual((await p.locator('.marca-sel option').allInnerTexts()).sort(), ['Barbearia do Zé', 'VL Digital']); ok('marca salva');

  assert.deepEqual(erros, []); ok('nenhum erro no console');
  await ctx.close(); fs.rmSync(perfil, { recursive: true, force: true });
})().catch(e => { console.error(`[${formato}] FALHOU: ${e.stack}`); process.exit(1); });
