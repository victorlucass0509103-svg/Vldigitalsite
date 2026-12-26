import { type Ctx, type Traco, TAU, alfa, brilho, clarear, comEstado, contornar, curvaPor, elipse, escurecer, p, pintar, poligono, retangulo, sombraChao } from '../base.ts';

export const MESA = { fundo: 1012, frente: 1306, borda: 44 };
const fino = (tr: Traco, cor: string) => ({ largura: tr.id === 'simples' ? 4.5 : 2.4, corContorno: escurecer(cor, tr.id === 'simples' ? 0.42 : 0.3) });

function planta(ctx: Ctx, tr: Traco, x: number, y: number, k: number, t: number, vaso = '#ef8354') {
  comEstado(ctx, () => {
    ctx.translate(x, y); ctx.scale(k, k);
    const v = '#3f9d6b';
    for (const [a, l] of [[-0.9, 74], [-0.45, 104], [0, 118], [0.45, 100], [0.9, 72]]) comEstado(ctx, () => {
      ctx.translate(0, -46); ctx.rotate(a + Math.sin(t * 1.1 + a * 3) * 0.025);
      pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-24, -l * 0.6, 0, -l); ctx.quadraticCurveTo(24, -l * 0.6, 0, 0); ctx.closePath(); }, a > 0 ? escurecer(v, 0.14) : v, fino(tr, v));
      ctx.strokeStyle = alfa('#ffffff', 0.35); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -l * 0.8); ctx.stroke();
    });
    pintar(ctx, tr, () => poligono(ctx, [p(-42, -54), p(42, -54), p(31, 0), p(-31, 0)], 7), vaso, { ...fino(tr, vaso), dentro: () => { ctx.fillStyle = alfa('#5a1d1d', 0.2); ctx.fillRect(8, -60, 60, 70); } });
    pintar(ctx, tr, () => retangulo(ctx, -48, -66, 96, 20, 6), clarear(vaso, 0.12), fino(tr, vaso));
  });
}

function pote(ctx: Ctx, tr: Traco, x: number, y: number, w: number, h: number, dentro: string, tampa: string) {
  pintar(ctx, tr, () => retangulo(ctx, x, y - h, w, h, 12), '#eefaf7', { ...fino(tr, '#8fb9b2'), dentro: () => { ctx.fillStyle = dentro; ctx.fillRect(x, y - h * 0.7, w, h); ctx.fillStyle = alfa('#ffffff', 0.55); ctx.fillRect(x + 9, y - h + 10, 9, h - 24); } });
  pintar(ctx, tr, () => retangulo(ctx, x - 5, y - h - 18, w + 10, 24, 7), tampa, fino(tr, tampa));
}

