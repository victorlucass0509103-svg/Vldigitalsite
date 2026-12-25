'use strict';
// Personagem articulado. Origem entre os pés; altura ~750. Mãos por alvo, cotovelo calculado.
const CABELOS = {
  topete: { f: v => F('M-128 -632C-140 -720 -96 -770 -20 -764 20 -800 96 -776 112 -730 140 -700 134 -660 128 -628 118 -664 104 -684 84 -696 30 -676 -40 -676 -92 -694 -112 -680 -122 -660 -128 -632Z', v.cab) },
  longo: { t: v => F('M-138 -640C-150 -780 150 -780 138 -640L150 -440Q120 -420 96 -440L-96 -440Q-120 -420 -150 -440Z', v.cab), f: v => F('M-130 -616C-146 -740 -80 -768 0 -766 80 -768 146 -740 130 -616 120 -670 70 -700 24 -712 -20 -680 -90 -670 -130 -616Z', v.cab) },
  lados: { f: v => { F('M-126 -580C-160 -600 -156 -676 -122 -690 -112 -660 -112 -620 -126 -580Z', v.cab); F('M126 -580C160 -600 156 -676 122 -690 112 -660 112 -620 126 -580Z', v.cab); L('M-30 -738Q10 -752 44 -734', 6, v.cab); } },
  cachos: { t: v => { for (let i = 0; i < 15; i++) { const a = Math.PI * (.86 + i / 14 * 1.28); E(Math.cos(a) * 150, -640 + Math.sin(a) * 130, 58, 58, v.cab); } E(0, -650, 150, 128, v.cab, 0); }, f: v => { for (let i = 0; i < 7; i++) E(-108 + i * 36, -716 - Math.sin(i / 6 * 3.14) * 22, 34, 32, v.cab, 6); for (let i = 0; i < 6; i++) E(-90 + i * 36, -734 - Math.sin(i / 5 * 3.14) * 16, 28, 24, v.cab, 0); } },
  raspado: { f: v => { F('M-127 -634C-134 -730 -70 -752 0 -752 70 -752 134 -730 127 -634 118 -676 90 -694 0 -694 -90 -694 -118 -676 -127 -634Z', v.cab); } },
  coque: { t: v => { E(0, -790, 58, 52, v.cab); R(-40, -760, 80, 20, 10, v.laco || '#ff5f9e', 6); }, f: v => F('M-129 -622C-140 -730 -70 -764 0 -762 70 -764 140 -730 129 -622 112 -690 50 -712 0 -716 -50 -712 -112 -690 -129 -622Z', v.cab) },
  franja: { f: v => F('M-130 -618C-146 -746 -60 -782 10 -772 90 -780 146 -730 130 -618L104 -676 78 -640 52 -686 14 -646 -14 -690 -52 -644 -78 -684 -104 -640Z', v.cab) },
  chanel: { t: v => F('M-140 -640C-150 -780 150 -780 140 -640L146 -520Q110 -500 90 -530H-90Q-110 -500 -146 -520Z', v.cab), f: v => F('M-131 -612C-146 -744 -70 -770 0 -768 80 -768 146 -740 131 -612 128 -650 116 -680 98 -692 40 -676 -60 -680 -98 -700 -118 -680 -128 -650 -131 -612Z', v.cab) },
  crespo: { f: v => { for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i / 8 * .96); E(Math.cos(a) * 112, -664 + Math.sin(a) * 112, 40, 40, v.cab); } F('M-124 -640C-130 -740 -60 -790 0 -790 60 -790 130 -740 124 -640 108 -690 60 -700 0 -700 -60 -700 -108 -690 -124 -640Z', v.cab, 0); L('M-104 -684Q0 -712 104 -684', 6, '#0006'); } },
  cachinhos: { f: v => { for (const [x, y, r] of [[-112, -676, 30], [-84, -716, 34], [-40, -742, 36], [8, -752, 36], [54, -738, 36], [92, -710, 32], [114, -672, 28], [-60, -700, 28], [0, -712, 30], [58, -698, 28]]) E(x, y, r, r, v.cab, 6); } },
  chiquinhas: { t: v => { E(-150, -690, 50, 60, v.cab); E(150, -690, 50, 60, v.cab); E(-118, -690, 16, 16, '#ff5f9e', 5); E(118, -690, 16, 16, '#ff5f9e', 5); }, f: v => F('M-129 -622C-142 -740 -70 -764 0 -762 70 -764 142 -740 129 -622 110 -680 40 -690 0 -730 -40 -690 -110 -680 -129 -622Z', v.cab) },
  rabo: { t: v => F('M60 -740C170 -800 220 -700 196 -600 190 -560 160 -540 150 -560 150 -640 130 -690 60 -720Z', v.cab), f: v => F('M-129 -622C-142 -740 -70 -766 0 -764 70 -766 142 -740 129 -622 104 -700 40 -716 -10 -716 -60 -712 -112 -690 -129 -622Z', v.cab) },
};
const HUM = { // sobrancelha [dentro, fora], pálpebra, boca, escala do olho
  neutro: [0, 0, 0, 'reta'], feliz: [-6, 2, 0, 'sorriso'], rindo: [-14, 0, 2, 'riso'], triste: [-20, 12, .28, 'triste'], preocupado: [-22, 8, 0, 'onda'],
  desconfiado: [14, -8, .36, 'torta'], surpreso: [-26, -20, 0, 'o', 1.12], chocado: [-34, -26, 0, 'grito', 1.22, .6], bravo: [20, -14, .2, 'reta'], selado: [-10, 0, .1, 'selada'], cansado: [-6, 10, .5, 'reta'], orgulhoso: [-4, 2, .3, 'meio'],
};
function boca(tipo, v, k = 1) {
  const y = -536, d = v.dente || '#fbf5e2';
  if (tipo === 'reta') L(`M-28 ${y}H28`, 8);
  else if (tipo === 'selada') { L(`M-34 ${y - 4}Q0 ${y + 14} 34 ${y - 4}`, 8); L(`M-42 ${y - 14}q-6 8 2 16M42 ${y - 14}q6 8 -2 16`, 6); }
  else if (tipo === 'meio') L(`M-30 ${y}Q6 ${y + 20} 36 ${y - 14}`, 8);
  else if (tipo === 'triste') L(`M-30 ${y + 10}Q0 ${y - 20} 30 ${y + 10}`, 8);
  else if (tipo === 'torta') L(`M-30 ${y + 6}Q-6 ${y - 10} 30 ${y - 6}`, 8);
  else if (tipo === 'onda') L(`M-36 ${y}q12 -14 24 0t24 0 24 0`, 8);
  else if (tipo === 'o') E(0, y + 4, 19, 25, '#5a1626', 7);
  else if (tipo === 'grito') { E(0, y + 14, 38, 46, '#5a1626', 7); c.save(); c.clip(); E(0, y + 58, 30, 24, '#ef6a7a', 0); R(-26, y - 40, 52, 24, 6, d, 0); c.restore(); }
  else { // sorriso, riso
    const a = tipo === 'riso' ? 50 : 38, p = `M-52 ${y - 16}Q0 ${y - 4} 52 ${y - 16}Q46 ${y + a} 0 ${y + a} -46 ${y + a} -52 ${y - 16}Z`;
    c.fillStyle = '#5a1626'; c.fill(P(p)); c.save(); c.clip(P(p)); E(0, y + a + 6, 34, 24, '#ef6a7a', 0); F(`M-56 ${y - 20}Q0 ${y - 6} 56 ${y - 20}L50 ${y + 6}Q0 ${y + 18} -50 ${y + 6}Z`, d, 0); L(`M-26 ${y - 14}V${y + 12}M0 ${y - 10}V${y + 14}M26 ${y - 14}V${y + 12}`, 2.5, '#0003'); c.restore(); L(p, 7);
  }
}
function cabeca(v, p) {
  const t = p.t || 0, [bi, bo, pal0, bt, esc = 1, pu = 1] = HUM[p.hum || 'neutro'], C = CABELOS[v.cabelo], ol = p.olhar || [0, 0];
  const pisca = pal0 < 1 && ((t + (v.fase || 0)) % 2.9) < .13 ? 1 : 0, pal = pal0 === 2 ? 2 : Math.max(pal0, pisca);
  C?.t?.(v);
  for (const s of [-1, 1]) { E(126 * s, -606, 26, 32, v.pele); L(`M${128 * s} -620q${10 * s} 14 0 28`, 5, '#0006'); }
  if (v.brinco) for (const s of [-1, 1]) E(130 * s, -562, 9, 9, v.brinco, 5);
  F('M0 -748C86 -748 130 -696 130 -622 130 -538 78 -486 0 -486 -78 -486 -130 -538 -130 -622 -130 -696 -86 -748 0 -748Z', v.pele);
  c.save(); c.clip(P('M0 -748C86 -748 130 -696 130 -622 130 -538 78 -486 0 -486 -78 -486 -130 -538 -130 -622 -130 -696 -86 -748 0 -748Z'));
  E(60, -470, 150, 60, '#0000001c', 0); E(-84, -562, 28, 18, '#ff5a4a38', 0); E(84, -562, 28, 18, '#ff5a4a38', 0);
  if (v.barba) F(`M-132 -600C-120 -560 -90 -566 -66 -566 -40 -572 40 -572 66 -566 90 -566 120 -560 132 -600V-470H-132Z`, v.barba, 0);
  if (v.barba && v.barba.slice(7) !== '40') E(0, -530, 62, 38, v.pele, 0);
  c.restore();
  if (v.sardas) for (const [x, y] of [[-86, -576], [-70, -566], [-58, -580], [86, -576], [70, -566], [58, -580]]) E(x, y, 4, 4, '#b5673f', 0);
  G(ol[0] * .5, ol[1] * .3, {}, () => {
    for (const s of [-1, 1]) {
      const x = 50 * s;
      if (pal === 2) L(`M${x - 26} -612Q${x} -646 ${x + 26} -612`, 9);
      else {
        E(x, -620, 32 * esc, 36 * esc, '#fff', 6.5);
        if (pal < 1) { c.save(); c.beginPath(); c.ellipse(x, -620, 32 * esc, 36 * esc, 0, 0, 7); c.clip(); E(x + ol[0], -618 + ol[1], 15 * pu, 16 * pu, INK, 0); E(x + ol[0] + 5, -625 + ol[1], 5, 5, '#fff', 0); if (pal) { c.fillStyle = v.pele; c.fillRect(x - 50, -670, 100, 14 + 72 * pal); L(`M${x - 40} ${-656 + 72 * pal}H${x + 40}`, 6); } c.restore(); }
        else { E(x, -620, 32 * esc, 36 * esc, v.pele, 0); L(`M${x - 30} -612Q${x} -600 ${x + 30} -612`, 8); }
      }
      if (p.hum === 'cansado') L(`M${x - 20} -576Q${x} -568 ${x + 20} -576`, 4, '#0005');
      L(`M${x - 32 * s} ${-674 + bi}Q${x} ${-690 + (bi + bo) / 2} ${x + 32 * s} ${-674 + bo}`, v.sobr || 11, v.corSobr || v.cab);
    }
    L('M4 -606Q18 -582 -6 -578', 6);
    if (v.rugas) L('M-66 -566q-8 14 -2 26M66 -566q8 14 2 26', 4, '#0004');
    if (p.boca !== null) boca(p.boca || bt, { ...v, ...(p.dente ? { dente: p.dente } : {}) });
    if (v.bigode) F('M0 -566C-16 -580 -56 -572 -66 -548 -44 -552 -20 -546 0 -556 20 -546 44 -552 66 -548 56 -572 16 -580 0 -566Z', v.bigode, 5);
    if (p.rosto) p.rosto();
  });
  C?.f?.(v);
  if (v.oculos) { for (const s of [-1, 1]) E(50 * s, -620, 44, 44, '#ffffff22', 7, v.oculos); L('M-8 -624Q0 -632 8 -624M-94 -624 -124 -632M94 -624 124 -632', 7, v.oculos); }
  if (p.chapeu) p.chapeu();
}
function braco(v, s, alvo, dobra, segura) {
  const lg = v.larg || 1, br = v.braco || 1, o = [76 * s * lg, -458], a = 112, b = 112; let dx = alvo[0] - o[0], dy = alvo[1] - o[1], d = Math.hypot(dx, dy) || 1; const m = a + b - 2; if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const an = Math.atan2(dy, dx), q = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)) * dobra * (dy < -20 ? s : -s), hx = o[0] + dx, hy = o[1] + dy; let ex = o[0] + Math.cos(an + q) * a, ey = o[1] + Math.sin(an + q) * a;
  if (alvo[1] < -466 && alvo[0] * s < 130) { ex = 164 * s; ey = -348; } // mão no rosto: cotovelo aberto e baixo
  if (segura?.tras) G(hx, hy, {}, segura.tras);
  TB(`M${o[0]} ${o[1]}L${ex} ${ey}L${hx} ${hy}`, 30 * br, v.pele, 6);
  const u = .62; if (!v.regata) TB(v.mangaLonga ? `M${o[0]} ${o[1]}L${ex} ${ey}L${lerp(ex, hx, .8)} ${lerp(ey, hy, .8)}` : `M${o[0]} ${o[1]}L${lerp(o[0], ex, u)} ${lerp(o[1], ey, u)}`, 44 * Math.max(1, br * .92), v.roupa, 6);
  const r = Math.atan2(hy - ey, hx - ex) * 57.3;
  if (segura?.meio) G(hx, hy, {}, segura.meio);
  G(hx, hy, { r }, () => { E(8, 0, 26 * Math.sqrt(br), 23 * Math.sqrt(br), v.pele, 6); L('M14 -10H28M16 2H31M14 13H26', 4, '#0007'); });
  if (segura?.frente) G(hx, hy, {}, segura.frente);
  return [hx, hy];
}
function pessoa(v, p) {
  const t = p.t || 0, res = osc(t, .42, 1, v.fase || 0), s = (p.s || 1.2) * (v.alt || 1);
  if (p.sombra !== 0) E(p.x + 10, p.y + 4, 150 * s, 24 * s, '#0004', 0);
  G(p.x, p.y, { sx: s * (p.vira || 1), sy: s, r: p.r || 0 }, () => {
    const sx = p.sent ? 46 : 0, passo = p.anda ? osc(t, 1.9) : 0;
    const ag = p.agacha || 0; const perna = (l, dy) => { if (ag) { TB(`M${34 * l} ${-262 + 130 * ag}L${(38 + 74 * ag) * l} ${-140 + 26 * ag}L${46 * l} -34`, v.short ? 40 : 52, v.short ? v.pele : v.calca, 6); if (v.short) TB(`M${34 * l} ${-262 + 130 * ag}L${(36 + 52 * ag) * l} ${-190 + 60 * ag}`, 58, v.calca, 6); F(`M${46 * l - 34} -2q-8 -38 30 -40h16q36 8 34 40Z`, v.sapato || '#fff', 6); return; } const kx = l * (36 + sx), ky = p.sent ? -205 : -130; TB(p.sent ? `M${34 * l} -252L${kx} ${ky}L${kx} -34` : `M${34 * l} -262L${38 * l} ${-34 - dy}`, v.short ? 40 : 52, v.short ? v.pele : v.calca, 6); if (v.short) TB(`M${34 * l} -262L${36 * l} -190`, 58, v.calca, 6); F(`M${(p.sent ? kx : 38 * l) - 34} ${-2 - dy}q-8 -38 30 -40h16q36 8 34 40Z`, v.sapato || '#fff', 6); };
    perna(-1, Math.max(0, passo) * 34); perna(1, Math.max(0, -passo) * 34);
    G(0, -250 + 130 * ag, { r: (p.incl || 0) + res * 1.1, sy: 1 + res * .006 }, () => c.translate(0, 250) || (() => {
      R(-24, -512, 48, 50, 10, v.pele, 6);
      c.save(); c.scale(v.larg || 1, 1);
      if (v.vestido) F('M-62 -486Q0 -502 62 -486 84 -476 80 -430L74 -330 112 -168Q0 -140 -112 -168L-74 -330 -80 -430Q-84 -476 -62 -486Z', v.roupa);
      else F('M-62 -486Q0 -502 62 -486 86 -476 84 -430L76 -246Q0 -228 -76 -246L-84 -430Q-86 -476 -62 -486Z', v.roupa);
      F('M34 -490Q86 -476 84 -430L78 -262Q50 -246 40 -250 62 -380 34 -490Z', '#0000001f', 0);
      c.restore();
      if (v.gola) F(v.gola === 'v' ? 'M-30 -494 0 -440 30 -494' : 'M-40 -492-12 -450 0 -476 12 -450 40 -492', v.corGola || '#fff', 6);
      else L('M-34 -492Q0 -464 34 -492', 6);
      if (v.listras) for (let i = 0; i < 4; i++) L(`M-78 ${-430 + i * 46}Q0 ${-416 + i * 46} 78 ${-430 + i * 46}`, 12, v.listras);
      if (v.avental) { F('M-46 -420H46L60 -200Q0 -180 -60 -200Z', v.avental, 6); L('M-46 -420 -30 -490M46 -420 30 -490', 8, v.avental); R(-28, -330, 56, 50, 8, '#fff6', 5); }
      if (v.cracha) R(-30, -400, 60, 76, 8, '#fff', 5);
      if (p.peito) p.peito();
      const gi = osc(t, .55, 1, v.fase || 0), e = p.mE || [-114 + gi * 7, -264 + gi * 5], d = p.mD || [114 + gi * 7, -264 - gi * 5], alto = m => m[1] < -500 || p.frente;
      if (!alto(e)) braco(v, -1, e, p.dE ?? 1, p.sE); if (!alto(d)) braco(v, 1, d, p.dD ?? 1, p.sD);
      G(0, -500, { r: (p.cab || 0) + osc(t, .36, 2.4, v.fase || 0) }, () => { c.translate(0, 500 + res * 2 + (v.afunda || 0)); cabeca(v, p); });
      if (alto(e)) braco(v, -1, e, p.dE ?? 1, p.sE); if (alto(d)) braco(v, 1, d, p.dD ?? 1, p.sD);
    })());
  });
}
const EL = {
  leo: { pele: '#e3ab80', cabelo: 'franja', cab: '#3a2a22', roupa: '#e8503a', calca: '#2b2f3c', short: 1, regata: 1, larg: .8, braco: .78, sapato: '#fff', fase: .6 },
  rita: { pele: '#7a4a30', cabelo: 'rabo', cab: '#1d1416', roupa: '#22b39a', calca: '#2b2f3c', regata: 1, braco: 1.25, larg: 1.02, brinco: '#ffd02e', sapato: '#ff5f7e', fase: 1.4 },
  nando: { pele: '#c68a5e', cabelo: 'crespo', cab: '#241815', roupa: '#4f7fe0', calca: '#2b2f3c', short: 1, sapato: '#ffd02e', fase: .9 },
  zuleide: { pele: '#a06a45', cabelo: 'coque', cab: '#e6e2dc', laco: '#ff4d6d', roupa: '#ff7fb0', calca: '#6a4fc0', oculos: '#7a3a5a', rugas: 1, corSobr: '#e6e2dc', regata: 1, alt: .9, sapato: '#8dffb0', fase: 1.9 },
  igor: { pele: '#f0c09a', cabelo: 'topete', cab: '#7a4a24', roupa: '#3aa565', calca: '#2b2f3c', short: 1, sardas: 1, sapato: '#fff', fase: .4 },
  paulao: { pele: '#8a5a3c', cabelo: 'raspado', cab: '#1d1512', roupa: '#ffb02e', calca: '#2b2f3c', short: 1, regata: 1, larg: 1.55, braco: 1.9, alt: 1.04, barba: '#1d1512dd', sapato: '#e8503a', fase: 1.2 },
  caio: { pele: '#d99a6c', cabelo: 'topete', cab: '#2d1c17', roupa: '#2f9e6e', calca: '#33405f', barba: '#2d1c1740', fase: .3 },
  livia: { pele: '#f3c6a2', cabelo: 'longo', cab: '#3a1f2b', roupa: '#f2b632', calca: '#3b4a7a', brinco: '#ff5f9e', fase: 1.1, mangaLonga: 1 },
  jorge: { pele: '#b9794d', cabelo: 'lados', cab: '#c9c6c0', roupa: '#4a78b8', listras: '#e9eef6', calca: '#6a5a48', bigode: '#c9c6c0', oculos: '#3a2a20', rugas: 1, gola: 'polo', sapato: '#7a4a2c', fase: .7 },
  duda: { pele: '#8a5534', cabelo: 'cachos', cab: '#2a1512', roupa: '#b06ad8', calca: '#8a5534', vestido: 1, brinco: '#ffd02e', sapato: '#ff6f91', fase: 1.6 },
  beto: { pele: '#e8b288', cabelo: 'raspado', cab: '#4a2c1d', roupa: '#d8453e', calca: '#2c3148', barba: '#4a2c1dcc', gola: 'polo', corGola: '#f3f0ea', fase: .1 },
  rafa: { pele: '#6f4228', cabelo: 'cachinhos', cab: '#1c1214', roupa: '#f0a23a', calca: '#4a5a4a', fase: 1.9 },
  marlene: { pele: '#c98d62', cabelo: 'coque', cab: '#5a3524', roupa: '#e86f8f', calca: '#4c5a80', avental: '#fff3dc', rugas: 1, fase: .5, laco: '#ffd02e' },
  diego: { pele: '#f0c3a0', cabelo: 'franja', cab: '#b5652a', roupa: '#4f8fd6', calca: '#3b3b48', sardas: 1, mangaLonga: 1, fase: 1.3 },
  sonia: { pele: '#e0a77c', cabelo: 'chanel', cab: '#8a2f2a', roupa: '#1f9a95', calca: '#e0a77c', vestido: 1, brinco: '#fff', sapato: '#ffd02e', fase: .9 },
  tulio: { pele: '#5f3a25', cabelo: 'crespo', cab: '#17100f', roupa: '#8cc24a', calca: '#c9a26a', short: 1, regata: 1, barba: '#17100fdd', sapato: '#3a6fd0', fase: 1.7 },
  everton: { pele: '#9a623c', cabelo: 'cachinhos', cab: '#2a1a16', roupa: '#f4f1e8', calca: '#2f7fc4', short: 1, regata: 1, sapato: '#ff8a3c', fase: .2 },
  carol: { pele: '#f0bd95', cabelo: 'rabo', cab: '#d08a2c', roupa: '#6c63d6', calca: '#2f3a5a', brinco: '#ffd02e', fase: 2.1 },
  noiva: { pele: '#d99a6c', cabelo: 'coque', cab: '#2d1c17', roupa: '#fffdf6', calca: '#d99a6c', vestido: 1, laco: '#fff', brinco: '#ffd02e', fase: 1.2 },
  neta: { pele: '#c98a5c', cabelo: 'chiquinhas', cab: '#3a2218', roupa: '#ff8fb4', calca: '#c98a5c', vestido: 1, alt: .66, sapato: '#fff', fase: .8 },
  avo: { pele: '#94603d', cabelo: 'coque', cab: '#dcd8d2', roupa: '#d65a7c', calca: '#94603d', vestido: 1, laco: '#8a5bff', oculos: '#7a3a5a', rugas: 1, corSobr: '#dcd8d2', fase: 1.4 },
  sogra: { pele: '#f0c8a6', cabelo: 'chanel', cab: '#c9c4bc', roupa: '#7a4fa3', calca: '#f0c8a6', vestido: 1, brinco: '#fff', oculos: '#7a1f3a', rugas: 1, sapato: '#4a2c50', fase: .4 },
  sindica: { pele: '#c08a62', cabelo: 'chanel', cab: '#2c2a30', roupa: '#50607c', calca: '#2c3148', gola: 'polo', oculos: '#1b1b22', fase: 1.5 },
  fiscal: { pele: '#8a5a3a', cabelo: 'lados', cab: '#3a322e', roupa: '#e7e3d6', calca: '#4a4f5e', gola: 'polo', bigode: '#3a322e', fase: 1.8 },
  vizinha: { pele: '#7a4c30', cabelo: 'cachos', cab: '#5a2a1a', roupa: '#ffb03a', calca: '#40506e', fase: 2.3 },
};
