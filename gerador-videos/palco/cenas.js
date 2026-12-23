// Cada cena recebe (c, x): c = dados do roteiro, x = tempos e fotos. Devolve HTML com animações CSS.
const M = 'cubic-bezier(.3,1.1,.5,1)';
const an = (nome, ini, dur = .5, resto = `${M} both`) => `${nome} ${dur}s ${ini.toFixed(3)}s ${resto}`;
const laco = (nome, dur, atraso = 0) => `${nome} ${dur}s ${(-atraso).toFixed(2)}s ease-in-out infinite both`;
const no = (x, y, w, h, html, a = '', est = '') => `<div class="no" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;animation:${a || 'none'};${est}">${html}</div>`;
const centro = (y, h, html, a) => no(140, y, 800, h, `<div class="dentro">${html}</div>`, a);
const mexe = (html, a, est = '') => `<div class="dentro" style="animation:${a};${est}">${html}</div>`;
const pilula = (t, nome = '', est = '') => `<div class="pilula" style="font-size:${Math.min(44, 1040 / Math.max(1, String(t).length))}px;${est}">${nome ? icone(nome, 58, 5) : ''}${esc(t)}</div>`;
// encolhe a letra conforme o texto e a largura disponível
const letra = (t, larg, max) => { const s = String(t), p = Math.max(...s.split(/\s+/).map(w => w.length), 1); return Math.min(max, larg / (p * .58), max * Math.sqrt(26 / Math.max(26, s.length))); };
const titulo = (t, larg = 760, max = 66, est = '') => `<div class="titulo" style="font-size:${letra(t, larg, max)}px;${est}">${esc(t)}</div>`;

