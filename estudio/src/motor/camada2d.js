/* Camadas 2D: texto cinético, formas, interface, imagem, transições e as cenas do Modo rápido.
   Medidas em pixels de um quadro com o lado menor igual a 1080; posição em % do quadro, a partir do centro. */
import { num, cor, opc, sim, txt, mid, grupo, tipo } from './esquema.js';
import { FONTES, larguraLetra, comporLetras, estadoLetra, letraCifrada, ESTILOS_LETRA, ORDENS, UNIDADES } from './letras.js';
import { FONTES_OP, contarTexto, iniciais } from './elementos.js';
import { HUDS, desenharHud } from './hud.js';
import { semear, acaso, ruido1 } from '../base/ruido.js';
import { limitar, comAlfa, mistura, textoSobre } from '../base/nucleo.js';
import { curva } from '../base/curvas.js';

const RAD = Math.PI / 180, TAU = Math.PI * 2;
const LUGAR = grupo('Posição', [num('px', 'Posição X (%)', 0, -150, 150, 0.1), num('py', 'Posição Y (%)', 0, -150, 150, 0.1), num('rot', 'Rotação', 0, -3600, 3600, 0.5), num('esc', 'Escala', 1, 0, 20), num('op', 'Opacidade', 1, 0, 1)]);
const por2d = (id, def) => tipo(id, { d2: true, criar: () => ({ aplicar() {}, liberar() {}, desenhar: def.desenhar }), ...def, campos: [...def.campos, ...LUGAR] });
/** Leva o contexto para a posição da camada, com os ajustes do formato e dos modificadores. */
function posicionar(c, k) { const { v, s, L } = k; c.translate((v.px + (L.x || 0)) / 100 * k.W + s.dx * 60, (v.py + (L.y || 0)) / 100 * k.H - s.dy * 60); c.rotate((v.rot + s.drz) * RAD); const e = v.esc * (L.e ?? 1) * s.de * (k.aj || 1); c.scale(e, e); k.matriz = c.getTransform(); c.globalAlpha = v.op * s.brilho; }

