// Formato B: quem veio ensinar acaba aprendendo. Traço detalhado, fundo em camadas e planos de reação.
import { type P, alfa, chaves, clarear, comEstado, elipse, entra, faixa, janela, limitar, mistura, p, passa, pintar, poligono, quica, rad, retangulo, sai, sombraChao, suave } from '../desenho/base.ts';
import { type Icone, icone, improviso, seta } from '../desenho/aderecos.ts';
import type { Improviso } from '../roteiro/categorias.ts';
import { gotas, impacto } from '../desenho/objetos.ts';
import { cameras, rosto } from '../desenho/palco.ts';
import { ANTES, PRONTO, demonstrar } from '../desenho/pecas.ts';
import { type AcaoDef, L, SOM_DO, abrir, apontar, brilhos, cam, cintura, colocar, cruzados, descanso, encenar, gesto, levar, pessoa, pontos, produto, sinal } from './comum.ts';
import { quebrar } from './duplas.ts';

type Par<T> = { params: T };
const par = <T,>(q: { cena: { visual: unknown } }) => (q.cena.visual as Par<T>).params;

// ---------- apresenta a dupla ----------
const apresenta: AcaoDef = {
  id: 'apresenta', nome: 'Quem se acha especialista', minimo: 4,
  marcas: (l, d) => ({ posa: 0.55, frase: l[1]?.[0] ?? L(l, 0)[0], fim: d }), sons: () => [{ som: 'passos', em: 0, volume: 0.4 }, { som: 'brilho', marca: 'posa', volume: 0.35 }],
  direcao: (f) => ({ plano: 'A câmera passa de quem escuta para quem se acha especialista e abre para os dois.', movimentos: [`${f.esq} entra com o peito estufado e para com as mãos na cintura.`, `${f.esq} aponta para si mesmo com o polegar.`, `${f.dir} observa em silêncio, com um meio sorriso.`], olhar: `${f.esq} olha para o alto, orgulhoso; ${f.dir} olha para ${f.esq}.`, maos: `Mãos de ${f.esq} na cintura.`, objetoNoInicio: 'Fora de quadro.', objetoNoFim: 'Fora de quadro.', posicaoFinal: `${f.esq} de peito estufado; ${f.dir} tranquilo.` }),
  desenhar(q) {
    const P = abrir(q), { t } = q, po = P.m('posa', 0.55), fr = P.m('frase', 2.4), bx = chaves(t, [[0, P.E.x - 210], [po, P.E.x + 26, sai], [po + 0.25, P.E.x + 8]]), b = p(bx, P.E.y - Math.abs(Math.sin(t * 9)) * 10 * (1 - faixa(t, po - 0.1, po))), ci = cintura(b, P.esc), k = faixa(t, po - 0.12, po + 0.2, passa), pol = janela(t, fr + 0.1, fr + 0.4, fr + 1.7, fr + 2);
    const esq = pessoa(P, P.idE, { x: b.x, y: b.y, giro: chaves(t, [[0, 0.4], [po, 0.25], [fr, 0.45]]), inclina: chaves(t, [[0, 0.08], [po, -0.11, passa], [fr, -0.07]]), nuque: chaves(t, [[0, 0], [po, -0.42], [fr, -0.15]]), amassa: chaves(t, [[po - 0.05, 0], [po + 0.12, -0.08, sai], [po + 0.4, -0.03]]), olharPara: t > fr - 0.1 ? p(P.D.x, P.D.y - 380) : undefined, olhar: p(0.3, -0.5), expr: rosto(t, [0, 'feliz'], [po, 'convencida', 0.2], [fr + 1.8, 'satisfeita', 0.3]), e: { ...ci.e, alvo: levar(p(b.x - 120, b.y - 20), ci.e.alvo, k) }, d: pol > 0.05 ? { alvo: levar(ci.d.alvo, p(b.x + 46 * P.esc, b.y - 214 * P.esc), pol), mao: 'joia', giro: rad(200), dobra: -1, plano: 'corpo' } : { ...ci.d, alvo: levar(p(b.x + 120, b.y - 20), ci.d.alvo, k) }, ...(P.grande ? { pernas: { modo: t < po ? 'anda' as const : 'pe' as const, fase: t * 1.4, base: P.piso } } : {}) });
    const dir = pessoa(P, P.idD, { ...P.D, giro: -0.5, inclina: Math.sin(t * 1.2) * 0.012, tomba: chaves(t, [[fr, 0], [fr + 0.8, 0.09]]), nuque: 0.02, olharPara: esq.s.cabeca, expr: rosto(t, [0, 'neutra'], [po + 0.3, 'pensativa', 0.3], [fr + 0.8, 'convencida', 0.4]), ...descanso(P, P.D) });
    encenar(P, cameras(t, [[0, cam(P, 690, 930, 1.3)], [po - 0.45, cam(P, 420, 920, 1.26), 0.7], [fr - 0.5, cam(P, 540, 934, 1.09), 0.8], [fr + 1.2, cam(P, 530, 926, 1.16), 1.8]]), { atores: [dir, esq], frente: () => brilhos(q, esq.s.cabeca.x, esq.s.cabeca.y, 170, 170, po + 0.05) });
  },
};

