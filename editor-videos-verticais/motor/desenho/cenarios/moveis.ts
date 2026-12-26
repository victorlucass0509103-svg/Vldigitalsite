// Móveis e detalhes reaproveitados pelos cenários.
import { type Ctx, type Traco, TAU, alfa, brilho, clarear, comEstado, curvaPor, elipse, escurecer, misturarCor, p, pintar, poligono, retangulo } from '../base.ts';

export const fino = (tr: Traco, cor: string, k = 1) => ({ largura: (tr.id === 'simples' ? 4.5 : 2.4) * k, corContorno: escurecer(cor, tr.id === 'simples' ? 0.42 : 0.3) });

export function parede(ctx: Ctx, tr: Traco, cor: string, faixa?: { y: number; cor: string }) {
  if (tr.id === 'detalhado') { const g = ctx.createLinearGradient(0, -200, 0, 1250); g.addColorStop(0, escurecer(cor, 0.16)); g.addColorStop(0.5, clarear(cor, 0.12)); g.addColorStop(1, escurecer(cor, 0.12)); ctx.fillStyle = g; } else ctx.fillStyle = cor;
  ctx.fillRect(-700, -600, 2480, 2700);
  if (faixa) { ctx.fillStyle = faixa.cor; ctx.fillRect(-700, faixa.y, 2480, 1400); ctx.fillStyle = clarear(faixa.cor, 0.3); ctx.fillRect(-700, faixa.y - 14, 2480, 16); }
}
export function piso(ctx: Ctx, tr: Traco, y: number, cor: string, tabuas = true) {
  const g = ctx.createLinearGradient(0, y, 0, 1920); g.addColorStop(0, escurecer(cor, 0.18)); g.addColorStop(0.35, cor); g.addColorStop(1, clarear(cor, 0.08)); ctx.fillStyle = g; ctx.fillRect(-700, y, 2480, 1400);
  if (tabuas) { ctx.strokeStyle = alfa(escurecer(cor, 0.5), 0.3); ctx.lineWidth = 4; for (let i = -9; i <= 9; i++) { ctx.beginPath(); ctx.moveTo(540 + i * 130, y); ctx.lineTo(540 + i * 330, 1990); ctx.stroke(); } for (const k of [0.16, 0.42, 0.74]) { ctx.beginPath(); const yy = y + (1920 - y) * k; ctx.moveTo(-700, yy); ctx.lineTo(1780, yy); ctx.globalAlpha = 0.5; ctx.stroke(); ctx.globalAlpha = 1; } }
  ctx.fillStyle = '#fff6e4'; ctx.fillRect(-700, y - 34, 2480, 34); ctx.fillStyle = alfa('#3a2434', 0.22); ctx.fillRect(-700, y, 2480, 10);
}
export function janela(ctx: Ctx, tr: Traco, x: number, y: number, w: number, h: number, t: number, op: { ceu?: [string, string]; cortina?: string; noite?: boolean } = {}) {
  const [c0, c1] = op.ceu ?? (op.noite ? ['#1f2a5c', '#4a4f92'] : ['#8fdaf5', '#eafbef']);
  pintar(ctx, tr, () => retangulo(ctx, x - 22, y - 22, w + 44, h + 44, 14), '#fffaf0', fino(tr, '#d8c7a6'));
  comEstado(ctx, () => {
    retangulo(ctx, x, y, w, h, 6); ctx.clip(); const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    if (op.noite) { ctx.fillStyle = '#fff3c4'; elipse(ctx, x + w * 0.72, y + h * 0.24, 30, 30); ctx.fill(); for (let i = 0; i < 12; i++) { elipse(ctx, x + ((i * 83) % w), y + ((i * 57) % (h * 0.6)), 2.6, 2.6); ctx.fill(); } }
    else { ctx.fillStyle = '#ffffff'; for (const [a, b, k] of [[0.3, 0.26, 1], [0.76, 0.42, 0.7]]) { const cx = x + w * a + Math.sin(t * 0.1 + a * 9) * 12, cy = y + h * b; for (const [dx, dy, r] of [[-30, 6, 20], [0, -7, 28], [32, 4, 21]]) { ctx.beginPath(); ctx.arc(cx + dx * k, cy + dy * k, r * k, 0, TAU); ctx.fill(); } } }
    ctx.fillStyle = op.noite ? '#2b3a55' : '#93d3a0'; elipse(ctx, x + w * 0.24, y + h * 1.08, w * 0.5, h * 0.3); ctx.fill(); ctx.fillStyle = op.noite ? '#22304a' : '#74c08a'; elipse(ctx, x + w * 0.82, y + h * 1.1, w * 0.46, h * 0.28); ctx.fill();
  });
  ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  if (op.cortina) for (const l of [-1, 1]) { const cx = l < 0 ? x - 6 : x + w + 6, vai = Math.sin(t * 0.8 + l) * 5, c = op.cortina; pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(cx - l * 90, y - 40); ctx.lineTo(cx + l * 44, y - 40); ctx.quadraticCurveTo(cx + l * 50, y + h * 0.5, cx + l * 42 + vai, y + h + 60); ctx.quadraticCurveTo(cx + l * 10, y + h + 74, cx - l * 18 + vai, y + h + 56); ctx.quadraticCurveTo(cx - l * 14, y + h * 0.36, cx - l * 90, y - 40); ctx.closePath(); }, c, { ...fino(tr, c), dentro: () => { ctx.strokeStyle = alfa(escurecer(c, 0.4), 0.4); ctx.lineWidth = 6; for (const o of [2, 20]) { ctx.beginPath(); ctx.moveTo(cx + l * (o - 20), y - 40); ctx.quadraticCurveTo(cx + l * (o + 6), y + h / 2, cx + l * o + vai, y + h + 70); ctx.stroke(); } } }); }
  if (op.cortina) pintar(ctx, tr, () => retangulo(ctx, x - 74, y - 58, w + 148, 20, 10), '#c8793f', fino(tr, '#c8793f'));
}
export function quadro(ctx: Ctx, tr: Traco, x: number, y: number, w: number, h: number, moldura: string, cores: [string, string, string], tipo: 'paisagem' | 'formas' | 'retrato' = 'paisagem') {
  pintar(ctx, tr, () => retangulo(ctx, x, y, w, h, 8), moldura, fino(tr, moldura));
  comEstado(ctx, () => {
    retangulo(ctx, x + 14, y + 14, w - 28, h - 28, 3); ctx.clip(); ctx.fillStyle = cores[0]; ctx.fillRect(x, y, w, h);
    if (tipo === 'paisagem') { ctx.fillStyle = cores[1]; elipse(ctx, x + w * 0.68, y + h * 0.36, w * 0.13, w * 0.13); ctx.fill(); ctx.fillStyle = cores[2]; poligono(ctx, [p(x, y + h), p(x + w * 0.36, y + h * 0.42), p(x + w * 0.62, y + h * 0.78), p(x + w * 0.8, y + h * 0.56), p(x + w, y + h)]); ctx.fill(); }
    else if (tipo === 'formas') { ctx.fillStyle = cores[1]; elipse(ctx, x + w * 0.4, y + h * 0.42, w * 0.26, w * 0.26); ctx.fill(); ctx.fillStyle = cores[2]; retangulo(ctx, x + w * 0.46, y + h * 0.4, w * 0.36, h * 0.36, 8); ctx.fill(); }
    else { ctx.fillStyle = cores[1]; elipse(ctx, x + w / 2, y + h * 0.42, w * 0.18, h * 0.18); ctx.fill(); elipse(ctx, x + w / 2, y + h * 0.95, w * 0.32, h * 0.3); ctx.fillStyle = cores[2]; ctx.fill(); }
  });
}
export function planta(ctx: Ctx, tr: Traco, x: number, y: number, k: number, t: number, vaso = '#ef8354', folha = '#3f9d6b', larga = false) {
  comEstado(ctx, () => {
    ctx.translate(x, y); ctx.scale(k, k);
    for (const [a, l] of larga ? [[-1.05, 120], [-0.6, 168], [-0.15, 196], [0.3, 184], [0.75, 150], [1.1, 104]] : [[-0.9, 74], [-0.45, 104], [0, 118], [0.45, 100], [0.9, 72]]) comEstado(ctx, () => {
      ctx.translate(0, -46); ctx.rotate(a + Math.sin(t * 1.1 + a * 3) * 0.025); const g = larga ? 40 : 24;
      pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-g, -l * 0.6, 0, -l); ctx.quadraticCurveTo(g, -l * 0.6, 0, 0); ctx.closePath(); }, a > 0 ? escurecer(folha, 0.14) : folha, fino(tr, folha));
      ctx.strokeStyle = alfa('#ffffff', 0.32); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -l * 0.8); ctx.stroke();
    });
    pintar(ctx, tr, () => poligono(ctx, [p(-46, -56), p(46, -56), p(33, 0), p(-33, 0)], 7), vaso, { ...fino(tr, vaso), dentro: () => { ctx.fillStyle = alfa('#5a1d1d', 0.2); ctx.fillRect(8, -60, 60, 70); } });
    pintar(ctx, tr, () => retangulo(ctx, -52, -68, 104, 20, 6), clarear(vaso, 0.12), fino(tr, vaso));
  });
}
export function livrosEmPe(ctx: Ctx, tr: Traco, x: number, y: number, n: number, sem = 1) {
  const cs = ['#e7604d', '#3f8fb5', '#f2b134', '#5f7c4e', '#8a64b8', '#ef8f70', '#2c6e7a']; let cx = x;
  for (let i = 0; i < n; i++) { const w = 20 + ((i * 7 + sem * 5) % 4) * 5, h = 78 + ((i * 13 + sem * 3) % 5) * 9, c = cs[(i + sem) % cs.length]; pintar(ctx, tr, () => retangulo(ctx, cx, y - h, w, h, 3), c, fino(tr, c, 0.8)); ctx.fillStyle = alfa('#fff4d6', 0.8); ctx.fillRect(cx + 4, y - h + 14, w - 8, 5); cx += w + 2; }
}
export function prateleira(ctx: Ctx, tr: Traco, x: number, y: number, w: number, cor = '#c8793f') { ctx.fillStyle = alfa('#2a1a2e', 0.13); ctx.fillRect(x + 8, y + 22, w - 6, 18); pintar(ctx, tr, () => retangulo(ctx, x, y, w, 24, 6), cor, fino(tr, cor)); }
export function relogioParede(ctx: Ctx, tr: Traco, x: number, y: number, r: number, t: number, cor = '#e7604d') {
  pintar(ctx, tr, () => elipse(ctx, x, y, r, r), cor, fino(tr, cor)); ctx.fillStyle = '#fffdf4'; elipse(ctx, x, y, r * 0.8, r * 0.8); ctx.fill(); ctx.strokeStyle = '#3a2434'; ctx.lineCap = 'round';
  for (const [a, l, w] of [[-2.1 + t * 0.02, 0.42, 7], [-0.5 + t * 0.1, 0.62, 5]]) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * l, y + Math.sin(a) * r * l); ctx.stroke(); }
}
export function sofa(ctx: Ctx, tr: Traco, x: number, y: number, w: number, cor: string) {
  const f = fino(tr, cor);
  pintar(ctx, tr, () => retangulo(ctx, x, y - 250, w, 230, 46), cor, { ...f, dentro: () => { ctx.fillStyle = alfa(escurecer(cor, 0.4), 0.35); ctx.fillRect(x, y - 90, w, 90); ctx.strokeStyle = alfa(escurecer(cor, 0.5), 0.5); ctx.lineWidth = 5; for (const k of [0.36, 0.66]) { ctx.beginPath(); ctx.moveTo(x + w * k, y - 240); ctx.lineTo(x + w * k, y - 90); ctx.stroke(); } } });
  pintar(ctx, tr, () => retangulo(ctx, x + 30, y - 120, w - 60, 100, 30), clarear(cor, 0.1), f);
  for (const l of [0, 1]) pintar(ctx, tr, () => retangulo(ctx, l ? x + w - 74 : x - 26, y - 180, 100, 180, 44), clarear(cor, 0.05), f);
}
export function almofada(ctx: Ctx, tr: Traco, x: number, y: number, k: number, giro: number, cor: string, estampa = '#fff3d6') {
  comEstado(ctx, () => { ctx.translate(x, y); ctx.rotate(giro); ctx.scale(k, k); pintar(ctx, tr, () => curvaPor(ctx, [p(-70, -62), p(0, -52), p(70, -62), p(60, 0), p(70, 62), p(0, 52), p(-70, 62), p(-60, 0)], true, 0.9), cor, { ...fino(tr, cor), dentro: () => { ctx.strokeStyle = alfa(estampa, 0.75); ctx.lineWidth = 9; for (const o of [-36, 0, 36]) { ctx.beginPath(); ctx.moveTo(o - 30, -70); ctx.lineTo(o + 30, 70); ctx.stroke(); } } }); });
}

