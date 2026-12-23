// montar(projeto) constrói tudo uma vez; buscar(t) mostra qualquer instante de forma determinística.
const TRANS = .32;
let linha = [];

// "mais *bonito*!" -> tiras de papel, uma por palavra; expressões destacadas ficam juntas
function legenda(texto) {
  const partes = [];
  texto.replace(/([*#])([^*#]+)\1([^\s*#]*)|[^\s*#]+/g, (tudo, m, dentro, resto) => {
    partes.push(m ? [dentro.trim() + resto, m === '*' ? 'pos' : 'neg'] : [tudo, '']);
  });
  const tam = partes.reduce((s, p) => s + p[0].length + 1, 0);
  const maior = Math.max(...partes.map(p => p[0].length));
  const px = Math.min(tam > 40 ? 62 : tam > 24 ? 76 : 90, 740 / (maior * .56));
  const linhas = [[]]; let larg = 0;
  for (const p of partes) {
    const w = (p[0].length + 1) * px * .56;
    if (larg + w > 740 && linhas.at(-1).length) { linhas.push([]); larg = 0; }
    linhas.at(-1).push(p); larg += w;
  }
  return linhas.map(l => `<div style="display:flex">${l.map((p, i) => `<span class="tira ${p[1]} ${i ? '' : 'ini'} ${i === l.length - 1 ? 'fim' : ''}" style="font-size:${px.toFixed(1)}px">${esc(p[0])}</span>`).join('')}</div>`).join('<div style="width:100%"></div>');
}

async function montar(projeto) {
  const fotos = projeto.fotos || [];
  const palco = document.getElementById('palco');
  palco.innerHTML = projeto.cenas.map((c, n) => {
    // na primeira cena os elementos já começam no lugar: o quadro 0 é a capa
    const t0 = n ? c.inicio + .05 : -.8;
    const x = {
      ini: c.inicio, dur: c.fim - c.inicio, t0, nf: c.falas.length,
      fala: i => n || i ? c.falas[Math.min(i, c.falas.length - 1)].inicio : -.8,
      focos: i => (projeto.focos || [])[i || 0] || [[34, 34], [62, 50], [44, 68]],
      foto: i => fotos[i || 0] || fotos[0] || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',
    };
    const entra = n ? `animation:${['folhaA', 'folhaB', 'folhaC'][n % 3]} ${TRANS}s ${(c.inicio - .15).toFixed(3)}s cubic-bezier(.2,.8,.3,1) both` : '';
    return `<div class="cena" style="z-index:${n};${entra}">${fundo(c.fundo)}
      <div class="no" style="inset:0;transform-origin:50% 38%;animation:chega ${(x.dur + .4).toFixed(2)}s ${c.inicio.toFixed(3)}s linear both">${CENAS[c.tipo](c, x)}</div>
      ${c.falas.map((f, i) => `<div class="legenda"><div class="dentro" style="flex-wrap:wrap;gap:14px 0;align-content:center;animation:${an('pula', n || i ? f.inicio - .04 : -.8, .24)}">${legenda(f.texto)}</div></div>`).join('')}</div>`;
  }).join('');
  await document.fonts.ready;
  await Promise.all([document.fonts.load('90px Lilita'), document.fonts.load('900 44px Nunito')]);
  await Promise.all([...palco.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  linha = projeto.cenas.map((c, n) => {
    const el = palco.children[n];
    const anims = el.getAnimations({ subtree: true });
    anims.forEach(a => a.pause());
    return {
      el, anims, de: n ? c.inicio - .15 : 0, ate: n < projeto.cenas.length - 1 ? projeto.cenas[n + 1].inicio - .15 + TRANS : 1e9,
      legendas: [...el.querySelectorAll('.legenda')].map((l, i) => ({ l, de: i ? c.falas[i].inicio - .04 : -1, ate: i < c.falas.length - 1 ? c.falas[i + 1].inicio - .04 : 1e9 })),
      contas: [...el.querySelectorAll('.conta')],
    };
  });
}

function buscar(t) {
  for (const s of linha) {
    const on = t >= s.de && t < s.ate;
    s.el.classList.toggle('ativa', on);
    for (const q of s.legendas) q.l.classList.toggle('ativa', on && t >= q.de && t < q.ate);
    if (!on) continue;
    for (const a of s.anims) a.currentTime = t * 1000;
    for (const e of s.contas) {
      const d = e.dataset, p = Math.min(1, Math.max(0, (t - d.ini) / d.dur)), casas = Math.max(...[d.de, d.para].map(v => (v.split('.')[1] || '').length));
      e.textContent = (+d.de + (d.para - d.de) * (1 - (1 - p) ** 3)).toFixed(casas).replace('.', ',');
    }
  }
}