// ---------- a surpresa: quem escuta já sabe ----------
const OBJETOS_MALABAR: Record<string, [string, 'bola' | 'cubo' | 'halter' | 'ovo'][]> = { academia: [['#e7604d', 'halter'], ['#3f8fb5', 'halter'], ['#5f9e63', 'halter']], cozinha: [['#f3d3b0', 'ovo'], ['#e9bd93', 'ovo'], ['#f7e3cc', 'ovo']], varanda: [['#ef8354', 'cubo'], ['#f2b134', 'bola'], ['#5ec2b7', 'cubo']], escritorio: [['#fff3a8', 'cubo'], ['#b8ecc7', 'cubo'], ['#ffb3b3', 'cubo']], quarto: [['#ffd23f', 'bola'], ['#ef7f96', 'bola'], ['#5ec2b7', 'bola']], sala: [['#ffd15c', 'cubo'], ['#ff8f70', 'cubo'], ['#5ec2b7', 'cubo']] };
const supera: AcaoDef = {
  id: 'supera', nome: 'A surpresa: quem escuta já sabe', minimo: 4,
  marcas: (l, d) => ({ comeca: 0.35, para: Math.min(d - 1.1, Math.max(2.1, (l[l.length - 1]?.[0] ?? d * 0.7) - 0.1)), queixo: 1.15 }), sons: () => [{ som: 'vupt-curto', marca: 'comeca', volume: 0.45 }, { som: 'vupt-curto', marca: 'comeca', em: 0.5, volume: 0.4 }, { som: 'vupt-curto', marca: 'comeca', em: 1, volume: 0.4 }, { som: 'mola', marca: 'queixo', volume: 0.35 }, { som: 'acerto', marca: 'para', volume: 0.5 }],
  direcao: (f) => ({ plano: 'Plano médio dos dois; corta para mais perto do rosto de quem se surpreende.', movimentos: [`${f.dir} começa a jogar três objetos para o alto, com calma e precisão.`, `${f.esq} acompanha os objetos com os olhos e o queixo cai.`, `${f.dir} para com os três na mão, sem esforço.`], olhar: `${f.dir} olha para ${f.esq}, não para os objetos.`, maos: `As mãos de ${f.dir} recebem e soltam cada objeto no ritmo.`, objetoNoInicio: 'Fora de quadro.', objetoNoFim: 'Fora de quadro.', posicaoFinal: `${f.esq} de boca aberta; ${f.dir} sorrindo de leve.` }),
  desenhar(q) {
    const P = abrir(q), { ctx, tr, t } = q, co = P.m('comeca', 0.35), pa = P.m('para', 2.6), qx = P.m('queixo', 1.15), objs = OBJETOS_MALABAR[(q.cena.visual as { cenario: string }).cenario] ?? OBJETOS_MALABAR.quarto, k = P.esc, mE = p(P.D.x - 112 * k, P.D.y - 172 * k), mD = p(P.D.x + 112 * k, P.D.y - 172 * k), T = 0.62, at = janela(t, co, co + 0.1, pa - 0.05, pa);
    const pos = (i: number): P => { const f = ((t - co) / T + i * (2 / 3)) % 2, ida = f < 1, u = ida ? f : f - 1, a = ida ? mE : mD, z = ida ? mD : mE; return p(mistura(a.x, z.x, u), mistura(a.y, z.y, u) - Math.sin(u * Math.PI) * 420 * k - 30); };
    const bate = (l: number) => Math.sin(((t - co) / T) * Math.PI * 2 + l) * 20 * at, pilha = (i: number) => p(P.D.x - 128 * k, P.D.y - (190 + i * 44) * k), cab = p(P.D.x, P.D.y - 400 * k);
    const olhaObj = t > co && t < pa ? pos(0) : cab;
    const esq = pessoa(P, P.idE, { ...P.E, giro: 0.5, inclina: chaves(t, [[0, -0.04], [qx, 0.05], [pa, -0.03]]), nuque: chaves(t, [[0, -0.1], [qx, -0.05], [pa, 0.12]]), amassa: chaves(t, [[qx - 0.1, 0], [qx + 0.1, -0.13, sai], [qx + 0.45, -0.02]]), olharPara: olhaObj, expr: rosto(t, [0, 'convencida'], [co + 0.2, 'neutra', 0.2], [qx - 0.08, 'susto', 0.12], [pa + 0.2, 'sem_graca', 0.4]), fala: undefined, ...(t < qx + 0.1 ? cintura(P.E, k) : { e: { ...descanso(P, P.E).e, alvo: levar(cintura(P.E, k).e.alvo, descanso(P, P.E).e.alvo, faixa(t, qx + 0.1, qx + 0.5)) }, d: { ...descanso(P, P.E).d, alvo: levar(cintura(P.E, k).d.alvo, descanso(P, P.E).d.alvo, faixa(t, qx + 0.1, qx + 0.5)) } }) });
    const parou = t >= pa, dir = pessoa(P, P.idD, { ...P.D, giro: -0.42, nuque: 0.04, tomba: chaves(t, [[pa, 0], [pa + 0.4, 0.08]]), olharPara: esq.s.cabeca, expr: rosto(t, [0, 'neutra'], [co, 'feliz', 0.2], [pa, 'convencida', 0.3]), e: { alvo: parou ? p(pilha(0).x, pilha(0).y + 24) : p(mE.x, mE.y + bate(0)), mao: 'plana', giro: rad(-158), dobra: -1, plano: 'corpo' }, d: parou ? cintura(P.D, k).d : { alvo: p(mD.x, mD.y + bate(3)), mao: 'plana', giro: rad(-22), dobra: 1, plano: 'corpo' } });
    const coisa = (c: string, tipo: string, x: number, y: number, g: number) => comEstado(ctx, () => { ctx.translate(x, y); ctx.rotate(g); ctx.scale(k * 1.1, k * 1.1); const o = { corContorno: undefined, largura: tr.largura * 1.1 }; if (tipo === 'halter') { ctx.fillStyle = '#d9dbe6'; ctx.fillRect(-22, -6, 44, 12); for (const l of [-34, 16]) pintar(ctx, tr, () => retangulo(ctx, l, -20, 18, 40, 6), c, o); } else pintar(ctx, tr, () => (tipo === 'ovo' ? elipse(ctx, 0, 0, 18, 23) : tipo === 'bola' ? elipse(ctx, 0, 0, 24, 24) : retangulo(ctx, -22, -22, 44, 44, 8)), c, o); });
    encenar(P, cameras(t, [[0, cam(P, 560, 916, 1.1)], [qx - 0.15, cam(P, 420, 880, 1.28), 0.45], [pa - 0.35, cam(P, 560, 916, 1.12), 0.6]]), { atores: [dir, esq], frente: () => { objs.forEach(([c, tp], i) => { if (t < co) { const m = i ? mD : mE; coisa(c, tp, m.x + (i === 2 ? 22 : 0), m.y - 30, 0); } else if (parou) { const a = pos(i), z = pilha(i), u = faixa(t, pa, pa + 0.18); coisa(c, tp, mistura(a.x, z.x, u), mistura(a.y, z.y, u), (1 - u) * 2); } else { const z = pos(i); coisa(c, tp, z.x, z.y, (t - co) * 6 + i); } }); gotas(ctx, tr, esq.s.cabeca.x - 128, esq.s.cabeca.y - 60, 1, (t - qx) / 0.85, -1); if (parou) brilhos(q, dir.s.cabeca.x, dir.s.cabeca.y, 170, 160, pa); } });
  },
};

