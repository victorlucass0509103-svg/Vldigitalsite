import { abrir, certo, criarVersoes, duracao, ff, igual, noDisco } from './apoio.mjs';
export const nome = 'Gravações enviadas na primeira tela: entram nas tomadas em ordem, mesmo criando antes de o envio terminar';
export default async function () {
  const e = await abrir(); try {
    const T = [['IMG_0098.MOV', 6, 'red'], ['IMG_0099.MOV', 7, 'green'], ['IMG_0110.MOV', 6, 'blue']]; for (const [n, d, c] of T) ff('-f', 'lavfi', '-i', `color=c=${c}:s=540x960:r=30:d=${d}`, '-f', 'lavfi', '-i', `sine=300:d=${d}`, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', e.novoArquivo(n));
    const p = await e.pagina({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await p.route(/IMG_0110/, async (r) => { if (r.request().method() === 'POST') await new Promise((ok) => setTimeout(ok, 2500)); await r.continue(); });
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.locator('.materiais-area').tap()]); await fc.setFiles([2, 0, 1].map((i) => e.novoArquivo(T[i][0])));
    await criarVersoes(p, 'Tenho um suporte dobrável para celular. Mostre como o suporte abre.', 2, 2); await p.waitForSelector('.proposta', { timeout: 30000 }); const d = await noDisco(e, p), [v, outra] = d.versoes;
    igual(v.cenas.map((c) => d.midias.find((m) => m.id === c.visual.midiaId)?.nome), T.map((t) => t[0]), 'clipes na ordem das tomadas'); certo(Math.abs(duracao(v) - 19) < 0.04, `montagem de ${duracao(v)} s`); igual(outra.cenas.map((c) => c.visual.tipo), ['aguardando', 'aguardando', 'aguardando'], 'a segunda história espera as gravações dela');
    certo(/3 gravações/.test(await p.locator('.avisos').innerText()), 'explica onde as gravações foram parar'); igual(e.erros, [], 'nenhum erro');
  } finally { await e.fechar(); }
}
