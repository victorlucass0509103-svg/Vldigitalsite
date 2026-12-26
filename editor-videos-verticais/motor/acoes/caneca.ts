// As cinco cenas de “A caneca pediu demissão”. Cada movimento está preso a uma marca da cena,
// e os sons usam as mesmas marcas: mexer na marca move imagem e áudio juntos.
import { chaves, chavesP, elastico, entra, faixa, janela, mistura, misturaP, p, passa, rad, sai, suave, type P } from '../desenho/base.ts';
import { cozinhaFundo, luminaria, mesaCozinha, sombraObjeto } from '../desenho/cenarios/cozinha.ts';
import {
  type Caneca, type Celular, type Suporte, alcaDaCaneca, batedor, caboBatedor, cenoura, cintilar, desenharCaneca, desenharCelular, desenharSuporte,
  encaixeCelular, gotas, impacto, ovo, pontoCelular, pontosSuporte, tigela,
} from '../desenho/objetos.ts';
import { type Ator, type Camera, type Quadro, atuar, cameras, filmar, marca, rosto } from '../desenho/palco.ts';
import { desenharBraco, desenharCorpo, pontoBoca } from '../desenho/pessoa.ts';
import { v3, type Vista } from '../desenho/volume.ts';

const COR_CANECA = '#ef5a44';
/** Posições conservadas entre os planos. */
const LUGAR = { beto: p(226, 1090), lia: p(858, 1090), tigela: p(930, 1204), apoioCaneca: p(446, 1134), canecaMesa: p(196, 1216), suporte: p(534, 1206) };
const vistaCelular: Vista = { origem: p(604, 1212), giro: rad(26), altura: rad(20), escala: 1 };
const vistaSuporte: Vista = { origem: LUGAR.suporte, giro: rad(18), altura: rad(20), escala: 1 };
const APOIADO = rad(17);

const caneca = (q: Quadro, pos: P, giro = 0, vapor = 1): Caneca => ({ x: pos.x, y: pos.y, escala: 1.08, giro, cafe: 0.95, alca: -1, cor: COR_CANECA, vapor, t: q.t + 3 });

function fundo(q: Quadro, forte = 0) {
  cozinhaFundo(q.ctx, q.tr, q.t);
  luminaria(q.ctx, q.tr, q.t, 540, forte);
}
function ingredientes(q: Quadro, mexe: number) {
  const { ctx, tr, t } = q, T = LUGAR.tigela;
  sombraObjeto(ctx, T.x, T.y + 4, 106); sombraObjeto(ctx, 1040, 1252, 34);
  ovo(ctx, tr, 1016, 1108, 0.9); ovo(ctx, tr, 1048, 1250, 0.95, '#e9bd93');
  tigela(ctx, tr, T.x, T.y, 0.92, t, mexe);
}
const maoNoBatedor = (q: Quadro, mexe: number): P => { const c = caboBatedor(LUGAR.tigela.x, LUGAR.tigela.y, 0.92, q.t, mexe); return p(c.x - 6, c.y + 20); };
const mexerTigela = (q: Quadro, mexe: number, lia: Ator) => {
  batedor(q.ctx, q.tr, LUGAR.tigela.x, LUGAR.tigela.y, 0.92, q.t, mexe);
  desenharBraco(q.ctx, q.tr, lia.s, 'd');
};

