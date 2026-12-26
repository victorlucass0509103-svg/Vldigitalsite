// Formato A: quem duvidava do objeto agora não quer largar.
import { minuscula } from '../portugues.ts';
import { type P, alfa, chaves, clarear, comEstado, elipse, entra, escurecer, faixa, janela, limitar, mistura, p, passa, pintar, quica, rad, retangulo, sai, sombraChao, suave } from '../desenho/base.ts';
import { NOME_IMPROVISO, PEGA_IMPROVISO, estrela, improviso, seta } from '../desenho/aderecos.ts';
import type { Improviso } from '../roteiro/categorias.ts';
import { desenharCelular, gotas, impacto, pontoCelular, telaDo } from '../desenho/objetos.ts';
import { cameras, rosto } from '../desenho/palco.ts';
import { ANTES, PRONTO, aura, demonstrar } from '../desenho/pecas.ts';
import { v3 } from '../desenho/volume.ts';
import {
  type AcaoDef, L, MAO_DO, ONOMATOPEIA, type Palco, SENTADO, SOM_DO, abrir, apontar, brilhos, cam, cintura, colocar, coracoes, cruzados, descanso, encenar, gesto, levar, pessoa, pontos, produto, quadrilSentado, respira, sinal,
} from './comum.ts';

const centro = (P: Palco) => (P.grande ? p(540, P.piso - 300) : p(540, 1010));

// ---------- entra e interrompe ----------
const entraInterrompe: AcaoDef = {
  id: 'entra', nome: 'Alguém entra e interrompe', minimo: 3,
  marcas: (l, d) => ({ chega: Math.max(0.55, L(l, 0)[0] + 0.1), aponta: L(l, 0)[0] + (L(l, 0)[1] - L(l, 0)[0]) * 0.45, responde: l[1] ? l[1][0] - 0.08 : d * 0.45, reage: l[2] ? l[2][0] - 0.12 : d * 0.75 }),
  sons: (pr) => [pr.variante === 1 ? { som: 'mola', em: 0.05, volume: 0.5 } : { som: 'passos', em: 0, volume: 0.6 }, { som: 'vupt-curto', marca: 'chega', em: -0.2, volume: 0.5 }],
  direcao: (f) => ({
    plano: 'Começa em plano médio de quem usa o objeto e abre para os dois quando a outra pessoa entra.', movimentos: [`${f.dir} mexe ${f.no}, sorrindo.`, `${f.esq} entra pela esquerda e para de repente, com a mão aberta.`, `${f.esq} aponta para ${f.o}.`, `${f.dir} mostra ${f.o} com a palma da mão.`, `${f.esq} cruza os braços.`],
    olhar: `${f.esq} olha para ${f.o}; ${f.dir} olha para ${f.esq}.`, maos: `${f.dir} mantém uma das mãos ${f.no}.`, objetoNoInicio: `${f.o} no centro, em uso.`, objetoNoFim: `${f.o} no mesmo lugar.`, posicaoFinal: `${f.esq} de braços cruzados, com uma sobrancelha erguida.`,
  }),
  desenhar(q) {
    const P = abrir(q), { t } = q, chega = P.m('chega', 0.7), aponta = P.m('aponta', 1.4), resp = P.m('responde', 2.6), reage = P.m('reage', 4), pula = P.n('variante', 0) === 1 && !P.grande;
    const bx = pula ? P.E.x : chaves(t, [[0, -40], [chega, P.E.x + 18, sai], [chega + 0.25, P.E.x]]), by = pula ? chaves(t, [[0, P.E.y + 330], [chega, P.E.y, passa]]) : P.E.y - Math.abs(Math.sin(t * 10)) * 15 * (1 - faixa(t, chega - 0.18, chega));
    const c = colocar(P), ps = pontos(P, c), b = p(bx, by), cz = faixa(t, reage, reage + 0.32), ap = faixa(t, aponta, aponta + 0.22);
    const cr = cruzados(b, P.esc), alto = p(bx + 176 * P.esc, by - 330 * P.esc), mira = apontar(b, 'd', p(ps.esq.x, ps.centro.y + 20), P.esc);
    const esq = pessoa(P, P.idE, {
      x: bx, y: by, giro: 0.5, inclina: chaves(t, [[0, 0.16], [chega, -0.1, sai], [chega + 0.3, 0], [reage, 0.05], [reage + 0.3, -0.05]]), nuque: chaves(t, [[0, 0.1], [aponta, 0.25], [reage, 0.12]]), amassa: chaves(t, [[chega - 0.05, -0.04], [chega + 0.1, 0.09], [chega + 0.34, 0]]),
      olharPara: t < aponta + 0.6 || t > reage + 0.4 ? ps.centro : p(P.D.x, P.D.y - 400), expr: rosto(t, [0, 'neutra'], [chega - 0.1, 'surpresa', 0.15], [aponta, 'desconfiada', 0.25]),
      e: cz > 0 ? { ...cr.e, alvo: levar(descanso(P, b).e.alvo, cr.e.alvo, cz) } : descanso(P, b).e,
      d: cz > 0 ? { ...cr.d, alvo: levar(mira.alvo, cr.d.alvo, cz) } : ap > 0 ? { ...mira, alvo: levar(alto, mira.alvo, ap), giro: mistura(rad(-66), mira.giro!, ap) } : { alvo: t < chega - 0.25 ? levar(p(bx + 90, by - 60), alto, faixa(t, chega - 0.45, chega - 0.05, passa)) : alto, mao: 'aberta', giro: rad(-66), plano: 'corpo', dobra: 1 },
      ...(P.grande ? { pernas: { modo: t < chega ? 'anda' as const : 'pe' as const, fase: t * 1.5, base: P.piso } } : {}),
    });
    const mostra = faixa(t, resp, resp + 0.3) * (1 - faixa(t, reage + 0.2, reage + 0.5));
    const dir = pessoa(P, P.idD, {
      ...P.D, giro: chaves(t, [[0, -0.35], [chega + 0.12, -0.55]]), inclina: chaves(t, [[0, -0.07], [chega + 0.15, 0.05, sai], [resp, -0.03]]), nuque: chaves(t, [[0, 0.4], [chega + 0.15, 0], [resp + 0.4, 0.05]]),
      olharPara: t < chega + 0.05 ? ps.centro : esq.s.cabeca, expr: rosto(t, [0, 'feliz'], [chega + 0.02, 'surpresa', 0.14], [resp - 0.1, 'feliz', 0.2], [reage + 0.3, 'convencida', 0.3]),
      e: { alvo: levar(levar(ps.dir, p(ps.dir.x + 4, ps.dir.y + Math.sin(t * 5) * 14), 1), p(P.D.x - 158 * P.esc, P.D.y - 196 * P.esc), mostra), mao: mostra > 0.4 ? 'plana' : 'relaxada', giro: mostra > 0.4 ? rad(200) : undefined, dobra: -1, plano: mostra > 0.4 ? 'corpo' : 'mesa' },
      d: descanso(P, P.D).d,
    });
    encenar(P, cameras(t, [[0, cam(P, 640, 950, 1.22)], [Math.max(0.05, chega - 0.5), cam(P, 540, 936, 1.06), 0.55], [reage, cam(P, 520, 944, 1.14), 1]]), {
      atores: [dir, esq], objetos: () => { produto(P, c); if (t < chega) brilhos(q, ps.centro.x, ps.centro.y, 130, 150, 0.05); impacto(q.ctx, esq.s.cabeca.x + 120, esq.s.cabeca.y - 120, 1, (t - chega) / 0.4, '#fff3c4', '#2a1a2e', 5, -1.4, 0.2); }, tremor: 3 * janela(t, chega, chega + 0.02, chega + 0.05, chega + 0.18),
    });
  },
};

