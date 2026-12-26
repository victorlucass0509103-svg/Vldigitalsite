// Formato C: guia ilustrado de cada tomada para quem vai gravar com a câmera.
import { minuscula } from '../portugues.ts';
import { type P, alfa, chaves, clarear, comEstado, curvaPor, elipse, faixa, janela, mistura, p, passa, pintar, poligono, rad, retangulo, sai, sombraChao } from '../desenho/base.ts';
import { improviso } from '../desenho/aderecos.ts';
import { alcaDaCaneca, desenharCaneca, tigela } from '../desenho/objetos.ts';
import { cameras, rosto } from '../desenho/palco.ts';
import { PRONTO, demonstrar } from '../desenho/pecas.ts';
import { pontoBoca } from '../desenho/pessoa.ts';
import { type AcaoDef, L, MAO_DO, type Palco, abrir, brilhos, colocar, encenar, gesto, levar, pessoa, pontos, produto } from './comum.ts';

export type Gesto = 'caneca' | 'pano' | 'planta' | 'notebook' | 'bolsa' | 'compras';
export const GESTOS: Record<Gesto, { nome: string; faz: string; larga: string; fecha: string; objeto: string }> = {
  caneca: { nome: 'tomando café', faz: 'toma um gole de café', larga: 'coloca a caneca de lado', fecha: 'pega a caneca outra vez e dá um gole', objeto: 'a caneca' },
  pano: { nome: 'dobrando roupa', faz: 'dobra uma camiseta', larga: 'coloca a camiseta dobrada de lado', fecha: 'pega a próxima camiseta', objeto: 'a camiseta dobrada' },
  planta: { nome: 'regando a planta', faz: 'rega uma planta', larga: 'para de regar e apoia o regador', fecha: 'volta a regar a planta', objeto: 'a planta' },
  notebook: { nome: 'fechando o notebook', faz: 'digita no notebook', larga: 'fecha a tampa', fecha: 'abre o notebook de novo', objeto: 'o notebook' },
  bolsa: { nome: 'procurando na bolsa', faz: 'procura alguma coisa na bolsa', larga: 'desiste e afasta a bolsa', fecha: 'tira a chave da bolsa', objeto: 'a bolsa' },
  compras: { nome: 'guardando as compras', faz: 'tira um pão da sacola', larga: 'coloca o pão de lado', fecha: 'pega o pão e dá uma mordida', objeto: 'o pão' },
};
const gestoDe = (q: { cena: { visual: unknown } }) => ((q.cena.visual as { params: { gesto?: Gesto } }).params.gesto ?? 'caneca');
const B = p(540, 1132), K = 1.24, LADO = p(224, 1212);