// ---------- pensamento ilustrado ----------
const pensa: AcaoDef = {
  id: 'pensa', nome: 'Pensamento ilustrado', minimo: 4.5,
  marcas: (l, d) => { const n = l.length; return n >= 3 ? { i1: l[n - 3][0], i2: l[n - 2][0], i3: l[n - 1][0] } : { i1: d * 0.2, i2: d * 0.45, i3: d * 0.68 }; }, sons: () => [{ som: 'pop', marca: 'i1', volume: 0.7 }, { som: 'pop', marca: 'i2', volume: 0.7 }, { som: 'pop', marca: 'i3', volume: 0.7 }],
  direcao: (f) => ({ plano: 'A câmera entra na tela de um celular ilustrado ou em um balão de pensamento que ocupa quase todo o quadro.', movimentos: [`${f.esq} coça o queixo e olha para cima.`, 'O primeiro ícone surge com um salto.', 'O segundo ícone surge ao lado.', 'O terceiro ícone fecha a sequência e os três balançam.'], olhar: `${f.esq} acompanha cada ícone.`, objetoNoInicio: 'Fora de quadro.', objetoNoFim: 'Fora de quadro.', posicaoFinal: 'Os três ícones visíveis; a pessoa continua sem resposta.', cenario: 'fundo gráfico em tons de lilás, sem ambiente' }),
  desenhar(q) {
    const P0 = abrir(q), P = { ...P0, grande: false, esc: 1 }, { ctx, tr, t } = q, prm = par<{ icones?: Icone[]; moldura?: string }>(q), ic = prm.icones ?? ['pergunta', 'relogio', 'livro'], cel = prm.moldura === 'celular', ms = [P.m('i1', 1), P.m('i2', 2.4), P.m('i3', 3.8)];
    const g = ctx.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#4a3f8f'); g.addColorStop(0.55, '#7b63bf'); g.addColorStop(1, '#c58bc4'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
    for (let i = 0; i < 26; i++) { const x = (i * 197) % 1080, y = ((i * 311) % 1500) + Math.sin(t + i) * 10; ctx.fillStyle = alfa('#ffffff', 0.14 + 0.12 * Math.sin(t * 2 + i)); elipse(ctx, x, y, 4 + (i % 4) * 2, 4 + (i % 4) * 2); ctx.fill(); }
    const abre = faixa(t, 0, 0.45, passa), z = 1 + 0.035 * Math.sin(t * 0.8), cx = 560, cy = 840;
    comEstado(ctx, () => {
      ctx.translate(0, cel ? 70 : 96); // a legenda fica livre no topo
      ctx.translate(cx, cy); ctx.scale((0.55 + 0.45 * abre) * z, (0.55 + 0.45 * abre) * z); ctx.translate(-cx, -cy);
      if (cel) { pintar(ctx, tr, () => retangulo(ctx, 210, 350, 700, 1010, 74), '#2c2a3c', { largura: 6 }); ctx.save(); retangulo(ctx, 236, 376, 648, 958, 52); ctx.clip(); ctx.fillStyle = '#fdf6ea'; ctx.fillRect(236, 376, 648, 958); ctx.fillStyle = '#8a64b8'; ctx.fillRect(236, 376, 648, 92); ctx.restore(); ctx.fillStyle = '#2c2a3c'; retangulo(ctx, 476, 392, 168, 28, 14); ctx.fill(); }
      else { const nuv = (e: number) => { for (const [x, y, r] of [[560, 800, 330], [300, 760, 190], [820, 760, 200], [380, 560, 180], [600, 500, 200], [790, 580, 170], [350, 960, 180], [580, 1040, 190], [800, 960, 175]]) { ctx.beginPath(); ctx.arc(x, y + Math.sin(t * 1.4 + x) * 5, r + e, 0, 7); ctx.fill(); } }; ctx.fillStyle = tr.contorno; nuv(5); ctx.fillStyle = '#fffaf2'; nuv(0); for (const [x, y, r] of [[440, 1196, 42], [396, 1270, 26]]) { ctx.fillStyle = tr.contorno; elipse(ctx, x, y, r + 5, r + 5); ctx.fill(); ctx.fillStyle = '#fffaf2'; elipse(ctx, x, y, r, r); ctx.fill(); } }
      const lug = cel ? [p(400, 640), p(720, 790), p(430, 1010)] : [p(390, 640), p(740, 700), p(560, 980)];
      ic.slice(0, 3).forEach((id, i) => { const k = faixa(t, ms[i] - 0.04, ms[i] + 0.24, passa); if (k <= 0) return; const at = t > ms[i] && (i === 2 || t < ms[i + 1]); if (cel) { ctx.save(); ctx.globalAlpha *= limitar(k); ctx.fillStyle = i % 2 ? '#dff1ea' : '#efe6fb'; retangulo(ctx, lug[i].x - 140, lug[i].y - 118, 280, 236, 44); ctx.fill(); ctx.restore(); } icone(ctx, tr, id, lug[i].x, lug[i].y + (at ? Math.abs(Math.sin((t - ms[i]) * 5)) * -14 : 0), k * (cel ? 0.92 : 1.25) * (at ? 1.06 : 0.94), t); });
    });
    const b = p(236, 2030), quem = pessoa(P, P.idE, { ...b, escala: 1.24, giro: 0.35, nuque: -0.32, tomba: Math.sin(t * 1.3) * 0.05, olharPara: t < ms[1] ? p(400, 640) : t < ms[2] ? p(740, 700) : p(560, 980), expr: rosto(t, [0, 'pensativa'], [ms[1], 'preocupada', 0.3], [ms[2], 'surpresa', 0.2]), d: { alvo: p(b.x + 74, b.y - 420), mao: 'toque', giro: rad(-108), dobra: 1, plano: 'corpo' }, e: { alvo: p(b.x + 46, b.y - 210), mao: 'relaxada', giro: rad(-8), dobra: 1, plano: 'corpo' } });
    desenharSo(q, quem);
  },
};
import type { Ator, Quadro } from '../desenho/palco.ts';
import { desenharBraco, desenharCorpo } from '../desenho/pessoa.ts';
function desenharSo(q: Quadro, a: Ator) { desenharCorpo(q.ctx, q.tr, a.s); desenharBraco(q.ctx, q.tr, a.s, 'e'); desenharBraco(q.ctx, q.tr, a.s, 'd'); }