// ---------- 1. a mão chega na caneca ----------
export function canecaPegar(q: Quadro) {
  const { ctx, t, tr } = q;
  const pega = marca(q, 'pega', 1.05), esc = marca(q, 'escorrega', 1.8), seg = marca(q, 'segura', 2.2);
  const cPos = chavesP(t, [[pega + 0.22, LUGAR.apoioCaneca], [esc - 0.06, p(440, 1116)], [esc + 0.42, p(352, 1040), sai], [seg + 1, p(344, 1046)]]);
  const cn = caneca(q, cPos, chaves(t, [[esc - 0.05, 0], [esc + 0.3, rad(-9)], [seg + 0.5, rad(3)], [seg + 0.9, 0]]));
  const cel: Celular = {
    base: v3(chaves(t, [[esc, 0], [seg, -14, entra], [seg + 0.5, -14]]), 0, chaves(t, [[esc, 0], [seg, 52, entra], [seg + 0.2, 40, sai], [seg + 0.7, 44]])),
    recuo: chaves(t, [[esc, APOIADO], [seg + 0.02, rad(58), entra], [seg + 0.24, rad(33), passa], [seg + 1.1, rad(29)]]),
    tomba: chaves(t, [[esc, 0], [seg, rad(-13), entra], [seg + 0.26, rad(-7), passa], [seg + 1.1, rad(-6)]]), t: 6,
  };
  const topoCel = pontoCelular(vistaCelular, cel, 0.5, 0.35);
  const mexe = 1 - faixa(t, esc, esc + 0.12);
  const maoB = t < pega ? chavesP(t, [[-0.5, p(196, 980)], [pega, alcaDaCaneca(caneca(q, LUGAR.apoioCaneca)), sai]], 40) : alcaDaCaneca(cn);
  const assusta = faixa(t, esc + 0.12, esc + 0.3);
  const beto = atuar(q, 'p1', {
    ...LUGAR.beto, giro: chaves(t, [[0, 0.42], [pega + 0.2, 0.62], [esc + 0.2, 0.5]]), inclina: chaves(t, [[0, 0.03], [pega, 0.09], [esc, 0.05], [seg, -0.07, sai], [seg + 0.8, -0.03]]),
    nuque: chaves(t, [[0, 0.55], [pega - 0.1, 0.4], [pega + 0.3, 0.05], [esc + 0.15, 0.3]]), amassa: chaves(t, [[esc + 0.1, 0], [seg, -0.1, sai], [seg + 0.35, 0.02], [seg + 0.6, 0]]),
    olharPara: t < pega + 0.12 ? cPos : t < esc + 0.1 ? p(800, 700) : t < seg + 1.0 ? topoCel : p(790, 690),
    expr: rosto(t, [0, 'feliz'], [pega + 0.1, 'radiante', 0.25], [esc + 0.1, 'susto', 0.12], [seg + 0.75, 'sem_graca', 0.3]),
    e: { alvo: p(112, 1100), mao: 'relaxada', giro: rad(70) }, d: { alvo: maoB, mao: t < pega - 0.08 ? 'aberta' : 'segura', giro: chaves(t, [[0, rad(48)], [pega, rad(14)], [esc + 0.3, rad(4)]]), dobra: 1 },
  });
  const maoLia = t < esc + 0.1 ? p(742, 1120) : chavesP(t, [[esc + 0.1, p(742, 1120)], [seg, pontoCelular(vistaCelular, cel, 1.0, 0.42), sai]], 50);
  const lia = atuar(q, 'p2', {
    ...LUGAR.lia, giro: chaves(t, [[0, -0.5], [seg + 0.9, -0.55]]), inclina: chaves(t, [[esc, -0.02], [seg, -0.17, sai], [seg + 0.8, -0.1]]), nuque: chaves(t, [[0, 0.5], [esc + 0.1, 0.3], [seg + 1, 0.05]]),
    amassa: chaves(t, [[esc + 0.06, 0], [esc + 0.24, -0.12, sai], [seg + 0.1, 0.05], [seg + 0.4, 0]]),
    olharPara: t < pega + 0.35 || (t > esc - 0.05 && t < seg + 0.95) ? topoCel : p(330, 720),
    expr: rosto(t, [0, 'concentrada'], [pega + 0.4, 'neutra'], [esc + 0.04, 'susto', 0.1], [seg + 0.9, 'brava', 0.25]),
    e: { alvo: t >= seg ? pontoCelular(vistaCelular, cel, 1.0, 0.42) : maoLia, mao: t < esc + 0.1 ? 'relaxada' : 'borda', giro: chaves(t, [[esc + 0.1, rad(150)], [seg, rad(186)]]), dobra: -1 },
    d: { alvo: maoNoBatedor(q, mexe), mao: 'segura', giro: rad(196), dobra: -1 },
  });
  const cam = cameras(t, [[0, { x: 452, y: 1040, z: 1.62 }], [0.28, { x: 542, y: 922, z: 1.04 }, 0.95], [seg - 0.12, { x: 556, y: 950, z: 1.13 }, 0.4]] as [number, Camera, number?][]);
  filmar(q, cam, () => {
    fundo(q);
    desenharCorpo(ctx, tr, lia.s); desenharCorpo(ctx, tr, beto.s);
    mesaCozinha(ctx, tr);
    cenoura(ctx, tr, 92, 1262, 0.95, rad(-7));
    ingredientes(q, mexe);
    const alto = (LUGAR.apoioCaneca.y - cPos.y) / 120;
    sombraObjeto(ctx, cPos.x, LUGAR.apoioCaneca.y + 4, 84, 0.34 * (1 - Math.min(0.8, alto)));
    sombraObjeto(ctx, vistaCelular.origem.x - 20, 1208, 110, 0.3);
    desenharBraco(ctx, tr, beto.s, 'e');
    desenharBraco(ctx, tr, beto.s, 'd', t < pega - 0.08 ? 'tudo' : 'tras');
    desenharCaneca(ctx, tr, cn);
    const naBorda = t >= esc + 0.1;
    desenharBraco(ctx, tr, lia.s, 'e', naBorda ? 'tras' : 'tudo');
    desenharCelular(ctx, tr, vistaCelular, cel);
    if (naBorda) desenharBraco(ctx, tr, lia.s, 'e', 'frente');
    if (t >= pega - 0.08) desenharBraco(ctx, tr, beto.s, 'd', 'frente');
    mexerTigela(q, mexe, lia);
    // o café pula junto com o susto
    const g = (t - esc - 0.18) / 0.55;
    if (g > 0 && g < 1) for (const [vx, r] of [[-34, 8], [6, 10], [40, 7]]) { ctx.fillStyle = '#5a2c14'; ctx.beginPath(); ctx.arc(cn.x + vx * g, cn.y - 150 - 150 * g + 210 * g * g, r, 0, 7); ctx.fill(); }
    const m = pontoCelular(vistaCelular, cel, 1.02, 0.35);
    impacto(ctx, m.x + 6, m.y, 1, (t - seg) / 0.4, '#fff3c4', '#2a1a2e', 7, -1.9, 0.9);
    gotas(ctx, tr, beto.s.cabeca.x - 118, beto.s.cabeca.y - 70, 1, (t - esc - 0.2) / 0.85, -1);
    gotas(ctx, tr, lia.s.cabeca.x + 150, lia.s.cabeca.y - 60, 1, (t - esc - 0.12) / 0.85, 1);
  }, 7 * janela(t, seg - 0.02, seg + 0.02, seg + 0.05, seg + 0.3) + assusta * 0);
}