// ---------- a gambiarra cai ----------
const improvisoCai: AcaoDef = {
  id: 'improviso', nome: 'A gambiarra desaba', minimo: 3.4,
  marcas: (l) => { const tira = Math.max(0.7, L(l, 0)[0] + (L(l, 0)[1] - L(l, 0)[0]) * 0.7); return { pega: tira - 0.32, tira, cai: tira + 0.5, briga: l[1] ? Math.max(l[1][0] - 0.1, tira + 0.6) : tira + 1.1 }; },
  sons: () => [{ som: 'louca-toque', marca: 'pega', volume: 0.35 }, { som: 'escorrega', marca: 'tira', em: 0.05, volume: 0.7 }, { som: 'susto', marca: 'tira', em: 0.14, volume: 0.4 }, { som: 'cai', marca: 'cai', em: -0.04, volume: 0.85 }],
  direcao: (f) => ({
    plano: 'Começa fechado no improviso e abre para mostrar as duas pessoas quando tudo cai.', movimentos: [`${f.esq} estende a mão até ${f.improviso}.`, `${f.esq} puxa ${f.improviso}.`, 'O que estava apoiado perde o equilíbrio e cai.', 'Os dois congelam de susto.', `${f.dir} encara ${f.esq}.`],
    olhar: 'O olhar chega ao improviso antes da mão; depois os dois acompanham a queda.', maos: `Os dedos de ${f.esq} fecham no improviso antes de puxar.`, objetoNoInicio: `${f.improviso} sustentando tudo no centro.`, objetoNoFim: `${f.improviso} na mão de ${f.esq}; o resto caído.`, posicaoFinal: 'Os dois parados olhando para o estrago.',
  }),
  desenhar(q) {
    const P = abrir(q), { ctx, tr, t } = q, pr = (q.cena.visual as { params: { improviso?: Improviso } }).params, id = pr.improviso ?? 'livros', cel = q.produto?.categoria === 'suporte-celular';
    const pega = P.m('pega', 0.9), tira = P.m('tira', 1.2), cai = P.m('cai', 1.7), briga = P.m('briga', 2.3), kk = P.grande ? 1.55 : 1.12;
    const rep = P.grande ? p(500, P.piso + 4) : cel ? p(452, 1140) : p(516, 1204), px = levar(rep, P.grande ? p(P.E.x + 200, P.piso - 210) : p(342, 1056), faixa(t, tira, tira + 0.45, sai), 14), giroP = chaves(t, [[tira, 0], [tira + 0.25, rad(-12)], [cai + 0.3, rad(4)], [cai + 0.6, 0]]);
    const [gx, gy] = PEGA_IMPROVISO[id], alvoP = p(px.x + (gx * Math.cos(giroP) - gy * Math.sin(giroP)) * kk, px.y + (gx * Math.sin(giroP) + gy * Math.cos(giroP)) * kk), solto = t > pega;
    const cp = { base: v3(chaves(t, [[tira, 0], [cai, -18, entra]]), 0, chaves(t, [[tira, 0], [cai, 74, entra]])), recuo: chaves(t, [[tira, rad(17)], [cai, rad(84), entra], [cai + 0.12, rad(76), sai], [cai + 0.24, rad(84)]]), tomba: chaves(t, [[tira, 0], [cai, rad(-16), entra]]), t: 6 };
    const vCel = { origem: P.grande ? p(640, P.piso) : p(610, 1212), giro: rad(26), altura: rad(20), escala: P.grande ? 1.2 : 1 };
    const olho = cel ? pontoCelular(vCel, cp, 0.5, 0.4) : p(540, P.grande ? P.piso - 90 : 1120), d0 = descanso(P, P.E), susto = tira + 0.14;
    const esq = pessoa(P, P.idE, {
      ...P.E, giro: 0.55, inclina: chaves(t, [[0, 0.04], [pega, 0.12], [tira + 0.2, 0], [cai, -0.09, sai], [cai + 0.8, -0.03]]), nuque: chaves(t, [[0, 0.35], [tira + 0.1, 0.1], [cai, 0.35]]), amassa: chaves(t, [[susto, 0], [cai, -0.1, sai], [cai + 0.35, 0]]),
      olharPara: t < tira + 0.08 ? rep : t < briga + 0.5 ? olho : p(P.D.x, P.D.y - 400), expr: rosto(t, [0, 'neutra'], [susto, 'susto', 0.12], [briga + 0.1, 'sem_graca', 0.3]),
      e: d0.e, d: { alvo: solto ? alvoP : levar(p(P.E.x + 96, P.E.y - 130), alvoP, faixa(t, 0, pega, sai), 36), mao: solto ? (id === 'caneca' ? 'segura' : 'borda') : 'aberta', giro: rad(solto ? 8 : 40), dobra: 1 },
    });
    const dir = pessoa(P, P.idD, {
      ...P.D, giro: -0.5, inclina: chaves(t, [[0, -0.02], [susto, -0.02], [cai, 0.08, sai], [briga, -0.07]]), nuque: chaves(t, [[0, 0.3], [cai, 0.3], [briga, 0.02]]), amassa: chaves(t, [[susto - 0.04, 0], [susto + 0.18, -0.12, sai], [cai + 0.3, 0]]),
      olharPara: t < briga ? olho : esq.s.cabeca, expr: rosto(t, [0, 'feliz'], [pega - 0.1, 'preocupada', 0.2], [susto - 0.06, 'susto', 0.1], [briga, 'brava', 0.2]),
      e: { alvo: chaves(t, [[susto, 0], [cai, 1, sai], [briga + 0.2, 1], [briga + 0.5, 0]]) > 0.3 ? p(P.D.x - 150 * P.esc, P.D.y - 250 * P.esc) : descanso(P, P.D).e.alvo, mao: 'aberta', giro: rad(t > susto && t < briga + 0.35 ? 214 : 130) }, d: descanso(P, P.D).d,
    });
    encenar(P, cameras(t, [[0, cam(P, 480, 1040, 1.5)], [Math.max(0.2, pega - 0.45), cam(P, 540, 930, 1.06), 0.75], [cai - 0.1, cam(P, 552, 950, 1.14), 0.4]]), {
      atores: [dir, esq], segura: solto ? [[esq, 'd']] : [], mesa: () => sombraChao(ctx, rep.x, rep.y + 4, 92 * kk, 24 * kk, 0.32 * (1 - faixa(t, tira, tira + 0.3)), '#4a1f2a'),
      objetos: () => {
        if (cel && !solto) { improviso(ctx, tr, id, px.x, px.y, kk, giroP, t); }
        if (cel) { if (solto) improviso(ctx, tr, id, px.x, px.y, kk, giroP, t); sombraChao(ctx, vCel.origem.x - 14, vCel.origem.y + 2, 110, 28, 0.3, '#4a1f2a'); desenharCelular(ctx, tr, vCel, { ...cp, tela: telaDo((q.cena.visual as { cenario: string }).cenario) }); }
        else {
          // coisas empilhadas em cima do improviso
          const f = faixa(t, tira, cai, entra), topo = rep.y - (id === 'almofadas' ? 178 : id === 'lanterna' ? 70 : 150) * kk;
          improviso(ctx, tr, id, px.x, px.y, kk, giroP, t);
          [['#5ec2b7', -46, 0, -1.6], ['#f2b134', 10, 1, 1.2], ['#8a64b8', 58, 2, 2.1]].forEach(([cor, dx, i, vg]) => { const g = limitar(f * 1.1 - (i as number) * 0.05), y = mistura(topo - (i as number) * 4, rep.y - 14, quica(g)), x = rep.x + (dx as number) + g * (dx as number) * 1.7 + 26 * g; comEstado(ctx, () => { ctx.translate(x, y - 22); ctx.rotate((vg as number) * g); pintar(ctx, tr, () => ((i as number) === 1 ? elipse(ctx, 0, 0, 27, 27) : retangulo(ctx, -25, -23, 50, 46, 8)), cor as string, { largura: tr.largura * 0.85 }); }); });
        }
      },
      frente: () => {
        const imp = (t - cai) / 0.42, x = cel ? vCel.origem.x : rep.x + 40, y = cel ? vCel.origem.y - 26 : rep.y - 30; impacto(ctx, x, y, 1.25, imp, '#fff3c4', '#2a1a2e', 9, -Math.PI, 0);
        const po = (t - cai) / 0.7; if (po > 0 && po < 1) for (const l of [-1, 1]) for (const o of [0, 1]) { ctx.fillStyle = alfa('#fff6e4', 0.75 * (1 - po)); elipse(ctx, x + l * (60 + po * 130 + o * 34), y + 18 - po * 26 - o * 14, 34 + po * 26, 26 + po * 18); ctx.fill(); }
        gotas(ctx, tr, dir.s.cabeca.x + 142, dir.s.cabeca.y - 70, 1, (t - susto) / 0.85, 1); gotas(ctx, tr, esq.s.cabeca.x - 122, esq.s.cabeca.y - 70, 1, (t - susto - 0.06) / 0.85, -1);
      },
      tremor: 7 * janela(t, cai - 0.02, cai, cai + 0.05, cai + 0.28),
    });
    void NOME_IMPROVISO;
  },
};