export interface EstiloMesa { tampo: string; frente: string; tipo: 'gavetas' | 'pano' | 'pes' | 'tabuas' | 'liso'; pano?: string }
/** Mesa em primeiro plano: mesma geometria em todos os cenários, para os objetos assentarem igual. */
export function mesaFrente(ctx: Ctx, tr: Traco, F: number, R: number, B: number, e: EstiloMesa) {
  const g = ctx.createLinearGradient(0, F, 0, R); g.addColorStop(0, escurecer(e.tampo, 0.14)); g.addColorStop(1, clarear(e.tampo, 0.1));
  pintar(ctx, tr, () => poligono(ctx, [p(-420, F), p(1500, F), p(1640, R), p(-560, R)]), g, { ...fino(tr, e.tampo), dentro: () => {
    ctx.strokeStyle = alfa(escurecer(e.tampo, 0.5), 0.26); ctx.lineWidth = 3.2;
    if (e.tipo !== 'liso') for (const [x, y, w] of [[90, 1070, 110], [350, 1262, 150], [720, 1052, 120], [880, 1240, 90], [560, 1130, 70], [200, 1180, 80], [40, 1240, 100], [960, 1120, 90]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y + 9, x + w, y - 2); ctx.stroke(); }
    ctx.save(); ctx.translate(560, 1150); ctx.scale(1, 0.26); const lz = ctx.createRadialGradient(0, 0, 40, 0, 0, 560); lz.addColorStop(0, alfa('#fff8e2', 0.3)); lz.addColorStop(1, alfa('#fff8e2', 0)); ctx.fillStyle = lz; ctx.fillRect(-560, -560, 1120, 1120); ctx.restore();
  } });
  pintar(ctx, tr, () => { ctx.beginPath(); ctx.rect(-560, R, 2200, B); }, escurecer(e.tampo, 0.12), fino(tr, e.tampo));
  const y = R + B, sombra = () => { const s = ctx.createLinearGradient(0, y, 0, y + 90); s.addColorStop(0, alfa('#1d1026', 0.36)); s.addColorStop(1, alfa('#1d1026', 0)); ctx.fillStyle = s; ctx.fillRect(-560, y, 2200, 90); };
  ctx.fillStyle = e.frente; ctx.fillRect(-560, y, 2200, 1300);
  if (e.tipo === 'gavetas') for (const x of [-340, 60, 460, 860]) { const c = clarear(e.frente, 0.09); pintar(ctx, tr, () => retangulo(ctx, x, y + 46, 372, 176, 10), c, fino(tr, e.frente)); pintar(ctx, tr, () => retangulo(ctx, x + 136, y + 122, 100, 20, 10), '#f4d58a', fino(tr, '#d9a93f', 0.8)); pintar(ctx, tr, () => retangulo(ctx, x, y + 244, 372, 420, 10), c, fino(tr, e.frente)); }
  if (e.tipo === 'tabuas') { ctx.strokeStyle = alfa(escurecer(e.frente, 0.5), 0.45); ctx.lineWidth = 5; for (let x = -520; x < 1640; x += 118) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 700); ctx.stroke(); } }
  if (e.tipo === 'pes') { const v = ctx.createLinearGradient(0, y, 0, y + 420); v.addColorStop(0, escurecer(e.frente, 0.45)); v.addColorStop(1, escurecer(e.frente, 0.15)); ctx.fillStyle = v; ctx.fillRect(-560, y, 2200, 900); for (const x of [18, 962]) pintar(ctx, tr, () => retangulo(ctx, x, y - 4, 60, 700, 8), escurecer(e.tampo, 0.1), fino(tr, e.tampo)); }
  if (e.tipo === 'pano' && e.pano) { const c = e.pano; pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-560, R + 8); ctx.lineTo(1640, R + 8); ctx.lineTo(1640, y + 250); for (let x = 1640; x > -560; x -= 110) ctx.quadraticCurveTo(x - 55, y + 296, x - 110, y + 250); ctx.closePath(); }, c, { ...fino(tr, c), dentro: () => { ctx.fillStyle = alfa('#ffffff', 0.34); for (let j = 0; j < 3; j++) for (let x = -540 + (j % 2) * 55; x < 1640; x += 110) { elipse(ctx, x, y + 40 + j * 84, 12, 12); ctx.fill(); } } }); }
  sombra();
  const b = ctx.createLinearGradient(0, y + 160, 0, y + 640); b.addColorStop(0, alfa('#20122a', 0)); b.addColorStop(1, alfa('#20122a', 0.5)); ctx.fillStyle = b; ctx.fillRect(-560, y, 2200, 1300);
}

/** Atmosfera do traço detalhado: luz em diagonal, vinheta e folhas desfocadas em primeiro plano. */
export function atmosfera(ctx: Ctx, tr: Traco, luz: string, x: number) {
  if (tr.id !== 'detalhado') return;
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = luz; for (const [a, w] of [[0, 170], [230, 90]]) { ctx.beginPath(); ctx.moveTo(x + a, -100); ctx.lineTo(x + a + w, -100); ctx.lineTo(x + a + w - 430, 1300); ctx.lineTo(x + a - 520, 1300); ctx.closePath(); ctx.fill(); } ctx.restore();
  brilho(ctx, x, 260, 640, luz, 0.26);
}
export const tomDe = misturarCor;