function objetoGesto(P: Palco, g: Gesto, pos: P, giro: number, uso: number) {
  const { ctx, tr, t } = P.q;
  if (g === 'caneca') { desenharCaneca(ctx, tr, { x: pos.x, y: pos.y, escala: 1.02, giro, cafe: 0.8, alca: -1, cor: '#ef5a44', vapor: Math.abs(giro) < 0.2 ? 1 : 0, t }); return; }
  comEstado(ctx, () => {
    ctx.translate(pos.x, pos.y); ctx.rotate(giro);
    if (g === 'pano') for (const i of [0, 1, 2]) pintar(ctx, tr, () => retangulo(ctx, -96 + i * 3, -30 - i * 25 - uso * 8 * i, 190 - i * 6, 30, 12), ['#5ec2b7', '#ffb86b', '#ef7f96'][i]);
    if (g === 'planta') { improviso(ctx, tr, 'vaso', 0, 0, 1, 0, t); }
    if (g === 'notebook') { const a = mistura(0, 1, uso); pintar(ctx, tr, () => poligono(ctx, [p(-150, -16), p(150, -16), p(176, 8), p(-176, 8)], 8), '#cfd3e2'); if (a > 0.06) pintar(ctx, tr, () => poligono(ctx, [p(-140, -16), p(140, -16), p(140 + 8 * a, -16 - 190 * a), p(-140 - 8 * a, -16 - 190 * a)], 10), '#8c8aa3', { dentro: () => { ctx.fillStyle = alfa('#ffffff', 0.16); ctx.fillRect(-150, -220, 120, 220); } }); else pintar(ctx, tr, () => poligono(ctx, [p(-146, -26), p(146, -26), p(172, -4), p(-172, -4)], 8), '#8c8aa3'); }
    if (g === 'bolsa') { pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-120, -150); ctx.quadraticCurveTo(-150, 0, -112, 4); ctx.lineTo(112, 4); ctx.quadraticCurveTo(150, 0, 120, -150); ctx.quadraticCurveTo(0, -120, -120, -150); ctx.closePath(); }, '#8a4b63', { dentro: () => { ctx.fillStyle = clarear('#8a4b63', 0.16); ctx.fillRect(-150, -92, 300, 22); } }); pintar(ctx, tr, () => elipse(ctx, 0, -80, 17, 17), '#ffd23f'); }
    if (g === 'compras') { ctx.rotate(-0.3); pintar(ctx, tr, () => curvaPor(ctx, [p(-110, 0), p(-80, -34), p(0, -44), p(84, -34), p(112, 0), p(84, 26), p(0, 32), p(-84, 26)], true, 0.9), '#dc9a4f', { dentro: () => { ctx.strokeStyle = '#f7d29a'; ctx.lineWidth = 12; ctx.lineCap = 'round'; for (const x of [-56, -10, 36]) { ctx.beginPath(); ctx.moveTo(x, -26); ctx.lineTo(x + 26, 8); ctx.stroke(); } } }); }
  });
}
const enquadre = (P: Palco) => ({ ...P, grande: false, esc: K });