// ---------- dúvida, teste e reação ----------
const testa: AcaoDef = {
  id: 'testa', nome: 'Dúvida, teste e reação', minimo: 4,
  marcas: (l, d) => { const fim0 = L(l, 0)[1], age = l.length > 2 ? Math.max(l[1][0] - 0.05, fim0 + 0.15) : fim0 + 0.25, ult = l[l.length - 1]; const pronto = Math.min(age + 1.25, (l.length > 1 ? Math.max(ult[0] - 0.2, age + 0.7) : d - 0.8)); return { duvida: Math.max(0, L(l, 0)[0] - 0.1), age, pronto, reage: l.length > 1 ? Math.max(ult[0] - 0.12, pronto) : pronto + 0.15 }; },
  sons: (_p, m) => [{ som: SOM_DO[m][0], marca: 'age', em: 0.04, volume: 0.7 }, { som: SOM_DO[m][1], marca: 'pronto', em: -0.03, volume: 0.75 }],
  direcao: (f) => ({
    plano: 'Plano médio das duas pessoas, aproximação no mecanismo durante o teste e volta para a reação.', movimentos: [`${f.esq} cruza os braços e olha para ${f.o} com desconfiança.`, `A mão chega ao ponto de contato.`, `${f.frase}. A mão acompanha a peça até o fim do movimento.`, `${f.esq} descruza os braços e se inclina para ver.`],
    olhar: 'O olhar vai para a peça antes da mão e volta para a outra pessoa na reação.', maos: 'Os dedos ficam em contato com a parte que se move.', objetoNoInicio: `${f.o} parado, antes do movimento.`, objetoNoFim: `${f.o} parado, depois do movimento.`, posicaoFinal: `${f.esq} surpreso, com o corpo inclinado para ${f.o}.`,
  }),
  desenhar(q) {
    const P = abrir(q), { ctx, t } = q, dv = P.m('duvida', 0.2), age = P.m('age', 1.8), pronto = P.m('pronto', 2.9), reage = P.m('reage', 3.3), mec = P.mec;
    const outro = q.produto?.funcoes.find((f) => f.id !== P.funcao?.id && f.mecanismo === 'abrir') && mec !== 'abrir', base = { ...PRONTO, ...(P.ap.peca === 'garrafa' && mec !== 'abrir' ? { abre: 0 } : {}) }; void outro;
    const k = faixa(t, age, pronto, mec === 'ligar' ? sai : suave), passou = mec === 'abrir' || mec === 'encaixar' ? passa(limitar(k)) : k;
    const senta = P.ap.peca === 'cadeira' && (mec === 'subir' || mec === 'inclinar');
    const mexe = P.ap.tipo === 'foto' ? 0 : 1, bal = P.ap.tipo === 'foto' ? janela(t, age, age + 0.4, pronto, pronto + 0.35) : 0;
    const pos = P.ap.tipo === 'foto' ? p(P.lugar.x, P.lugar.y - 56 * bal * (P.grande ? 0.3 : 1)) : P.lugar, c = colocar(P, mexe ? demonstrar(mec, limitar(passou, 0, 1.06), base) : PRONTO, pos, bal * rad(-4) + bal * Math.sin(t * 7) * 0.02), ps = pontos(P, c), al = ps.acao[mec] ?? ps.centro;
    const daEsq = !senta && al.x < 505, foco = p(mistura(ps.centro.x, al.x, 0.35), mistura(ps.centro.y, al.y, 0.4));
    const toca = faixa(t, age - 0.42, age - 0.02, sai) * (1 - faixa(t, pronto + 0.22, pronto + 0.6)), segura = toca > 0.92 && mec !== 'ligar' && mec !== 'mostrar';
    const cz = faixa(t, dv, dv + 0.3) * (1 - faixa(t, daEsq ? age - 0.6 : reage - 0.1, daEsq ? age - 0.3 : reage + 0.25)), dE = descanso(P, P.E), cr = cruzados(P.E, P.esc);
    let bE = P.E, incl = chaves(t, [[0, 0], [dv + 0.2, -0.06], [age - 0.2, 0.02], [reage, 0.16], [reage + 0.8, 0.1]]), amassa = chaves(t, [[reage - 0.02, 0], [reage + 0.14, -0.1, sai], [reage + 0.42, 0]]), pernas: object = {};
    if (senta && ps.assento) { bE = quadrilSentado(P, ps.assento, P.idE); incl = mec === 'inclinar' ? -k * rad(17) : 0; pernas = { escala: P.esc * SENTADO, pernas: { modo: 'senta' as const, base: Math.min(P.piso, bE.y + 262) } }; amassa = mec === 'subir' ? chaves(t, [[age, 0], [age + 0.2, 0.06], [pronto, -0.05, sai], [pronto + 0.3, 0]]) : 0; }
    const maoAcao = MAO_DO[mec], livre = p(P.E.x + 128 * P.esc, P.E.y - 210 * P.esc);
    const esq = pessoa(P, P.idE, {
      ...bE, giro: senta ? 0.25 : 0.5, inclina: incl, amassa, nuque: chaves(t, [[0, 0.1], [age, 0.4], [reage + 0.2, 0.32]]), ...pernas,
      olharPara: t < dv + 0.5 ? ps.centro : t < age - 0.35 ? p(P.D.x, P.D.y - 400) : al, expr: rosto(t, [0, 'desconfiada'], [age - 0.1, 'pensativa', 0.2], [senta ? age + 0.2 : reage - 0.12, 'surpresa', 0.14], [reage + 0.95, 'radiante', 0.3]),
      e: senta ? { alvo: ps.esq, mao: 'relaxada', giro: rad(80) } : cz > 0 ? { ...cr.e, alvo: levar(dE.e.alvo, cr.e.alvo, cz) } : dE.e,
      d: senta ? { alvo: mec === 'subir' ? levar(ps.dir, al, toca) : ps.dir, mao: mec === 'subir' && toca > 0.6 ? 'pinca' : 'relaxada', giro: rad(mec === 'subir' && toca > 0.6 ? 74 : 96), dobra: -1 }
        : cz > 0 ? { ...cr.d, alvo: levar(dE.d.alvo, cr.d.alvo, cz) } : daEsq && toca > 0 ? { alvo: levar(dE.d.alvo, al, toca), mao: toca > 0.7 ? maoAcao : 'aberta', giro: toca > 0.7 ? rad(4) : undefined, dobra: 1 } : t > reage ? { alvo: levar(dE.d.alvo, livre, faixa(t, reage, reage + 0.25)), mao: 'aberta', giro: rad(-50), plano: 'corpo', dobra: 1 } : dE.d,
    });
    const dD = descanso(P, P.D), opera = !daEsq && !senta;
    const dir = pessoa(P, P.idD, {
      ...P.D, giro: -0.5, inclina: chaves(t, [[0, -0.02], [age, opera ? -0.12 : -0.05], [pronto + 0.4, -0.03]]), nuque: chaves(t, [[0, 0.05], [age - 0.2, 0.35], [pronto + 0.4, 0.05]]),
      olharPara: t > age - 0.45 && t < pronto + 0.35 ? al : esq.s.cabeca, expr: rosto(t, [0, 'convencida'], [age - 0.2, 'concentrada', 0.2], [pronto + 0.1, 'feliz', 0.25], [reage + 0.5, 'convencida', 0.3]),
      e: opera && toca > 0 ? { alvo: levar(dD.e.alvo, al, toca, 20), mao: toca > 0.7 ? maoAcao : 'aberta', giro: toca > 0.7 ? rad(mec === 'mostrar' ? 196 : 184) : undefined, dobra: -1 } : t > pronto + 0.6 ? { ...cintura(P.D, P.esc).e, alvo: levar(dD.e.alvo, cintura(P.D, P.esc).e.alvo, faixa(t, pronto + 0.6, pronto + 0.9)) } : dD.e, d: dD.d,
    });
    const quem = daEsq ? esq : dir, lado = daEsq ? 'd' as const : 'e' as const;
    encenar(P, cameras(t, [[0, cam(P, 540, 936, 1.08)], [Math.max(0.3, age - 0.5), P.grande ? { x: mistura(540, foco.x, 0.6), y: foco.y - 30, z: 1.16 } : { x: mistura(540, foco.x, 0.7), y: mistura(960, foco.y, 0.72), z: 1.46 }, 0.55], [pronto + 0.3, cam(P, 528, 938, 1.12), 0.6]]), {
      atores: senta ? [dir] : [dir, esq], segura: segura && !senta ? [[quem, lado]] : [],
      objetos: () => {
        produto(P, c);
        if (senta) { const st = { atores: [esq] }; desenharSentado(P, st.atores[0]); }
      },
      frente: () => { aura(ctx, al.x, al.y, 130, janela(t, pronto - 0.05, pronto + 0.05, pronto + 0.12, pronto + 0.4)); impacto(ctx, al.x, al.y, 0.72, (t - pronto) / 0.34, '#fff3c4', '#2a1a2e', 7, -2.9, -0.2); if (mec !== 'mostrar') brilhos(q, ps.centro.x, ps.centro.y, ps.larg * 0.55, ps.alto * 0.42, pronto + 0.08); },
      tremor: 2 * janela(t, pronto - 0.02, pronto, pronto + 0.03, pronto + 0.14),
    });
  },
};
import { desenharBraco, desenharCorpo } from '../desenho/pessoa.ts';
import type { Ator } from '../desenho/palco.ts';
/** Pessoa sentada: o corpo passa na frente do encosto. */
export function desenharSentado(P: Palco, a: Ator) { desenharCorpo(P.q.ctx, P.q.tr, a.s); desenharBraco(P.q.ctx, P.q.tr, a.s, 'e'); desenharBraco(P.q.ctx, P.q.tr, a.s, 'd'); }