// ---------- 2. "se tirar a caneca, cai a receita" ----------
export function canecaReceita(q: Quadro) {
  const { ctx, t, tr } = q;
  const olham = marca(q, 'olham', 1.9), pousa = marca(q, 'pousa', 2.55);
  const cel: Celular = { base: v3(-14, 0, 44), recuo: chaves(t, [[0, rad(29)], [0.5, rad(17)]]), tomba: chaves(t, [[0, rad(-6)], [0.5, rad(-2)]]) + Math.sin(t * 7) * 0.004, t: 6 };
  const topo = pontoCelular(vistaCelular, cel, 0.5, 0.35);
  const cPos = chavesP(t, [[0, p(344, 1046)], [olham + 0.12, p(344, 1046)], [pousa, LUGAR.canecaMesa, suave]], 24);
  const cn = caneca(q, cPos, chaves(t, [[olham, 0], [olham + 0.3, rad(-3)], [pousa, 0]]));
  // Lia aponta a caneca e depois o celular, seguindo a própria frase
  const ap = chavesP(t, [[0, p(790, 1040)], [0.34, p(690, 948), sai], [0.98, p(682, 944)], [1.2, p(742, 905), sai], [1.62, p(760, 1010), entra], [olham + 0.1, p(764, 1014)], [olham + 0.5, p(812, 1076)]], 14);
  const beto = atuar(q, 'p1', {
    ...LUGAR.beto, giro: chaves(t, [[0, 0.5], [olham - 0.1, 0.55], [pousa, 0.4]]), inclina: chaves(t, [[0, -0.03], [olham, 0.02], [pousa, 0.03]]), nuque: chaves(t, [[0, 0.05], [olham - 0.15, 0.05], [olham + 0.1, 0.42]]),
    olharPara: t < olham - 0.2 ? p(790, 690) : t < pousa - 0.32 || t > pousa + 0.18 ? topo : cPos,
    expr: rosto(t, [0, 'sem_graca'], [olham - 0.1, 'preocupada', 0.25]),
    e: { alvo: p(112, 1100), mao: 'relaxada', giro: rad(70) }, d: { alvo: alcaDaCaneca(cn), mao: 'segura', giro: rad(6), dobra: 1 },
  }, { piscaForcada: janela(t, olham + 0.42, olham + 0.47, olham + 0.5, olham + 0.6) });
  const lia = atuar(q, 'p2', {
    ...LUGAR.lia, giro: chaves(t, [[0, -0.55], [olham - 0.1, -0.5]]), inclina: chaves(t, [[0, -0.1], [olham, -0.06]]) + Math.sin(t * 9) * 0.006, nuque: chaves(t, [[0, 0.05], [olham - 0.1, 0.05], [olham + 0.15, 0.45]]),
    olharPara: t < 0.95 ? p(300, 760) : t < 1.35 ? topo : t < olham - 0.12 ? p(300, 720) : topo,
    expr: rosto(t, [0, 'brava'], [1.1, 'preocupada', 0.25], [olham, 'triste', 0.3]),
    e: { alvo: pontoCelular(vistaCelular, cel, 1.0, 0.42), mao: 'borda', giro: rad(186), dobra: -1 },
    d: { alvo: ap, mao: t < 1.06 ? 'aponta' : t < olham + 0.2 ? 'aberta' : 'relaxada', giro: chaves(t, [[0.1, rad(206)], [0.4, rad(176)], [1.0, rad(176)], [1.24, rad(206)], [1.62, rad(150)], [olham + 0.5, rad(120)]]), dobra: -1 },
  }, { piscaForcada: janela(t, olham + 0.42, olham + 0.47, olham + 0.5, olham + 0.6) });
  filmar(q, cameras(t, [[0, { x: 556, y: 950, z: 1.13 }], [0.1, { x: 560, y: 955, z: 1.2 }, 2.6]]), () => {
    fundo(q);
    desenharCorpo(ctx, tr, lia.s); desenharCorpo(ctx, tr, beto.s);
    mesaCozinha(ctx, tr);
    cenoura(ctx, tr, 92, 1262, 0.95, rad(-7));
    ingredientes(q, 0); batedor(ctx, tr, LUGAR.tigela.x, LUGAR.tigela.y, 0.92, 0, 0);
    sombraObjeto(ctx, cPos.x, LUGAR.canecaMesa.y + 4, 84, 0.34 * faixa(t, olham + 0.2, pousa));
    sombraObjeto(ctx, 584, 1208, 110, 0.3);
    desenharBraco(ctx, tr, beto.s, 'e'); desenharBraco(ctx, tr, beto.s, 'd', 'tras');
    desenharCaneca(ctx, tr, cn);
    desenharBraco(ctx, tr, beto.s, 'd', 'frente');
    desenharBraco(ctx, tr, lia.s, 'e', 'tras');
    desenharCelular(ctx, tr, vistaCelular, cel);
    desenharBraco(ctx, tr, lia.s, 'e', 'frente');
    desenharBraco(ctx, tr, lia.s, 'd');
  });
}