const cAcao: AcaoDef = {
  id: 'c-acao', nome: 'Tomada 1: ação do dia a dia', minimo: 5.5,
  marcas: (l, d) => { const f = L(l, 0, 3.3)[0]; return { larga: Math.max(1.6, Math.min(3, f - 0.75)), olha: Math.max(1.9, f - 0.3), fim: d }; }, sons: () => [],
  direcao: (f) => { const g = GESTOS[(f.params.gesto as Gesto) ?? 'caneca']; return { plano: 'Câmera parada na altura dos olhos, da cintura para cima, celular na vertical.', movimentos: [`Comece já em movimento: ${f.esq} ${g.faz}.`, `${f.esq} ${g.larga}.`, `${f.esq} levanta o olhar para a lente e fala.`], olhar: 'Primeiro para o objeto; depois direto para a lente, até o fim da frase.', maos: `As duas mãos visíveis. No fim, ${g.objeto} fica à esquerda da mesa e as mãos ficam livres.`, objetoNoInicio: `${f.o} fora do quadro.`, objetoNoFim: `${f.o} ainda fora do quadro, perto da mão direita.`, audio: 'voz próxima, sem música', posicaoFinal: `${f.esq} olhando para a lente, mãos sobre a mesa.` }; },
  desenhar(q) {
    const P = enquadre(abrir(q)), { ctx, tr, t } = q, g = gestoDe(q), la = P.m('larga', 2.5), ol = P.m('olha', 3), k = faixa(t, la, la + 0.55), b = B;
    const corpo = { ...b, giro: chaves(t, [[0, -0.2], [ol, -0.1], [ol + 0.3, 0]]), nuque: chaves(t, [[0, g === 'caneca' ? -0.25 : 0.4], [la, g === 'caneca' ? 0.2 : 0.4], [ol, 0.2], [ol + 0.3, 0]]) }, boca = pontoBoca(pessoa(P, P.idE, corpo).s);
    const uso = g === 'notebook' ? 1 - faixa(t, la, la + 0.4) : 1 - k, mexe = Math.sin(t * 7) * (1 - k), ini = g === 'caneca' ? p(boca.x + 70, boca.y + 112) : g === 'notebook' ? p(540, 1226) : g === 'planta' ? p(330, 1226) : p(500 + mexe * 8, 1190), pos = g === 'notebook' || g === 'planta' ? ini : levar(ini, LADO, k, 40), giro = g === 'caneca' ? chaves(t, [[0, rad(-44)], [la - 0.5, rad(-44)], [la - 0.05, rad(-6)], [la + 0.4, 0]]) : g === 'compras' ? mexe * 0.1 : 0;
    const can = { x: pos.x, y: pos.y, escala: 1.02, giro, cafe: 0.8, alca: -1 as const, cor: '', vapor: 0, t }, mL = g === 'caneca' ? alcaDaCaneca(can) : p(pos.x - (g === 'notebook' ? 90 : 86) + mexe * 10, pos.y - (g === 'notebook' ? 20 : 40)), livreE = p(b.x - 176, 1180), livreD = p(b.x + 176, 1180), solta = faixa(t, la + 0.55, la + 0.95);
    const reg = p(b.x - 20, 960 - 10 * mexe), pes = pessoa(P, P.idE, { ...corpo, olharPara: t < ol ? pos : undefined, olhar: p(0, 0), expr: rosto(t, [0, g === 'caneca' ? 'satisfeita' : 'concentrada'], [la, 'neutra', 0.3], [ol, 'feliz', 0.3]), e: { alvo: levar(g === 'planta' ? reg : mL, livreE, solta), mao: solta > 0.4 ? 'relaxada' : g === 'caneca' ? 'segura' : 'borda', giro: solta > 0.4 ? undefined : g === 'caneca' ? giro + rad(10) : rad(10), dobra: 1, plano: 'mesa' }, d: { alvo: g === 'caneca' || g === 'planta' ? livreD : levar(p(pos.x + 92 - mexe * 10, pos.y - (g === 'notebook' ? 20 : 34)), livreD, solta), mao: solta > 0.4 || g === 'caneca' || g === 'planta' ? 'relaxada' : 'borda', giro: solta > 0.4 || g === 'caneca' || g === 'planta' ? undefined : rad(172), dobra: -1, plano: 'mesa' } });
    encenar(P, { x: 540, y: 922, z: 1.02 }, { atores: [pes], segura: solta < 0.4 && g !== 'notebook' ? (g === 'caneca' ? [[pes, 'e']] : g === 'planta' ? [[pes, 'e']] : [[pes, 'e'], [pes, 'd']]) : [], mesa: () => { if (g === 'planta') objetoGesto(P, g, pos, 0, uso); sombraChao(ctx, pos.x, 1216, 110, 28, 0.24 * k + 0.1, '#4a1f2a'); }, objetos: () => { if (g === 'planta') { const r = levar(p(reg.x + 40, reg.y + 60), LADO, k, 30), a = (1 - k) * rad(-32); comEstado(ctx, () => { ctx.translate(r.x, r.y); ctx.rotate(a); pintar(ctx, tr, () => poligono(ctx, [p(-58, -96), p(58, -96), p(70, 0), p(-70, 0)], 12), '#5ec2b7'); pintar(ctx, tr, () => poligono(ctx, [p(-60, -52), p(-148, -104), p(-140, -122), p(-52, -80)], 5), '#5ec2b7'); }); if (k < 0.1) { ctx.strokeStyle = '#8fd3ee'; ctx.lineWidth = 7; ctx.lineCap = 'round'; for (const o of [0, 1, 2]) { const y = ((t * 3 + o / 3) % 1) * 120; ctx.beginPath(); ctx.moveTo(r.x - 176 + o * 10, r.y - 36 + y); ctx.lineTo(r.x - 178 + o * 10, r.y - 12 + y); ctx.stroke(); } } } else objetoGesto(P, g, pos, giro, uso); } });
    void tigela;
  },
};

