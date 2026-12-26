import { abrir, certo, duracao, idDoProjeto, igual, noDisco, pedir } from './apoio.mjs';
export const nome = 'Exemplo: reproduzir, alterar uma fala, desfazer, refazer e reabrir';
export default async function () {
  const e = await abrir(); try {
    const p = await e.pagina(); igual(await p.title(), 'Novo vídeo', 'título da página'); igual(await p.locator('h1').innerText(), 'Novo vídeo', 'título da tela'); certo(await p.getByLabel('O que deve acontecer no vídeo?').isVisible(), 'campo do pedido'); igual(await p.locator('.formato canvas').count(), 3, 'três prévias');
    // as prévias dos formatos se movem
    const foto = () => p.evaluate(() => [...document.querySelectorAll('.formato canvas')].map((c) => c.toDataURL('image/png').length)); await p.waitForTimeout(700); const a = await foto(); await p.waitForTimeout(700); const b = await foto(); certo(a.every((x, i) => x !== b[i]), 'prévias animadas');
    await p.getByRole('button', { name: 'Experimentar com um exemplo' }).click(); await p.waitForSelector('.editor'); let d = await noDisco(e, p), v = d.versoes[0]; igual(d.nome, 'A caneca pediu demissão', 'nome do exemplo'); certo(Math.abs(duracao(v) - 20) < 0.01, 'vinte segundos'); certo(v.cenas.every((c) => c.falas.every((f) => f.origem === 'sintese')), 'falas com voz');
    // reproduz com som
    await p.waitForTimeout(500); await p.getByRole('button', { name: 'Reproduzir', exact: true }).click(); await p.waitForTimeout(1800); const t = await p.evaluate(() => ({ t: window.tocadorDoEditor.tempo, sons: window.tocadorDoEditor.nos.length, toca: window.tocadorDoEditor.tocando })); certo(t.toca && t.t > 0.9 && t.t < 2.2, `o tempo anda (${t.t})`); certo(t.sons >= 5, `sons agendados (${t.sons})`); await p.getByRole('button', { name: 'Pausar' }).click();
    // altera, desfaz, refaz
    const primeira = v.cenas[0].falas[0].texto; await pedir(p, 'Troque a primeira fala por uma pergunta sobre o café.'); d = await noDisco(e, p); const nova = d.versoes[0].cenas[0].falas[0].texto; certo(nova !== primeira && /caf[ée]/i.test(nova) && nova.endsWith('?'), `pergunta sobre o café: ${nova}`);
    await p.locator('.trilhas').click({ position: { x: 300, y: 10 } }); await p.keyboard.press('Control+z'); d = await noDisco(e, p); igual(d.versoes[0], v, 'desfazer volta exatamente ao que era'); await p.keyboard.press('Control+Shift+z'); d = await noDisco(e, p); igual(d.versoes[0].cenas[0].falas[0].texto, nova, 'refazer');
    // edição pelo painel e reabertura
    await p.locator('.abas button', { hasText: 'Falas' }).click(); const campo = p.locator('.fala textarea').nth(1); await campo.fill('Tira a caneca e a receita vai pro chão!'); await campo.press('Enter'); d = await noDisco(e, p); igual(d.versoes[0].cenas[1].falas[0].texto, 'Tira a caneca e a receita vai pro chão!', 'fala escrita');
    await p.reload(); await p.waitForSelector('.editor'); igual(await p.locator('.fala textarea').count(), 0, 'abre na aba da cena'); await p.locator('.abas button', { hasText: 'Falas' }).click(); igual(await p.locator('.fala textarea').nth(1).inputValue(), 'Tira a caneca e a receita vai pro chão!', 'fala depois de reabrir'); igual(await p.locator('.fala textarea').nth(0).inputValue(), nova, 'comando depois de reabrir');
    // a página inicial é sempre um projeto vazio; o projeto continua na lista
    await p.goto(`http://localhost:${e.porta}/`); await p.waitForSelector('.pedido'); igual(await p.getByLabel('O que deve acontecer no vídeo?').inputValue(), '', 'começa vazio'); await p.getByRole('button', { name: 'Projetos' }).click(); await p.locator('.projetos button', { hasText: 'A caneca pediu demissão' }).first().click(); await p.waitForSelector('.versoes, .editor'); certo(!!idDoProjeto(p), 'projeto reaberto pela lista');
    igual(e.erros, [], 'nenhum erro');
  } finally { await e.fechar(); }
}