// ---------- conversa ----------
const conversa: AcaoDef = {
  id: 'conversa', nome: 'Conversa com gestos', minimo: 2.5,
  marcas: (l, d) => ({ a: L(l, 0)[0], b: l[1]?.[0] ?? d * 0.55, c: l[2]?.[0] ?? d * 0.85 }), sons: () => [],
  direcao: (f) => ({ plano: 'Plano médio das duas pessoas, com aproximação lenta.', movimentos: [`${f.esq} fala e gesticula com a mão aberta, sem tirar a outra mão ${f.no}.`, `${f.dir} inclina a cabeça e responde.`], olhar: 'Um olha para o outro; os dois conferem o objeto antes de responder.', objetoNoInicio: `${f.o} entre os dois.`, objetoNoFim: `${f.o} mais perto de ${f.esq}.`, posicaoFinal: `${f.esq} com a mão apoiada ${f.no}.` }),
  desenhar(q) {
    const P = abrir(q), { t } = q, a = P.m('a', 0.4), b = P.m('b', 2.4), z = P.m('c', 4), puxa = faixa(t, b - 0.4, b + 0.3), pos = P.grande ? P.lugar : p(P.lugar.x - 44 * puxa, P.lugar.y), c = colocar(P, PRONTO, pos), ps = pontos(P, c), dE = descanso(P, P.E), g = janela(t, a, a + 0.25, b - 0.35, b), pega = faixa(t, a - 0.3, a + 0.1);
    const esq = pessoa(P, P.idE, { ...P.E, giro: chaves(t, [[0, 0.45], [b, 0.55]]), inclina: 0.05 + respira(t) - 0.05 * g, nuque: chaves(t, [[0, 0.2], [a, 0], [b, 0.05]]), olharPara: t < a - 0.05 ? ps.centro : t < b + 0.35 ? p(P.D.x, P.D.y - 400) : t < z ? ps.centro : p(P.D.x, P.D.y - 400), expr: rosto(t, [0, 'desconfiada'], [a, 'convencida', 0.25], [b + 0.15, 'surpresa', 0.15], [b + 0.6, 'sem_graca', 0.3]), e: { ...gesto(P.E, -146, -196 + Math.sin(t * 7) * 14, 'aberta', -122, P.esc, 1), alvo: levar(dE.e.alvo, p(P.E.x - 128 * P.esc, P.E.y - 196 * P.esc + Math.sin(t * 7) * 12), g) }, d: { alvo: levar(dE.d.alvo, ps.esq, pega), mao: 'relaxada', dobra: 1 } });
    const dir = pessoa(P, P.idD, { ...P.D, giro: -0.52, inclina: chaves(t, [[0, 0], [b - 0.1, 0.05], [b + 0.2, -0.05]]), tomba: chaves(t, [[a, 0], [b - 0.2, 0.1], [b + 0.6, 0.05]]), nuque: chaves(t, [[0, 0], [b - 0.2, 0.25], [b + 0.15, 0]]), olharPara: t > b - 0.45 && t < b + 0.05 ? ps.esq : esq.s.cabeca, expr: rosto(t, [0, 'neutra'], [a + 0.4, 'desconfiada', 0.3], [b, 'convencida', 0.25]), ...(t > b - 0.1 ? { ...cintura(P.D, P.esc) } : descanso(P, P.D)) });
    encenar(P, cameras(t, [[0, cam(P, 540, 936, 1.09)], [0.1, cam(P, 530, 942, 1.17), Math.max(1.5, q.dur - 0.2)]]), { atores: [dir, esq], objetos: () => produto(P, c) });
  },
};

// ---------- toma para si ----------
const toma: AcaoDef = {
  id: 'toma', nome: 'Toma o objeto para si', minimo: 3.5,
  marcas: (l, d) => ({ pega: Math.max(0.15, L(l, 0)[0] - 0.15), abraca: Math.max(0.9, L(l, 0)[0] + 0.65), curte: l[1]?.[0] ?? d * 0.6 }), sons: () => [{ som: 'vupt-curto', marca: 'pega', volume: 0.45 }, { som: 'brilho', marca: 'abraca', em: 0.1, volume: 0.35 }],
  direcao: (f) => ({ plano: 'Plano médio que se aproxima de quem pegou o objeto.', movimentos: f.grande ? [`${f.esq} se senta e testa ${f.o}.`, `${f.esq} se acomoda, relaxa os ombros e fecha os olhos.`, `${f.dir} abre as mãos, sem acreditar.`] : [`${f.esq} puxa ${f.o} para perto do corpo com as duas mãos.`, `${f.esq} abraça ${f.o} e fecha os olhos.`, `${f.dir} abre as mãos, sem acreditar.`], olhar: `${f.dir} olha para ${f.esq}; ${f.esq} só olha para ${f.o}.`, maos: `As duas mãos de ${f.esq} seguram ${f.o} o tempo todo.`, objetoNoInicio: `${f.o} no centro.`, objetoNoFim: `${f.o} junto de ${f.esq}.`, posicaoFinal: `${f.esq} satisfeito, sem soltar ${f.o}.` }),
  desenhar(q) {
    const P = abrir(q), { t } = q, pega = P.m('pega', 0.3), ab = P.m('abraca', 1.1), cu = P.m('curte', 2.6), k = faixa(t, pega + 0.18, ab, suave), sentado = P.grande && P.ap.peca === 'cadeira';
    const pos = sentado ? P.lugar : P.grande ? p(P.lugar.x - 120 * k, P.lugar.y) : p(P.lugar.x - 142 * k, P.lugar.y + 22 * k), c = colocar(P, { ...PRONTO, inclina: sentado ? 0.35 + 0.65 * faixa(t, cu - 0.4, cu + 0.3) : PRONTO.inclina }, pos, k * rad(-3) + Math.sin(t * 2.4) * 0.018 * k), ps = pontos(P, c), dE = descanso(P, P.E), m = faixa(t, pega - 0.12, pega + 0.18, sai);
    const abraco = faixa(t, ab - 0.2, ab + 0.15), bE = sentado && ps.assento ? quadrilSentado(P, ps.assento, P.idE) : p(P.E.x - 14 * k, P.E.y);
    const esq = pessoa(P, P.idE, {
      ...bE, giro: chaves(t, [[0, 0.5], [ab, 0.35]]), inclina: sentado ? -0.28 * faixa(t, cu - 0.4, cu + 0.3) : chaves(t, [[0, 0], [pega, 0.13], [ab, 0.05]]) + Math.sin(t * 2.4) * 0.02 * k, tomba: 0.13 * abraco, nuque: chaves(t, [[0, 0.2], [ab, 0.5]]), olharPara: ps.centro,
      expr: rosto(t, [0, 'convencida'], [ab, 'feliz', 0.2], [cu - 0.2, 'satisfeita', 0.25]), ...(sentado ? { escala: P.esc * SENTADO, pernas: { modo: 'senta' as const, base: P.piso } } : {}),
      e: sentado ? { alvo: ps.esq, mao: 'relaxada', giro: rad(84) } : { alvo: levar(dE.e.alvo, p(ps.esq.x - 6, ps.esq.y + 58), abraco), mao: abraco > 0.5 ? 'borda' : 'relaxada', giro: abraco > 0.5 ? rad(8) : undefined, dobra: 1, plano: 'mesa' },
      d: sentado ? { alvo: ps.dir, mao: 'relaxada', giro: rad(96) } : { alvo: levar(dE.d.alvo, levar(ps.esq, p(ps.dir.x + 4, ps.dir.y - 30), abraco), m), mao: m > 0.6 ? 'borda' : 'aberta', giro: m > 0.6 ? rad(mistura(6, 172, abraco)) : undefined, dobra: abraco > 0.5 ? -1 : 1, plano: 'mesa' },
    });
    const g = janela(t, ab + 0.1, ab + 0.4, 98, 99), dD = descanso(P, P.D);
    const dir = pessoa(P, P.idD, { ...P.D, giro: -0.5, inclina: chaves(t, [[0, 0], [pega + 0.2, 0.04], [ab, 0.02]]), tomba: chaves(t, [[ab, 0], [ab + 0.4, -0.09]]), olharPara: t < ab ? ps.centro : esq.s.cabeca, expr: rosto(t, [0, 'feliz'], [pega + 0.2, 'surpresa', 0.15], [ab + 0.3, 'desconfiada', 0.3], [cu + 0.2, 'preocupada', 0.3]), e: { ...gesto(P.D, -140, -190, 'aberta', 214, P.esc, -1), alvo: levar(dD.e.alvo, p(P.D.x - 138 * P.esc, P.D.y - 186 * P.esc), g) }, d: { ...gesto(P.D, 140, -190, 'aberta', -34, P.esc, 1), alvo: levar(dD.d.alvo, p(P.D.x + 122 * P.esc, P.D.y - 186 * P.esc), g) } });
    encenar(P, cameras(t, [[0, cam(P, 540, 936, 1.1)], [ab - 0.3, cam(P, 430, 944, 1.24), 1.1]]), { atores: sentado ? [dir] : [dir, esq], segura: !sentado && m > 0.9 ? [[esq, 'e'], [esq, 'd']] : [], objetos: () => { produto(P, c, sentado ? 1 : 1 - k * 0.3); if (sentado) desenharSentado(P, esq); }, frente: () => { coracoes(q, esq.s.cabeca.x + 40, esq.s.cabeca.y - 130, ab + 0.15, 4); } });
  },
};

