'use strict';
// Motor 2D em canvas: tudo é função do tempo, então qualquer quadro pode ser desenhado isolado.
const W = 1080, H = 1920, INK = '#17131c';
let c;
const _p = new Map();
const P = d => { let p = _p.get(d); if (!p) { if (_p.size > 6000) _p.clear(); p = new Path2D(d); _p.set(d, p); } return p; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, u) => a + (b - a) * u;
const seg = (t, a, b) => clamp((t - a) / (b - a)), suave = u => u * u * (3 - 2 * u), sai = u => 1 - (1 - u) ** 3, entra = u => u ** 3;
const pula = (t, d = .3) => { if (t <= 0) return 0; const u = t / d; return u > 2 ? 1 : 1 - Math.exp(-4.6 * u) * Math.cos(u * 5.2); };
const osc = (t, f = 1, a = 1, ph = 0) => Math.sin((t * f + ph) * Math.PI * 2) * a;
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mix = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];

// ---- formas
function F(d, fill, lw = 7, st = INK) { const p = P(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (lw) { c.lineWidth = lw; c.strokeStyle = st; c.stroke(p); } }
function L(d, w = 7, st = INK) { c.lineWidth = w; c.strokeStyle = st; c.stroke(P(d)); }
function TB(d, w, cor, b = 7) { L(d, w + b * 2, INK); L(d, w, cor); }
function E(x, y, rx, ry, fill, lw = 7, st = INK) { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = st; c.stroke(); } }
function R(x, y, w, h, r, fill, lw = 7, st = INK) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = st; c.stroke(); } }
function G(x, y, o, fn) { c.save(); c.translate(x, y); if (o.r) c.rotate(o.r * Math.PI / 180); if (o.s !== undefined) c.scale(o.s, o.s); if (o.sx !== undefined || o.sy !== undefined) c.scale(o.sx ?? 1, o.sy ?? 1); if (o.a !== undefined) c.globalAlpha *= clamp(o.a); if (o.s !== 0) fn(); c.restore(); }
function clipR(x, y, w, h, r, fn) { c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); fn(); c.restore(); }
function clipE(x, y, rx, ry, fn) { c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.clip(); fn(); c.restore(); }
const GV = (y0, y1, ...cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g; };
const GH = (x0, x1, ...cs) => { const g = c.createLinearGradient(x0, 0, x1, 0); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g; };
const GR = (x, y, r0, r1, ...cs) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g; };
function T(s, x, y, px, o = {}) {
  c.font = `${px}px ${o.fonte || 'Anton'}`; c.textAlign = o.al || 'center'; c.textBaseline = 'middle';
  if (o.max) { const m = c.measureText(s).width; if (m > o.max) c.font = `${px *= o.max / m}px ${o.fonte || 'Anton'}`; }
  if (o.sw) { c.lineWidth = o.sw; c.strokeStyle = o.st || INK; c.strokeText(s, x, y); }
  c.fillStyle = o.cor || INK; c.fillText(s, x, y);
}
// imagem com contorno de tinta (recorte do produto real)
const _sil = new Map();
function silhueta(img, tom = INK) {
  const ch = img.src.length + tom; let s = _sil.get(ch); if (s) return s;
  s = new OffscreenCanvas(img.width, img.height); const q = s.getContext('2d');
  q.drawImage(img, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = tom; q.fillRect(0, 0, s.width, s.height); _sil.set(ch, s); return s;
}
function IMG(img, h, b = 6, tom) { // centrada na origem, com altura h
  const w = img.width * h / img.height, s = silhueta(img, tom);
  for (let i = 0; i < 16; i++) c.drawImage(s, -w / 2 + Math.cos(i * Math.PI / 8) * b, -h / 2 + Math.sin(i * Math.PI / 8) * b, w, h);
  c.drawImage(img, -w / 2, -h / 2, w, h);
}

// ---- etiquetas, balões
const ETQ = { cinza: ['#4b4a50', '#fff'], vermelho: ['#ee3340', '#fff'], verde: ['#2fae63', '#fff'], amarelo: ['#ffc928', INK], branco: ['#fff', INK], azul: ['#8fd3ff', INK] };
function etiqueta(txt, tipo, x, y, t, rot = -3) {
  const s = pula(t); if (s <= 0) return;
  if (tipo === 'gritoV' || tipo === 'gritoD') return G(x, y, { r: rot, s: s * (1 + osc(t, 1.4, .02)) }, () => T(txt, 0, 0, 118, { cor: tipo === 'gritoV' ? '#ff3b3f' : '#35c46e', sw: 26, max: 860 }));
  const [bg, fg] = ETQ[tipo];
  G(x, y, { r: rot + osc(t, .5, .8), s }, () => {
    c.font = '54px Anton'; let w = c.measureText(txt).width, px = 54; if (w > 760) { px *= 760 / w; w = 760; }
    R(-w / 2 - 34, -42 + 9, w + 68, 86, 43, '#0005', 0); R(-w / 2 - 34, -44, w + 68, 86, 43, bg, 7); T(txt, 0, 2, px, { cor: fg });
  });
}
function balao(txt, x, y, t, o = {}) { // fala ou pensamento em voz alta
  const s = pula(t); if (s <= 0) return;
  G(x, y, { s }, () => {
    const ls = txt.split('\n'); c.font = '52px Anton'; const w = Math.max(...ls.map(l => c.measureText(l).width)) + 76, h = ls.length * 66 + 44, bx = o.bico ?? -w * .25;
    F(`M${bx - 26} ${h / 2 - 8}L${bx + (o.dx ?? -18)} ${h / 2 + 62}L${bx + 30} ${h / 2 - 8}`, '#fff'); R(-w / 2, -h / 2, w, h, 34, '#fff', 7); R(bx - 21, h / 2 - 14, 46, 13, 0, '#fff', 0);
    ls.forEach((l, i) => T(l, 0, -h / 2 + 57 + i * 66, 52));
  });
}
function seta(x, y, r, t, cor = '#ffc928', s = 1) { const k = pula(t); if (k > 0) G(x, y, { r, s: k * s }, () => G(osc(t, 1.3, 10), 0, {}, () => F('M-90 -20H10V-52L88 0 10 52V20H-90Z', cor))); }
function brilhos(x, y, r, t, n = 6, cor = '#ffe27a') { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(i) * .8, k = Math.max(0, osc(t, .9, 1, rnd(i + 9))); G(x + Math.cos(a) * r * (.8 + rnd(i + 3) * .4), y + Math.sin(a) * r * (.8 + rnd(i + 5) * .4), { s: k * (.6 + rnd(i + 7) * .7) }, () => F('M0 -34Q5 -5 34 0 5 5 0 34 -5 5 -34 0 -5 -5 0 -34Z', cor, 5)); } }
function raiosDor(x, y, t, n = 3, cor = '#ffd42e') { for (let i = 0; i < n; i++) if ((t * 3 + i * .37) % 1 < .7) G(x + (i - (n - 1) / 2) * 62, y + (i % 2) * 40, { r: i * 24 - 20 }, () => F('M8 -40-16 4H2L-8 40 20 -8H2Z', cor, 5)); }
function gotas(x, y, t, n = 5, cor = '#59b8ff', al = 160) { for (let i = 0; i < n; i++) { const u = (t * 1.5 + rnd(i)) % 1, a = -2.7 + i / (n - 1 || 1) * 2.2; G(x + Math.cos(a) * al * u, y + Math.sin(a) * al * u + 220 * u * u, { s: 1 - u * .4, r: a * 57 + 90 }, () => F('M0 -22Q18 4 0 18 -18 4 0 -22Z', cor, 5)); } }
function poeira(t, dia) { for (let i = 0; i < 26; i++) { const y = (rnd(i) * H - t * (14 + rnd(i + 40) * 26)) % H, x = rnd(i + 80) * W + osc(t, .12, 30, rnd(i)); E(x, (y + H) % H, 2.5 + rnd(i + 7) * 3, 2.5 + rnd(i + 7) * 3, dia ? '#ffffffaa' : '#ffe2a866', 0); } }
function luz(modo, t) {
  if (modo === 'noite') {
    c.fillStyle = '#5a2c1034'; c.fillRect(0, 0, W, H); c.fillStyle = GR(540, 980, 300, 1250, '#ffb45a2e', '#1b0d1000', '#120810a0'); c.fillRect(0, 0, W, H); poeira(t);
  } else if (modo === 'dia') {
    c.save(); c.globalAlpha = .1 + osc(t, .15, .02); for (const x of [-60, 330, 760]) F(`M${x} 0H${x + 170}L${x + 640} ${H}H${x + 380}Z`, '#fff', 0); c.restore(); poeira(t, 1);
  }
}