// ---------- tentativa atrapalhada ----------
const falha: AcaoDef = {
  id: 'falha', nome: 'Tentativa atrapalhada', minimo: 4,
  marcas: (l, d) => { const cai = Math.min(d - 1.4, Math.max(1.7, (l[0]?.[1] ?? 1.5) + 0.15)); return { tenta: 0.3, cai, olha: cai + 0.75 }; }, sons: () => [{ som: 'pano', marca: 'tenta', volume: 0.4 }, { som: 'tensao', marca: 'tenta', em: 0.1, volume: 0.3 }, { som: 'cai', marca: 'cai', volume: 0.95 }, { som: 'trombone', marca: 'olha', em: 0.1, volume: 0.35 }],
  direcao: (f) => ({ plano: 'Plano médio; a câmera treme de leve na queda e aproxima do rosto de quem errou.', movimentos: [`${f.esq} equilibra uma pilha instável sobre ${f.improviso}.`, 'A pilha balança para um lado e para o outro.', 'Tudo desaba.', `${f.esq} fica imóvel, com poeira ao redor.`, `${f.dir} assiste sem mudar de expressão.`], olhar: `${f.esq} acompanha a pilha; ${f.dir} olha para ${f.esq}.`, maos: `As mãos de ${f.esq} tentam segurar os dois lados da pilha.`, objetoNoInicio: 'Fora de quadro.', objetoNoFim: 'Fora de quadro.', posicaoFinal: `${f.esq} paralisado diante da bagunça.` }),
  desenhar(q) {
    const P = abrir(q), { ctx, tr, t } = q, prm = par<{ improviso?: Improviso }>(q), te = P.m('tenta', 0.3), ca = P.m('cai', 2.2), ol = P.m('olha', 3), kk = P.grande ? 1.5 : 1.16, base = P.grande ? p(480, P.piso + 4) : p(486, 1206), osc = Math.sin((t - te) * 5.2) * chaves(t, [[te, 0.01], [ca - 0.1, 0.1, entra], [ca, 0.16]]), f = faixa(t, ca, ca + 0.5, entra);
    const giro = f > 0 ? mistura(osc, 1.35, f) : osc, alt = (P.grande ? 300 : 236), pega = (l: number) => p(base.x + l * 92 * kk + Math.sin(osc) * alt * 0.6, base.y - alt * 0.62);
    const caiu = t > ca + 0.12, dE = descanso(P, P.E);
    const esq = pessoa(P, P.idE, { ...P.E, giro: chaves(t, [[0, 0.4], [ol, 0.4], [ol + 0.3, 0.1]]), inclina: 0.08 + osc * 0.8 - 0.14 * faixa(t, ca, ca + 0.18), nuque: chaves(t, [[0, 0.3], [ca, 0.2], [ol + 0.3, 0.05]]), amassa: chaves(t, [[ca, 0], [ca + 0.14, -0.13, sai], [ca + 0.5, 0]]), olharPara: t < ol + 0.05 ? p(base.x, base.y - 160) : undefined, olhar: p(0, 0), expr: rosto(t, [0, 'concentrada'], [ca - 0.5, 'preocupada', 0.2], [ca, 'susto', 0.08], [ol, 'sem_graca', 0.35]), e: caiu ? { ...gesto(P.E, -140, -230, 'aberta', -128, P.esc, 1), alvo: levar(pega(-1), p(P.E.x - 128 * P.esc, P.E.y - 226 * P.esc), faixa(t, ca + 0.12, ca + 0.35)) } : { alvo: levar(dE.e.alvo, pega(-0.7), faixa(t, 0, te)), mao: 'aberta', giro: rad(6), plano: 'mesa', dobra: 1 }, d: caiu ? { ...gesto(P.E, 150, -230, 'aberta', -52, P.esc, 1), alvo: levar(pega(1), p(P.E.x + 146 * P.esc, P.E.y - 226 * P.esc), faixa(t, ca + 0.12, ca + 0.35)) } : { alvo: levar(dE.d.alvo, pega(0.95), faixa(t, 0, te)), mao: 'aberta', giro: rad(24), plano: 'mesa', dobra: 1 } });
    const dir = pessoa(P, P.idD, { ...P.D, giro: -0.5, nuque: 0.03, tomba: chaves(t, [[ca, 0], [ca + 0.6, 0.08]]), olharPara: t < ca - 0.6 ? p(base.x, base.y - 160) : esq.s.cabeca, expr: rosto(t, [0, 'neutra'], [ca - 0.4, 'desconfiada', 0.3], [ca + 0.05, 'surpresa', 0.1], [ca + 0.6, 'pensativa', 0.3]), ...cruzados(P.D, P.esc) });
    const imp = prm.improviso ?? 'fita';
    encenar(P, cameras(t, [[0, cam(P, 540, 934, 1.1)], [ca - 0.5, cam(P, 500, 950, 1.22), 0.5], [ol, cam(P, 430, 890, 1.36), 0.7]]), {
      atores: [dir, esq], mesa: () => sombraChao(ctx, base.x, base.y + 4, 110 * kk, 28 * kk, 0.32, '#4a1f2a'),
      objetos: () => {
        comEstado(ctx, () => { ctx.translate(base.x, base.y); ctx.rotate(f > 0 ? mistura(osc, 0.5, f) : osc * 0.4); improviso(ctx, tr, imp, 0, 0, kk, 0, t); });
        const topo = (imp === 'almofadas' ? 178 : imp === 'lanterna' ? 70 : imp === 'livros' ? 128 : 150) * kk;
        [['#5ec2b7', 64, 46, 0], ['#f2b134', 78, 40, 1], ['#e7604d', 56, 44, 2]].forEach(([c, w, h, i]) => { const n = i as number, y0 = topo + n * 44 + 22, x = Math.sin(giro) * (y0 + 40) * (f > 0 ? 1 : 1 + n * 0.3), gy = f > 0 ? mistura(-y0, -20, quica(limitar(f * 1.15 - n * 0.05))) : -Math.cos(giro) * y0, gx = f > 0 ? x * 0.35 + f * (90 + n * 74) : x; comEstado(ctx, () => { ctx.translate(base.x + gx, base.y + gy); ctx.rotate(giro * (1 + n * 0.25) + f * n); pintar(ctx, tr, () => retangulo(ctx, -(w as number) / 2, -(h as number) / 2, w as number, h as number, 9), c as string, {}); }); });
      },
      frente: () => { impacto(ctx, base.x + 120, base.y - 30, 1.4, (t - ca - 0.34) / 0.4, '#fff3c4', '#2a1a2e', 9, -Math.PI, 0); const po = (t - ca - 0.3) / 1.4; if (po > 0 && po < 1) for (const [dx, dy, r] of [[-150, 0, 50], [-60, -26, 64], [50, -10, 70], [160, -20, 58], [250, 4, 44]]) { ctx.fillStyle = alfa('#fff6e4', 0.72 * (1 - po)); elipse(ctx, base.x + dx * (1 + po * 0.5), base.y + dy - po * 70, r * (0.7 + po), r * (0.6 + po * 0.7)); ctx.fill(); } gotas(ctx, tr, esq.s.cabeca.x - 126, esq.s.cabeca.y - 60, 1, (t - ca) / 0.85, -1); },
      tremor: 8 * janela(t, ca + 0.3, ca + 0.33, ca + 0.4, ca + 0.65),
    });
  },
};