// ---------- esconde e arruma desculpa ----------
const esconde: AcaoDef = {
  id: 'esconde', nome: 'Esconde e arruma uma desculpa', minimo: 4,
  marcas: (l, d) => ({ pede: L(l, 0)[0], esconde: L(l, 0)[0] + 0.28, pausa: L(l, 0)[1] + 0.05, responde: l[1]?.[0] ?? d * 0.7 }), sons: () => [{ som: 'vupt', marca: 'esconde', volume: 0.5 }, { som: 'grilos', marca: 'pausa', em: 0.1, volume: 0.55 }],
  direcao: (f) => ({ plano: 'Plano médio parado; aproximação quase imperceptível durante o silêncio.', movimentos: [`${f.dir} estende a mão com a palma para cima.`, f.grande ? `${f.esq} segura ${f.o} com força e desvia o olhar.` : `${f.esq} passa ${f.o} para trás das costas.`, 'Silêncio. Ninguém se mexe.', `${f.esq} responde com um sorriso amarelo.`], olhar: `${f.dir} encara ${f.esq}; ${f.esq} olha para o alto.`, maos: `Uma das mãos de ${f.esq} continua segurando ${f.o}.`, objetoNoInicio: `${f.o} com ${f.esq}.`, objetoNoFim: f.grande ? `${f.o} ocupado por ${f.esq}.` : `${f.o} mal escondido atrás de ${f.esq}.`, posicaoFinal: 'Os dois parados, um esperando o outro ceder.' }),
  desenhar(q) {
    const P = abrir(q), { t } = q, pede = P.m('pede', 0.4), es = P.m('esconde', 0.7), pa = P.m('pausa', 1.8), re = P.m('responde', 3), k = faixa(t, es, es + 0.42, suave), sentado = P.grande && P.ap.peca === 'cadeira';
    const ini = p(P.E.x + 176, P.lugar.y + 10), atrasP = P.grande ? p(P.E.x - 60, P.lugar.y) : p(P.E.x - 92, P.lugar.y - 170), pos = sentado ? P.lugar : P.grande ? levar(p(P.lugar.x - 150, P.lugar.y), atrasP, k) : levar(ini, atrasP, k, 60), c = colocar(P, PRONTO, pos, sentado ? 0 : k * rad(-7)), ps = pontos(P, c);
    const bE = sentado && ps.assento ? quadrilSentado(P, ps.assento, P.idE) : p(P.E.x + 60 * k, P.E.y), dE = descanso(P, bE), nega = Math.sin(t * 9) * 0.05 * janela(t, re, re + 0.1, re + 0.7, re + 0.9), ass = janela(t, pa + 0.15, pa + 0.4, re - 0.25, re - 0.05);
    const esq = pessoa(P, P.idE, {
      ...bE, giro: chaves(t, [[0, 0.45], [es + 0.2, -0.12], [re - 0.1, 0.36]]) + nega * 3, inclina: chaves(t, [[0, 0.02], [es + 0.3, -0.05], [re, 0.03]]), nuque: chaves(t, [[0, 0.3], [es + 0.2, -0.35], [re - 0.1, -0.05]]), tomba: nega,
      olhar: t > es + 0.1 && t < re - 0.15 ? p(Math.sin(t * 2) * 0.4 - 0.4, -0.9) : p(0, 0), olharPara: t <= es + 0.1 ? ps.centro : t < re - 0.15 ? undefined : p(P.D.x, P.D.y - 400),
      expr: rosto(t, [0, 'satisfeita'], [pede + 0.1, 'susto', 0.12], [es + 0.35, 'pensativa', 0.2], [re - 0.12, 'sem_graca', 0.2]), fala: ass > 0.3 ? { abre: 0.2, larg: 0 } : undefined, ...(sentado ? { escala: P.esc * SENTADO, pernas: { modo: 'senta' as const, base: P.piso } } : {}),
      e: sentado ? { alvo: ps.esq, mao: 'punho', giro: rad(80) } : k > 0.3 ? { alvo: p(bE.x - 92 * P.esc, bE.y - 118 * P.esc), mao: 'relaxada', atras: true, dobra: 1 } : { alvo: p(ps.esq.x - 2, ps.esq.y + 70), mao: 'borda', giro: rad(6), dobra: 1, plano: 'mesa' },
      d: sentado ? { alvo: ps.dir, mao: 'punho', giro: rad(100) } : k < 0.6 ? { alvo: k < 0.3 ? p(ps.esq.x + 2, ps.esq.y - 20) : p(bE.x + 90, bE.y - 60), mao: k < 0.3 ? 'borda' : 'relaxada', giro: k < 0.3 ? rad(6) : undefined, dobra: 1 } : { alvo: levar(dE.d.alvo, p(bE.x + 128 * P.esc, bE.y - 176 * P.esc), faixa(t, re - 0.1, re + 0.2)), mao: t > re - 0.05 ? 'aberta' : 'relaxada', giro: t > re - 0.05 ? rad(-28) : undefined, dobra: 1 },
    });
    const m = faixa(t, pede - 0.1, pede + 0.25, passa), dD = descanso(P, P.D);
    const dir = pessoa(P, P.idD, { ...P.D, giro: -0.55, inclina: chaves(t, [[0, 0], [pede + 0.2, -0.08], [pa, -0.05]]), nuque: chaves(t, [[0, 0], [pa + 0.4, 0.05]]), olharPara: esq.s.cabeca, expr: rosto(t, [0, 'neutra'], [pede + 0.3, 'desconfiada', 0.25], [re + 0.4, 'brava', 0.3]), e: { alvo: levar(dD.e.alvo, p(P.D.x - 190 * P.esc, P.D.y - 158 * P.esc), m), mao: m > 0.4 ? 'plana' : 'relaxada', giro: m > 0.4 ? rad(188) : undefined, dobra: -1, plano: 'corpo' }, d: cintura(P.D, P.esc).d });
    encenar(P, cameras(t, [[0, cam(P, 520, 938, 1.1)], [es, cam(P, 496, 934, 1.1), 0.5], [pa, cam(P, 494, 926, 1.17), Math.max(0.8, re - pa + 0.6)]]), { atores: sentado ? [dir] : [dir, esq], atras: () => { if (!sentado && k >= 0.5) produto(P, c, 0); }, objetos: () => { if (sentado) { produto(P, c); desenharSentado(P, esq); } else if (k < 0.5) produto(P, c, 1 - k); } });
  },
};

// ---------- detalhe em fundo radial ----------
const PALETAS: [string, string][] = [['#ffd34d', '#ffb629'], ['#ff8a72', '#f56a55'], ['#6fd0c4', '#45b3a7'], ['#9d8cf0', '#7f6be0'], ['#7cc6f0', '#4fa9de'], ['#ff9fb8', '#f77b9c']];
const radial: AcaoDef = {
  id: 'radial', nome: 'Detalhe com seta em fundo radial', minimo: 3,
  marcas: (l, d) => ({ entra: 0.05, seta1: L(l, 0)[0] - 0.02, seta2: l[1] ? l[1][0] - 0.02 : d * 0.6 }), sons: () => [{ som: 'vupt', em: 0, volume: 0.55 }, { som: 'pop', marca: 'seta1', em: 0.02, volume: 0.7 }, { som: 'pop', marca: 'seta2', em: 0.02, volume: 0.7 }],
  direcao: (f) => ({ plano: 'Plano fechado do objeto sozinho, centralizado, em fundo de raios coloridos girando devagar.', movimentos: [`${f.o} entra crescendo do centro.`, `Uma seta grossa aponta para o detalhe da fala: ${minuscula(f.frase)}.`, 'A seta muda para o detalhe seguinte junto com a fala.'], objetoNoInicio: `${f.o} pequeno no centro.`, objetoNoFim: `${f.o} ocupando o meio do quadro, com a seta no detalhe.`, posicaoFinal: 'Objeto parado e a seta apontada para o último detalhe.', luz: 'luz frontal uniforme', cenario: 'fundo gráfico de raios em duas cores' }),
  desenhar(q) {
    const P = abrir(q), { ctx, tr, t } = q, s1 = P.m('seta1', 0.6), s2 = P.m('seta2', 2.4), [a, b] = PALETAS[q.cena.semente % PALETAS.length], fs = q.produto?.funcoes ?? [], f1 = fs[0], f2 = fs[1];
    ctx.fillStyle = a; ctx.fillRect(0, 0, 1080, 1920); ctx.save(); ctx.translate(540, 1000); ctx.rotate(t * 0.16); ctx.fillStyle = b; for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 1500, (i / 14) * Math.PI * 2, ((i + 0.5) / 14) * Math.PI * 2); ctx.closePath(); ctx.fill(); } ctx.restore();
    const g = ctx.createRadialGradient(540, 1000, 60, 540, 1000, 620); g.addColorStop(0, alfa('#ffffff', 0.75)); g.addColorStop(1, alfa('#ffffff', 0)); ctx.fillStyle = g; ctx.fillRect(0, 300, 1080, 1400);
    ctx.fillStyle = alfa('#ffffff', 0.55); for (let i = 0; i < 9; i++) { const an = i * 2.4 + t * 0.2, r = 420 + (i % 3) * 90; estrela(ctx, 540 + Math.cos(an) * r, 1000 + Math.sin(an) * r * 1.35, 16 + (i % 3) * 7, t + i); }
    const k = mistura(0.66, 1, faixa(t, 0, 0.4, passa)), z = (P.grande ? 1.22 : P.ap.tipo === 'peca' && P.ap.peca === 'suporte-celular' ? 1.5 : 1.75) * k, m1 = f1?.mecanismo ?? 'mostrar', m2 = f2?.mecanismo ?? 'mostrar', so = P.ap.tipo !== 'peca';
    // cada demonstração cabe na própria frase
    const d1 = faixa(t, s1 + 0.15, Math.min(s1 + 1.15, s2 - 0.2)), d2 = faixa(t, s2 + 0.15, Math.min(s2 + 1.15, q.dur - 0.25)); let e = PRONTO;
    if (!so) e = t < s2 || !f2 ? demonstrar(m1, d1, m2 !== m1 ? { ...PRONTO, ...ANTES[m2], ...(m1 === 'abrir' ? {} : { abre: 1 }) } : PRONTO) : demonstrar(m2, d2);
    if (!so && m1 === 'abrir' && P.ap.peca === 'suporte-celular') e = { ...e, encaixa: t < s2 ? 0 : 1 };
    const pos = p(540, (P.grande ? 1380 : 1230) + Math.sin(t * 2.2) * 7), c = colocar(P, e, pos, so ? Math.sin(t * 1.6) * 0.03 : 0, Math.max(0.01, P.escProduto * z)), ps = pontos(P, c);
    if (k > 0.02) produto(P, c, 1);
    const pt = q.produto?.pontos ?? [], alvo1 = ps.acao[m1] ?? ps.centro, alvo2 = f2 ? ps.acao[m2] ?? ps.centro : p(ps.centro.x, ps.centro.y + 40), um = t < s2 || !f2, alvo = um ? alvo1 : alvo2, ent = um ? s1 : s2, dirX = alvo.x < 540 ? -1 : 1; void pt;
    const orig = p(alvo.x + dirX * 380, alvo.y - 230), kk = faixa(t, ent, ent + 0.26, passa), pul = Math.sin((t - ent) * 7) * 10 * faixa(t, ent + 0.26, ent + 0.4), of = p(limitar(orig.x, 110, 970), orig.y);
    if (t > ent) { const an = Math.atan2(alvo.y - of.y, alvo.x - of.x), pt2: P = p(alvo.x - Math.cos(an) * (26 - pul), alvo.y - Math.sin(an) * (26 - pul)); ctx.lineWidth = 9; ctx.strokeStyle = tr.contorno; elipse(ctx, alvo.x, alvo.y, 34 * kk, 34 * kk); ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff'; ctx.stroke(); seta(ctx, tr, p(of.x + Math.cos(an) * pul, of.y + Math.sin(an) * pul), pt2, kk, '#ffffff'); }
    void clarear; void escurecer;
  },
};