// ---------- 3. abre o suporte e encaixa ----------
export function canecaSuporte(q: Quadro) {
  const { ctx, t, tr } = q;
  const tira = marca(q, 'tira', 0.25), pousa = marca(q, 'pousa', 1.1), abre = marca(q, 'abre', 1.35), aberto = marca(q, 'aberto', 2.3), encaixa = marca(q, 'encaixa', 3.45);
  const inclina = rad(30);
  const s: Suporte = { abre: faixa(t, abre, aberto, passa), inclina };
  const org = chavesP(t, [[tira, p(236, 1040)], [pousa - 0.1, p(540, 1180)], [pousa, LUGAR.suporte, entra]], 70);
  const v: Vista = { ...vistaSuporte, origem: org, escala: chaves(t, [[tira, 0.55], [pousa - 0.15, 1]]) };
  const ps = pontosSuporte(v, s);
  const noLugar = encaixeCelular(s);
  const vai = faixa(t, aberto + 0.12, encaixa, suave);
  // o celular sai da mão da Lia e entra nos ganchos sem perder a orientação
  const deP = p(vistaCelular.origem.x + chaves(t, [[0, 0], [tira + 0.45, 134]]), vistaCelular.origem.y - 8);
  const orgCel = misturaP(deP, org, vai);
  const vCel: Vista = { origem: p(orgCel.x, orgCel.y - Math.sin(vai * Math.PI) * 74), giro: mistura(vistaCelular.giro, v.giro, vai), altura: rad(20), escala: 1 };
  const cel: Celular = { base: v3(mistura(0, noLugar.base.x, vai), mistura(0, noLugar.base.y, vai) + 46 * janela(t, aberto + 0.3, encaixa - 0.35, encaixa - 0.16, encaixa, suave), mistura(0, noLugar.base.z, vai)), recuo: mistura(rad(15), noLugar.recuo, vai), tomba: 0, t: 6 + t * 0.2 };
  const topo = pontoCelular(vCel, cel, 0.5, 0.4);
  const solto = faixa(t, encaixa + 0.18, encaixa + 0.6);
  const mostraSup = t > tira;
  const maoD = t < tira ? chavesP(t, [[-0.4, p(300, 1130)], [tira, p(262, 1050)]]) : t < pousa ? misturaP(ps.baseD, ps.apoioTopo, faixa(t, pousa - 0.4, pousa)) : ps.apoioTopo;
  const beto = atuar(q, 'p1', {
    ...LUGAR.beto, x: LUGAR.beto.x + chaves(t, [[pousa - 0.4, 0], [abre, 34], [encaixa + 0.3, 34], [encaixa + 0.8, 0]]), giro: 0.5, inclina: chaves(t, [[0, 0.02], [pousa, 0.13], [aberto, 0.08], [encaixa + 0.4, 0.03]]), nuque: chaves(t, [[0, 0.3], [pousa, 0.6], [encaixa + 0.2, 0.35]]),
    olharPara: t < tira + 0.2 ? p(262, 1080) : t < aberto + 0.1 ? ps.apoioTopo : topo,
    expr: rosto(t, [0, 'pensativa'], [0.12, 'convencida', 0.2], [abre, 'concentrada'], [encaixa + 0.1, 'feliz', 0.25]),
    e: { alvo: chavesP(t, [[pousa - 0.3, p(112, 1100)], [abre, ps.baseE], [aberto + 0.35, ps.baseE], [aberto + 0.8, p(120, 1104)]]), mao: t > pousa - 0.1 && t < aberto + 0.35 ? 'plana' : 'relaxada', giro: t > pousa - 0.1 && t < aberto + 0.35 ? rad(8) : rad(60) },
    d: { alvo: t < aberto + 0.12 ? maoD : chavesP(t, [[aberto + 0.12, ps.apoioTopo], [aberto + 0.6, p(392, 1128)]], 30), mao: t < tira ? 'relaxada' : t < aberto + 0.1 ? 'pinca' : 'relaxada', giro: t < aberto + 0.1 ? chaves(t, [[tira, rad(60)], [pousa, rad(42)], [aberto, rad(12)]]) : undefined, dobra: 1 },
  });
  const bordaCel = pontoCelular(vCel, cel, 1.0, 0.45);
  const lia = atuar(q, 'p2', {
    ...LUGAR.lia, giro: -0.5, inclina: chaves(t, [[0, -0.05], [aberto, -0.07], [encaixa, -0.13], [encaixa + 0.6, -0.04]]), nuque: chaves(t, [[0, 0.4], [encaixa, 0.45], [encaixa + 0.6, 0.3]]),
    olharPara: t < tira + 0.25 ? topo : t < aberto ? ps.apoioTopo : topo,
    expr: rosto(t, [0, 'triste'], [tira + 0.3, 'pensativa'], [abre + 0.45, 'surpresa', 0.2], [aberto + 0.25, 'concentrada'], [encaixa + 0.12, 'radiante', 0.25]),
    e: { alvo: misturaP(bordaCel, p(764, 1104), solto), mao: solto < 0.12 ? 'borda' : 'relaxada', giro: solto < 0.12 ? rad(188) : undefined, dobra: -1 },
    d: { alvo: p(1000, 1110), mao: 'relaxada', giro: rad(110) },
  });
  const cam = cameras(t, [[0, { x: 520, y: 965, z: 1.16 }], [0.35, { x: 520, y: 1056, z: 1.52 }, 0.75], [encaixa - 0.5, { x: 552, y: 1016, z: 1.62 }, 0.5], [encaixa + 0.38, { x: 542, y: 930, z: 1.08 }, 0.75]]);
  filmar(q, cam, () => {
    fundo(q);
    desenharCorpo(ctx, tr, lia.s); desenharCorpo(ctx, tr, beto.s);
    if (mostraSup && t < tira + 0.22) { /* ainda saindo do bolso */ }
    mesaCozinha(ctx, tr);
    cenoura(ctx, tr, 92, 1262, 0.95, rad(-7));
    ingredientes(q, 0); batedor(ctx, tr, LUGAR.tigela.x, LUGAR.tigela.y, 0.92, 0, 0);
    sombraObjeto(ctx, LUGAR.canecaMesa.x, LUGAR.canecaMesa.y + 4, 84); desenharCaneca(ctx, tr, caneca(q, LUGAR.canecaMesa));
    desenharBraco(ctx, tr, beto.s, 'e');
    if (mostraSup) sombraObjeto(ctx, org.x, LUGAR.suporte.y + 22, 150, 0.36 * faixa(t, pousa - 0.4, pousa));
    const emMao = t < aberto + 0.12;
    if (!emMao) desenharBraco(ctx, tr, beto.s, 'd');
    const comCel = vai > 0.6;
    const celular = () => {
      if (solto < 0.12) desenharBraco(ctx, tr, lia.s, 'e', 'tras');
      desenharCelular(ctx, tr, vCel, cel);
      if (solto < 0.12) desenharBraco(ctx, tr, lia.s, 'e', 'frente');
    };
    if (!comCel) sombraObjeto(ctx, deP.x, deP.y - 2, 100, 0.28 * (1 - vai));
    if (mostraSup) {
      if (emMao) desenharBraco(ctx, tr, beto.s, 'd', 'tras');
      desenharSuporte(ctx, tr, v, s, comCel ? celular : undefined);
      if (emMao) desenharBraco(ctx, tr, beto.s, 'd', 'frente');
    } else desenharBraco(ctx, tr, beto.s, 'd');
    if (!comCel) celular();
    if (solto >= 0.12) desenharBraco(ctx, tr, lia.s, 'e');
    desenharBraco(ctx, tr, lia.s, 'd');
    // a trava que abriu e o clique do encaixe
    impacto(ctx, ps.dobradica.x, ps.dobradica.y, 0.62, (t - aberto + 0.06) / 0.32, '#fff3c4', '#2a1a2e', 6, -2.9, -0.25);
    const e = pontoCelular(vCel, cel, 0.5, 1);
    impacto(ctx, e.x, e.y + 6, 1, (t - encaixa) / 0.42, '#fff3c4', '#2a1a2e', 9, -Math.PI * 1.04, 0.04);
    for (const [u, w, r, d] of [[0.02, 0.06, 30, 0.1], [1, 0.16, 22, 0.24], [0.86, -0.04, 34, 0.38]]) { const c = pontoCelular(vCel, cel, u, w); cintilar(ctx, c.x, c.y, r * passa(faixa(t, encaixa + d, encaixa + d + 0.25)), janela(t, encaixa + d, encaixa + d + 0.12, encaixa + d + 0.3, encaixa + d + 0.6)); }
  }, 3 * janela(t, encaixa, encaixa + 0.02, encaixa + 0.04, encaixa + 0.18) + 2.4 * janela(t, pousa, pousa + 0.02, pousa + 0.04, pousa + 0.14));
}