export function cozinhaFundo(ctx: Ctx, tr: Traco, t: number) {
  const parede = '#bfe4d8', det = tr.id === 'detalhado';
  if (det) { const g = ctx.createLinearGradient(0, 0, 0, 1050); g.addColorStop(0, '#a9d6cb'); g.addColorStop(0.55, '#cfeee2'); g.addColorStop(1, '#a7d3c6'); ctx.fillStyle = g; } else ctx.fillStyle = parede;
  ctx.fillRect(-500, -500, 2080, 1700);
  // azulejo
  const azY = 742;
  ctx.fillStyle = '#fdf3de'; ctx.fillRect(-500, azY, 2080, 400);
  ctx.strokeStyle = '#e6d5b4'; ctx.lineWidth = 4;
  for (let x = -480; x < 1600; x += 92) { ctx.beginPath(); ctx.moveTo(x, azY); ctx.lineTo(x, azY + 300); ctx.stroke(); }
  for (let y = azY + 92; y < azY + 300; y += 92) { ctx.beginPath(); ctx.moveTo(-500, y); ctx.lineTo(1580, y); ctx.stroke(); }
  for (let i = 0; i < 9; i++) { const x = -480 + 92 * ((i * 5) % 22), y = azY + 92 * (i % 3); ctx.fillStyle = i % 2 ? '#ffd58c' : '#a9dccb'; ctx.fillRect(x + 4, y + 4, 84, 84); }
  ctx.fillStyle = '#7fbfae'; ctx.fillRect(-500, azY - 18, 2080, 20);

  // janela
  comEstado(ctx, () => {
    pintar(ctx, tr, () => retangulo(ctx, 318, 178, 444, 452, 16), '#fffaf0', fino(tr, '#d8c7a6'));
    const ceu = ctx.createLinearGradient(0, 200, 0, 610); ceu.addColorStop(0, '#8fdaf5'); ceu.addColorStop(1, '#e9fbf0');
    comEstado(ctx, () => {
      retangulo(ctx, 340, 200, 400, 408, 6); ctx.clip(); ctx.fillStyle = ceu; ctx.fillRect(340, 200, 400, 408);
      ctx.fillStyle = '#ffffff'; const nv = (x: number, y: number, k: number) => { for (const [a, b, r] of [[-34, 6, 22], [0, -8, 32], [36, 4, 24], [0, 12, 30]]) { ctx.beginPath(); ctx.arc(x + a * k, y + b * k, r * k, 0, TAU); ctx.fill(); } };
      nv(430 + (t * 5) % 40, 290, 0.9); nv(650 + (t * 4) % 40, 360, 0.66);
      ctx.fillStyle = '#9ed9a3'; elipse(ctx, 420, 640, 210, 120); ctx.fill(); ctx.fillStyle = '#79c48d'; elipse(ctx, 680, 650, 200, 110); ctx.fill();
      if (det) brilho(ctx, 360, 210, 420, '#fff6c9', 0.7);
    });
    ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(540, 200); ctx.lineTo(540, 608); ctx.moveTo(340, 404); ctx.lineTo(740, 404); ctx.stroke();
    ctx.strokeStyle = alfa('#b79c6a', 0.5); ctx.lineWidth = 3; ctx.strokeRect(340, 200, 191, 195); ctx.strokeRect(549, 200, 191, 195); ctx.strokeRect(340, 413, 191, 195); ctx.strokeRect(549, 413, 191, 195);
    pintar(ctx, tr, () => retangulo(ctx, 296, 622, 488, 28, 9), '#fffaf0', fino(tr, '#d8c7a6'));
    // cortina
    for (const l of [-1, 1]) {
      const cx = 540 + l * 222, vai = Math.sin(t * 0.8 + l) * 5;
      pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(cx - l * 96, 166); ctx.lineTo(cx + l * 34, 166); ctx.quadraticCurveTo(cx + l * 40, 380, cx + l * 26 + vai, 566); ctx.quadraticCurveTo(cx + l * 4, 582, cx - l * 22 + vai, 560); ctx.quadraticCurveTo(cx - l * 16, 320, cx - l * 96, 166); ctx.closePath(); }, '#ff8f70', {
        ...fino(tr, '#ff8f70'), dentro: () => { ctx.strokeStyle = alfa('#c2452f', 0.4); ctx.lineWidth = 6; for (const o of [6, 22]) { ctx.beginPath(); ctx.moveTo(cx + l * (o - 26), 160); ctx.quadraticCurveTo(cx + l * (o + 2), 380, cx + l * (o - 6) + vai, 580); ctx.stroke(); } },
      });
    }
    pintar(ctx, tr, () => retangulo(ctx, 270, 146, 540, 24, 12), '#c8793f', fino(tr, '#c8793f'));
  });
  planta(ctx, tr, 688, 624, 0.62, t, '#f4b942');

  // prateleira da esquerda
  pintar(ctx, tr, () => retangulo(ctx, -60, 398, 282, 24, 6), '#c8793f', fino(tr, '#c8793f'));
  ctx.fillStyle = alfa('#2d6b5e', 0.16); ctx.fillRect(-60, 424, 282, 18);
  pote(ctx, tr, 8, 398, 66, 96, '#f3c06a', '#e7604d'); pote(ctx, tr, 90, 398, 56, 74, '#b98a5e', '#5aa9d6');
  planta(ctx, tr, 188, 398, 0.56, t + 2);
  // panelas penduradas
  for (const [x, c, r] of [[24, '#e7604d', 40], [118, '#6b7aa8', 34]] as const) {
    ctx.strokeStyle = escurecer(c, 0.35); ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, 430); ctx.lineTo(x, 486); ctx.stroke();
    pintar(ctx, tr, () => elipse(ctx, x, 486 + r, r, r), c, { ...fino(tr, c), dentro: () => { ctx.fillStyle = escurecer(c, 0.25); elipse(ctx, x, 486 + r, r - 11, r - 11); ctx.fill(); ctx.strokeStyle = alfa('#ffffff', 0.5); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, 486 + r, r - 17, 3.5, 4.6); ctx.stroke(); } });
  }

  // armário da direita
  pintar(ctx, tr, () => retangulo(ctx, 858, 96, 300, 356, 12), '#f7c65f', { ...fino(tr, '#f7c65f'), dentro: () => { ctx.fillStyle = alfa('#b06a1c', 0.2); ctx.fillRect(858, 420, 300, 40); } });
  for (const x of [876, 1012]) { pintar(ctx, tr, () => retangulo(ctx, x, 116, 122, 312, 8), '#ffd883', fino(tr, '#f0b84a')); }
  ctx.fillStyle = '#b06a1c'; for (const x of [980, 1030]) { elipse(ctx, x, 300, 8, 8); ctx.fill(); }

  if (det) { brilho(ctx, 540, 380, 620, '#fff5d0', 0.35); const g = ctx.createLinearGradient(0, 600, 0, 1050); g.addColorStop(0, alfa('#37635a', 0)); g.addColorStop(1, alfa('#37635a', 0.3)); ctx.fillStyle = g; ctx.fillRect(-500, 600, 2080, 460); }
}

