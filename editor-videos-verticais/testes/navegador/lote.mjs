import fs from 'node:fs';
import path from 'node:path';
import { abrir, certo, igual, noDisco, sonda } from './apoio.mjs';
export const nome = 'Vários vídeos na fila: progresso real, cancelar um, tentar de novo, erro isolado e arquivos sem etiqueta de programa';
export default async function () {
  const e = await abrir(); try {
    const p = await e.pagina(); await p.getByRole('button', { name: 'Experimentar com um exemplo' }).click(); await p.waitForSelector('.editor');
    // três versões curtas a partir do exemplo, uma delas com o áudio apagado do disco
    for (let i = 0; i < 4; i++) await p.getByRole('button', { name: 'Remover cena (Delete)' }).click(); await p.locator('.etapas button', { hasText: 'Versões' }).click(); await p.getByRole('button', { name: 'Duplicar versão' }).first().click(); await p.getByRole('button', { name: 'Duplicar versão' }).first().click(); let d = await noDisco(e, p); igual(d.versoes.length, 3, 'três versões'); const [a, b, c] = d.versoes, f = b.cenas[0].falas[0], m = d.midias.find((x) => x.id === f?.midiaId); certo(!!m, 'a cena que ficou tem voz');
    const falso = { ...m, id: 'm-apagada', nome: 'gravação perdida.wav', arquivo: 'midias/perdida.wav', audio: 'midias/perdida.wav' }; b.cenas[0].falas[0].midiaId = 'm-apagada'; d.midias.push(falso); a.nome = 'Primeira'; b.nome = 'Com defeito'; c.nome = 'Terceira'; const { revisao, ...limpo } = d; await e.api('PUT', `/api/projetos/${d.id}?base=${revisao}`, limpo); await p.reload(); await p.waitForSelector('.proposta');
    await p.getByRole('button', { name: 'Selecionar todas' }).click(); await p.getByRole('button', { name: 'Exportar 3' }).click(); await p.getByRole('button', { name: 'Pôr 3 na fila' }).click(); await p.waitForSelector('.item-fila'); igual(await p.locator('.item-fila').count(), 3, 'três na fila');
    // progresso contado em quadros
    await p.waitForFunction(() => /Desenhando [1-9]\d* de \d+ quadros/.test(document.querySelector('.fila')?.innerText ?? ''), null, { timeout: 20000 }); const terceira = p.locator('.item-fila', { hasText: 'Terceira' }); await terceira.getByRole('button', { name: 'Cancelar' }).click(); await p.waitForSelector('.item-cancelado'); await p.waitForFunction(() => document.querySelector('.item-pronto') && document.querySelector('.item-erro'), null, { timeout: 40000 });
    certo(/gravação perdida/.test(await p.locator('.item-erro').innerText()), 'o erro diz qual arquivo falta'); certo((await p.locator('.item-pronto').innerText()).includes('Primeira'), 'a primeira ficou pronta'); await terceira.getByRole('button', { name: 'Tentar de novo' }).click(); await p.waitForFunction(() => document.querySelectorAll('.item-pronto').length === 2, null, { timeout: 40000 });
    const pasta = path.join(e.dados, 'videos-prontos', 'A caneca pediu demissão'), arqs = fs.readdirSync(pasta).sort(); igual(arqs, ['Primeira.mp4', 'Primeira.srt', 'Primeira.txt', 'Terceira.mp4', 'Terceira.srt', 'Terceira.txt'], 'arquivos na pasta');
    const bytes = fs.readFileSync(path.join(pasta, 'Primeira.mp4')), texto = bytes.toString('latin1'), s = sonda(path.join(pasta, 'Primeira.mp4')); certo(!/Lavf|Lavc|x264 - core|ffmpeg|HandBrake/i.test(texto), 'nenhuma etiqueta de programa no arquivo'); certo(!/\b(title|artist|comment|copyright|encoder)\s*:\s*(?!H\.264)\S/i.test(s.split('Stream')[0]), `sem crédito nos metadados: ${s}`); igual(e.erros, [], 'nenhum erro');
  } finally { await e.fechar(); }
}