/** Letras de uma camada de texto 2D. Texto trocado em template respeita o espaço do original e a borda do quadro. */
export function disporTexto(v, camada, L, W, aj = 1, texto = v.texto) {
  const un = W / 100 / v.tam / aj / (L.e || 1), op = { fonte: v.fonte, espaco: v.espaco, linha: v.linha, largura: v.larg * un, alinha: v.alinha, caixa: v.caixa }; if (!v.cabe || !camada.texto0) return comporLetras(texto, op);
  const o = comporLetras(camada.texto0, op), lo = o.W * o.escala, h = o.linhas * o.escala, cx = v.px + (L.x || 0), lim = ((v.alinha === 'esquerda' ? 50 - cx : v.alinha === 'direita' ? 50 + cx : 2 * (50 - Math.abs(cx))) - 3) * un - (v.fita ? 2 * v.folga / v.tam : 0);
  // Só a borda contém o texto se o original também cabia nela: letreiro que atravessa a tela continua atravessando.
  const largura = lo <= lim && !camada.trilhas.px ? Math.max(lo, Math.min(op.largura, lim)) : op.largura; return comporLetras(texto, { ...op, largura, cabe: v.tam < 70 && h <= 1 ? 2 : h * 1.08 });
}
por2d('texto2d', {
  rot: 'Texto 2D', g: 'Texto', campos: [
    ...grupo('Texto', [txt('texto', 'Texto', 'Seu texto', { area: true, refaz: false }), opc('fonte', 'Fonte', 'inter-tight', FONTES_OP), sim('caixa', 'Maiúsculas', false), num('tam', 'Tamanho', 120, 6, 900, 1), num('larg', 'Largura máxima (%)', 86, 5, 300, 1), opc('alinha', 'Alinhar', 'centro', [['esquerda', 'Esquerda'], ['centro', 'Centro'], ['direita', 'Direita']]), num('espaco', 'Espaço entre letras', 0, -0.2, 2, 0.005), num('linha', 'Altura da linha', 1.05, 0.6, 3, 0.01), num('num', 'Número (use {n} no texto)', 0, -1e9, 1e9, 1), sim('cabe', 'Encolher para caber no lugar do original', true)]),
    ...grupo('Aparência', [cor('cor', 'Cor', '@t'), cor('corDest', 'Cor do destaque (*palavra*)', '@a'), sim('cheio', 'Preencher', true), num('contorno', 'Contorno', 0, 0, 30, 0.5), cor('corCont', 'Cor do contorno', '@a'), num('brilho2', 'Brilho', 0, 0, 80, 1), num('sombra2', 'Sombra', 0, 0, 80, 1), sim('fita', 'Fundo atrás do texto', false), cor('corFita', 'Cor do fundo', '@a'), num('cantoF', 'Cantos do fundo', 14, 0, 200, 1), num('folga', 'Folga do fundo', 26, 0, 200, 1)]),
    ...grupo('Repetir', [num('eco', 'Cópias', 0, 0, 20, 1), num('ecoY', 'Distância Y', 100, -600, 600, 1), num('ecoX', 'Distância X', 0, -600, 600, 1), num('ecoOp', 'Sumir por cópia', 0.18, 0, 1), sim('ecoCont', 'Cópias só com contorno', true)]),
    ...grupo('Animar letras', [num('an', 'Entrada', 1, 0, 1), num('sai', 'Saída', 0, 0, 1), opc('anEstilo', 'Estilo', 'subir', ESTILOS_LETRA), opc('anUni', 'Animar por', 'letra', UNIDADES), opc('anOrdem', 'Ordem', 'esq', ORDENS), num('anSobra', 'Defasagem entre letras', 1.4, 0, 8, 0.05), num('ondaL', 'Onda contínua', 0, 0, 1)]),
  ],
  desenhar(c, k) {
    const { v, t, W } = k, f = FONTES[v.fonte] || FONTES['inter-tight'], texto = contarTexto(v), m = disporTexto(v, k.camada, k.L, W, k.aj || 1, texto), T = v.tam * m.escala, op0 = v.op;
    posicionar(c, k); const uni = v.anUni, n = uni === 'letra' ? m.itens.length : uni === 'palavra' ? m.palavras : uni === 'linha' ? m.linhas : 1; k.saida = { w: m.W * T, h: m.H * T }; if (v.alinha !== 'centro') { c.translate((v.alinha === 'esquerda' ? 1 : -1) * m.W * T / 2, 0); k.matriz = c.getTransform(); }
    if (v.fita) { const q = limitar(v.an * 2) * (1 - limitar(v.sai * 2 - 1)), e = curva('expo.out')(q), w = m.W * T + v.folga * 2, h = m.H * T + v.folga * 1.7; c.fillStyle = v.corFita; c.beginPath(); c.roundRect(-w / 2, -h / 2, w * e, h, Math.min(v.cantoF, h / 2)); c.fill(); }
    const letras = (dx, dy, op, soCont, atraso) => {
      m.itens.forEach((q, j) => {
        const i = uni === 'letra' ? j : uni === 'palavra' ? q.palavra : uni === 'linha' ? q.linha : 0, e = estadoLetra(v.anEstilo, limitar(v.an * (1 + atraso) - atraso * 0.5), v.sai, i, n, v.anOrdem, v.anSobra, 3); if (e.o <= 0.004 || e.e <= 0.002) return;
        c.save(); const on = v.ondaL ? Math.sin(t * 3 - j * 0.55) * v.ondaL * 0.22 : 0, x = (q.x + q.w / 2 + e.x + q.x * e.esp) * T + dx, y = -(q.y + e.y * (e.m ? 0 : 1) + on) * T + dy, mm = m.cap * T / 2;
        if (e.m) { c.beginPath(); c.rect(x - q.w * T, y - m.cap * T * 1.34, q.w * T * 2, m.cap * T * 1.68); c.clip(); }
        c.translate(x, y - mm - (e.m ? e.y * T : 0)); c.rotate(-e.rz * RAD); const p = e.e * (1 + e.z * 0.32); c.scale(p * Math.max(0.001, Math.abs(Math.cos(e.ry * RAD))), p * Math.max(0.001, Math.abs(Math.cos(e.rx * RAD)))); c.globalAlpha = op0 * k.s.brilho * op * e.o;
        if (e.b > 0.02) c.filter = `blur(${(e.b * T * 0.16 * k.u).toFixed(2)}px)`; c.font = `${f.peso} ${T}px "${f.familia}", "Inter Tight", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const ch = e.cifra ? letraCifrada(t, j) : v.caixa ? q.ch.toUpperCase() : q.ch; if (e.cifra) c.scale(Math.min(1, q.w / larguraLetra(v.fonte, ch)), 1); const cl = q.dest ? v.corDest : v.cor;
        if (v.brilho2 > 0) { c.shadowColor = cl; c.shadowBlur = v.brilho2 * k.u; } else if (v.sombra2 > 0) { c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = v.sombra2 * k.u; c.shadowOffsetY = v.sombra2 * 0.3 * k.u; }
        if (v.cheio && !soCont) { c.fillStyle = cl; c.fillText(ch, 0, mm); } if (v.contorno > 0 || soCont) { c.lineWidth = Math.max(v.contorno, soCont ? 2.5 : 0); c.lineJoin = 'round'; c.strokeStyle = v.cheio && !soCont ? v.corCont : cl === v.cor && v.contorno > 0 ? v.corCont : cl; c.strokeText(ch, 0, mm); }
        c.restore();
      });
    };
    for (let i = Math.round(v.eco); i > 0; i--) letras(v.ecoX * i, v.ecoY * i, Math.max(0, 1 - v.ecoOp * i), v.ecoCont, i * 0.12), v.ecoX === 0 && letras(0, -v.ecoY * i, Math.max(0, 1 - v.ecoOp * i), v.ecoCont, i * 0.12);
    letras(0, 0, 1, false, 0);
  },
});

const FORMAS2 = {
  retangulo: ['Retângulo', (c, w, h, v) => c.roundRect(-w / 2, -h / 2, w, h, Math.min(v.canto, w / 2, h / 2))], elipse: ['Círculo', (c, w, h) => c.ellipse(0, 0, w / 2, h / 2, 0, -Math.PI / 2, Math.PI * 1.5)], linha: ['Linha', (c, w) => { c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0); }],
  triangulo: ['Triângulo', (c, w, h) => { c.moveTo(0, -h / 2); c.lineTo(w / 2, h / 2); c.lineTo(-w / 2, h / 2); c.closePath(); }], hexagono: ['Hexágono', (c, w, h) => { for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * 1.0472) * w / 2, Math.sin(i * 1.0472) * h / 2); c.closePath(); }], estrela: ['Estrela', (c, w, h) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.45 : 1, a = i * 0.62832 - Math.PI / 2; c.lineTo(Math.cos(a) * r * w / 2, Math.sin(a) * r * h / 2); } c.closePath(); }],
  explosao: ['Selo', (c, w, h) => { for (let i = 0; i < 32; i++) { const r = i % 2 ? 0.86 : 1, a = i / 32 * TAU; c.lineTo(Math.cos(a) * r * w / 2, Math.sin(a) * r * h / 2); } c.closePath(); }], seta: ['Seta', (c, w, h) => { [[-0.5, -0.18], [0.1, -0.18], [0.1, -0.5], [0.5, 0], [0.1, 0.5], [0.1, 0.18], [-0.5, 0.18]].forEach(([x, y]) => c.lineTo(x * w, y * h)); c.closePath(); }],
  onda: ['Onda', (c, w, h, v, t) => { for (let i = 0; i <= 80; i++) c.lineTo((i / 80 - 0.5) * w, Math.sin(i / 80 * 18 + t * 4) * h / 2); }], cruz: ['Cruz', (c, w, h) => { c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0); c.moveTo(0, -h / 2); c.lineTo(0, h / 2); }],
  raios: ['Raios', (c, w, h, v, t) => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + t * 0.15; c.moveTo(0, 0); c.lineTo(Math.cos(a) * w / 2, Math.sin(a) * w / 2); c.lineTo(Math.cos(a + 0.17) * w / 2, Math.sin(a + 0.17) * w / 2); c.closePath(); } }], pontos: ['Grade de pontos', (c, w, h, v, t) => { const g = 44; for (let y = -h / 2; y <= h / 2; y += g) for (let x = -w / 2; x <= w / 2; x += g) { const r = 3 + 5 * Math.max(0, Math.sin((x + y) * 0.006 + t * 2)); c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } }],
  rabisco: ['Traço à mão', (c, w, h) => { for (let i = 0; i <= 60; i++) { const q = i / 60; c.lineTo((q - 0.5) * w + Math.sin(q * 22) * w * 0.03, Math.sin(q * 9.5) * h * 0.24 + Math.sin(q * 31) * h * 0.1); } }],
};
por2d('forma2d', {
  rot: 'Forma 2D', g: 'Formas 2D', campos: [...grupo('Forma', [opc('forma', 'Desenho', 'retangulo', Object.entries(FORMAS2).map(([k, d]) => [k, d[0]])), num('w', 'Largura', 400, 0, 6000, 1), num('h', 'Altura', 400, 0, 6000, 1), num('canto', 'Cantos', 24, 0, 800, 1), sim('cheio', 'Preencher', true), cor('cor', 'Cor', '@a'), cor('cor2', '2ª cor', '@b'), num('grad', 'Degradê', 0, 0, 1), num('angG', 'Ângulo do degradê', 45, -360, 360, 1), num('traco', 'Espessura do traço', 0, 0, 200, 0.5), cor('corT', 'Cor do traço', '@t'), num('ini0', 'Início do traço', 0, 0, 1), num('fim0', 'Fim do traço', 1, 0, 1), num('tracejado', 'Tracejado', 0, 0, 200, 1), num('brilho2', 'Brilho', 0, 0, 120, 1), num('sombra2', 'Sombra', 0, 0, 120, 1)]),
    ...grupo('Repetir', [num('rep', 'Cópias', 1, 1, 60, 1), num('repX', 'Distância X', 0, -1500, 1500, 1), num('repY', 'Distância Y', 0, -1500, 1500, 1), num('repR', 'Giro por cópia', 0, -180, 180, 0.5), num('repE', 'Escala por cópia', 0, -0.5, 1, 0.005), num('repO', 'Sumir por cópia', 0, 0, 1)])],
  desenhar(c, k) {
    const { v, t } = k; posicionar(c, k); const op = c.globalAlpha, f = (FORMAS2[v.forma] || FORMAS2.retangulo)[1], n = Math.round(v.rep); k.saida = { w: v.w, h: v.h };
    for (let i = n - 1; i >= 0; i--) {
      c.save(); c.translate(v.repX * (i - (v.repX || v.repY ? (n - 1) / 2 : 0)), v.repY * (i - (v.repX || v.repY ? (n - 1) / 2 : 0))); c.rotate(v.repR * i * RAD); const e = Math.max(0, 1 + v.repE * i); c.scale(e, e); c.globalAlpha = op * Math.max(0, 1 - v.repO * i); c.beginPath(); f(c, v.w, v.h, v, t);
      if (v.brilho2 > 0) { c.shadowColor = v.cheio ? v.cor : v.corT; c.shadowBlur = v.brilho2 * k.u; } else if (v.sombra2 > 0) { c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = v.sombra2 * k.u; c.shadowOffsetY = v.sombra2 * 0.35 * k.u; }
      if (v.cheio && !['linha', 'onda', 'cruz', 'rabisco'].includes(v.forma)) { if (v.grad > 0) { const a = v.angG * RAD, x = Math.cos(a) * v.w / 2, y = Math.sin(a) * v.h / 2, g = c.createLinearGradient(-x, -y, x, y); g.addColorStop(0, v.cor); g.addColorStop(1, v.grad >= 1 ? v.cor2 : comAlfa(v.cor2, 1)); c.fillStyle = g; } else c.fillStyle = v.cor; c.fill(); if (v.traco > 0) c.shadowColor = 'transparent'; }
      const so = ['linha', 'onda', 'cruz', 'rabisco'].includes(v.forma), l = v.traco || (so ? 6 : 0); if (l > 0) { c.lineWidth = l; c.lineCap = so ? 'round' : 'butt'; c.lineJoin = 'round'; c.strokeStyle = so && !v.traco ? v.cor : v.corT; const P = so ? v.w * (v.forma === 'rabisco' ? 2 : v.forma === 'onda' ? 2.6 : 1) : (v.w + v.h) * (v.forma === 'elipse' ? 1.5708 : 2); if (v.ini0 > 0 || v.fim0 < 1) { const q = Math.max(0, v.fim0 - v.ini0) * P; if (q <= 0) { c.restore(); continue; } c.setLineDash([q, P * 2]); c.lineDashOffset = -v.ini0 * P; } else if (v.tracejado > 0) { c.setLineDash([v.tracejado, v.tracejado * 0.8]); c.lineDashOffset = -t * v.tracejado; } c.stroke(); }
      c.restore();
    }
  },
});
por2d('hud', {
  rot: 'Interface HUD', g: 'Interface', campos: grupo('Interface', [opc('hud', 'Tipo', 'mira', HUDS), num('w', 'Largura', 500, 20, 4000, 1), num('h', 'Altura', 360, 20, 4000, 1), txt('titulo', 'Título', '', { refaz: false }), txt('textoP', 'Linhas de texto', '', { area: true, refaz: false }), num('valor', 'Valor', 0.72, 0, 1), cor('cor', 'Cor 1', '@a'), cor('cor2', 'Cor 2', '@b'), num('linhaE', 'Espessura das linhas', 1, 0.2, 6, 0.05), num('vel', 'Velocidade', 1, 0, 8), num('brilho2', 'Brilho', 14, 0, 80, 1), num('semente', 'Semente', 1, 1, 99, 1)]),
  desenhar(c, k) { const { v, t } = k; posicionar(c, k); k.saida = { w: v.w, h: v.h }; if (v.brilho2 > 0) { c.shadowColor = v.cor; c.shadowBlur = v.brilho2 * k.u; } desenharHud(c, v.hud, v.w, v.h, { t: t * v.vel, cor: v.cor, cor2: v.cor2, titulo: v.titulo, texto: v.textoP, valor: v.valor, semente: v.semente, linha: v.linhaE }); },
});
por2d('imagem', {
  rot: 'Imagem ou logo', g: 'Importar', usaMarca: true, campos: grupo('Imagem', [mid('arquivo', 'Arquivo', 'image/*', { refaz: false }), sim('daMarca', 'Usar a logo da marca', false), num('w', 'Largura', 420, 10, 4000, 1), num('canto', 'Cantos', 0, 0, 600, 1), num('rev', 'Revelar', 1, 0, 1), opc('revD', 'Revelar de', 'esq', [['esq', 'Esquerda'], ['meio', 'Centro'], ['baixo', 'Baixo']]), num('sombra2', 'Sombra', 0, 0, 120, 1), num('brilho2', 'Brilho', 0, 0, 120, 1), sim('umaCor', 'Pintar de uma cor', false), cor('cor', 'Cor', '@t')]),
  desenhar(c, k) {
    const { v, comp, midias } = k, ref = v.daMarca ? comp.marca?.logo : v.arquivo, img = ref ? midias.imagem(ref) : null; posicionar(c, k); const p = img ? (img.naturalHeight || img.height || 600) / (img.naturalWidth || img.width || 600) : 0.32, w = v.w, h = w * p; k.saida = { w, h };
    if (v.rev < 1) { c.beginPath(); if (v.revD === 'meio') c.rect(-w / 2 * v.rev, -h, w * v.rev, h * 2); else if (v.revD === 'baixo') c.rect(-w, h / 2 - h * v.rev, w * 2, h * v.rev); else c.rect(-w / 2, -h, w * v.rev, h * 2); c.clip(); }
    if (v.canto > 0) { c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, Math.min(v.canto, w / 2, h / 2)); if (v.sombra2 > 0) { c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = v.sombra2 * k.u; c.shadowOffsetY = v.sombra2 * 0.4 * k.u; c.fillStyle = '#000'; c.fill(); c.restore(); } c.clip(); } else if (v.sombra2 > 0) { c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = v.sombra2 * k.u; c.shadowOffsetY = v.sombra2 * 0.4 * k.u; }
    if (v.brilho2 > 0) { c.shadowColor = v.cor; c.shadowBlur = v.brilho2 * k.u; } c.imageSmoothingQuality = 'high';
    if (img) { if (v.umaCor) { const q = document.createElement('canvas'); q.width = Math.max(1, Math.round(w * k.u * 1.2)); q.height = Math.max(1, Math.round(h * k.u * 1.2)); const x = q.getContext('2d'); x.drawImage(img, 0, 0, q.width, q.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = v.cor; x.fillRect(0, 0, q.width, q.height); c.drawImage(q, -w / 2, -h / 2, w, h); } else c.drawImage(img, -w / 2, -h / 2, w, h); return; }
    if (!v.daMarca && ref) return; // Sem arquivo: monograma e nome da marca.
    const nome = comp.marca?.nome || 'Sua marca', l = w * 0.24; c.font = `800 ${l * 0.62}px "Inter Tight"`; c.textBaseline = 'middle'; const tw = c.measureText(nome).width, e = Math.min(1, (w - l * 1.28) / tw), tot = l * 1.28 + tw * e; c.translate(-tot / 2, 0); c.fillStyle = v.cor; const exemplo = !comp.marca?.nome; if (exemplo) for (let q = 0; q < 4; q++) { const s = l * 0.47, g = l * 0.026; c.save(); c.translate(l / 2, 0); c.rotate(q * Math.PI / 2); c.beginPath(); c.moveTo(-g - s, -g); c.arc(-g - s, -g, s, -Math.PI / 2, 0); c.closePath(); c.fill(); c.restore(); } else { c.beginPath(); c.roundRect(0, -l / 2, l, l, l * 0.28); c.fill(); } c.textAlign = 'left'; c.save(); c.translate(l * 1.28, l * 0.03); c.scale(e, e); c.fillText(nome, 0, 0); c.restore(); if (exemplo) return; c.shadowColor = 'transparent'; c.fillStyle = textoSobre(v.cor); c.textAlign = 'center'; c.font = `800 ${l * 0.48}px "Inter Tight"`; c.fillText(iniciais(nome), l / 2, l * 0.03);
  },
});

/* Cobre a tela de 0 a 1 e descobre de 1 a 2: a troca de cena acontece no 1. */
const TRANS = {
  liquido: ['Líquida', (c, W, H, p, cs, t) => cs.forEach((cr, i) => { const at = i * 0.1, a = curva('power2.inOut')(limitar((p - at) / 0.8)), b = curva('power2.inOut')(limitar((p - 1 - (cs.length - 1 - i) * 0.1) / 0.8)); if (a <= 0 || b >= 1) return; const y1 = H / 2 - a * (H + 260), y2 = H / 2 + 200 - b * (H + 460); c.fillStyle = cr; c.beginPath(); for (let k = 0; k <= 40; k++) { const x = (k / 40 - 0.5) * W; c.lineTo(x, y1 + (Math.sin(k * 0.34 + t * 3 + i) * 70 + Math.sin(k * 0.81 - t * 2.2) * 34) * Math.sin(Math.min(1, a) * Math.PI)); } for (let k = 40; k >= 0; k--) { const x = (k / 40 - 0.5) * W; c.lineTo(x, y2 + (Math.sin(k * 0.3 + t * 2.6 + i * 2) * 80 + Math.sin(k * 0.9 + t * 2) * 30) * Math.sin(b * Math.PI)); } c.fill(); })],
  circulo: ['Círculos', (c, W, H, p, cs) => { const R = Math.hypot(W, H) / 2 * 1.02; cs.forEach((cr, i) => { const a = curva('power3.inOut')(limitar((p - i * 0.12) / 0.76)), b = curva('power3.inOut')(limitar((p - 1 - (cs.length - 1 - i) * 0.08) / 0.8)); if (a <= 0 || b >= 1) return; c.fillStyle = cr; c.beginPath(); c.arc(0, 0, R * a, 0, TAU); if (b > 0) c.arc(0, 0, R * b, 0, TAU, true); c.fill(); }); }],
  faixas: ['Faixas', (c, W, H, p, cs) => { const n = 7, g = H / n; for (let i = 0; i < n; i++) { const a = curva('expo.inOut')(limitar((p - i * 0.05) / 0.66)), b = curva('expo.inOut')(limitar((p - 1 - i * 0.05) / 0.66)); c.fillStyle = cs[i % cs.length]; c.fillRect(-W / 2 + W * b, -H / 2 + i * g - 0.5, W * (a - b), g + 1); } }],
  diagonal: ['Diagonal', (c, W, H, p, cs) => { const L = W + H * 0.7; cs.forEach((cr, i) => { const a = curva('power3.inOut')(limitar((p - i * 0.11) / 0.74)), b = curva('power3.inOut')(limitar((p - 1 - (cs.length - 1 - i) * 0.1) / 0.76)), x0 = -W / 2 - H * 0.35 + L * b, x1 = -W / 2 - H * 0.35 + L * a; if (x1 <= x0) return; c.fillStyle = cr; c.beginPath(); c.moveTo(x0 + H * 0.35, -H / 2); c.lineTo(x1 + H * 0.35, -H / 2); c.lineTo(x1 - H * 0.35, H / 2); c.lineTo(x0 - H * 0.35, H / 2); c.fill(); }); }],
  pixels: ['Blocos', (c, W, H, p, cs) => { const g = Math.min(W, H) / 9, nx = Math.ceil(W / g), ny = Math.ceil(H / g); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const r = acaso(i * 13 + j * 57, 2) * 0.6, on = p < 1 ? p > r + 0.1 : p - 1 < r + 0.1; if (!on) continue; c.fillStyle = cs[Math.floor(acaso(i * 7 + j * 31, 4) * cs.length)]; c.fillRect(-W / 2 + i * g - 0.5, -H / 2 + j * g - 0.5, g + 1, g + 1); } }],
  clarao: ['Clarão', (c, W, H, p, cs) => { const a = p < 1 ? curva('power3.in')(p) : 1 - curva('power2.out')(p - 1); c.globalAlpha *= limitar(a); c.fillStyle = cs[0]; c.fillRect(-W / 2, -H / 2, W, H); }],
  persiana: ['Persiana', (c, W, H, p, cs) => { const n = 12, g = W / n; for (let i = 0; i < n; i++) { const a = curva('power3.inOut')(limitar((p - i * 0.03) / 0.64)), b = curva('power3.inOut')(limitar((p - 1 - i * 0.03) / 0.64)); c.fillStyle = cs[i % cs.length]; c.fillRect(-W / 2 + i * g + g * b - 0.5, -H / 2, g * (a - b) + 1, H); } }],
};
tipo('transicao', {
  d2: true, rot: 'Transição', g: 'Transições', campos: grupo('Transição', [opc('estilo', 'Estilo', 'liquido', Object.entries(TRANS).map(([k, d]) => [k, d[0]])), num('prog', 'Progresso (1 = tela coberta)', 0, 0, 2), num('nCor', 'Camadas de cor', 3, 1, 3, 1, { fixo: true }), cor('c1', 'Cor 1', '@a'), cor('c2', 'Cor 2', '@b'), cor('c3', 'Cor 3', '@f'), num('op', 'Opacidade', 1, 0, 1)]),
  criar: () => ({ aplicar() {}, liberar() {}, desenhar(c, k) { const { v, t, W, H } = k; if (v.prog <= 0 || v.prog >= 2) return; c.globalAlpha = v.op; (TRANS[v.estilo] || TRANS.liquido)[1](c, W, H, v.prog, [v.c1, v.c2, v.c3].slice(0, Math.round(v.nCor)), t); } }),
});

/** Cena do estúdio original como camada: as 12 cenas prontas, com o mesmo desenho. */
tipo('cena2d', {
  d2: true, rot: 'Cena pronta 2D', g: 'Cenas 2D', usaMarca: true, campos: grupo('Cena', [{ id: 'cena', rot: 'Cena', tipo: 'cena2d', padrao: { tipo: 'frase', dados: {} }, fixo: true }, sim('semFundo', 'Sem fundo (mostra o 3D atrás)', false), cor('cor', 'Cor da marca', '@a'), opc('fonteC', 'Fonte', 'inter-tight', [['inter-tight', 'Inter Tight'], ['manrope', 'Manrope'], ['anton', 'Anton'], ['space-grotesk', 'Space Grotesk'], ['fraunces', 'Fraunces']]), num('op', 'Opacidade', 1, 0, 1)]),
  preparar: (camada, comp) => { const M = window.Motor; if (!M) return null; const d = camada.props.cena?.dados || {}; return M.preparar({ cenas: [{ dados: d }], marca: { fonte: camada.props.fonteC || 'inter-tight', logo: comp.marca?.logo } }).catch(() => {}); },
  criar: () => ({ aplicar() {}, liberar() {}, desenhar(c, k) {
    const { v, t, W, H, comp, dur } = k, M = window.Motor, D = window.Desenho, def = window.Cenas?.[v.cena?.tipo]; if (!M || !def) return; const dados = { ...def.padrao, ...v.cena.dados }, fundo = dados.fundo || 'claro', f = k.formato === 'r' ? 'q' : k.formato;
    const g = { ctx: c, W, H, t, dur, pal: M.paleta(fundo, v.cor), fonte: D.FONTES[v.fonteC] || D.FONTES['inter-tight'], marca: { nome: 'Sua marca', logo: '', ...comp.marca, cor: v.cor }, esc: k.u, formato: f }; c.setTransform(k.u, 0, 0, k.u, 0, 0); c.globalAlpha = v.op;
    if (!v.semFundo) { c.fillStyle = g.pal.fundo; c.fillRect(0, 0, W, H); M.fundo?.(g, fundo, v.cor, t); } c.save(); def.desenhar(g, dados); c.restore();
  } }),
});
export { FORMAS2, TRANS, semear, ruido1, mistura };
