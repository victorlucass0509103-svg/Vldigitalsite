// Fluxo principal no iPhone: projeto novo, foto, ficha, versão, editor, e o projeto continua lá depois de recarregar.
import { certo, iniciar, igual, midiasDeTeste } from './apoio.mjs';
export const nome = 'iPhone: pedido, foto, ficha, versão e editor; o projeto continua guardado depois de recarregar';
export default async function () {
  const m = midiasDeTeste(), t = await iniciar();
  try {
    const { p } = t;
    await p.goto(t.base); await p.waitForSelector('h1');
    await p.getByLabel('Nome do projeto').fill('Garrafa térmica');
    await p.getByLabel('O que deve acontecer no vídeo?').fill('Tenho uma garrafa térmica. Mostre o rótulo dela e a tampa.');
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.locator('.materiais-area').click()]); await fc.setFiles(m.foto);
    await p.waitForSelector('.mini-midia-img img', { timeout: 30000 });
    await p.getByRole('button', { name: 'Montar a ficha' }).click(); await p.waitForSelector('.ficha');
    await p.getByRole('radio', { name: '1', exact: true }).check({ force: true });
    await p.getByRole('button', { name: 'Criar versão' }).click(); await p.waitForSelector('.proposta', { timeout: 30000 });
    await p.getByRole('button', { name: 'Editar' }).click(); await p.waitForSelector('.editor', { timeout: 30000 });
    certo(await p.locator('.bloco-cena-corpo').count() > 0, 'o editor mostra as cenas');
    // o projeto está no armazenamento do próprio navegador
    await p.reload(); await p.waitForSelector('h1', { timeout: 20000 });
    await p.getByRole('button', { name: 'Projetos' }).click();
    await p.waitForSelector('.dialogo h2:has-text("Projetos")', { timeout: 10000 });
    certo((await p.locator('.dialogo').innerText()).includes('Garrafa térmica'), 'o projeto aparece na lista depois de recarregar');
    igual(t.erros, [], 'sem erros na página');
  } finally { await t.fechar(); }
}
