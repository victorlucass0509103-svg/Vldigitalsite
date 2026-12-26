// Funções puras + desenho do vídeo. Sem acesso à interface.
const num = v => { if (typeof v === 'number') return Number.isFinite(v) ? v : 0; const n = parseFloat(String(v ?? '').replace(/\s|R\$/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const toks = s => String(s || '').trim().split(/\s+/).filter(Boolean);
const brl = v => num(v) ? 'R$ ' + num(v).toFixed(2).replace('.', ',') : '';

function score(p) {
  const price = num(p.price), gain = price * num(p.commission) / 100, sales = num(p.sales), rating = num(p.rating);
  const parts = [
    ['Ganho por venda', clamp(gain / 30, 0, 1) * 30, 30], ['Procura', clamp(Math.log10(sales + 1) / 4, 0, 1) * 25, 25],
    ['Avaliação', clamp((rating - 3) / 2, 0, 1) * 20, 20], ['Demonstração', clamp(num(p.demo) / 5, 0, 1) * 15, 15],
    ['Preço de impulso', !price ? 0 : price >= 20 && price <= 150 ? 10 : price < 20 ? 6 : clamp(10 - (price - 150) / 30, 0, 10), 10]];
  const missing = [['price', 'preço'], ['commission', 'comissão'], ['rating', 'avaliação'], ['sales', 'vendas'], ['demo', 'demonstração']].filter(([k]) => !num(p[k])).map(x => x[1]);
  return { total: Math.round(parts.reduce((a, x) => a + x[1], 0)), parts, missing, gain };
}

function parseBeats(s) {
  return String(s || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(a => a[0]).map(([type, sec, goal, say]) =>
    ({ type: TYPES[type] ? type : 'prova', sec: clamp(num(sec) || 4, 1, 20), goal: goal || '', say: say || '' }));
}
function fillTemplate(beats, p) {
  const low = s => { s = String(s || '').trim().replace(/[.!]+$/, ''); return s; };
  const v = { produto: low(p.name) || 'produto', dor: low(p.pain) || 'esse problema', solucao: low(p.solution) || 'veja como funciona', beneficio: low(String(p.benefits || '').split('\n')[0]) || 'simples de usar', preco: brl(p.price) || 'esse preço' };
  return beats.map(b => {
    let say = b.say.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m).replace(/(^|[.!?]\s+)(\p{Ll})/gu, (m, a, c) => a + c.toUpperCase());
    if (b.say.startsWith('...')) say = b.say.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
    return { type: b.type, sec: b.sec, say, text: '', layout: 'auto', media: '' };
  });
}
const spoken = v => v.scenes.map(s => (s.say || '').trim()).filter(Boolean).join(' ');

// Linha do tempo: usa os tempos reais da voz quando existem, senão a duração de cada cena.
function timeline(v, audioDur) {
  const counts = v.scenes.map(s => toks(s.say).length), total = counts.reduce((a, b) => a + b, 0);
  const words = (v.words || []).filter(w => !/[\[\]]/.test(w.text)), exact = audioDur && words.length === total && total > 0;
  let t = 0, n = 0;
  const scenes = v.scenes.map((s, i) => {
    const c = counts[i], tk = toks(s.say), start = t;
    let end, ws;
    if (exact && c) {
      const last = n + c >= total;
      end = last ? audioDur : words[n + c].start;
      ws = tk.map((x, j) => ({ text: x, start: words[n + j].start, end: words[n + j].end }));
    } else {
      const d = audioDur && total ? audioDur * c / total : num(s.sec) || 3;
      end = start + d;
      const chars = tk.reduce((a, x) => a + x.length + 2, 0) || 1; let u = start;
      ws = tk.map(x => { const q = d * .94 * (x.length + 2) / chars, o = { text: x, start: u, end: u + q }; u += q; return o; });
    }
    n += c; t = end;
    return { ...s, start, end, words: ws };
  });
  return { scenes, dur: t, exact: !!exact };
}
function layoutOf(s, hasChar, hasProd) {
  if (s.layout && s.layout !== 'auto') return s.layout;
  const want = { gancho: 'personagem', problema: 'personagem', virada: 'produto', solucao: 'produto', prova: 'dividida', oferta: 'produto', cta: 'dividida' }[s.type] || 'produto';
  if (want === 'personagem') return hasChar ? want : hasProd ? 'produto' : 'texto';
  if (want === 'dividida') return hasChar && hasProd ? want : hasProd ? 'produto' : hasChar ? 'personagem' : 'texto';
  return hasProd ? want : hasChar ? 'personagem' : 'texto';
}

const W = 1080, H = 1920;
function cover(c, m, x, y, w, h, z = 1, dx = 0) {
  const mw = m.videoWidth || m.naturalWidth || m.width, mh = m.videoHeight || m.naturalHeight || m.height; if (!mw) return;
  const k = Math.max(w / mw, h / mh) * z, dw = mw * k, dh = mh * k;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.drawImage(m, x + (w - dw) / 2 + dx, y + (h - dh) / 2, dw, dh); c.restore();
}
function wrap(c, words, max) {
  const lines = [[]]; let w = 0; const sp = c.measureText(' ').width;
  for (const x of words) { const q = c.measureText(x.t).width; if (w && w + sp + q > max) { lines.push([]); w = 0; } x.w = q; lines.at(-1).push(x); w += (w ? sp : 0) + q; }
  return lines;
}
function drawText(c, words, vis, size, cy, max, tilt = 0) {
  if (tilt) { c.save(); c.translate(540, cy); c.rotate(tilt); c.translate(-540, -cy); drawText(c, words, vis, size, cy, max); c.restore(); return; }
  c.font = `700 ${size}px "${vis.font}", sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round';
  let lines = wrap(c, words, max);
  while (size > 40 && (lines.length > 4 || words.some(x => x.w > max))) { size -= 4; c.font = `700 ${size}px "${vis.font}", sans-serif`; lines = wrap(c, words, max); }
  const lh = size * 1.22, sp = c.measureText(' ').width; let y = cy - (lines.length - 1) * lh / 2;
  for (const l of lines) {
    const lw = l.reduce((a, x) => a + x.w, 0) + sp * (l.length - 1); let x = 540 - lw / 2 - 20; // levemente à esquerda: os botões do TikTok ficam à direita
    if (vis.style === 'caixa') { c.fillStyle = vis.bg; c.beginPath(); c.roundRect(x - 26, y - lh / 2 - 2, lw + 52, lh + 4, 18); c.fill(); }
    for (const q of l) {
      if (vis.style === 'contorno') { c.strokeStyle = 'rgba(0,0,0,.88)'; c.lineWidth = size * .17; c.strokeText(q.t, x, y); }
      if (vis.style === 'sombra') { c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 22; c.shadowOffsetY = 4; }
      c.fillStyle = q.on ? vis.hi : vis.color; c.fillText(q.t, x, y); c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
      x += q.w + sp;
    }
    y += lh;
  }
}
// r = { tl, vis, char, charColor, charName, prods:[elementos], media:{id:elemento}, price, safe }
function drawFrame(c, t, r) {
  const { tl, vis } = r; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = vis.bg; c.fillRect(0, 0, W, H);
  if (!tl.scenes.length) return;
  let i = tl.scenes.findIndex(s => t < s.end); if (i < 0) i = tl.scenes.length - 1;
  const s = tl.scenes[i], p = clamp((t - s.start) / Math.max(.1, s.end - s.start), 0, 1);
  let ly = 'texto';
  if (r.anim) drawStage(c, t, s, i, r); else {
  const own = s.media && r.media[s.media], prod = own || r.prods[i % Math.max(1, r.prods.length)]; ly = layoutOf(s, !!r.char, !!prod);
  const z = vis.motion === 'zoom' ? 1.02 + p * .13 : vis.motion === 'suave' ? 1.02 + p * .05 : vis.motion === 'deslizar' ? 1.12 : 1, dx = vis.motion === 'deslizar' ? (p - .5) * 90 * (i % 2 ? -1 : 1) : 0;
  const main = own || (ly === 'personagem' ? r.char : ly === 'texto' ? null : prod);
  if (main) cover(c, main, 0, 0, W, H, z, dx);
  else { c.fillStyle = vis.hi; c.globalAlpha = .16; c.beginPath(); c.arc(860, 420, 420 + p * 60, 0, 7); c.fill(); c.globalAlpha = 1; }
  if (main) { const g = c.createLinearGradient(0, H * .45, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.62)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  if (ly === 'dividida' && r.char && r.char !== main) {
    const R = 165, x = 235, y = 1375; c.save(); c.beginPath(); c.arc(x, y, R + 10, 0, 7); c.fillStyle = r.charColor; c.fill(); c.beginPath(); c.arc(x, y, R, 0, 7); c.clip();
    cover(c, r.char, x - R, y - R, 2 * R, 2 * R * 1.35, 1.25); c.restore();
  }
  }
  if (r.price && (s.type === 'oferta' || s.type === 'cta')) {
    c.font = `700 84px "${vis.font}", sans-serif`; const w = c.measureText(r.price).width + 80; c.save(); c.translate(540 - 20, r.anim ? 365 : 330); c.rotate(-.035); const k = 1 + Math.max(0, .25 - p) * .5; c.scale(k, k);
    c.fillStyle = vis.hi; c.beginPath(); c.roundRect(-w / 2, -75, w, 150, 26); c.fill(); c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(r.price, 0, 4); c.restore();
  }
  const up = x => vis.upper === 'sim' ? x.toUpperCase() : x;
  if (s.text) drawText(c, toks(up(s.text)).map(x => ({ t: x, on: !!r.anim })), vis, Math.round(num(vis.size) * 1.12), !r.anim && (s.type === 'cta' || s.type === 'oferta') ? 560 : r.anim && r.price && (s.type === 'cta' || s.type === 'oferta') ? 185 : 235, 860, r.anim ? -.045 : 0);
  if (s.words.length) { // 4 palavras por vez, com destaque na palavra falada
    let a = s.words.findIndex(w => t < w.end); if (a < 0) a = s.words.length - 1; const g = Math.floor(a / 4) * 4;
    drawText(c, s.words.slice(g, g + 4).map((w, j) => ({ t: up(w.text), on: g + j === a })), vis, clamp(num(vis.size) || 76, 40, 130), Math.min(H * clamp(num(vis.pos) || 62, 15, 76) / 100, ly === 'dividida' && r.char ? 1050 : H), 860);
  }
  if (s.type === 'cta' && !r.anim) { const y = 1590 + Math.abs(Math.sin(t * 5)) * 26, x = 235; if (ly !== 'dividida') { c.fillStyle = vis.hi; c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 10; c.beginPath(); c.moveTo(x - 28, y - 110); c.lineTo(x + 28, y - 110); c.lineTo(x + 28, y - 30); c.lineTo(x + 70, y - 30); c.lineTo(x, y + 45); c.lineTo(x - 70, y - 30); c.lineTo(x - 28, y - 30); c.closePath(); c.stroke(); c.fill(); } }
  const q = (t - s.start) / .16; if (i && q < 1) { c.fillStyle = '#fff'; c.globalAlpha = (1 - q) * .35; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  if (r.safe) { c.fillStyle = 'rgba(216,50,47,.3)'; c.fillRect(0, 1550, W, 370); c.fillRect(940, 700, 140, 850); c.fillRect(0, 0, W, 130); }
}
if (typeof module !== 'undefined') module.exports = { num, score, parseBeats, fillTemplate, timeline, layoutOf, toks };