// ---------- a gaveta revela ----------
const gaveta: AcaoDef = {
  id: 'gaveta', nome: 'O objeto aparece ao abrir a gaveta', minimo: 4.5,
  marcas: (l, d) => { const a = Math.max(0.5, L(l, 0)[0] + 0.15); return { abre: a, sai: a + 0.85, entrega: Math.min(d - 1.2, l[1] ? l[1][0] : a + 1.7) }; }, sons: () => [{ som: 'gaveta-abre', marca: 'abre', volume: 0.8 }, { som: 'brilho', marca: 'sai', volume: 0.5 }, { som: 'pousa-suave', marca: 'entrega', em: 0.3, volume: 0.55 }],
  direcao: (f) => f.grande ? ({ plano: 'Plano aberto da sala com o objeto coberto por um pano.', movimentos: [`${f.dir} segura a ponta do pano.`, `${f.dir} puxa o pano de uma vez.`, `${f.o} aparece no centro.`, `${f.esq} se inclina para ver.`], olhar: 'Os dois olham para o centro.', maos: `${f.dir} mantém o pano na mão.`, objetoNoInicio: 'Coberto por um pano.', objetoNoFim: `${f.o} descoberto no centro.`, posicaoFinal: `${f.dir} com o pano no braço.` }) : ({ plano: 'Plano fechado na gaveta; a câmera sobe junto com o objeto até mostrar os dois.', movimentos: [`${f.dir} puxa a gaveta pelo puxador.`, `${f.o} sai de dentro da gaveta na mão de ${f.dir}.`, `${f.dir} coloca ${f.o} na frente de ${f.esq}.`], olhar: `${f.esq} olha para a gaveta e depois para o objeto.`, maos: `${f.dir} segura ${f.o} pela lateral até encostar na mesa.`, objetoNoInicio: 'Dentro da gaveta.', objetoNoFim: `${f.o} sobre a mesa, no centro.`, posicaoFinal: `${f.dir} com a mão ainda ${f.no}.` }),
  desenhar(q) {
    const P = abrir(q), { ctx, tr, t } = q, ab = P.m('abre', 0.7), sa = P.m('sai', 1.5), en = P.m('entrega', 2.5), k = faixa(t, ab, ab + 0.6, sai), dD = descanso(P, P.D), m = P.mec;
    if (P.grande) {
      const pux = faixa(t, sa - 0.25, sa + 0.25, sai), c = colocar(P), ps = pontos(P, c), mao = levar(p(ps.topo.x + 90, ps.topo.y + 60), p(P.D.x - 40, P.D.y - 260), pux, 60);
      const dir = pessoa(P, P.idD, { ...P.D, giro: -0.5, inclina: chaves(t, [[0, 0], [ab, -0.12], [sa + 0.2, 0.08, sai], [sa + 0.7, 0]]), olharPara: ps.centro, expr: rosto(t, [0, 'convencida'], [sa, 'feliz', 0.2]), e: { alvo: t < ab ? levar(dD.e.alvo, p(ps.topo.x + 90, ps.topo.y + 60), faixa(t, 0.1, ab)) : mao, mao: 'punho', dobra: -1 }, d: dD.d }), esq = pessoa(P, P.idE, { ...P.E, giro: 0.5, inclina: chaves(t, [[sa, 0], [sa + 0.2, -0.06, sai], [en, 0.1]]), olharPara: ps.centro, expr: rosto(t, [0, 'sem_graca'], [ab, 'pensativa'], [sa + 0.05, 'surpresa', 0.12]), ...descanso(P, P.E) });
      encenar(P, cameras(t, [[0, cam(P, 540, 936, 1.08)], [sa, cam(P, 540, 960, 1.16), 0.8]]), { atores: [dir, esq], objetos: () => { produto(P, c); if (pux < 1) { const w = ps.larg * 0.62, h = ps.alto; comEstado(ctx, () => { ctx.globalAlpha *= 1 - faixa(pux, 0.75, 1); pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(c.x - w * (1 - pux), c.y); ctx.quadraticCurveTo(c.x - w * 0.8 * (1 - pux), c.y - h * 0.8, mistura(c.x - 60, mao.x - 40, pux), mistura(c.y - h - 20, mao.y, pux)); ctx.quadraticCurveTo(mistura(c.x + 40, mao.x, pux), mistura(c.y - h - 40, mao.y - 30, pux), mistura(c.x + 100, mao.x + 20, pux), mistura(c.y - h + 30, mao.y + 20, pux)); ctx.quadraticCurveTo(c.x + w * 1.05, c.y - h * 0.4, c.x + w * 1.1, c.y); for (let i = 1; i <= 5; i++) ctx.quadraticCurveTo(c.x + w * 1.1 - (i - 0.5) * (w * 2.1 / 5), c.y + 26, mistura(c.x + w * 1.1 - i * (w * 2.1 / 5), mao.x, pux), c.y - pux * 200); ctx.closePath(); }, '#f3e4c6', {}); }); } }, frente: () => brilhos(q, ps.centro.x, ps.centro.y, ps.larg * 0.6, ps.alto * 0.5, sa + 0.1) });
      return;
    }
    // gaveta grande em primeiro plano, abaixo do tampo
    const gy = 1408, aberta = 150 * k, sobe = faixa(t, sa, en, suave), pousa = faixa(t, en, en + 0.32, sai), dentroG = p(520, gy + 120), noAr = p(560, 1130), pos = sobe < 1 ? levar(dentroG, noAr, sobe) : levar(noAr, P.lugar, pousa), c = colocar(P, PRONTO, pos, (1 - pousa) * rad(-6) * sobe, P.escProduto * mistura(0.62, 1, sobe)), ps = pontos(P, c), px = p(540, gy + 84 + aberta * 0.62);
    const agacha = chaves(t, [[0, 0], [ab - 0.1, 96], [sa + 0.1, 96], [en - 0.15, 0]]);
    const dir = pessoa(P, P.idD, { x: P.D.x - agacha * 0.34, y: P.D.y + agacha, giro: -0.5, inclina: chaves(t, [[0, -0.1], [sa, -0.14], [en, -0.06]]), nuque: chaves(t, [[0, 0.5], [en, 0.15]]), olharPara: t < en + 0.3 ? p(pos.x, pos.y - 80) : p(P.E.x, P.E.y - 380), expr: rosto(t, [0, 'neutra'], [sa, 'convencida', 0.3], [en, 'feliz', 0.3]), e: { alvo: t < sa ? levar(dD.e.alvo, px, faixa(t, 0, ab - 0.05)) : t < en + 0.7 ? levar(px, ps.dir, faixa(t, sa, sa + 0.25)) : levar(ps.dir, dD.e.alvo, faixa(t, en + 0.7, en + 1)), mao: t < sa ? 'punho' : t < en + 0.7 ? 'borda' : 'relaxada', giro: t < sa ? rad(150) : t < en + 0.7 ? rad(178) : undefined, dobra: -1, plano: 'mesa' }, d: dD.d });
    const esq = pessoa(P, P.idE, { ...P.E, giro: 0.5, inclina: chaves(t, [[0, 0.02], [ab + 0.2, 0.1], [en, 0], [en + 0.4, 0.1]]), nuque: chaves(t, [[0, 0.1], [ab, 0.5], [en, 0.25]]), olharPara: p(pos.x, pos.y - 80), expr: rosto(t, [0, 'sem_graca'], [ab + 0.2, 'pensativa', 0.2], [sa + 0.25, 'surpresa', 0.15]), ...descanso(P, P.E) });
    encenar(P, cameras(t, [[0, { x: 540, y: 1330, z: 1.62 }], [sa + 0.1, { x: 540, y: 1010, z: 1.12 }, Math.max(0.6, en - sa - 0.1)], [en + 0.3, cam(P, 540, 936, 1.12), 0.6]]), {
      atores: [dir, esq], segura: t >= sa && t < en + 0.7 ? [[dir, 'e']] : [],
      mesa: () => {
        if (k > 0.01) { ctx.fillStyle = '#2a1622'; retangulo(ctx, 250, gy - 4, 580, 60 + aberta, 6); ctx.fill(); const lz = ctx.createRadialGradient(540, gy + 60, 10, 540, gy + 60, 330); lz.addColorStop(0, alfa('#ffe9a8', 0.85 * k)); lz.addColorStop(1, alfa('#ffe9a8', 0)); ctx.save(); retangulo(ctx, 250, gy - 4, 580, 60 + aberta, 6); ctx.clip(); ctx.fillStyle = lz; ctx.fillRect(100, gy - 200, 900, 700); if (t < sa) { produto(P, { ...c, y: gy + 210 }, 0); } ctx.restore(); for (const l of [0, 1]) pintar(ctx, tr, () => poligono(ctx, [p(l ? 830 : 250, gy), p(l ? 806 : 274, gy), p(l ? 846 : 234, gy + 56 + aberta), p(l ? 870 : 210, gy + 56 + aberta)]), '#a5613f', {}); }
        const fy = gy + aberta * 0.62; pintar(ctx, tr, () => retangulo(ctx, 226 - aberta * 0.12, fy, 628 + aberta * 0.24, 176 + aberta * 0.1, 14), '#c57a4e', { dentro: () => { ctx.fillStyle = clarear('#c57a4e', 0.12); retangulo(ctx, 256, fy + 26, 568, 118, 10); ctx.fill(); } }); pintar(ctx, tr, () => retangulo(ctx, 470, fy + 72, 140, 30, 15), '#f4d58a', {});
      },
      objetos: () => { if (t >= sa) produto(P, c, pousa); }, frente: () => { if (t > en + 0.25) brilhos(q, ps.centro.x, ps.centro.y, 150, 170, en + 0.3); },
    });
    void m; void SOM_DO;
  },
};