/** Objeto de chão: a pessoa fica ao lado e a câmera mostra os dois inteiros. */
function grande(P: Palco, fecha: boolean) {
  const { q } = P, { t } = q, de = P.m('detalhe', 2.4), ge = P.m('gesto', 4.6), m = P.mec, kd = fecha ? 1 : faixa(t, de + 0.1, Math.min(de + 1.4, q.dur - 0.6)), c = colocar(P, P.ap.tipo === 'peca' ? demonstrar(m, kd) : PRONTO, p(700, P.piso + 6), 0, P.escProduto * 1.06), ps = pontos(P, c), al = ps.acao[m] ?? ps.centro, b = p(296, P.E.y), k = fecha ? 1 : janela(t, de - 0.4, de, q.dur - 0.6, q.dur - 0.3), g = fecha ? faixa(t, ge - 0.3, ge + 0.05, passa) : 0;
  const pes = pessoa(P, P.idE, { ...b, giro: chaves(t, [[0, 0.1], [de, fecha ? 0.05 : 0.4], [q.dur - 0.5, 0.05]]), inclina: 0.05 * k, olharPara: !fecha && k > 0.3 ? al : undefined, olhar: p(0, 0), expr: rosto(t, [0, 'feliz'], [de, fecha ? 'feliz' : 'neutra', 0.3], [q.dur - 0.8, 'feliz', 0.3]), d: { alvo: levar(p(ps.esq.x - 10, ps.topo.y + 70), fecha ? p(ps.esq.x - 10, ps.topo.y + 70) : al, k), mao: k > 0.6 && !fecha ? MAO_DO[m] === 'plana' ? 'aberta' : MAO_DO[m] : 'relaxada', dobra: 1 }, e: g > 0.01 ? { alvo: levar(p(b.x - 104, b.y + 40), p(b.x - 196, b.y - 300), g, -60), mao: g > 0.6 ? 'joia' : 'relaxada', giro: g > 0.6 ? 0 : undefined, dobra: -1 } : { alvo: p(b.x - 104, b.y + 46), mao: 'relaxada', giro: rad(84) } });
  encenar(P, { x: 520, y: 1196, z: 1.02 }, { atores: [pes], segura: !fecha && k > 0.9 ? [[pes, 'd']] : [], objetos: () => produto(P, c), frente: () => { if (!fecha && t > de + 1.3) brilhos(q, ps.centro.x, ps.centro.y, 170, 230, de + 1.35); } });
}

const cProduto: AcaoDef = {
  id: 'c-produto', nome: 'Tomada 2: o objeto na mão', minimo: 6.5,
  marcas: (l, d) => ({ mostra: 0.35, detalhe: l[1]?.[0] ?? d * 0.5, solta: d - 0.6 }), sons: () => [],
  direcao: (f) => ({ plano: 'A mesma câmera parada e a mesma distância da tomada anterior.', movimentos: f.grande ? [`${f.esq} dá um passo para o lado e mostra ${f.o}.`, `A mão encosta na parte de que a fala trata: ${minuscula(f.frase)}.`, 'Faça o movimento devagar, uma vez.'] : [`${f.esq} traz ${f.o} para a altura do peito, sobre a palma da mão.`, `A outra mão indica o detalhe da fala: ${minuscula(f.frase)}.`, 'Faça o movimento devagar, uma vez.'], olhar: 'Para a lente no começo da frase; para o objeto durante o detalhe; de volta para a lente.', maos: 'Dedos por baixo e por trás do objeto: nada cobre a parte importante nem o rótulo.', objetoNoInicio: `${f.o} entrando no quadro pela direita, na altura do peito.`, objetoNoFim: `${f.o} parado na palma da mão, com a frente para a câmera.`, audio: 'voz próxima, sem música', posicaoFinal: `${f.esq} com ${f.o} na mão, na altura do peito.` }),
  desenhar(q) {
    const P0 = abrir(q), P = enquadre(P0), { t } = q; if (P0.grande) return grande(P0, false);
    const mo = P.m('mostra', 0.35), de = P.m('detalhe', 3.2), g = gestoDe(q), k = faixa(t, mo, mo + 0.6, passa), m = P.mec, kd = faixa(t, de + 0.1, Math.min(de + 1.4, q.dur - 0.6)), ez = P.ap.tipo === 'peca' ? (P0.grande ? 0.58 : P.ap.peca === 'suporte-celular' ? 0.72 : 0.78) : P0.grande ? 0.7 : 0.8;
    const e = P.ap.tipo === 'peca' ? demonstrar(m, kd) : PRONTO, noPeito = p(720, P0.grande ? 1232 : 1030), pos = levar(p(1010, 1330), noPeito, k), c = colocar(P, e, pos, Math.sin(t * 1.8) * 0.02, ez), ps = pontos(P, c), al = ps.acao[m] ?? ps.centro, ap = janela(t, de - 0.35, de, q.dur - 0.7, q.dur - 0.35), b = p(B.x - 60 * k, B.y);
    const pes = pessoa(P, P.idE, { ...b, giro: chaves(t, [[0, 0.02], [mo + 0.3, 0.2], [de - 0.3, 0.12], [de, 0.34], [q.dur - 0.6, 0.02]]), nuque: chaves(t, [[0, 0], [de, 0.25], [q.dur - 0.5, 0]]), inclina: 0.03 * k, olharPara: (t > mo + 0.1 && t < mo + 0.7) || (t > de - 0.2 && t < q.dur - 0.7) ? al : undefined, olhar: p(0, 0), expr: rosto(t, [0, 'feliz'], [de, 'neutra', 0.3], [q.dur - 0.7, 'feliz', 0.3]), d: P0.grande ? { alvo: levar(p(b.x + 176, 1180), ps.topo, k), mao: 'relaxada', dobra: 1, plano: 'mesa' } : { alvo: p(pos.x - 6, pos.y + 12), mao: 'plana', giro: rad(-14), dobra: 1, plano: 'mesa' }, e: { alvo: levar(p(b.x - 176, 1180), p(al.x - 8, al.y), ap, 40), mao: ap > 0.5 ? (MAO_DO[m] === 'plana' ? 'aponta' : MAO_DO[m]) : 'relaxada', giro: ap > 0.5 ? rad(-4) : undefined, dobra: 1, plano: 'mesa' } });
    encenar(P, { x: 540, y: 922, z: 1.02 }, { atores: [pes], segura: ap > 0.9 ? [[pes, 'e']] : [], mesa: () => objetoGesto(P, g, LADO, 0, g === 'notebook' ? 0 : 0), objetos: () => produto(P, c, P0.grande ? 1 : 0), frente: () => { if (t > de + 1.3) brilhos(q, ps.centro.x, ps.centro.y, 140, 150, de + 1.35); } });
  },
};

