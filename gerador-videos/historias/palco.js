'use strict';
// Junta roteiro + tempos da narração + cenas. prepara(nome, tempos) e depois quadro(t).
function fundoOnibus(k, dia) { c.fillStyle = dia ? '#a9dcfa' : '#5a2432'; c.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { const x = ((i * 190 - k.t * 420) % 1710 + 1710) % 1710 - 250, h = 260 + rnd(i) * 300; R(x, 1130 - h, 150, h + 30, 0, dia ? '#7fa9cd' : '#3a1420', 0); for (let j = 0; j < 8; j++) if (rnd(i * 9 + j) > .4) R(x + 26 + (j % 2) * 56, 1160 - h + (j >> 1) * 56, 30, 34, 0, dia ? '#e4f2fb' : '#ffb84a', 0); } c.save(); c.beginPath(); c.rect(0, 0, W, H); c.roundRect(60, 480, 440, 560, 40); c.roundRect(560, 480, 460, 560, 40); c.clip('evenodd'); cenario('onibus', dia); c.restore(); R(60, 480, 440, 560, 40, null, 14); R(560, 480, 460, 560, 40, null, 14); R(60, 1240, 960, 340, 60, dia ? '#3f7fd0' : '#3a3f6a'); }
CM.lojaSemCena = (k, o = {}) => { he(k, { x: 290, y: 1640, s: 1.14, olhar: [11, 1], mD: [64, -446], sD: { frente: () => O.celMao() }, ...o }); celular(748, 1000, 1.2 * pula(k.t - .15, .4), () => telaLoja(k), osc(k.t, .3, 1.2)); };

const PAUSA = .16, TR = .22;
function palavras(f) { // '*a b* c' -> [{bruto, w, cor}]
  const out = []; let cor = '';
  for (const tk of f.split(/\s+/).filter(Boolean)) {
    let s = tk; const a = s.match(/^[*#]/); if (a) { cor = a[0] === '*' ? 'a' : 'v'; s = s.slice(1); }
    const fecha = /[*#]/.test(s); s = s.replace(/[*#]/g, ''); const [ve, fa] = s.split('=').map(x => x.replace(/_/g, ' ')); out.push({ bruto: fa || ve, w: ve.replace(/[.,:;…]+/g, '').toUpperCase(), cor, n: limpa(ve) }); if (fecha) cor = '';
  }
  return out;
}
let ATUAL = null;
function estima(h) { let t = 0; return h.planos.map((p, i) => { const ini = t, ps = palavras(p.f).map(w => { const d = .11 + w.bruto.length * .052 + (/[.!?…]$/.test(w.bruto) ? .28 : /[,:;]$/.test(w.bruto) ? .14 : 0), r = { ini: t, fim: t + d - .03 }; t += d; return r; }); t += (p.pausa ?? PAUSA); return { ini, fim: t, palavras: ps }; }); }
function prepara(nome, tempos) {
  const h = { A1, A2, A3, A4, A5, ...(typeof C1 === 'undefined' ? {} : { C1, C2, C3 }), ...(typeof B1 === 'undefined' ? {} : { B1, B2, B3, B4, B5 }) }[nome], tm = tempos || estima(h);
  const ps = h.planos.map((p, i) => { const w = palavras(p.f); return { ...p, ...tm[i], ws: w.map((q, j) => ({ ...q, ...tm[i].palavras[j], plano: i })) }; });
  ps.forEach((p, i) => { if (i + 1 < ps.length) p.fim = ps[i + 1].ini; });
  ATUAL = { h, v: EL[h.heroi], ps, bs: blocos(ps.flatMap(p => p.ws)), dur: ps.at(-1).fim };
  const quando = (p, q) => q === undefined ? .15 : typeof q === 'number' ? q : achar(p, q) - p.ini;
  const ev = []; ps.forEach((p, i) => { if (p.desl && i) ev.push(['papel', p.ini - .04]); for (const g of p.g || []) ev.push([g[1].startsWith('grito') ? 'impacto' : 'estalo', p.ini + quando(p, g[4])]); for (const f of p.fx || []) ev.push([f[0], p.ini + quando(p, f[1])]); });
  return { dur: ATUAL.dur, eventos: ev, surpresa: ps.find(p => p.tom === 'surpresa')?.ini, planos: ps.map(p => ({ f: p.f, texto: p.ws.map(w => w.bruto).join(' '), tokens: p.ws.map(w => w.bruto), pausa: p.pausa ?? PAUSA, tom: p.tom || '', vitrine: p.c === CM.vitrine, ini: p.ini, fim: p.fim })) };
}
function achar(p, q) { const [a, n] = q.split('#'), ig = p.ws.filter(w => w.n === a), l = ig.length ? ig : p.ws.filter(w => w.n.startsWith(a)), w = l[(n || 1) - 1]; if (!w) { if (q !== '@') console.log(`ERRO palavra "${q}" não está em: ${p.f}`); return 1e6; } return w.ini; }
function plano(p, t) {
  const k = { t: t - p.ini, d: p.fim - p.ini, h: ATUAL.v, H: ATUAL.h, em: q => t - achar(p, q) }; k.u = clamp(k.t / k.d);
  // planos longos ganham uma aproximação rápida no meio, numa virada de palavra
  let z = 1 + .055 * k.u, cy = 960;
  if (p.luz && !p.fixo && k.d > 3) { const w = p.ws.find(w => w.ini - p.ini > k.d * .5), q = w ? suave(seg(t - w.ini, -.06, .16)) : 0; z += .11 * q; cy = lerp(960, 900, q); }
  c.save(); c.translate(540, cy); c.scale(z, z); c.translate(-540, -cy); p.c(k); c.restore();
  if (p.luz) luz(p.luz, t); if (p.pos) p.pos(k);
  for (const [x, y, r, q] of p.setas || []) seta(x, y, r, k.em(q));
  for (const [tx, tp, x, y, q, r, some] of p.g || []) { const s = q === undefined ? k.t - .15 : typeof q === 'number' ? k.t - q : k.em(q); if (!some || k.em(some) < -.05) etiqueta(tx, tp, x, y, s, r); }
}
function quadro(t) {
  const { ps, bs } = ATUAL; let i = ps.findLastIndex(p => t >= p.ini - (p.desl ? .06 : 0)); if (i < 0) i = 0; const p = ps[i], a = t - (p.ini - .06);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.lineJoin = c.lineCap = 'round'; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  if (i && p.desl && a < TR) {
    const u = sai(a / TR); c.save(); c.translate(-W * .35 * u, 0); plano(ps[i - 1], t); c.restore();
    c.save(); c.translate(W * (1 - u), 0); c.fillStyle = '#0006'; c.fillRect(-26, 0, 26, H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); plano(p, t); c.restore();
  } else plano(p, t);
  legenda(bs, t);
}
async function inicia(fotos) {
  const q = document.getElementById('q'); c = q.getContext('2d', { willReadFrequently: true });
  for (const [n, u] of Object.entries(fotos)) { const i = new Image(); i.src = u; await i.decode(); FOTO[n] = i; }
  await Promise.all(['90px Anton', '900 30px Nunito'].map(f => document.fonts.load(f, 'ÃÇabc')));
}
const pega = t => { quadro(t); return document.getElementById('q').toDataURL('image/jpeg', .93).slice(23); };
