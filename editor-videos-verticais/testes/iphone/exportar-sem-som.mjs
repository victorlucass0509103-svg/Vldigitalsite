// Onde não há codificação de som (AAC), a exportação não começa por engano: a fila explica o motivo.
import { certo, iniciar } from './apoio.mjs';
export const nome = 'iPhone: sem codificador de som, a exportação explica o motivo na fila (não tenta e não trava)';
export default async function () {
  const t = await iniciar();
  try {
    const { p } = t;
    await p.goto(t.base); await p.waitForSelector('h1');
    const aac = await p.evaluate(async () => (typeof AudioEncoder !== 'undefined' ? (await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 })).supported : false));
    await p.getByRole('button', { name: 'Experimentar com um exemplo' }).click(); await p.waitForSelector('.editor', { timeout: 20000 });
    await p.getByRole('button', { name: 'Exportar' }).first().click();
    await p.getByRole('button', { name: 'Exportar MP4' }).click();
    await p.waitForSelector('.item-fila', { timeout: 30000 });
    await p.waitForFunction(() => /Não concluído|Pronto/.test(document.querySelector('.item-fila')?.textContent ?? ''), null, { timeout: 60000 });
    const texto = await p.locator('.item-fila').innerText();
    if (aac) certo(/Pronto/.test(texto), `este navegador codifica som e deveria concluir: ${texto}`);
    else certo(/iOS 26/.test(texto), `a fila deveria dizer que falta o iOS 26: ${texto}`);
    certo(t.erros.length === 0, `sem erros de página: ${t.erros.join(' | ')}`);
  } finally { await t.fechar(); }
}