function gente(p, i, cx, base, esc_, ini, ritmo = 'respira') {
  const w = 330 * esc_, h = 660 * esc_;
  const corpo = `<svg width="${w}" height="${h}" viewBox="-165 -650 330 660" style="overflow:visible;transform-origin:50% 100%;animation:${laco(ritmo, ritmo === 'danca' ? 1.15 : 2.4, i * .3)}">${pessoa(p, i)}</svg>`;
  const emb = p && p.emblema ? no(w / 2 - 65 * esc_, -118 * esc_, 130 * esc_, 130 * esc_, mexe(icone(p.emblema, 130 * esc_), laco('flutua', 2.2, i * .5)), an('pula', ini + .3)) : '';
  return no(cx - w / 2, base - h, w, h, corpo + emb, an('sobe', ini, .5));
}
const raios = (cx, cy, r, c = '#ffffff66') => no(cx - r, cy - r, 2 * r, 2 * r, `<svg viewBox="-100 -100 200 200" width="${2 * r}" height="${2 * r}">${[...Array(12)].map((_, i) => `<path d="M0 0-13 -100H13Z" transform="rotate(${i * 30})" fill="${c}"/>`).join('')}</svg>`, 'gira 16s linear infinite both');
const foto = (x, i = 0) => `<div class="foto"><img src="${x.foto(i)}"></div>`;
const claro = h => { const n = parseInt(h.slice(1).padEnd(6, '0').slice(0, 6), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 150; };
function confete(ini) {
  const cs = ['#ff4d6d', '#ffcb2e', '#4c7dff', '#22b573', '#8a5bff', '#fff'];
  return [...Array(34)].map((_, i) => no((i * 197) % 1060, -40, i % 3 ? 20 : 28, i % 2 ? 32 : 20, '', `confete ${(2.2 + (i * 7 % 10) / 7).toFixed(2)}s linear ${(ini + (i * 13 % 20) / 14).toFixed(2)}s infinite both`, `background:${cs[i % 6]};border-radius:${i % 4 ? 5 : 20}px`)).join('');
}

const CENAS = {
  personagens(c, x) {
    const n = c.elenco.length, xs = { 1: [540], 2: [350, 730], 3: [265, 540, 815] }[n], e = { 1: 1.22, 2: 1.12, 3: .92 }[n] * (c.etiqueta && c.elenco.some(p => p.emblema) ? .86 : 1);
    return c.elenco.map((p, i) => gente(p, i, xs[i], 1150, e, x.t0 + i * .12)).join('')
      + (c.etiqueta ? centro(200, 90, pilula(c.etiqueta), an('pula', x.fala(1))) : '');
  },
  conversa(c, x) {
    return gente(c.personagem || {}, 0, 380, 1150, 1.02, x.t0)
      + no(440, 215, 500, 270, `<div class="papel dentro" style="flex-direction:column;gap:10px;padding:24px;position:relative">
          <svg width="90" height="70" style="position:absolute;left:70px;bottom:-54px"><path d="M10 0H84L16 66Z" fill="#fffdf7"/></svg>
          ${c.icone ? icone(c.icone, 96, 0) : ''}${titulo(c.balao, 440, 58)}</div>`, an('pula', x.t0 + .3), 'transform-origin:20% 110%');
  },
  virada(c, x) {
    const m = x.ini + x.dur * .4;
    return no(250, 330, 580, 700, `<div style="width:100%;height:100%;animation:${an('amassa', x.ini + x.dur - .4, .5, 'ease-in both')}"><div class="papel dentro" style="flex-direction:column;gap:42px;padding:50px;border-radius:14px;animation:${an('treme', m + .1, .35, 'linear both')}">
        ${titulo(c.titulo, 480, 88)}
        ${[1, .8, .92].map(w => `<div style="height:16px;border-radius:9px;background:#e4dccb;width:${w * 80}%"></div>`).join('')}
        <div class="no titulo" style="inset:auto -40px 210px;padding:16px 10px 22px;font-size:${letra(c.carimbo, 560, 104)}px;color:#e8304a;border:14px solid #e8304a;border-radius:26px;background:#fffdf7e6;animation:${an('carimba', m, .16, 'ease-in both')}">${esc(c.carimbo)}</div></div></div>`, an('cai', x.t0, .5));
  },
  produto(c, x) {
    return raios(540, 690, 760) + no(230, 380, 620, 620, mexe(foto(x, c.foto), laco('flutua', 3)), an('pula', x.t0, .55))
      + [[190, 340, 'brilho'], [800, 900, 'estrela'], [810, 330, 'brilho']].map((s, i) => no(s[0], s[1], 100, 100, mexe(icone(s[2], 100), laco('pulsa', 1.2, i * .4)), an('pula', x.t0 + .3 + i * .12))).join('')
      + (c.etiqueta ? centro(215, 90, pilula(c.etiqueta), an('pula', x.fala(1))) : '');
  },
  mistura(c, x) {
    // duas cores ou ingredientes se encontram e formam o resultado
    const m = x.ini + x.dur * .5, bola = (d, px, a, sai, padrao) => no(px, 390, 380, 380, `<div class="dentro" style="animation:${an(sai, m - .25, .4, 'ease-in both')}"><div class="dentro" style="border-radius:50%;border:18px solid #fff;box-shadow:0 16px 0 #23194230;background:${cor(d.cor, padrao)}">${titulo(d.texto, 300, 66, `color:${claro(cor(d.cor, padrao)) ? TINTA : '#fff'}`)}</div></div>`, a);
    return bola(c.a, 135, an('daesq', x.t0, .5), 'encontraA', '#ffd23e') + bola(c.b, 565, an('dadir', x.t0 + .15, .5), 'encontraB', '#7a4fe0')
      + no(485, 525, 110, 110, `<div class="dentro titulo" style="font-size:150px;color:#fff;-webkit-text-stroke:26px #231942;paint-order:stroke;animation:${an('some', m - .25, .15, 'linear both')}">+</div>`, an('pula', x.t0 + .4))
      + no(0, 0, 1080, 1920, raios(540, 560, 620), an('surge', m + .05, .2))
      + no(360, 370, 360, 360, mexe(icone(c.resultado.icone || 'brilho', 360, 5), laco('pulsa', 1.6)), an('pula', m + .1))
      + [[250, 330], [730, 640], [745, 320]].map((s, i) => no(s[0], s[1], 110, 110, mexe(icone('brilho', 110), laco('pulsa', 1.1, i * .4)), an('pula', m + .3 + i * .1))).join('')
      + centro(850, 170, titulo(c.resultado.texto, 700, 72, 'background:#fffdf7;padding:22px 42px 28px;border-radius:30px;box-shadow:0 12px 0 #23194230'), an('pula', m + .25));
  },
  detalhes(c, x) {
    const f = x.focos(c.foto), L = 270, n = c.pontos.length;
    return no(190, 250, 700, 700, foto(x, c.foto), an('pula', x.t0, .55))
      + c.pontos.map((p, i) => {
        const a = x.ini + x.dur * (i + .06) / n + (i ? 0 : .3), b = x.ini + x.dur * (i + 1) / n;
        const [px, py] = f[i], cx = 210 + 660 * px / 100, cy = 270 + 660 * py / 100, z = 1.9;
        const sai = i < n - 1 ? `,some .12s ${(b - .02).toFixed(3)}s linear forwards` : '';
        return no(cx - L / 2, cy - L / 2, L, L, `<svg width="${L}" height="${L}" viewBox="0 0 270 270" style="position:absolute;overflow:visible"><path d="M225 225 300 300" stroke="#fff" stroke-width="62" stroke-linecap="round"/><path d="M225 225 300 300" stroke="#231942" stroke-width="38" stroke-linecap="round"/></svg>
          <div style="position:absolute;inset:0;border-radius:50%;border:18px solid #231942;outline:12px solid #fff;overflow:hidden;background:#fff"><img src="${x.foto(c.foto)}" style="position:absolute;width:${660 * z}px;height:${660 * z}px;object-fit:contain;left:${117 - 660 * z * px / 100}px;top:${117 - 660 * z * py / 100}px"></div>`, an('pula', a) + sai)
          + centro(1010, 100, pilula(p, 'lupa'), an('pula', a + .15) + sai);
      }).join('');
  },
  medidor(c, x) {
    const max = Math.max(c.de, c.para) || 1, a = x.ini + x.dur * .3, d = Math.min(1.3, x.dur * .4), v = n => Math.max(.04, n / max).toFixed(3);
    const bom = '#22b573';
    return centro(205, 100, pilula(c.rotulo, c.icone), an('pula', x.t0))
      + no(250, 350, 230, 740, `<div class="papel" style="height:100%;padding:26px;border-radius:115px"><div style="height:100%;border-radius:90px;background:#ece4d3;overflow:hidden"><div style="height:100%;background:${bom};transform-origin:bottom;--de:${v(c.de)};--para:${v(c.para)};animation:${an('enche', a, d)}"></div></div></div>`, an('sobe', x.t0, .5))
      + [...Array(7)].map((_, i) => no(500, 400 + i * 104, i % 3 ? 40 : 66, 13, '', an('surge', x.t0 + .2 + i * .04, .2), 'background:#231942;border-radius:9px')).join('')
      + no(560, 560, 380, 300, `<div class="papel dentro" style="flex-direction:column"><div class="titulo conta" data-de="${+c.de}" data-para="${+c.para}" data-ini="${a}" data-dur="${d}" style="font-size:${Math.min(150, 300 / (String(c.para).length * .52))}px">${esc(c.de)}</div>${titulo(c.unidade || '', 330, 58)}</div>`, an('pula', x.t0 + .25));
  },
  comparacao(c, x) {
    const lado = (d, i) => {
      const bom = i === 1, px = bom ? 555 : 135, ini = bom ? x.ini + x.dur * .45 : x.t0;
      return no(px, 260, 390, 840, `<div class="papel" style="height:100%;border:14px solid ${bom ? '#22b573' : '#e8304a'};position:relative;overflow:hidden;background:${bom ? '#e2fbee' : '#ffe6e6'}">
          <div style="height:200px;padding:20px;display:flex;align-items:center;justify-content:center">${titulo(d.titulo, 310, 54)}</div>
          ${gente({ humor: bom ? 'feliz' : 'triste', braco: bom ? 'alto' : 'baixo', cabelo: 'cacheado', roupa: bom ? '#4c7dff' : '#9aa3bd', ...d }, i, 181, 805, .8, ini + .15)}</div>
          ${d.icone ? no(i ? 270 : 0, 170, 120, 120, icone(d.icone, 120), an('pula', ini + .35)) : ''}
          ${no(145, -52, 100, 100, icone(bom ? 'check' : 'xis', 100), an('pula', ini + .25))}`, an(bom ? 'dadir' : 'daesq', ini, .5));
    };
    return lado(c.ruim, 0) + lado(c.bom, 1);
  },
  opcoes(c, x) {
    const n = c.itens.length, cols = n === 4 ? 2 : n, w = cols === 1 ? 420 : (800 - 26 * (cols - 1)) / cols, h = n === 4 ? 300 : 400;
    const x0 = 540 - (w * cols + 26 * (cols - 1)) / 2, y0 = n === 4 ? 420 : 520;
    return centro(230, 150, titulo(c.titulo, 780, 78, 'background:#fffdf7;padding:18px 40px 24px;border-radius:28px;box-shadow:0 12px 0 #23194230'), an('pula', x.t0))
      + c.itens.map((t, i) => {
        const fim = i === n - 1, casa = x.nf >= n; // uma fala por item: o destaque segue a voz
        const a = casa ? x.fala(x.nf - n + i) + (i || x.nf > n ? 0 : .35) : x.ini + x.dur * (.25 + .7 * i / n);
        const ate = casa && !fim ? x.fala(x.nf - n + i + 1) - a : x.dur * .7 / n;
        return no(x0 + (i % cols) * (w + 26), y0 + Math.floor(i / cols) * (h + 34), w, h, `<div class="papel" style="height:100%;padding:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;animation:${fim ? an('focafica', a, .2, 'ease both') : an('foca', a, ate, 'ease both')}"><img src="${x.foto(i)}" style="width:${Math.min(w - 40, h - 130)}px;height:${h - 130}px;object-fit:contain;border-radius:18px"><div style="min-height:70px;display:flex;align-items:center">${titulo(t, w - 40, 54)}</div></div>`, an('pula', x.t0 + .15 + i * .1));
      }).join('');
  },
  beneficios(c, x) {
    const n = c.itens.length, h = 176, y0 = 660 - n * (h + 26) / 2;
    return c.itens.map((b, i) => no(150, y0 + i * (h + 26), 780, h, `<div class="papel" style="height:100%;display:flex;align-items:center;gap:32px;padding:0 40px">${icone(b.icone, 112)}${titulo(b.texto, 540, 62, 'text-align:left')}</div>`,
      an(i % 2 ? 'dadir' : 'daesq', i ? x.fala(Math.round(i * x.nf / n)) - .1 : x.t0, .45))).join('');
  },
  objecao(c, x) {
    const m = x.ini + x.dur * .5;
    return gente({ humor: c.humor || 'surpreso', cabelo: 'coque', ...(c.personagem || {}) }, 1, 540, 1165, .86, x.t0)
      + no(150, 210, 780, 170, `<div class="papel dentro" style="padding:0 30px;background:#ffe6e6">${titulo(c.pergunta, 660, 62)}</div><div class="no" style="left:60px;right:60px;top:80px;height:15px;border-radius:9px;background:#e8304a;transform-origin:left;animation:${an('risca', m, .25, 'ease both')}"></div>`, an('daesq', x.t0 + .1))
      + no(150, 420, 780, 150, `<div class="papel dentro" style="gap:24px;padding:0 30px;background:#d8f9e7">${icone('check', 86)}${titulo(c.resposta, 560, 58)}</div>`, an('pula', m + .2));
  },
  festa(c, x) {
    const el = c.elenco && c.elenco.length ? c.elenco : [{ cabelo: 'coque' }, { cabelo: 'cacheado', humor: 'apaixonado' }, { cabelo: 'longo' }];
    const xs = { 1: [540], 2: [350, 730], 3: [265, 815, 540] }[el.length];
    const ordem = el.length === 3 ? [0, 2, 1] : el.map((_, i) => i);
    const luz = [...Array(9)].map((_, i) => no(60 + i * 115, 205 + 46 * Math.sin(i / 8 * Math.PI), 46, 60, `<div style="height:100%;border-radius:45%;border:7px solid #fff;background:${['#ff4d6d', '#ffcb2e', '#4c7dff', '#22b573'][i % 4]}"></div>`, laco('pulsa', .8, i * .2))).join('');
    return `<svg class="no" style="left:0;top:0" width="1080" height="400"><path d="M0 180Q540 300 1080 180" fill="none" stroke="#231942" stroke-width="8"/></svg>` + luz
      + ordem.map((k, j) => gente({ braco: 'alto', ...el[k] }, k, xs[j], j === 2 ? 1165 : 1130, j === 2 ? 1.05 : .88, x.t0 + j * .1, 'danca')).join('')
      + confete(x.ini + x.dur * .35) + (c.etiqueta ? centro(330, 90, pilula(c.etiqueta, 'estrela'), an('pula', x.fala(1))) : '');
  },
  carrinho(c, x) {
    const it = c.itens || [];
    return raios(540, 560, 780) + no(300, 215, 480, 480, mexe(foto(x, c.foto), laco('flutua', 2.6)), an('cai', x.t0, .5))
      + (it.length ? centro(735, 90, `<div style="display:flex;gap:18px;zoom:${Math.min(1, 24 / (it.join('').length + it.length * 3))}">${it.map(t => pilula(t)).join('')}</div>`, an('pula', x.t0 + .4)) : '')
      + [0, .6].map(d => no(420, 870, 240, 240, '<div style="height:100%;border-radius:50%;border:12px solid #fff"></div>', `anel 1.2s ${(-d).toFixed(1)}s ease-out infinite both`)).join('')
      + no(420, 870, 240, 240, `<div style="height:100%;animation:${laco('pulsa', 1.2)}"><div class="dentro" style="border-radius:50%;background:#ff6a2b;border:16px solid #fff;box-shadow:0 14px 0 #23194230"><svg width="124" height="124" viewBox="0 0 100 100"><path d="M8 18H22L34 62H76L88 32H28" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="40" cy="80" r="8" fill="#fff"/><circle cx="70" cy="80" r="8" fill="#fff"/></svg></div></div>`, an('pula', x.t0 + .2))
      + no(570, 1000, 190, 190, mexe(`<svg width="190" height="190" viewBox="0 0 100 100" style="overflow:visible">${adesivo(k => k.f('M24 8C32 2 38 8 40 16L45 38C56 34 82 42 86 52L88 78C86 92 76 98 60 98 44 98 38 90 32 80L16 60C14 52 24 48 30 56L22 20Z', '#f2bd94') + k.so(k.l('M58 42 60 56M71 45 72 58', '#c98a5c', 4)), 6)}</svg>`, laco('toca', 1.2)), an('surge', x.t0 + .5, .2));
  },
};