// ---------- detalhe em fundo claro ----------
const claro: AcaoDef = {
  id: 'claro', nome: 'Detalhe em fundo claro', minimo: 3,
  marcas: (l, d) => ({ mostra: L(l, 0)[0], marca: Math.min(d - 0.8, L(l, 0)[0] + 0.55), fim: d }), sons: (_p, m) => [{ som: SOM_DO[m][0], marca: 'mostra', em: 0.1, volume: 0.6 }, { som: 'pop', marca: 'marca', volume: 0.55 }],
  direcao: (f) => ({ plano: 'Objeto sozinho e centralizado em fundo claro, com sombra suave.', movimentos: [`${f.o}: ${f.funcao}.`, 'Um único elemento gráfico destaca essa parte.'], objetoNoInicio: `${f.o} parado, antes do movimento.`, objetoNoFim: `${f.o} depois do movimento.`, posicaoFinal: 'Objeto parado, com o destaque visível.', luz: 'luz difusa de estúdio vinda do alto', cenario: 'fundo liso creme' }),
  desenhar(q) {
    const P = abrir(q), { ctx, tr, t } = q, mo = P.m('mostra', 0.3), mc = P.m('marca', 1), prm = par<{ medida?: string }>(q), m = P.mec;
    const g = ctx.createRadialGradient(540, 860, 100, 540, 960, 1150); g.addColorStop(0, '#fffdf8'); g.addColorStop(0.6, '#f7efe1'); g.addColorStop(1, '#e6d7c0'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920); ctx.fillStyle = alfa('#ffffff', 0.8); elipse(ctx, 540, 1000, 420, 420); ctx.fill();
    const z = (P.grande ? 1.24 : P.ap.peca === 'suporte-celular' ? 1.5 : 1.7) * chaves(t, [[0, 0.9], [0.45, 1, passa], [q.dur, 1.05]]), k = faixa(t, mo + 0.12, Math.min(mo + 1.35, q.dur - 0.3), suave), e = P.ap.tipo === 'peca' ? demonstrar(m, k, m === 'abrir' ? PRONTO : { ...PRONTO, ...(P.ap.peca === 'garrafa' ? ANTES.abrir : {}), encaixa: 1 }) : PRONTO, c = colocar(P, m === 'abrir' && P.ap.peca === 'suporte-celular' ? { ...e, encaixa: 0 } : e, p(540, P.grande ? 1390 : 1240), P.ap.tipo === 'foto' ? Math.sin(t * 1.3) * 0.02 : 0, P.escProduto * z), ps = pontos(P, c), al = ps.acao[m] ?? ps.centro;
    sombraChao(ctx, 556, c.y + 10, ps.larg * 0.8, ps.larg * 0.17, 0.26, '#6b4a3a'); produto(P, c, 0.6);
    const v = q.cena.semente % 3, kk = faixa(t, mc, mc + 0.3, passa); if (kk > 0.02) {
      if (prm.medida) { const x = Math.min(990, 540 + ps.larg / 2 + 70), y0 = ps.topo.y, y1 = c.y; ctx.strokeStyle = '#e7604d'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, mistura((y0 + y1) / 2, y0, kk)); ctx.lineTo(x, mistura((y0 + y1) / 2, y1, kk)); ctx.moveTo(x - 24, mistura((y0 + y1) / 2, y0, kk)); ctx.lineTo(x + 24, mistura((y0 + y1) / 2, y0, kk)); ctx.moveTo(x - 24, mistura((y0 + y1) / 2, y1, kk)); ctx.lineTo(x + 24, mistura((y0 + y1) / 2, y1, kk)); ctx.stroke(); ctx.font = '800 58px Rubik'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.lineWidth = 14; ctx.strokeStyle = '#fffdf8'; ctx.strokeText(prm.medida, x - 34, (y0 + y1) / 2); ctx.fillStyle = '#c23a4a'; ctx.fillText(prm.medida, x - 34, (y0 + y1) / 2); }
      else if (v === 0) { ctx.save(); ctx.translate(al.x, al.y); ctx.scale(kk, kk); ctx.setLineDash([26, 18]); ctx.lineDashOffset = -t * 40; ctx.lineWidth = 9; ctx.strokeStyle = '#e7604d'; elipse(ctx, 0, 0, 96, 96); ctx.stroke(); ctx.restore(); }
      else if (v === 1) { const dx = al.x < 540 ? -1 : 1; seta(ctx, tr, p(limitar(al.x + dx * 340, 100, 980), al.y - 180), p(al.x + dx * 34, al.y - 18), kk, '#ffcf3f'); }
      else { ctx.save(); ctx.translate(al.x, al.y); ctx.strokeStyle = '#e7604d'; ctx.lineWidth = 11; ctx.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + t * 0.4, r = 66 + 10 * Math.sin(t * 5); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * (r + 40 * kk), Math.sin(a) * (r + 40 * kk)); ctx.stroke(); } ctx.restore(); }
    }
  },
};

