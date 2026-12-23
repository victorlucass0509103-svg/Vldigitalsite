// Ferramentas de desenho: tudo vira adesivo, com contorno branco de papel recortado.
const TINTA = '#231942';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cor = (c, padrao) => /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : padrao;

// k desenha formas; com halo=true elas engordam e ficam brancas.
function pincel(halo, borda) {
  const b = halo ? `stroke="#fff" stroke-width="${borda * 2}" stroke-linejoin="round" ` : '';
  const f = c => halo ? '#fff' : c;
  return {
    halo,
    f: (d, c) => `<path d="${d}" ${b}fill="${f(c)}"/>`,
    l: (d, c, w = 8) => `<path d="${d}" fill="none" stroke="${f(c)}" stroke-width="${halo ? w + borda * 2 : w}" stroke-linecap="round" stroke-linejoin="round"/>`,
    c: (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" ${b}fill="${f(c)}"/>`,
    e: (x, y, rx, ry, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${b}fill="${f(c)}"/>`,
    r: (x, y, w, h, rx, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ${b}fill="${f(c)}"/>`,
    so: s => halo ? '' : s,
  };
}
const adesivo = (fn, borda = 13) =>
  `<g transform="translate(0 ${borda})" opacity=".17"><g style="filter:brightness(0)">${fn(pincel(true, borda))}</g></g>${fn(pincel(true, borda))}${fn(pincel(false, borda))}`;

// ---------- ícones, caixa 100 x 100 ----------
const CORACAO = 'M50 88C10 58 6 40 10 27 16 8 40 8 50 28 60 8 84 8 90 27 94 40 90 58 50 88Z';
const dente = (k, c) => k.f('M50 20C38 6 10 8 12 38 13 54 20 60 24 78 27 96 38 96 41 80 43 68 45 62 50 62 55 62 57 68 59 80 62 96 73 96 76 78 80 60 87 54 88 38 90 8 62 6 50 20Z', k.halo ? c : c)
  + k.so(k.l('M50 20C38 6 10 8 12 38 13 54 20 60 24 78 27 96 38 96 41 80 43 68 45 62 50 62 55 62 57 68 59 80 62 96 73 96 76 78 80 60 87 54 88 38 90 8 62 6 50 20Z', TINTA, 5) + k.l('M24 34Q24 22 34 20', '#ffffffcc', 6));
const ICONES = {
  coracao: k => k.f(CORACAO, '#ff4d6d'),
  coracao_partido: k => k.f(CORACAO, '#ff4d6d') + k.so(k.l('M52 24 40 44 58 54 46 80', '#fff', 7)),
  nuvem: k => k.f('M24 62a18 18 0 0 1 2-36 26 26 0 0 1 48-4 20 20 0 0 1 4 40Z', '#8fa3c7') + k.l('M30 76l-5 14', '#4f9dff', 7) + k.l('M52 76l-5 14', '#4f9dff', 7) + k.l('M74 76l-5 14', '#4f9dff', 7),
  raio: k => k.f('M58 4 18 56h26l-8 40 44-56H52Z', '#ffc21a'),
  gota: k => k.f('M50 6C70 36 82 50 82 66a32 30 0 0 1-64 0C18 50 30 36 50 6Z', '#3fa7ff') + k.so(k.l('M34 66q2 12 12 16', '#d6eeff', 7)),
  folha: k => k.f('M16 84C4 34 40 8 90 12 92 62 66 96 16 84Z', '#34b56a') + k.so(k.l('M20 80 66 36', '#1b7f45', 6)),
  estrela: k => k.f('M50 6 63 36 95 39 71 60 78 92 50 75 22 92 29 60 5 39 37 36Z', '#ffc21a'),
  relogio: k => k.c(50, 50, 42, '#ff7a59') + k.so(k.c(50, 50, 31, '#fff') + k.l('M50 30V52L64 60', TINTA, 7)),
  dinheiro: k => k.r(4, 24, 92, 54, 9, '#34b56a') + k.so(k.c(50, 51, 17, '#bdf3d1') + k.l('M50 41V61', '#1b7f45', 7) + k.c(17, 51, 5, '#bdf3d1') + k.c(83, 51, 5, '#bdf3d1')),
  escudo: k => k.f('M50 6 88 20V48C88 72 70 88 50 96 30 88 12 72 12 48V20Z', '#4c7dff') + k.so(k.l('M32 50 45 63 69 36', '#fff', 10)),
  check: k => k.c(50, 50, 44, '#22b573') + k.so(k.l('M29 52 44 67 72 36', '#fff', 12)),
  xis: k => k.c(50, 50, 44, '#e8304a') + k.so(k.l('M34 34 66 66M66 34 34 66', '#fff', 12)),
  fogo: k => k.f('M52 4C60 28 86 38 84 64A34 32 0 0 1 16 64C16 46 28 40 30 24 40 30 42 38 42 44 52 34 54 20 52 4Z', '#ff6a2b') + k.so(k.f('M50 50C64 62 66 70 64 78A15 14 0 0 1 36 78C36 68 46 64 50 50Z', '#ffd23e')),
  gelo: k => k.l('M50 8V92M14 29 86 71M86 29 14 71', '#4fb8ff', 10) + k.l('M38 16 50 26 62 16M38 84 50 74 62 84', '#4fb8ff', 8),
  bateria: k => k.r(6, 28, 78, 46, 11, TINTA) + k.r(86, 41, 9, 20, 4, TINTA) + k.so(k.r(14, 36, 50, 30, 5, '#3fd47f')),
  caminhao: k => k.r(2, 24, 58, 44, 6, '#ff7a59') + k.f('M62 38H82L98 54V68H62Z', '#4c7dff') + k.c(24, 74, 11, TINTA) + k.c(78, 74, 11, TINTA),
  presente: k => k.r(12, 42, 76, 50, 6, '#8a5bff') + k.r(6, 28, 88, 20, 6, '#a884ff') + k.so(k.r(43, 28, 14, 64, 0, '#ffcb2e')) + k.l('M50 27C30 6 18 20 50 27 82 20 70 6 50 27', '#ffcb2e', 8),
  lupa: k => k.l('M64 64 90 90', TINTA, 15) + k.c(42, 42, 34, TINTA) + k.so(k.c(42, 42, 23, '#c9ecff')),
  polegar: k => k.f('M34 44 50 8C62 8 64 18 60 36H86C94 36 95 44 93 50L85 82C83 88 80 90 74 90H34Z', '#ffc21a') + k.r(8, 42, 20, 50, 5, '#4c7dff'),
  interrogacao: k => k.c(50, 50, 44, '#8a5bff') + k.so(k.l('M36 38C36 20 66 22 64 40 63 50 50 50 50 62', '#fff', 10) + k.c(50, 77, 6.5, '#fff')),
  ideia: k => k.f('M50 6A34 34 0 0 1 68 68V76H32V68A34 34 0 0 1 50 6Z', '#ffd23e') + k.r(34, 80, 32, 13, 6, '#8fa3c7'),
  brilho: k => k.f('M42 10C46 38 54 46 82 50 54 54 46 62 42 90 38 62 30 54 2 50 30 46 38 38 42 10Z', '#ffc21a') + k.f('M82 6C84 18 87 21 98 23 87 25 84 28 82 40 80 28 77 25 66 23 77 21 80 18 82 6Z', '#ff7a59'),
  casa: k => k.f('M50 8 96 48H84V92H16V48H4Z', '#ff7a59') + k.so(k.r(40, 58, 20, 34, 4, '#fff')),
  pata: k => k.e(50, 68, 26, 21, '#a4683c') + k.e(20, 45, 10, 14, '#a4683c') + k.e(39, 25, 10, 15, '#a4683c') + k.e(62, 25, 10, 15, '#a4683c') + k.e(81, 45, 10, 14, '#a4683c'),
  sono: k => k.l('M10 52H44L10 90H44', '#4c7dff', 11) + k.l('M58 12H86L58 42H86', '#4c7dff', 9),
  carrinho: k => k.l('M6 16H20L32 64H78L90 30H26', '#ff5a36', 10) + k.c(38, 82, 9, TINTA) + k.c(72, 82, 9, TINTA),
  tomada: k => k.l('M34 8V30M66 8V30', TINTA, 10) + k.f('M20 30H80V46A30 28 0 0 1 20 46Z', '#4c7dff') + k.l('M50 74V94', TINTA, 10),
  dente: k => dente(k, '#ffffff'),
  dente_amarelo: k => dente(k, '#ffe27a'),
  escova: k => k.r(4, 52, 92, 16, 8, '#8a5bff') + k.r(8, 30, 34, 24, 4, '#7fd6ff') + k.so(k.l('M17 34V50M25 34V50M33 34V50', '#3fa7ff', 4)),
  cafe: k => k.l('M74 48H82C96 48 94 72 74 72', '#ff7a59', 9) + k.f('M14 38H78V68C78 84 68 92 56 92H36C24 92 14 84 14 68Z', '#ff7a59') + k.so(k.e(46, 40, 30, 7, '#5a3320')) + k.l('M34 24Q28 16 34 6M54 24Q48 16 54 6', '#8fa3c7', 6),
  camera: k => k.f('M30 26 38 14H62L70 26H94V84H6V26Z', '#2c3563') + k.so(k.c(50, 54, 21, '#fff') + k.c(50, 54, 14, '#4c7dff') + k.c(80, 38, 5, '#ffcb2e')),
  peso: k => k.l('M24 50H76', TINTA, 12) + k.r(8, 24, 18, 52, 7, '#e8304a') + k.r(74, 24, 18, 52, 7, '#e8304a'),
};
const icone = (nome, t = 100, borda = 7) =>
  `<svg width="${t}" height="${t}" viewBox="0 0 100 100" style="overflow:visible;flex:none">${adesivo(ICONES[nome] || ICONES.estrela, borda)}</svg>`;

// ---------- personagens, origem entre os pés, altura ~600 ----------
const PELES = ['#ffdcc2', '#f2bd94', '#d1935f', '#a3683d', '#6f4326'];
const ROUPAS = ['#ff7a59', '#4c7dff', '#22b573', '#8a5bff', '#ffc21a', '#ff5f9e'];
const CABELOS = {
  curto: k => k.f('M-104 -478C-112 -590 -40 -612 10 -600 74 -606 112 -560 104 -474 88 -520 60 -532 20 -528 -30 -520 -80 -528 -104 -478Z', '#33221c'),
  cacheado: k => [[-92, -505, 34], [-70, -552, 38], [-24, -582, 40], [30, -582, 40], [74, -550, 38], [94, -502, 34]].map(a => k.c(...a, '#3d2418')).join(''),
  longo: k => k.f('M-106 -476C-110 -600 -40 -606 0 -602 60 -606 112 -590 106 -474 80 -500 40 -540 10 -546 -20 -520 -70 -500 -106 -476Z', '#7b3f22'),
  coque: k => k.c(0, -612, 42, '#2b1b2e') + k.f('M-104 -478C-112 -590 -40 -600 0 -598 50 -600 112 -580 104 -478 70 -530 30 -540 0 -540 -40 -538 -80 -520 -104 -478Z', '#2b1b2e'),
  careca: () => '',
};
const BRACOS = { // [cotovelo, mão] do lado direito; o esquerdo é espelhado
  baixo: [[122, -256], [108, -168]], alto: [[158, -388], [146, -500]], cabeca: [[178, -410], [104, -480]],
  cintura: [[166, -262], [92, -206]], apontar: [[158, -330], [226, -398]],
};
function pessoa(p = {}, i = 0) {
  const pele = PELES[Math.min(5, Math.max(1, p.pele || 2 + i)) - 1], roupa = cor(p.roupa, ROUPAS[i % 6]);
  const cab = CABELOS[p.cabelo] ? p.cabelo : ['cacheado', 'longo', 'curto'][i % 3];
  const h = p.humor || 'feliz', br = BRACOS[p.braco] ? p.braco : 'baixo';
  const braco = (k, lado, pose) => {
    const [c, m] = BRACOS[pose];
    return k.l(`M${74 * lado} -330Q${c[0] * lado} ${c[1]} ${m[0] * lado} ${m[1]}`, roupa, 42) + k.c(m[0] * lado, m[1], 25, pele);
  };
  const rosto = k => {
    const olho = x => h === 'apaixonado'
      ? `<g transform="translate(${x - 26} -494) scale(.52)">${k.f(CORACAO, '#ff4d6d')}</g>`
      : k.e(x, -470, h === 'surpreso' ? 24 : 20, h === 'surpreso' ? 29 : 24, '#fff') + k.c(x + (h === 'triste' ? -2 : 3), h === 'triste' ? -462 : -468, 12, TINTA) + k.c(x + 7, -473, 4, '#fff');
    const sob = { triste: 'M-62 -508 -26 -520M62 -508 26 -520', bravo: 'M-64 -520 -24 -502M64 -520 24 -502', surpreso: 'M-60 -524Q-42 -536 -24 -524M60 -524Q42 -536 24 -524' }[h] || 'M-60 -510Q-42 -522 -24 -510M60 -510Q42 -522 24 -510';
    const boca = { triste: k.l('M-24 -404Q0 -426 24 -404', TINTA, 8), bravo: k.l('M-24 -412H24', TINTA, 9), surpreso: k.e(0, -412, 15, 20, '#7c1f33') }[h]
      || k.f('M-32 -428H32Q28 -388 0 -388 -28 -388 -32 -428Z', '#7c1f33') + k.f('M-26 -428H26V-419H-26Z', '#fff');
    return olho(-42) + olho(42) + k.l(sob, '#33221c', 9) + boca
      + (h === 'triste' ? '' : k.e(-72, -432, 15, 9, '#ff6a6a55') + k.e(72, -432, 15, 9, '#ff6a6a55'))
      + (h === 'triste' ? k.f('M66 -446q14 20 0 28-14-8 0-28Z', '#4fb8ff') : '');
  };
  return adesivo(k =>
    (cab === 'longo' ? k.f('M-108 -480C-120 -380 -118 -320 -100 -300H100C118 -320 120 -380 108 -480Z', '#7b3f22') : '')
    + k.r(-62, -140, 46, 126, 18, '#2c3563') + k.r(16, -140, 46, 126, 18, '#2c3563')
    + k.f('M-74 0q-4-34 32-34h28v34ZM74 0q4-34-32-34H14V0Z', '#fff0d8') + k.l('M-72 0H-16M16 0H72', '#ff7a59', 9)
    + (br === 'cabeca' || br === 'alto' ? '' : braco(k, -1, br === 'apontar' ? 'cintura' : br) + (br === 'apontar' ? '' : braco(k, 1, br)))
    + k.f('M-60 -372H60Q92 -368 96 -330L104 -124Q0 -92 -104 -124L-96 -330Q-92 -368 -60 -372Z', roupa)
    + k.so(k.f('M-30 -374Q0 -334 30 -374Z', pele) + k.r(-34, -262, 68, 52, 14, '#ffffff38'))
    + k.c(-102, -462, 19, pele) + k.c(102, -462, 19, pele) + k.e(0, -472, 102, 106, pele)
    + (CABELOS[cab](k)) + k.so(rosto(k))
    + (br === 'cabeca' || br === 'alto' ? braco(k, -1, br) + braco(k, 1, br) : br === 'apontar' ? braco(k, 1, br) : ''));
}

// ---------- fundos em camadas de papel ----------
const FUNDOS = {
  noite: ['#2b2560', '#3a3180', '#4a3f9e', '#5f52bd'], ceu: ['#bfe6ff', '#93d1ff', '#5fb4fb', '#3a94ec'],
  menta: ['#d6f8e6', '#a8edca', '#6fdba8', '#36bf83'], sol: ['#fff0b8', '#ffe07c', '#ffcb45', '#fbb01f'],
  coral: ['#ffd9cb', '#ffb59e', '#ff8b70', '#f7654c'], uva: ['#e3d5ff', '#c6abff', '#a47df8', '#8357e8'],
  creme: ['#fff6e3', '#fbe6c0', '#f3d199', '#e7b872'],
};
function fundo(nome) {
  const c = FUNDOS[nome] || FUNDOS.creme;
  const camada = (d, i, an) => `<g style="animation:${an} ${6 + i}s ease-in-out infinite both"><path d="${d}" transform="translate(0 -14)" fill="#231942" opacity=".09"/><path d="${d}" fill="${c[i]}"/></g>`;
  return `<div class="fundo"><svg viewBox="0 0 1080 1920"><rect width="1080" height="1920" fill="${c[0]}"/>
  ${camada('M-80 -20H1160V250Q960 390 760 270 540 140 330 250 120 360 -80 230Z', 1, 'ondaA')}
  ${camada('M-80 1230Q140 1120 360 1210 620 1320 840 1200 1020 1120 1160 1200V1960H-80Z', 1, 'ondaB')}
  ${camada('M-80 1460Q180 1360 420 1450 660 1540 880 1420 1040 1350 1160 1430V1960H-80Z', 2, 'ondaA')}
  ${camada('M-80 1690Q160 1590 460 1680 740 1760 1160 1620V1960H-80Z', 3, 'ondaB')}</svg></div>`;
}