// ---------- 4. o reflexo sai da tela ----------
export function canecaReflexo(q: Quadro) {
  const { ctx, t, tr } = q;
  const inicio = marca(q, 'inclina', 1.75), limpo = marca(q, 'limpo', 2.75), leem = marca(q, 'leem', 3.0);
  const k = faixa(t, inicio, limpo, suave);
  const s: Suporte = { abre: 1, inclina: mistura(rad(30), rad(9), k) + rad(1.6) * janela(t, limpo, limpo + 0.08, limpo + 0.1, limpo + 0.3) };
  const v = vistaSuporte, noLugar = encaixeCelular(s);
  // a mesma inclinação que move a peça tira o reflexo da tela
  const cel: Celular = { ...noLugar, tomba: 0, t: 7 + t * 0.35, reflexo: faixa(t, -0.4, 0.22) * (1 - faixa(k, 0.55, 0.98)), reflexoPos: mistura(0.52, -0.05, k) + Math.sin(t * 1.4) * 0.012 };
  const topo = pontoCelular(v, cel, 0.5, 0.45), pegada = pontoCelular(v, cel, 0.0, 0.5);
  const chega = faixa(t, inicio - 0.55, inicio - 0.06, sai), larga = faixa(t, limpo + 0.1, limpo + 0.5);
  const maoD = misturaP(misturaP(p(392, 1128), pegada, chega), p(330, 1120), larga);
  const segura = chega > 0.9 && larga < 0.1;
  const beto = atuar(q, 'p1', {
    ...LUGAR.beto, x: LUGAR.beto.x + chaves(t, [[inicio - 0.5, 0], [inicio, 30], [limpo + 0.2, 26]]), giro: 0.52, inclina: chaves(t, [[0, 0.03], [inicio, 0.09], [leem, 0.13]]), nuque: chaves(t, [[0, 0.25], [inicio, 0.35], [leem, 0.3]]),
    olharPara: t < 0.55 ? topo : t < inicio - 0.62 ? p(770, 690) : t < inicio ? pegada : topo,
    expr: rosto(t, [0, 'neutra'], [0.5, 'pensativa'], [inicio - 0.5, 'concentrada'], [limpo, 'feliz', 0.3]),
    e: { alvo: p(120, 1104), mao: 'relaxada', giro: rad(64) }, d: { alvo: maoD, mao: segura ? 'pinca' : 'relaxada', giro: segura ? rad(-6) : undefined, dobra: 1 },
  });
  const cobre = janela(t, 0.05, 0.4, inicio + 0.35, limpo + 0.1);
  const lia = atuar(q, 'p2', {
    ...LUGAR.lia, x: LUGAR.lia.x - chaves(t, [[limpo, 0], [leem + 0.3, 26]]), giro: chaves(t, [[0, -0.5], [0.3, -0.34], [limpo, -0.52]]), inclina: chaves(t, [[0, -0.03], [0.3, 0.07], [inicio + 0.4, 0.04], [leem, -0.14]]), nuque: chaves(t, [[0, 0.3], [0.3, -0.05], [leem, 0.32]]),
    olharPara: topo, expr: rosto(t, [0, 'neutra'], [0.08, 'apertada', 0.22], [limpo - 0.2, 'surpresa', 0.2], [leem, 'feliz', 0.25]),
    e: { alvo: misturaP(p(770, 1106), p(748, 640), cobre), mao: 'aberta', giro: mistura(rad(150), rad(-118), cobre), dobra: -1 },
    d: { alvo: p(1000, 1110), mao: 'relaxada', giro: rad(110) },
  });
  const cam = cameras(t, [[0, { x: 546, y: 926, z: 1.1 }], [inicio - 0.6, { x: 548, y: 968, z: 1.42 }, 0.7], [leem, { x: 546, y: 930, z: 1.16 }, 0.7]]);
  filmar(q, cam, () => {
    fundo(q, 0.8 * (1 - k));
    desenharCorpo(ctx, tr, lia.s); desenharCorpo(ctx, tr, beto.s);
    mesaCozinha(ctx, tr);
    // feixe da luminária até a tela
    const r = cel.reflexo ?? 0;
    if (r > 0.02) {
      const a = pontoCelular(v, cel, 0.05, 0.1), b = pontoCelular(v, cel, 0.95, 0.5);
      const g = ctx.createLinearGradient(540, 160, topo.x, topo.y); g.addColorStop(0, `rgba(255,243,184,${0.5 * r})`); g.addColorStop(1, `rgba(255,243,184,${0.12 * r})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(470, 160); ctx.lineTo(610, 160); ctx.lineTo(b.x, b.y); ctx.lineTo(a.x, a.y); ctx.closePath(); ctx.fill();
    }
    cenoura(ctx, tr, 92, 1262, 0.95, rad(-7));
    ingredientes(q, 0); batedor(ctx, tr, LUGAR.tigela.x, LUGAR.tigela.y, 0.92, 0, 0);
    sombraObjeto(ctx, LUGAR.canecaMesa.x, LUGAR.canecaMesa.y + 4, 84); desenharCaneca(ctx, tr, caneca(q, LUGAR.canecaMesa));
    desenharBraco(ctx, tr, beto.s, 'e');
    sombraObjeto(ctx, LUGAR.suporte.x, LUGAR.suporte.y + 22, 150, 0.36);
    desenharBraco(ctx, tr, beto.s, 'd', segura ? 'tras' : 'tudo');
    desenharSuporte(ctx, tr, v, s, () => desenharCelular(ctx, tr, v, cel));
    if (segura) desenharBraco(ctx, tr, beto.s, 'd', 'frente');
    desenharBraco(ctx, tr, lia.s, 'e'); desenharBraco(ctx, tr, lia.s, 'd');
    if (r > 0.3) { const c = pontoCelular(v, cel, 0.62, 0.42); cintilar(ctx, c.x, c.y, 84 + Math.sin(t * 9) * 12, r * 0.9, '#fffbe0'); }
    for (const [u, w, d] of [[0.04, 0.05, 0], [0.98, 0.3, 0.12]]) { const c = pontoCelular(v, cel, u, w); cintilar(ctx, c.x, c.y, 30, janela(t, limpo + d, limpo + d + 0.1, limpo + d + 0.25, limpo + d + 0.5)); }
  });
}

// ---------- 5. a caneca só trabalha com café ----------
export function canecaGole(q: Quadro) {
  const { ctx, t, tr } = q;
  const pega = marca(q, 'pega', 0.55), gole = marca(q, 'gole', 1.2), fim = marca(q, 'fim_gole', 1.75), brinde = marca(q, 'brinde', 2.0);
  const s: Suporte = { abre: 1, inclina: rad(9) }, v = vistaSuporte;
  const cel: Celular = { ...encaixeCelular(s), t: 8.4 + t * 0.2 }, topo = pontoCelular(v, cel, 0.5, 0.45);
  const bebendo = janela(t, gole - 0.22, gole, fim, fim + 0.24);
  // primeiro resolve o rosto; a caneca vai exatamente até a boca
  const corpo = {
    ...LUGAR.beto, giro: chaves(t, [[0, 0.5], [pega, 0.2], [gole - 0.2, 0.3], [fim + 0.2, 0.34], [brinde + 0.4, 0.12]]), inclina: chaves(t, [[0, 0.04], [pega, -0.02], [gole, -0.08], [fim, -0.09], [brinde, 0.02]]),
    nuque: chaves(t, [[0, 0.2], [pega, 0.45], [gole, -0.35], [fim, -0.45], [brinde, 0.02]]), amassa: chaves(t, [[fim, 0], [fim + 0.18, -0.05], [brinde + 0.2, 0]]),
  };
  const previa = atuar(q, 'p1', corpo);
  const boca = pontoBoca(previa.s);
  const naBoca = p(boca.x + 62, boca.y + 118);
  const alto = p(316, 964);
  const cPos = chavesP(t, [[pega + 0.05, LUGAR.canecaMesa], [gole - 0.08, naBoca, suave], [fim + 0.02, naBoca], [brinde + 0.12, alto, suave], [q.dur - 0.7, alto], [q.dur - 0.35, p(328, 928), passa]], 20);
  const cn = { ...caneca(q, cPos, chaves(t, [[pega, 0], [gole - 0.1, rad(-10)], [gole + 0.1, rad(-46)], [fim, rad(-52)], [brinde, 0], [q.dur - 0.7, 0], [q.dur - 0.4, rad(5), passa]]), 1 - bebendo), alca: -1 as const, cafe: chaves(t, [[gole, 0.95], [fim, 0.6]]) };
  const falando = t > brinde - 0.1;
  const beto = atuar(q, 'p1', {
    ...corpo, olharPara: t < 0.28 ? p(770, 690) : t < gole - 0.2 ? cPos : falando ? (t < brinde + 1.0 ? p(780, 700) : p(560, 800)) : p(boca.x + 60, boca.y + 90),
    expr: rosto(t, [0, 'neutra'], [0.3, 'feliz', 0.2], [gole - 0.1, 'satisfeita', 0.16], [fim + 0.12, 'aliviada', 0.2], [brinde + 0.1, 'convencida', 0.25], [q.dur - 0.8, 'radiante', 0.3]),
    pisca: janela(t, q.dur - 0.6, q.dur - 0.52, q.dur - 0.3, q.dur - 0.2) * 0,
    e: { alvo: chavesP(t, [[0, p(120, 1104)], [pega, alcaDaCaneca(caneca(q, LUGAR.canecaMesa)), sai], [pega + 0.05, alcaDaCaneca(caneca(q, LUGAR.canecaMesa))]]), mao: 'relaxada' },
    d: { alvo: p(330, 1120), mao: 'relaxada' },
  });
  // a mão esquerda pega a asa e não solta mais
  const mao = t < pega ? chavesP(t, [[0, p(120, 1104)], [pega, alcaDaCaneca(cn), sai]], 30) : alcaDaCaneca(cn);
  const b2 = atuar(q, 'p1', { ...beto.s.pose, x: corpo.x, y: LUGAR.beto.y, giro: corpo.giro, nuque: corpo.nuque, inclina: corpo.inclina, amassa: corpo.amassa, expr: beto.s.pose.expr, tomba: 0, balanco: 0, fala: null,
    e: { alvo: mao, mao: t < pega - 0.06 ? 'aberta' : 'segura', giro: chaves(t, [[0, rad(60)], [pega, rad(18)], [gole, rad(-34)], [fim, rad(-40)], [brinde, rad(6)]]), dobra: 1 },
    d: { alvo: p(322, 1124), mao: 'relaxada', dobra: 1 } });
  const ri = faixa(t, brinde + 1.15, brinde + 1.4);
  const lia = atuar(q, 'p2', {
    ...LUGAR.lia, x: LUGAR.lia.x - 14, giro: chaves(t, [[0, -0.5], [q.dur - 0.9, -0.42]]), inclina: chaves(t, [[0, -0.09], [pega, -0.05], [brinde + 1.2, 0.03]]) + Math.sin(t * 15) * 0.012 * ri, nuque: chaves(t, [[0, 0.1], [brinde + 1.2, -0.12]]) + Math.sin(t * 15) * 0.05 * ri,
    olharPara: t < gole - 0.3 ? p(260, 720) : cPos, expr: rosto(t, [0, 'desconfiada'], [gole, 'pensativa', 0.25], [brinde + 1.1, 'radiante', 0.25]),
    e: { alvo: chavesP(t, [[0, p(700, 960)], [0.12, p(660, 930)], [0.9, p(668, 940)], [1.25, p(770, 1106)]], 10), mao: t < 1.0 ? 'aponta' : 'relaxada', giro: t < 1.0 ? rad(172) : undefined, dobra: -1 },
    d: { alvo: chavesP(t, [[brinde + 1.1, p(1000, 1110)], [brinde + 1.4, p(960, 1000), sai]]), mao: 'relaxada', giro: rad(110) },
  });
  const cam = cameras(t, [[0, { x: 546, y: 930, z: 1.12 }], [pega, { x: 430, y: 850, z: 1.36 }, 0.7], [brinde - 0.1, { x: 516, y: 916, z: 1.14 }, 0.7], [q.dur - 0.95, { x: 492, y: 922, z: 1.2 }, 0.85]]);
  filmar(q, cam, () => {
    fundo(q);
    desenharCorpo(ctx, tr, lia.s); desenharCorpo(ctx, tr, b2.s);
    mesaCozinha(ctx, tr);
    cenoura(ctx, tr, 92, 1262, 0.95, rad(-7));
    ingredientes(q, 0); batedor(ctx, tr, LUGAR.tigela.x, LUGAR.tigela.y, 0.92, 0, 0);
    sombraObjeto(ctx, LUGAR.canecaMesa.x, LUGAR.canecaMesa.y + 4, 84, 0.34 * (1 - faixa(t, pega, pega + 0.3)));
    sombraObjeto(ctx, LUGAR.suporte.x, LUGAR.suporte.y + 22, 150, 0.36);
    desenharSuporte(ctx, tr, v, s, () => desenharCelular(ctx, tr, v, cel));
    desenharBraco(ctx, tr, lia.s, 'e'); desenharBraco(ctx, tr, lia.s, 'd');
    desenharBraco(ctx, tr, b2.s, 'd');
    const pegou = t >= pega - 0.06;
    desenharBraco(ctx, tr, b2.s, 'e', pegou ? 'tras' : 'tudo');
    desenharCaneca(ctx, tr, cn);
    if (pegou) desenharBraco(ctx, tr, b2.s, 'e', 'frente');
    for (const [dx, dy, d] of [[-92, -150, 0], [96, -128, 0.12], [70, -10, 0.24]]) cintilar(ctx, cPos.x + dx, cPos.y + dy, 30, janela(t, q.dur - 0.75 + d, q.dur - 0.62 + d, q.dur - 0.4 + d, q.dur - 0.1 + d));
    void topo; void elastico;
  });
}
