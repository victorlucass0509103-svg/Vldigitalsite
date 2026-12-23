/* Traz um vídeo do Modo rápido para o editor em camadas: cada cena vira uma camada 2D editável e cada corte, uma transição. */
import { montar } from '../motor/composicao.js';

const TRANS = { deslizar: 'diagonal', circulo: 'circulo', zoom: 'liquido', faixa: 'faixas' };
export async function converterRapido(p, midias) {
  if (!Array.isArray(p?.cenas) || !p.cenas.length) throw new Error('o vídeo não tem cenas.'); const cor = p.marca?.cor || '#3355ff', total = p.cenas.reduce((s, c) => s + c.duracao, 0);
  const comp = montar({ nome: p.nome, formato: p.formato || 'v', desenho: p.formato || 'v', duracao: +total.toFixed(3), paleta: { a: cor, b: '#0b0b0c', c: '#ffffff', t: '#ffffff', f: '#0b0b0c', g: '#1b1d26' }, marca: { nome: p.marca?.nome || '', logo: p.marca?.logo || '', cor } }, k => {
    k.amb({ fundo: 'cor', f1: '#ffffff', tom: 'linear', bloom: 0, vinheta: 0, grao: 0, aberr: 0 }); k.cam({}); let t = 0;
    p.cenas.forEach((c, i) => { k.poe('cena2d', `${i + 1}. ${window.Cenas[c.tipo]?.nome || c.tipo}`, { cena: { tipo: c.tipo, dados: structuredClone(c.dados) }, fonteC: p.marca?.fonte || 'inter-tight' }, {}, { ini: +t.toFixed(3), fim: +(t + c.duracao).toFixed(3) }); t += c.duracao; }); t = 0;
    p.cenas.forEach((c, i) => { t += c.duracao; const prox = p.cenas[i + 1], e = prox && TRANS[prox.transicao]; if (e) k.poe('transicao', `Transição ${i + 1}`, { estilo: e, nCor: 1, c1: '@a' }, { prog: [[0, 0], [0.35, 1, 'none'], [0.7, 2, 'none']] }, { ini: +(t - 0.35).toFixed(3), fim: +(t + 0.35).toFixed(3) }); });
  });
  if (p.musica?.arquivo) { const { arquivo, ...dados } = p.musica; comp.musica = { ...dados, ref: await midias.guardar(arquivo, dados.nome) }; } return comp;
}