// ---------- sumiu ----------
const sumiu: AcaoDef = {
  id: 'sumiu', nome: 'O objeto sumiu', minimo: 3,
  marcas: (l, d) => ({ chega: Math.min(0.75, L(l, 0)[0]), percebe: Math.max(0.7, L(l, 0)[0] - 0.05), procura: l[0] ? l[0][1] + 0.1 : d * 0.5 }), sons: () => [{ som: 'passos', em: 0, volume: 0.45 }, { som: 'risca', marca: 'percebe', em: -0.06, volume: 0.4 }, { som: 'pop', marca: 'percebe', em: 0.14, volume: 0.5 }],
  direcao: (f) => ({ plano: 'Mesmo enquadramento da primeira cena, agora com um espaço vazio.', movimentos: [`${f.dir} chega sorrindo e estende a mão para ${f.o}.`, 'A mão encontra só o vazio.', `${f.dir} olha para um lado, para o outro e para a câmera.`], olhar: 'Lugar vazio, esquerda, direita, câmera.', maos: 'A mão fecha no ar, no lugar onde o objeto estava.', objetoNoInicio: 'Lugar vazio, com a marca do objeto.', objetoNoFim: 'Continua vazio.', posicaoFinal: `${f.dir} com as mãos abertas.` }),
  desenhar(q) {
    const P = abrir(q), { ctx, tr, t } = q, ch = P.m('chega', 0.6), pe = P.m('percebe', 0.8), pc = P.m('procura', 2), c = colocar(P), ps = pontos(P, c);
    const bx = chaves(t, [[0, P.D.x + 210], [ch, P.D.x - 26, sai], [pe + 0.2, P.D.x]]), b = p(bx, P.D.y), dD = descanso(P, b), ab = faixa(t, pc + 0.7, pc + 1), vira = chaves(t, [[pe, -0.45], [pc, -0.45], [pc + 0.25, -0.8], [pc + 0.6, -0.8], [pc + 0.85, 0.35], [pc + 1.25, 0.35], [pc + 1.5, -0.05]]);
    const dir = pessoa(P, P.idD, {
      x: bx, y: P.D.y - Math.abs(Math.sin(t * 9)) * 12 * (1 - faixa(t, ch - 0.15, ch)), giro: t < pe ? -0.45 : vira, inclina: chaves(t, [[0, -0.08], [pe - 0.05, -0.14], [pe + 0.2, 0.05, sai], [pc, 0]]), nuque: chaves(t, [[0, 0.3], [pe + 0.1, 0.45], [pc, 0.1], [pc + 1.4, 0]]), amassa: chaves(t, [[pe, 0], [pe + 0.16, -0.12, sai], [pe + 0.5, 0]]), olharPara: t < pc + 0.05 ? p(ps.centro.x, ps.centro.y + 90) : undefined, olhar: p(vira * 1.1, 0),
      expr: rosto(t, [0, 'feliz'], [pe, 'surpresa', 0.12], [pc + 0.1, 'pensativa', 0.25], [pc + 1.3, 'desconfiada', 0.25]),
      e: { alvo: t < pe + 0.35 ? levar(dD.e.alvo, p(ps.dir.x - 40, ps.dir.y + 40), faixa(t, ch - 0.3, pe - 0.05, sai)) : levar(p(ps.dir.x - 40, ps.dir.y + 40), p(b.x - 146 * P.esc, b.y - 176 * P.esc), ab), mao: t < pe ? 'aberta' : t < pe + 0.35 ? 'punho' : ab > 0.4 ? 'aberta' : 'relaxada', giro: ab > 0.4 ? rad(212) : undefined, dobra: -1 }, d: ab > 0 ? { ...gesto(b, 136, -176, 'aberta', -32, P.esc, 1), alvo: levar(dD.d.alvo, p(b.x + 128 * P.esc, b.y - 176 * P.esc), ab) } : dD.d,
      ...(P.grande ? { pernas: { modo: t < ch ? 'anda' as const : 'pe' as const, fase: t * 1.5, base: P.piso } } : {}),
    });
    encenar(P, cameras(t, [[0, cam(P, 566, 940, 1.08)], [pe - 0.1, cam(P, 610, 956, 1.2), 0.5], [pc + 1, cam(P, 650, 926, 1.3), 1]]), {
      atores: [dir], mesa: () => { const pis = 0.55 + 0.45 * Math.sin(t * 8), a = faixa(t, pe - 0.1, pe + 0.1); ctx.save(); ctx.setLineDash([20, 16]); ctx.lineDashOffset = -t * 30; ctx.lineWidth = 8; ctx.strokeStyle = alfa('#ffffff', 0.35 + 0.6 * pis * a); const w = Math.min(330, ps.larg * 0.9), h = ps.alto * 0.92; retangulo(ctx, c.x - w / 2, c.y - h, w, h, 36); ctx.stroke(); ctx.restore(); sombraChao(ctx, c.x, c.y + 4, w * 0.6, w * 0.15, 0.18, '#4a1f2a'); },
      frente: () => { sinal(q, '?', dir.s.cabeca.x - 170, dir.s.cabeca.y - 120, faixa(t, pc + 0.1, pc + 0.35)); gotas(ctx, tr, dir.s.cabeca.x + 140, dir.s.cabeca.y - 60, 1, (t - pe) / 0.8, 1); },
    });
  },
};

