import { abrir, certo, criarVersoes, duracao, igual, noDisco } from './apoio.mjs';
export const nome = 'Versões: começos e finais diferentes, dois produtos, cena travada preservada';
const falas = (v) => v.cenas.flatMap((c) => c.falas);
export default async function () {
  const e = await abrir(); try {
    const p = await e.pagina(); await p.getByLabel('Nome do projeto').fill('Feira de outono'); await p.getByLabel('O que deve acontecer no vídeo?').fill('Tenho um suporte dobrável para celular. Mostre como o suporte abre e como dá para mudar a inclinação. Em uma delas, alguém resolve pegar o café.');
    await p.getByRole('button', { name: 'Montar a ficha' }).click(); await p.waitForSelector('.ficha'); igual(await p.locator('.ficha-lista').nth(1).locator('textarea').count(), 1, 'a ideia fica separada dos fatos'); igual(await p.locator('.funcao').count(), 2, 'duas funções');
    // segundo produto
    await p.getByRole('button', { name: 'Adicionar outro produto' }).click(); await p.getByLabel(/Descreva o outro produto/).fill('Uma luminária de mesa que acende e gira.'); await p.getByRole('button', { name: 'Adicionar', exact: true }).click(); igual(await p.locator('.produto').count(), 2, 'dois produtos'); await p.getByRole('radio', { name: '5', exact: true }).check({ force: true });
    await p.getByRole('button', { name: 'Criar versões' }).click(); await p.waitForSelector('.proposta'); igual(await p.locator('.proposta').count(), 10, 'cinco versões de cada'); igual(await p.locator('.grupo').count(), 2, 'separadas por produto');
    let d = await noDisco(e, p); for (const pr of d.produtos) { const vs = d.versoes.filter((v) => v.produtoId === pr.id); igual(vs.length, 5, pr.nome); for (const f of [(v) => falas(v)[0].texto, (v) => falas(v).at(-1).texto, (v) => v.resumo.quem, (v) => v.resumo.contexto, (v) => v.resumo.desfecho]) igual(new Set(vs.map(f)).size, 5, `variação em ${pr.nome}`); for (const v of vs) certo(duracao(v) >= 60 && duracao(v) <= 66, `duração ${duracao(v)}`); }
    const luz = d.versoes.filter((v) => v.produtoId === d.produtos[1].id); certo(!luz.some((v) => falas(v).some((f) => /suporte/i.test(f.texto))), 'um produto não fala do outro');
    // assistir, travar uma cena e pedir outra história
    await p.getByRole('button', { name: /^Assistir/ }).first().click(); await p.waitForTimeout(900); certo(await p.evaluate(() => window.tocadorDoEditor.tocando), 'a proposta toca'); await p.keyboard.press('Escape');
    const alvo = d.versoes[0]; await p.getByRole('button', { name: 'Editar' }).first().click(); await p.waitForSelector('.editor'); await p.locator('.bloco-cena-corpo').nth(2).click(); await p.keyboard.press('t'); d = await noDisco(e, p); const presa = d.versoes[0].cenas[2]; certo(presa.travada, 'cena travada'); await p.getByRole('button', { name: 'Remover cena (Delete)' }).isDisabled().then((x) => certo(x, 'cena travada não pode ser removida'));
    await p.locator('.etapas button', { hasText: 'Versões' }).click(); await p.locator('.proposta').first().getByRole('button', { name: /Outra história/ }).click(); await p.waitForTimeout(900); d = await noDisco(e, p); const nova = d.versoes[0]; igual(nova.id, alvo.id, 'mesma versão'); igual(nova.cenas.find((c) => c.id === presa.id), presa, 'a cena travada ficou idêntica'); certo(falas(nova)[0].texto !== falas(alvo)[0].texto, 'outro começo'); certo(falas(nova).at(-1).texto !== falas(alvo).at(-1).texto, 'outro fim');
    igual((await e.api('GET', `/api/projetos/${d.id}/copias`)).length > 0, true, 'cópia de segurança antes da mudança'); igual(d.nome, 'Feira de outono', 'nome dado pela pessoa'); igual(e.erros, [], 'nenhum erro');
  } finally { await e.fechar(); }
}
void criarVersoes;