const cFecha: AcaoDef = {
  id: 'c-fecha', nome: 'Tomada 3: aproxima e fecha', minimo: 5.5,
  marcas: (l, d) => ({ aproxima: 0.3, foca: 1.25, volta: Math.max(2.8, (l[l.length - 1]?.[0] ?? d - 2) - 0.55), gesto: Math.min(d - 0.9, (l[l.length - 1]?.[0] ?? d - 1.4) + 0.2) }), sons: () => [],
  direcao: (f) => { const g = GESTOS[(f.params.gesto as Gesto) ?? 'caneca']; return { plano: 'A mesma câmera parada; quem se move é o objeto.', movimentos: [`${f.esq} aproxima ${f.o} da lente devagar.`, 'Pare por um segundo e espere a câmera ajustar o foco.', `${f.esq} afasta ${f.o} e coloca sobre a mesa.`, `${f.esq} ${g.fecha}.`], olhar: 'Para o objeto enquanto aproxima; para a lente na última frase.', maos: 'Segure pelas laterais. Rótulo e parte importante livres.', objetoNoInicio: `${f.o} na palma da mão, na altura do peito (igual ao fim da tomada 2).`, objetoNoFim: `${f.o} sobre a mesa, visível.`, audio: 'voz próxima, sem música', posicaoFinal: `${f.esq} repetindo o gesto da primeira imagem.` }; },
  desenhar(q) {
    const P0 = abrir(q), P = enquadre(P0), { ctx, t } = q; if (P0.grande) return grande(P0, true);
    const ap = P.m('aproxima', 0.3), fo = P.m('foca', 1.25), vo = P.m('volta', 3.4), ge = P.m('gesto', 4.6), g = gestoDe(q), ez = P.ap.tipo === 'peca' ? (P0.grande ? 0.58 : P.ap.peca === 'suporte-celular' ? 0.72 : 0.78) : P0.grande ? 0.7 : 0.8, k = janela(t, ap, fo, vo, vo + 0.5, sai), mesa = faixa(t, vo + 0.15, vo + 0.65), peito = p(720, P0.grande ? 1232 : 1030);
    const perto = p(560, P0.grande ? 1500 : 1400), naMesa = p(760, 1216), pos = t < vo ? levar(peito, perto, k) : levar(perto, naMesa, faixa(t, vo, vo + 0.6)), c = colocar(P, PRONTO, pos, Math.sin(t * 1.5) * 0.015 * (1 - mesa), ez * mistura(1, 2.05, k)), ps = pontos(P, c), solta = faixa(t, vo + 0.6, vo + 0.85), b = p(B.x - 40, B.y), ob = faixa(t, ge - 0.35, ge + 0.05, sai), corpo = { ...b, giro: chaves(t, [[0, 0.05], [ap + 0.3, 0.12], [vo, 0], [ge, -0.12]]), nuque: chaves(t, [[0, 0], [ge, g === 'caneca' ? -0.2 : 0.2]]) }, boca = pontoBoca(pessoa(P, P.idE, corpo).s);
    const oPos = g === 'caneca' ? levar(LADO, p(boca.x + 70, boca.y + 112), faixa(t, ge, ge + 0.5)) : LADO, oG = g === 'caneca' ? rad(-40) * faixa(t, ge + 0.35, ge + 0.6) : 0, alc = g === 'caneca' ? alcaDaCaneca({ x: oPos.x, y: oPos.y, escala: 1.02, giro: oG, cafe: 1, alca: -1, cor: '', vapor: 0, t }) : p(oPos.x - 60, oPos.y - 70);
    const pes = pessoa(P, P.idE, { ...corpo, olharPara: t > ap && t < vo ? ps.centro : t > ge ? alc : undefined, olhar: p(0, 0), expr: rosto(t, [0, 'feliz'], [vo + 0.2, 'convencida', 0.3], [ge + 0.45, g === 'caneca' ? 'satisfeita' : 'feliz', 0.2]), d: { alvo: levar(P0.grande ? ps.topo : p(ps.dir.x + 4, ps.dir.y + 40), p(b.x + 190, 1180), solta), mao: solta > 0.4 ? 'relaxada' : 'borda', giro: solta > 0.4 ? undefined : rad(168), dobra: 1, plano: 'mesa' }, e: { alvo: ob > 0 ? levar(p(b.x - 176, 1180), alc, ob) : levar(p(ps.esq.x - 4, ps.esq.y + 40), p(b.x - 176, 1180), solta), mao: ob > 0.7 ? (g === 'caneca' ? 'segura' : 'borda') : solta > 0.4 ? 'relaxada' : 'borda', giro: ob > 0.7 ? rad(10) : solta > 0.4 ? undefined : rad(8), dobra: 1, plano: 'mesa' } });
    encenar(P, cameras(t, [[0, { x: 540, y: 922, z: 1.02 }]]), { atores: [pes], segura: solta < 0.4 ? [[pes, 'e'], [pes, 'd']] : ob > 0.7 ? [[pes, 'e']] : [], mesa: () => { if (g !== 'caneca' || ob < 0.7) objetoGesto(P, g, oPos, oG, g === 'notebook' ? faixa(t, ge, ge + 0.5) : 0); if (solta > 0.4) produto(P, c); }, objetos: () => { if (solta <= 0.4) produto(P, c, mesa); if (g === 'caneca' && ob >= 0.7) objetoGesto(P, g, oPos, oG, 0); } });
    const f = janela(t, fo - 0.25, fo, vo - 0.15, vo + 0.05); if (f > 0) { ctx.save(); ctx.globalAlpha *= f; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.lineCap = 'round'; const s = 250 - 30 * faixa(t, fo - 0.2, fo + 0.25), cx = 556, cy = 900; for (const [a, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.beginPath(); ctx.moveTo(cx + a * s, cy + d * (s * 1.35 - 70)); ctx.lineTo(cx + a * s, cy + d * s * 1.35); ctx.lineTo(cx + a * (s - 70), cy + d * s * 1.35); ctx.stroke(); } ctx.restore(); }
    void gesto;
  },
};

export const ACOES_C: AcaoDef[] = [cAcao, cProduto, cFecha];
