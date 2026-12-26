import fs from 'node:fs';
import path from 'node:path';
import { RAIZ, abrir, certo, criarVersoes, igual } from './apoio.mjs';
export const nome = 'Sem marca: telas, janelas, código e arquivos sem empresa, crédito ou endereço externo';
// nomes que não podem aparecer: NOMES_PROIBIDOS="empresa um|empresa dois"
const nomes = process.env.NOMES_PROIBIDOS ? new RegExp(process.env.NOMES_PROIBIDOS, 'i') : null, CREDITO = /powered by|desenvolvido por|criado por|feito por|made (?:with|by)|©|\(c\) ?20|todos os direitos|tik ?tok|capcut|inshot/i;
export default async function () {
  const e = await abrir(); try {
    const p = await e.pagina(), pedidos = []; p.on('request', (r) => pedidos.push(r.url())); const olhar = async (onde) => { const t = await p.evaluate(() => [document.title, document.body.innerText, ...[...document.querySelectorAll('[title],[aria-label],[alt],[placeholder]')].flatMap((x) => ['title', 'aria-label', 'alt', 'placeholder'].map((a) => x.getAttribute(a) ?? ''))].join('\n')); certo(!CREDITO.test(t), `${onde}: ${t.match(CREDITO)?.[0]}`); if (nomes) certo(!nomes.test(t), `${onde}: ${t.match(nomes)?.[0]}`); };
    await olhar('pedido'); for (const j of ['Vídeos', 'Projetos', 'Vozes']) { await p.getByRole('button', { name: j, exact: true }).click(); await p.waitForTimeout(200); await olhar(j); await p.keyboard.press('Escape'); } await criarVersoes(p); await olhar('versões'); await p.locator('.etapas button', { hasText: 'Ficha' }).click(); await olhar('ficha'); await p.locator('.etapas button', { hasText: 'Versões' }).click(); await p.getByRole('button', { name: 'Editar' }).first().click(); await p.waitForSelector('.editor'); for (const a of ['Cena', 'Falas', 'Legendas', 'Som']) { await p.locator('.abas button', { hasText: a }).click(); await olhar(a); } await p.getByRole('button', { name: 'Exportar' }).click(); await olhar('exportar'); await p.keyboard.press('Escape');
    igual([...new Set(pedidos.filter((u) => !/^(?:blob:|data:)/.test(u)).map((u) => new URL(u).hostname))], ['localhost'], 'a página só conversa com este computador');
    const varrer = (d, l = []) => { for (const x of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', 'projetos', 'videos-prontos', 'vozes-locais', 'temporarios', 'programas', 'pacote', '.git'].includes(x.name)) continue; const f = path.join(d, x.name); if (x.isDirectory()) varrer(f, l); else l.push(f); } return l; }, arqs = varrer(RAIZ);
    if (nomes) { igual(arqs.filter((f) => nomes.test(path.relative(RAIZ, f))), [], 'nomes de arquivos'); igual(arqs.filter((f) => fs.statSync(f).size < 4e6 && nomes.test(fs.readFileSync(f, 'latin1'))).map((f) => path.relative(RAIZ, f)), [], 'conteúdo dos arquivos'); }
    igual(arqs.filter((f) => /\.(tsx?|mjs|css|html|json)$/.test(f) && !/testes|package-lock|licencas|LICENCAS/.test(f) && CREDITO.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(RAIZ, f)), [], 'créditos no código'); igual(e.erros, [], 'nenhum erro');
  } finally { await e.fechar(); }
}
