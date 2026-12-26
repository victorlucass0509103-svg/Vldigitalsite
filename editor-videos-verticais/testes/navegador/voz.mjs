import fs from 'node:fs';
import { abrir, certo, criarVersoes, ff, igual, noDisco } from './apoio.mjs';
export const nome = 'Voz: gravar pelo microfone, regravar só um trecho, importar, gerar localmente e avisar quando falta';
const VOZES = process.env.VOZES_TESTE;
export default async function () {
  const e = await abrir({ vozes: VOZES && fs.existsSync(VOZES) ? VOZES : undefined }); try {
    const p = await e.pagina(); await p.getByRole('button', { name: 'Experimentar com um exemplo' }).click(); await p.waitForSelector('.editor'); let d = await noDisco(e, p); const v0 = d.versoes[0]; await p.locator('.abas button', { hasText: 'Falas' }).click();
    // grava só a segunda fala
    await p.locator('.fala textarea').nth(1).click(); await p.getByRole('button', { name: 'Regravar só esta' }).click(); await p.locator('.gravar-area').getByRole('button', { name: 'Gravar' }).click(); await p.waitForSelector('.gravando', { timeout: 5000 }); await p.waitForTimeout(1900); await p.getByRole('button', { name: 'Parar' }).click(); await p.waitForSelector('.gravar-revisao'); await p.getByRole('button', { name: 'Usar esta' }).click(); await p.waitForSelector('.dialogo', { state: 'detached', timeout: 15000 }); d = await noDisco(e, p); const v1 = d.versoes[0], f = v1.cenas[1].falas[0]; igual(f.origem, 'gravada', 'voz gravada'); igual(f.texto, v0.cenas[1].falas[0].texto, 'o texto continua'); igual(v1.cenas.filter((_, i) => i !== 1), v0.cenas.filter((_, i) => i !== 1), 'as outras falas não mudaram'); certo(f.inicio + f.duracao <= v1.cenas[1].duracao + 1e-6, 'a cena comporta a gravação inteira');
    // importa um áudio com silêncio nas pontas: o silêncio não entra
    ff('-f', 'lavfi', '-i', "aevalsrc='if(between(t,1,2.2),0.4*sin(2*PI*200*t),0)':d=4:s=44100", e.novoArquivo('minha fala.mp3')); await p.locator('.fala textarea').nth(2).click(); const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.locator('.fala.sel').getByRole('button', { name: 'Importar áudio' }).click()]); await fc.setFiles(e.novoArquivo('minha fala.mp3')); await p.waitForFunction(() => document.querySelector('.fala.sel .etiqueta')?.textContent === 'Importada', null, { timeout: 15000 }); d = await noDisco(e, p); const g = d.versoes[0].cenas.flatMap((c) => c.falas)[2]; certo(g.duracao > 1.15 && g.duracao < 1.55, `fala importada sem o silêncio: ${g.duracao}`);
    // trocar o texto tira a voz antiga; a exportação avisa
    await p.locator('.fala textarea').nth(0).fill('Esse café é meu, sabia?'); await p.locator('.fala textarea').nth(0).press('Enter'); d = await noDisco(e, p); igual(d.versoes[0].cenas[0].falas[0].origem, 'sem-voz', 'texto novo fica sem voz'); await p.getByRole('button', { name: 'Exportar' }).click(); certo(/Uma fala está sem voz/.test(await p.locator('.conferencia').innerText()), 'aviso antes de exportar'); certo(/só para a prévia/.test(await p.locator('.conferencia').innerText()), 'explica que a voz do sistema é só prévia'); await p.keyboard.press('Escape');
    if (e && VOZES) {
      await p.locator('.fala textarea').nth(0).click(); await p.locator('.fala.sel').getByRole('button', { name: 'Gerar voz' }).click(); await p.waitForFunction(() => document.querySelector('.fala .etiqueta')?.textContent === 'Voz gerada', null, { timeout: 60000 }); d = await noDisco(e, p); const h = d.versoes[0].cenas[0].falas[0], m = d.midias.find((x) => x.id === h.midiaId); igual(h.origem, 'sintese', 'voz gerada'); certo(m.envelope.some((x) => x > 0.3) && m.duracao > 0.8, 'áudio com som'); certo(Math.abs(h.duracao - (m.falaAte - m.falaDe)) < 1e-6, 'a fala segue a voz real');
      // vozes em lote não atrapalham o desfazer da pessoa
      await p.getByRole('button', { name: 'Desfazer' }).first().click().catch(() => {});
    } else console.log('    (geração de voz não testada: informe VOZES_TESTE com a pasta das vozes)');
    igual(e.erros, [], 'nenhum erro');
  } finally { await e.fechar(); }
}
void criarVersoes;
