/* Marca da pessoa: nome, cor e logo. Fica salva neste aparelho e passa a valer para a biblioteca inteira e para os próximos projetos. */
import { novoId } from '../base/nucleo.js';
import { el, icone, botao, janela, avisar, escolherArquivo } from './dom.js';

export function formMarca(app) {
  return new Promise(ok => {
    const m = { id: app.marca?.id || novoId(), nome: '', cor: '#2fe0f5', logo: '', ...app.marca }; let feito = false, url = '';
    const nome = el('input', { type: 'text', id: 'mc-n', value: m.nome, placeholder: 'Nome da sua marca', required: true, autocomplete: 'organization' }), cor = el('input', { type: 'color', id: 'mc-c', value: m.cor, oninput: () => { hex.textContent = cor.value.toUpperCase(); } }), hex = el('span', { class: 'mono' }, m.cor.toUpperCase());
    const quadro = el('div', { class: 'mc-logo' }), ver = async () => { URL.revokeObjectURL(url); const r = m.logo && await app.midias.registro(m.logo).catch(() => null); if (r) { url = URL.createObjectURL(r.blob); quadro.replaceChildren(el('img', { src: url, alt: 'Sua logo' })); } else quadro.replaceChildren(icone('marca', 26)); };
    const d = janela('Sua marca', el('form', { class: 'form', onsubmit: async e => { e.preventDefault(); try { await app.definirMarca({ id: m.id, nome: nome.value.trim() || 'Minha marca', cor: cor.value, logo: m.logo }); feito = true; avisar('Marca salva. Ela já entra em todos os templates.'); } catch (q) { app.erroSalvar(q); } d.close(); } },
      el('p', { class: 'dica' }, 'Informe uma vez. A biblioteca passa a mostrar os templates nas suas cores, e todo projeto novo já abre com o nome e a logo.'), el('label', { htmlFor: 'mc-n' }, 'Nome'), nome, el('label', { htmlFor: 'mc-c' }, 'Cor principal'), el('div', { class: 'mc-cor cor' }, cor, hex),
      el('span', { class: 'rot' }, 'Logo (SVG ou PNG com fundo transparente)'), el('div', { class: 'mc-l' }, quadro, botao('Escolher arquivo', async () => { const [a] = await escolherArquivo('image/svg+xml,image/png,image/webp,.svg'); if (!a) return; const ref = await app.guardar(a); if (ref) { m.logo = ref; ver(); } }, {}, 'enviar')),
      el('div', { class: 'jan-pe' }, botao('Cancelar', () => d.close()), el('button', { type: 'submit', class: 'bt pri' }, 'Salvar marca'))), { aoFechar: () => { URL.revokeObjectURL(url); ok(feito); } }); ver(); nome.focus();
  });
}