// ---------- corredor e porta ----------
const PORTA = { x: 120, y: 402, w: 430, h: 940 };
function corredor(P: Palco, luz: number, abre: number, placa?: string) {
  const { ctx, tr, t } = P.q, det = tr.id === 'detalhado', cor = '#e9a27c'; ctx.fillStyle = cor; ctx.fillRect(-700, -600, 2480, 2000);
  ctx.fillStyle = clarear(cor, 0.18); for (let x = -690; x < 1800; x += 150) ctx.fillRect(x, -600, 64, 1950); ctx.fillStyle = '#c97a5a'; ctx.fillRect(-700, 1010, 2480, 330); ctx.fillStyle = '#fff3df'; ctx.fillRect(-700, 996, 2480, 18); ctx.fillRect(-700, 1316, 2480, 26);
  const g = ctx.createLinearGradient(0, 1342, 0, 1920); g.addColorStop(0, '#9c5b44'); g.addColorStop(1, '#c48061'); ctx.fillStyle = g; ctx.fillRect(-700, 1342, 2480, 1300);
  const { x, y, w, h } = PORTA; pintar(ctx, tr, () => retangulo(ctx, x - 34, y - 34, w + 68, h + 34, 8), '#fff3df', { largura: tr.largura * 0.8 });
  ctx.fillStyle = '#ffdf8e'; ctx.fillRect(x, y, w, h); const w2 = w * (1 - abre * 0.86);
  pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w2, y - abre * 26); ctx.lineTo(x + w2, y + h + abre * 40); ctx.lineTo(x, y + h); ctx.closePath(); }, '#3f8f8a', { dentro: () => { ctx.fillStyle = alfa('#1f4f4c', 0.32); for (const yy of [60, 500]) { retangulo(ctx, x + w2 * 0.14, y + yy, w2 * 0.72, 370, 12); ctx.fill(); } ctx.fillStyle = alfa('#ffffff', 0.1); ctx.fillRect(x, y, w2 * 0.3, h); } });
  pintar(ctx, tr, () => elipse(ctx, x + w2 * 0.88, y + h * 0.55, 19 * (1 - abre * 0.5), 19), '#ffd23f', { largura: tr.largura * 0.8 });
  // luz por baixo da porta
  const f = luz * (0.75 + 0.25 * Math.sin(t * 9)); const lg = ctx.createLinearGradient(0, y + h - 6, 0, y + h + 150); lg.addColorStop(0, alfa('#ffe28a', 0.95 * f)); lg.addColorStop(1, alfa('#ffe28a', 0)); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x + 6, y + h - 8); ctx.lineTo(x + w - 6, y + h - 8); ctx.lineTo(x + w + 90, y + h + 150); ctx.lineTo(x - 90, y + h + 150); ctx.closePath(); ctx.fill();
  if (placa) comEstado(ctx, () => { ctx.translate(x + w2 / 2, y + 236); ctx.rotate(-0.045 + Math.sin(t * 2) * 0.015); ctx.strokeStyle = '#4b3a4f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-90, -46); ctx.lineTo(0, -116); ctx.lineTo(90, -46); ctx.stroke(); ctx.font = '400 60px "Patrick Hand"'; const lw = Math.min(330, Math.max(230, ctx.measureText(placa).width + 56)); pintar(ctx, tr, () => retangulo(ctx, -lw / 2, -50, lw, 112, 10), '#fffaf0', { largura: tr.largura * 0.8 }); ctx.fillStyle = '#c23a4a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(placa, 0, 8, lw - 34); });
  void det;
}
const barulho: AcaoDef = {
  id: 'barulho', nome: 'Um barulho vem do outro cômodo', minimo: 3,
  marcas: (l, d) => { const som = l[0] ? Math.max(0.35, l[0][0] - 0.75) : 0.6; return { som, vira: som + 0.22, camera: l[l.length - 1] ? Math.min(d - 0.7, l[l.length - 1][1] + 0.1) : d - 1 }; }, sons: (_p, m) => [{ som: SOM_DO[m][0] === 'vupt-curto' ? 'clique' : SOM_DO[m][0], marca: 'som', volume: 0.85 }, { som: 'ba-dum-tss', marca: 'camera', em: 0.15, volume: 0.4 }],
  direcao: (f) => ({ plano: 'Corredor da casa: porta fechada à esquerda, pessoa à direita, câmera parada.', movimentos: ['Um ruído do objeto vem de trás da porta.', `${f.dir} vira a cabeça devagar para a porta.`, `A voz de ${f.esq} responde lá de dentro.`, `${f.dir} olha para a câmera, sem dizer nada.`], olhar: 'Porta e depois câmera.', maos: 'Uma das mãos na cintura.', objetoNoInicio: 'Fora de quadro, atrás da porta.', objetoNoFim: 'Continua atrás da porta.', posicaoFinal: `${f.dir} encarando a câmera.`, luz: 'luz quente saindo por baixo da porta', cenario: 'corredor com papel de parede listrado e porta verde' }),
  desenhar(q) {
    const P0 = abrir(q), P: Palco = { ...P0, grande: true, esc: 1.02 }, { ctx, tr, t } = q, s = P.m('som', 0.6), v = P.m('vira', 0.8), cm = P.m('camera', 3), pr = (q.cena.visual as { params: { placa?: string } }).params, base = 1600, D = p(824, base - 332);
    const dir = pessoa(P, P.idD, { ...D, pernas: { modo: 'pe', base }, giro: chaves(t, [[0, 0.25], [v, 0.25], [v + 0.3, -0.62, suave], [cm, -0.6], [cm + 0.3, 0.02, suave]]), inclina: chaves(t, [[0, 0], [v + 0.3, -0.06], [cm, -0.03]]), nuque: 0.02, amassa: chaves(t, [[s, 0], [s + 0.12, -0.07, sai], [s + 0.4, 0]]), olharPara: t < v ? p(980, 700) : t < cm ? p(330, 860) : undefined, olhar: p(0, 0), expr: rosto(t, [0, 'pensativa'], [s, 'surpresa', 0.12], [v + 0.5, 'desconfiada', 0.3], [cm, 'desconfiada', 0.2]), ...cintura(D, P.esc), });
    const c = cameras(t, [[0, { x: 540, y: 1000, z: 1.0 }], [v, { x: 560, y: 985, z: 1.1 }, 1.2], [cm - 0.05, { x: 700, y: 950, z: 1.36 }, 0.55]]);
    encenar({ ...P, cen: { ...P.cen, chao: () => corredor(P, 0.4 + 0.6 * janela(t, s, s + 0.05, 90, 91), 0, pr.placa) } }, c, { atores: [dir], frente: () => { const k = faixa(t, s, s + 0.16, passa) * (1 - faixa(t, s + 0.95, s + 1.2)); if (k > 0) comEstado(ctx, () => { ctx.translate(430, 640); ctx.rotate(-0.14 + Math.sin(t * 24) * 0.015); ctx.scale(k, k); ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 168 : 226; ctx.lineTo(Math.cos(a) * r * 1.2, Math.sin(a) * r * 0.62); } ctx.closePath(); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 11; ctx.lineJoin = 'round'; ctx.strokeStyle = tr.contorno; ctx.stroke(); ctx.font = '900 82px Rubik'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 17; ctx.strokeText(ONOMATOPEIA[P.mec], 0, 4, 340); ctx.fillStyle = '#ffffff'; ctx.fillText(ONOMATOPEIA[P.mec], 0, 4, 340); }); }, tremor: 3 * janela(t, s, s + 0.02, s + 0.06, s + 0.22) });
  },
};

// ---------- flagrante no escuro ----------
const flagra: AcaoDef = {
  id: 'flagra', nome: 'Flagrante com a luz acesa', minimo: 3,
  marcas: (l, d) => ({ luz: Math.max(0.8, L(l, 0)[0] - 0.55), reage: Math.max(1, L(l, 0)[0] - 0.1), fim: d - 0.8 }), sons: () => [{ som: 'porta-range', em: 0, volume: 0.45 }, { som: 'interruptor', marca: 'luz', volume: 0.9 }, { som: 'susto', marca: 'luz', em: 0.08, volume: 0.45 }],
  direcao: (f) => ({ plano: 'Plano médio frontal. Tela quase preta com dois olhos piscando; a luz acende de repente.', movimentos: ['No escuro, dois olhos piscam.', 'A luz acende.', `${f.esq} aparece agarrado com ${f.o}.`, `${f.esq} abre um sorriso amarelo para a câmera.`], olhar: 'Direto para a câmera.', maos: `As duas mãos seguram ${f.o}.`, objetoNoInicio: 'Escondido no escuro.', objetoNoFim: `${f.o} nos braços de ${f.esq}.`, posicaoFinal: `${f.esq} parado, sem soltar ${f.o}.` }),
  desenhar(q) {
    const P0 = abrir(q), quem = String((q.cena.visual as { params: { quem?: string } }).params.quem ?? P0.idE), P = { ...P0, idE: quem }, { ctx, t } = q, lz = P.m('luz', 1), re = P.m('reage', 1.3), k = faixa(t, lz, lz + 0.05), sentado = P.grande && P.ap.peca === 'cadeira';
    const c = colocar(P, PRONTO, sentado ? P.lugar : P.grande ? p(620, P.piso + 10) : p(636, 1216), Math.sin(t * 2) * 0.015), ps = pontos(P, c), b = sentado && ps.assento ? quadrilSentado(P, ps.assento, quem) : p(P.grande ? 400 : 432, P0.E.y);
    const esq = pessoa(P, quem, { ...b, giro: 0.04, tomba: chaves(t, [[lz, 0.12], [re, 0.07]]), nuque: chaves(t, [[0, 0.1], [lz + 0.1, -0.05], [re + 0.5, 0.05]]), amassa: chaves(t, [[lz, 0], [lz + 0.12, -0.14, sai], [lz + 0.45, 0]]), olhar: t < lz ? p(Math.sin(t * 5) * 0.7, 0) : p(0, 0), expr: rosto(t, [0, 'neutra'], [lz - 0.02, 'susto', 0.06], [re, 'sem_graca', 0.3]), ...(sentado ? { escala: P.esc * SENTADO, pernas: { modo: 'senta' as const, base: P.piso } } : {}), e: { alvo: sentado ? ps.esq : p(ps.esq.x - 4, ps.esq.y + 50), mao: sentado ? 'punho' : 'borda', giro: rad(sentado ? 80 : 4), dobra: 1, plano: 'mesa' }, d: { alvo: sentado ? ps.dir : p(ps.dir.x + 4, ps.dir.y - 20), mao: sentado ? 'punho' : 'borda', giro: rad(sentado ? 100 : 176), dobra: -1, plano: 'mesa' } });
    const cm = cameras(t, [[0, cam(P, 540, 940, 1.16)], [lz, cam(P, 536, 930, 1.3), 0.3], [re + 0.4, cam(P, 530, 900, 1.42), 2]]);
    encenar(P, cm, {
      atores: sentado ? [] : [esq], segura: sentado ? [] : [[esq, 'e'], [esq, 'd']], objetos: () => { produto(P, c); if (sentado) desenharSentado(P, esq); },
      frente: () => {
        if (k < 1) { ctx.fillStyle = `rgba(16,9,30,${0.965 * (1 - k)})`; ctx.fillRect(-1500, -1500, 5000, 5500); const pis = esq.s.pose.pisca, ab = Math.sin(t * 3.2) > 0.93 ? 0.1 : 1 - pis; ctx.save(); ctx.globalAlpha *= 1 - k; ctx.translate(esq.s.cabeca.x, esq.s.cabeca.y); ctx.rotate(esq.s.angCabeca); for (const l of [-1, 1]) { ctx.fillStyle = '#ffffff'; elipse(ctx, l * 47, -13, 25, 31 * Math.max(0.06, ab)); ctx.fill(); if (ab > 0.4) { ctx.fillStyle = '#1d1220'; elipse(ctx, l * 47 + esq.s.olhar.x * 11, -13, 12, 13); ctx.fill(); } } ctx.restore(); }
        else impacto(ctx, esq.s.cabeca.x, esq.s.cabeca.y - 90, 1.9, (t - lz) / 0.4, '#fff3c4', '#2a1a2e', 9, -Math.PI, 0);
      }, tremor: 5 * janela(t, lz, lz + 0.02, lz + 0.05, lz + 0.22),
    });
  },
};