/** Luminária sobre a mesa: é ela que reflete na tela. */
export function luminaria(ctx: Ctx, tr: Traco, t: number, x = 540, forte = 0) {
  comEstado(ctx, () => {
    ctx.translate(x, -20); ctx.rotate(Math.sin(t * 0.9) * 0.008);
    ctx.strokeStyle = '#4b3a4f'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, -500); ctx.lineTo(0, 74); ctx.stroke();
    brilho(ctx, 0, 176, 330 + forte * 160, '#fff1b0', 0.55 + forte * 0.35);
    pintar(ctx, tr, () => elipse(ctx, 0, 168, 34, 26), '#fff7cf', fino(tr, '#e0b545'));
    pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-30, 74); ctx.bezierCurveTo(-60, 92, -118, 120, -126, 166); ctx.quadraticCurveTo(0, 190, 126, 166); ctx.bezierCurveTo(118, 120, 60, 92, 30, 74); ctx.closePath(); }, '#e8513f', { ...fino(tr, '#e8513f'), dentro: () => { ctx.fillStyle = alfa('#ffffff', 0.35); elipse(ctx, -52, 128, 20, 34, 0.7); ctx.fill(); ctx.fillStyle = alfa('#7a1b1b', 0.24); ctx.fillRect(40, 60, 100, 130); } });
    pintar(ctx, tr, () => retangulo(ctx, -20, 58, 40, 24, 8), '#4b3a4f', fino(tr, '#4b3a4f'));
  });
}

export function mesaCozinha(ctx: Ctx, tr: Traco) {
  const { fundo: F, frente: R, borda: B } = MESA, det = tr.id === 'detalhado';
  // tampo
  const g = ctx.createLinearGradient(0, F, 0, R); g.addColorStop(0, '#d98f4c'); g.addColorStop(1, '#eeb06c');
  pintar(ctx, tr, () => poligono(ctx, [p(-420, F), p(1500, F), p(1640, R), p(-560, R)]), g, { ...fino(tr, '#a85f28'), dentro: () => {
    ctx.strokeStyle = alfa('#a85f28', 0.42); ctx.lineWidth = 3.4;
    for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(540 + i * 168, F); ctx.lineTo(540 + i * 212, R); ctx.stroke(); }
    ctx.strokeStyle = alfa('#a85f28', 0.26); for (const [x, y, w] of [[90, 1070, 110], [350, 1262, 150], [720, 1052, 120], [880, 1240, 90], [560, 1130, 70], [200, 1180, 80]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y + 9, x + w, y - 2); ctx.stroke(); }
    ctx.fillStyle = alfa('#fff3cf', det ? 0.3 : 0.22); elipse(ctx, 560, 1150, 420, 96); ctx.fill();
  } });
  pintar(ctx, tr, () => ctx.rect === undefined ? undefined : (ctx.beginPath(), ctx.rect(-560, R, 2200, B)), '#c0763a', fino(tr, '#8d4c1d'));
  // toalha caindo na frente
  const topo = R + B;
  ctx.fillStyle = '#8a4a55'; ctx.fillRect(-560, topo, 2200, 1200);
  const cg = ctx.createLinearGradient(0, topo + 280, 0, topo + 640); cg.addColorStop(0, alfa('#2a1430', 0.15)); cg.addColorStop(1, alfa('#2a1430', 0.72)); ctx.fillStyle = cg; ctx.fillRect(-560, topo, 2200, 1200);
  const barra = () => { ctx.beginPath(); ctx.moveTo(-560, R + 8); ctx.lineTo(1640, R + 8); ctx.lineTo(1640, topo + 300); for (let x = 1640; x > -560; x -= 110) ctx.quadraticCurveTo(x - 55, topo + 352, x - 110, topo + 300); ctx.closePath(); };
  pintar(ctx, tr, barra, '#fbe6d0', { ...fino(tr, '#c9a58a'), dentro: () => {
    ctx.fillStyle = alfa('#ef7a62', 0.2);
    for (let x = -560; x < 1640; x += 128) ctx.fillRect(x, R, 64, 460);
    for (let y = R + 40; y < topo + 380; y += 128) ctx.fillRect(-560, y, 2200, 64);
    const esc = ctx.createLinearGradient(0, topo, 0, topo + 360); esc.addColorStop(0, alfa('#b4566a', 0)); esc.addColorStop(1, alfa('#8a3f58', 0.42)); ctx.fillStyle = esc; ctx.fillRect(-560, R, 2200, 460);
    ctx.strokeStyle = alfa('#8a4a55', 0.16); ctx.lineWidth = 22; for (let x = -450; x < 1640; x += 220) { ctx.beginPath(); ctx.moveTo(x, R + 10); ctx.quadraticCurveTo(x + 18, topo + 160, x + 4, topo + 330); ctx.stroke(); }
    const s = ctx.createLinearGradient(0, R, 0, R + 60); s.addColorStop(0, alfa('#6b2a3a', 0.32)); s.addColorStop(1, alfa('#6b2a3a', 0)); ctx.fillStyle = s; ctx.fillRect(-560, R, 2200, 60);
  } });
  void contornar; void curvaPor;
}

export function sombraObjeto(ctx: Ctx, x: number, y: number, larg: number, forca = 0.34) { sombraChao(ctx, x + larg * 0.12, y, larg, larg * 0.27, forca, '#5b2416'); }