// ---------- papéis trocados ----------
const troca: AcaoDef = {
  id: 'troca', nome: 'Papéis trocados', minimo: 4.5,
  marcas: (l, d) => { const u = l[l.length - 1]; return { frase: u ? u[0] : d * 0.4, segura: u ? Math.min(d - 0.6, u[1] + 0.08) : d * 0.7 }; }, sons: () => [{ som: 'acerto', marca: 'frase', em: -0.15, volume: 0.35 }, { som: 'ba-dum-tss', marca: 'segura', em: 0.12, volume: 0.45 }],
  direcao: (f) => ({ plano: 'Mesmo enquadramento da apresentação, com os papéis invertidos; a câmera segura a última expressão.', movimentos: [`${f.esq} anota tudo em um caderno, inclinado para a frente.`, `${f.dir} coloca as mãos na cintura, como ${f.esq} fez no começo.`, `${f.dir} repete a frase do começo.`, 'Silêncio. Ninguém se mexe por um segundo.'], olhar: `${f.dir} olha para o alto, orgulhoso; ${f.esq} olha para ${f.dir}.`, maos: `${f.esq} segura o caderno e o lápis.`, objetoNoInicio: `${f.o} entre os dois.`, objetoNoFim: `${f.o} entre os dois.`, posicaoFinal: `${f.dir} de peito estufado e ${f.esq} de boca fechada.` }),
  desenhar(q) {
    const P = abrir(q), { ctx, tr, t } = q, fr = P.m('frase', 2), se = P.m('segura', 3.6), c = colocar(P, PRONTO, P.grande ? P.lugar : p(P.lugar.x + 20, P.lugar.y)), ps = pontos(P, c), k = faixa(t, fr - 0.5, fr - 0.15, passa), ci = cintura(P.D, P.esc), dD = descanso(P, P.D), escr = (1 - faixa(t, fr - 0.1, fr + 0.1)) * Math.sin(t * 17) * 7, cad = p(P.E.x + 64 * P.esc, P.E.y - 150 * P.esc);
    const dir = pessoa(P, P.idD, { ...P.D, giro: chaves(t, [[0, -0.45], [fr - 0.3, -0.25]]), inclina: chaves(t, [[0, -0.04], [fr - 0.15, 0.1, passa], [se, 0.07]]), nuque: chaves(t, [[0, 0.1], [fr - 0.15, -0.36], [se, -0.28]]), amassa: chaves(t, [[fr - 0.4, 0], [fr - 0.18, -0.08, sai], [fr + 0.2, -0.03]]), olharPara: t < fr - 0.3 ? p(P.E.x, P.E.y - 380) : undefined, olhar: p(-0.3, -0.45), expr: rosto(t, [0, 'neutra'], [fr - 0.3, 'convencida', 0.25], [se, 'satisfeita', 0.25]), e: k > 0 ? { ...ci.e, alvo: levar(dD.e.alvo, ci.e.alvo, k) } : dD.e, d: k > 0 ? { ...ci.d, alvo: levar(dD.d.alvo, ci.d.alvo, k) } : dD.d });
    const esq = pessoa(P, P.idE, { ...P.E, giro: 0.48, inclina: chaves(t, [[0, 0.12], [fr, 0.06], [se, 0.02]]), nuque: chaves(t, [[0, 0.45], [fr - 0.1, 0.45], [fr + 0.15, -0.02]]), amassa: chaves(t, [[se, 0], [se + 0.4, 0.06]]), olharPara: t < fr - 0.1 ? cad : dir.s.cabeca, expr: rosto(t, [0, 'concentrada'], [fr, 'surpresa', 0.15], [se - 0.1, 'sem_graca', 0.35]), e: { alvo: p(cad.x - 58, cad.y + 26), mao: 'borda', giro: rad(-6), dobra: 1, plano: 'corpo' }, d: { alvo: p(cad.x + 26 + escr, cad.y - 6 + escr * 0.4), mao: 'pinca', giro: rad(196), dobra: -1, plano: 'corpo' } });
    encenar(P, cameras(t, [[0, cam(P, 540, 936, 1.1)], [fr - 0.4, cam(P, 580, 926, 1.17), 0.8], [se, cam(P, 560, 910, 1.32), Math.max(1, q.dur - se)]]), { atores: [dir, esq], atras: undefined, objetos: () => { produto(P, c); }, frente: () => { comEstado(ctx, () => { ctx.translate(cad.x, cad.y); ctx.rotate(-0.08); ctx.scale(P.esc, P.esc); pintar(ctx, tr, () => retangulo(ctx, -66, -44, 128, 92, 8), '#fffaf0', { dentro: () => { ctx.strokeStyle = alfa('#7fb4d6', 0.8); ctx.lineWidth = 4; for (let y = -24; y < 44; y += 18) { ctx.beginPath(); ctx.moveTo(-54, y); ctx.lineTo(Math.min(50, -54 + ((t * 60 + y * 3) % 110)), y); ctx.stroke(); } } }); }); desenharBraco(ctx, tr, esq.s, 'e'); desenharBraco(ctx, tr, esq.s, 'd'); if (t > fr - 0.15) brilhos(q, dir.s.cabeca.x, dir.s.cabeca.y, 170, 170, fr - 0.1); } });
    void ps;
  },
};

export const ACOES_B: AcaoDef[] = [apresenta, supera, pensa, falha, gaveta, claro, troca];
void quebrar; void apontar;