// ---- legendas: blocos de 1 a 3 palavras, cada palavra salta quando é dita
const limpa = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
function blocos(ps) {
  const out = []; let b = [];
  const fecha = () => { if (b.length) out.push(b); b = []; };
  for (const p of ps) {
    const n = b.reduce((s, q) => s + q.w.length + 1, 0);
    if (b.length === 3 || (b.length && (n + p.w.length > 17 || p.ini - b[0].ini > 1.25 || p.plano !== b[0].plano))) fecha();
    b.push(p); if (/[.,:;!?…]$/.test(p.bruto)) fecha();
  }
  fecha();
  return out.map((q, i) => ({ q, ini: q[0].ini - .04 })).map((x, i, v) => ({ ...x, fim: i + 1 < v.length ? Math.min(v[i + 1].ini, x.q.at(-1).fim + .7) : x.q.at(-1).fim + .5 }));
}
function legenda(bs, t) {
  const b = bs.find(b => t >= b.ini && t < b.fim); if (!b) return;
  let px = 112; c.font = `${px}px Anton`; const esp = 30, ws = b.q.map(p => c.measureText(p.w).width + p.w.length * 2), tot = ws.reduce((a, v) => a + v, 0) + esp * (ws.length - 1), k = Math.min(1, 880 / tot);
  let x = 540 - tot * k / 2; c.save(); c.letterSpacing = '2px';
  b.q.forEach((p, i) => {
    const d = t - p.ini + .04, s = d <= 0 ? 0 : pula(d, .16), w = ws[i] * k;
    if (s > 0) G(x + w / 2, 300 - (1 - Math.min(1, d / .12)) * -26, { s: k * lerp(.7, 1, s) }, () => {
      T(p.w, 0, 12, px, { cor: '#0008', sw: 26, st: '#0006' }); T(p.w, 0, 0, px, { cor: p.cor === 'a' ? '#ffd02e' : p.cor === 'v' ? '#ff3b3f' : '#fff', sw: 24 });
    });
    x += w + esp * k;
  });
  c.restore();
}