// ---------- cabo de guerra ----------
const disputa: AcaoDef = {
  id: 'disputa', nome: 'Os dois puxam o objeto', minimo: 3,
  marcas: (l, d) => ({ puxa: 0.15, para: l[1] ? l[1][1] + 0.05 : d * 0.65 }), sons: () => [{ som: 'pano', marca: 'puxa', volume: 0.4 }, { som: 'pano', marca: 'puxa', em: 0.7, volume: 0.4 }, { som: 'risca', marca: 'para', volume: 0.4 }],
  direcao: (f) => ({ plano: 'Plano médio das duas pessoas com o objeto no centro.', movimentos: [`${f.esq} e ${f.dir} seguram ${f.o}, um de cada lado.`, 'Os dois puxam, um de cada vez.', 'Os dois param ao mesmo tempo e se olham.'], olhar: 'Um encara o outro.', maos: 'Os quatro pontos de contato não mudam.', objetoNoInicio: `${f.o} no centro.`, objetoNoFim: `${f.o} no centro, seguro pelos dois.`, posicaoFinal: 'Os dois parados sem soltar.' }),
  desenhar(q) {
    const P = abrir(q), { t } = q, pu = P.m('puxa', 0.15), pa = P.m('para', 2.4), f = janela(t, pu, pu + 0.15, pa - 0.08, pa), o = Math.sin((t - pu) * 6.3) * 46 * f, c = colocar(P, PRONTO, p(P.lugar.x + o, P.lugar.y - (P.grande ? 0 : 26)), o * 0.0016), ps = pontos(P, c);
    const lado = (id: string, b: P, l: 1 | -1) => pessoa(P, id, { x: b.x + o * 0.5 + l * -8, y: b.y, giro: 0.55 * l, inclina: (-0.1 * l) + o * 0.0016, nuque: 0.05, olharPara: p(l > 0 ? P.D.x : P.E.x, P.E.y - 400), expr: rosto(t, [0, 'brava'], [pa, 'surpresa', 0.15], [pa + 0.5, 'desconfiada', 0.3]), e: { alvo: l > 0 ? p(ps.esq.x, ps.esq.y + 60) : p(ps.dir.x + 4, ps.dir.y - 26), mao: 'borda', giro: rad(l > 0 ? 6 : 176), plano: 'mesa', dobra: l > 0 ? 1 : -1 }, d: { alvo: l > 0 ? p(ps.esq.x - 4, ps.esq.y - 26) : p(ps.dir.x, ps.dir.y + 60), mao: 'borda', giro: rad(l > 0 ? 4 : 174), plano: 'mesa', dobra: l > 0 ? 1 : -1 } });
    const esq = lado(P.idE, P.E, 1), dir = lado(P.idD, P.D, -1);
    encenar(P, cameras(t, [[0, cam(P, 540, 940, 1.12)], [pa - 0.1, cam(P, 540, 930, 1.22), 0.8]]), { atores: [dir, esq], segura: [[esq, 'e'], [esq, 'd'], [dir, 'e'], [dir, 'd']], objetos: () => produto(P, c), frente: () => { for (const [a, l] of [[esq, -1], [dir, 1]] as const) gotas(q.ctx, q.tr, a.s.cabeca.x + l * 130, a.s.cabeca.y - 60, 0.9, ((t * 0.9) % 1) * f, l); }, tremor: 1.6 * f });
  },
};

// ---------- bilhete ----------
const bilhete: AcaoDef = {
  id: 'bilhete', nome: 'Um bilhete no lugar do objeto', minimo: 3.5,
  marcas: (l, d) => ({ pega: 0.55, le: l[0] ? l[0][0] - 0.15 : 1.1, volta: l[0] ? Math.min(d - 0.8, l[0][1] + 0.12) : d - 1.2 }), sons: () => [{ som: 'pano', marca: 'pega', volume: 0.5 }, { som: 'porta-fecha', marca: 'volta', em: 0.25, volume: 0.6 }],
  direcao: (f) => ({ plano: 'Começa no lugar vazio, fecha no bilhete escrito à mão e volta para o rosto.', movimentos: [`${f.dir} vê um papel no lugar ${f.o.replace(/^o /, 'do ').replace(/^a /, 'da ')}.`, `${f.dir} pega o papel com as pontas dos dedos.`, 'A câmera fecha no texto.', `${f.dir} levanta uma sobrancelha.`], olhar: 'Bilhete e depois câmera.', maos: 'Dedos segurando a borda do papel, sem cobrir o texto.', objetoNoInicio: 'Papel sobre o lugar vazio.', objetoNoFim: 'Papel na mão.', posicaoFinal: `${f.dir} com o bilhete na mão.` }),
  desenhar(q) {
    const P = abrir(q), { ctx, tr, t } = q, pg = P.m('pega', 0.55), le = P.m('le', 1.1), vo = P.m('volta', 3), txt = String((q.cena.visual as { params: { bilhete?: string } }).params.bilhete ?? 'Volto já.'), k = faixa(t, pg, pg + 0.4);
    const chao = P.grande ? P.piso - 20 : 1180, pos = levar(p(540, chao), p(P.D.x - 250 * P.esc, P.D.y - 190 * P.esc), k, 20), g = mistura(-0.12, -0.03, k) + Math.sin(t * 3) * 0.008, dD = descanso(P, P.D), mao = p(pos.x + 142, pos.y + 14);
    const dir = pessoa(P, P.idD, { ...P.D, giro: chaves(t, [[0, -0.45], [vo, -0.45], [vo + 0.35, -0.02]]), inclina: chaves(t, [[0, -0.05], [pg, -0.14], [le, -0.04]]), nuque: chaves(t, [[0, 0.4], [le, 0.3], [vo + 0.3, 0]]), olharPara: t < vo + 0.05 ? pos : undefined, olhar: p(0, 0), expr: rosto(t, [0, 'pensativa'], [le, 'concentrada'], [vo - 0.1, 'surpresa', 0.15], [vo + 0.45, 'desconfiada', 0.3]), e: { alvo: t < pg ? levar(dD.e.alvo, mao, faixa(t, 0.1, pg, sai)) : mao, mao: 'borda', giro: rad(182), dobra: -1, plano: 'mesa' }, d: cintura(P.D, P.esc).d });
    encenar(P, cameras(t, [[0, cam(P, 560, 960, 1.12)], [le - 0.3, { x: pos.x, y: pos.y - 6, z: P.grande ? 2.3 : 2.5 }, 0.55], [vo, cam(P, 640, 900, 1.3), 0.55]]), {
      atores: [dir], segura: t >= pg ? [[dir, 'e']] : [], objetos: () => comEstado(ctx, () => { ctx.translate(pos.x, pos.y); ctx.rotate(g); if (k < 1) sombraChao(ctx, 10, 10, 170, 40, 0.25 * (1 - k)); pintar(ctx, tr, () => retangulo(ctx, -160, -110, 320, 220, 6), '#fffbe8', { dentro: () => { ctx.strokeStyle = alfa('#7fb4d6', 0.55); ctx.lineWidth = 2.5; for (let y = -60; y < 110; y += 38) { ctx.beginPath(); ctx.moveTo(-160, y); ctx.lineTo(160, y); ctx.stroke(); } ctx.strokeStyle = alfa('#e7604d', 0.5); ctx.beginPath(); ctx.moveTo(-126, -110); ctx.lineTo(-126, 110); ctx.stroke(); } }); ctx.fillStyle = '#2b3a78'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; const gr = txt.length <= 24, ls = quebrar(txt, gr ? 12 : 21), h = gr ? 76 : 38; ctx.font = `400 ${gr ? 66 : 38}px "Patrick Hand"`; ls.slice(0, gr ? 2 : 5).forEach((s, i) => ctx.fillText(s, -110, (gr ? (ls.length > 1 ? -28 : 14) : -66) + i * h)); }),
    });
  },
};
export function quebrar(s: string, n: number): string[] { const r: string[] = []; let l = ''; for (const w of s.split(' ')) { if (l && (l + ' ' + w).length > n) { r.push(l); l = w; } else l = l ? `${l} ${w}` : w; } if (l) r.push(l); return r; }

export const ACOES_A: AcaoDef[] = [entraInterrompe, improvisoCai, testa, conversa, toma, esconde, radial, sumiu, barulho, flagra, disputa, bilhete];
void centro;
