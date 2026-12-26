// Objetos de cena desenhados do zero.
import {
  type Ctx, type P, type Traco, TAU, alfa, clarear, comEstado, contornar, curvaPor, elipse, escurecer, limitar,
  mistura, p, pintar, poligono, rad, retangulo,
} from './base.ts';
import { type V3, type Vista, desenharBloco, naFace, projetar, soma3, v3, vezes } from './volume.ts';

const cc = (tr: Traco, cor: string, k = 0.5) => (tr.id === 'detalhado' ? escurecer(cor, k) : undefined);

// ---------- vapor ----------
export function vapor(ctx: Ctx, x: number, y: number, t: number, forca = 1, escala = 1) {
  if (forca <= 0.01) return;
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const f = ((t * 0.42 + i / 3) % 1 + 1) % 1;
    const a = Math.sin(f * Math.PI) * 0.62 * forca;
    const bx = x + (i - 1) * 24 * escala, by = y - f * 96 * escala;
    ctx.beginPath(); ctx.moveTo(bx, by);
    for (let j = 1; j <= 8; j++) { const v = j / 8; ctx.lineTo(bx + Math.sin(v * 5 + t * 2.4 + i * 2) * 11 * escala * (0.4 + v), by - v * 74 * escala); }
    ctx.strokeStyle = alfa('#8fb6c4', a * 0.55); ctx.lineWidth = (18 - f * 5) * escala; ctx.stroke();
    ctx.strokeStyle = alfa('#ffffff', Math.min(1, a * 1.55)); ctx.lineWidth = (12 - f * 4) * escala; ctx.stroke();
  }
  ctx.restore();
}

// ---------- caneca ----------
export interface Caneca { x: number; y: number; escala: number; giro: number; cafe: number; alca: 1 | -1; cor: string; vapor: number; t: number }
export const CANECA = { raio: 66, alto: 132, achata: 0.3 };

/** Ponto do mundo a partir de coordenadas da caneca (origem na base). */
export const naCaneca = (c: Caneca, q: P): P => {
  const co = Math.cos(c.giro), s = Math.sin(c.giro);
  return p(c.x + (q.x * co - q.y * s) * c.escala, c.y + (q.x * s + q.y * co) * c.escala);
};
export const alcaDaCaneca = (c: Caneca): P => naCaneca(c, p(c.alca * 98, -66));

export function desenharCaneca(ctx: Ctx, tr: Traco, c: Caneca, parte: 'tudo' | 'alca' | 'corpo' = 'tudo') {
  const { raio: R, alto: H, achata: a } = CANECA;
  if (parte !== 'alca' && c.vapor > 0) { const b = naCaneca(c, p(0, -H)); vapor(ctx, b.x, b.y - 4, c.t, c.vapor, c.escala); }
  comEstado(ctx, () => {
    ctx.translate(c.x, c.y); ctx.rotate(c.giro); ctx.scale(c.escala, c.escala);
    if (parte !== 'corpo') {
      const alca = () => { ctx.beginPath(); ctx.moveTo(c.alca * (R - 8), -H * 0.8); ctx.bezierCurveTo(c.alca * (R + 60), -H * 0.92, c.alca * (R + 56), -H * 0.12, c.alca * (R - 12), -H * 0.24); };
      ctx.lineCap = 'round';
      alca(); ctx.lineWidth = 21 + (tr.id === 'simples' ? tr.largura * 2 : 4); ctx.strokeStyle = cc(tr, c.cor) ?? tr.contorno; ctx.stroke();
      alca(); ctx.lineWidth = 21; ctx.strokeStyle = escurecer(c.cor, 0.1); ctx.stroke();
      alca(); ctx.lineWidth = 5; ctx.strokeStyle = clarear(c.cor, 0.3); ctx.stroke();
      if (parte === 'alca') return;
    }
    const corpo = () => {
      ctx.beginPath(); ctx.moveTo(-R, -H); ctx.lineTo(-R * 0.94, -18);
      ctx.bezierCurveTo(-R * 0.92, R * a * 0.9, R * 0.92, R * a * 0.9, R * 0.94, -18); ctx.lineTo(R, -H);
      ctx.ellipse(0, -H, R, R * a, 0, 0, Math.PI); ctx.closePath();
    };
    pintar(ctx, tr, corpo, c.cor, {
      corContorno: cc(tr, c.cor),
      dentro: () => {
        ctx.fillStyle = alfa('#fff4e0', 0.95);
        ctx.beginPath(); ctx.moveTo(-R - 9, -H * 0.56); ctx.quadraticCurveTo(0, -H * 0.56 + R * a * 1.9, R + 9, -H * 0.56); ctx.lineTo(R + 9, -H * 0.36); ctx.quadraticCurveTo(0, -H * 0.36 + R * a * 1.9, -R - 9, -H * 0.36); ctx.closePath(); ctx.fill();
        const g = ctx.createLinearGradient(-R, 0, R, 0);
        const sc = escurecer(c.cor, 0.5);
        if (tr.id === 'simples') { g.addColorStop(0, alfa(sc, 0)); g.addColorStop(0.66, alfa(sc, 0)); g.addColorStop(0.665, alfa(sc, 0.34)); g.addColorStop(1, alfa(sc, 0.34)); }
        else { g.addColorStop(0, alfa(sc, 0.25)); g.addColorStop(0.3, alfa(sc, 0)); g.addColorStop(1, alfa(sc, 0.6)); }
        ctx.fillStyle = g; ctx.fillRect(-R - 20, -H - 40, R * 2 + 40, H + 80);
        ctx.fillStyle = alfa('#ffffff', 0.55); retangulo(ctx, -R * 0.74, -H + 26, 12, H * 0.62, 6); ctx.fill();
      },
    });
    const boca = () => elipse(ctx, 0, -H, R, R * a);
    pintar(ctx, tr, boca, clarear(c.cor, 0.24), {
      corContorno: cc(tr, c.cor),
      dentro: () => {
        ctx.fillStyle = escurecer(c.cor, 0.42); elipse(ctx, 0, -H + 3, R - 9, R * a - 4); ctx.fill();
        if (c.cafe > 0.02) comEstado(ctx, () => {
          elipse(ctx, 0, -H + 3, R - 9, R * a - 4); ctx.clip();
          ctx.translate(0, -H + 6 + (1 - c.cafe) * 12); ctx.rotate(-c.giro * 0.6);
          ctx.fillStyle = '#4a2412'; elipse(ctx, 0, 0, R, R * a - 3); ctx.fill();
          ctx.strokeStyle = alfa('#d79a5b', 0.85); ctx.lineWidth = 3.5; elipse(ctx, 0, 1, R - 13, R * a - 9); ctx.stroke();
        });
      },
    });
  });
}

// ---------- telas do celular ----------
export type Tela = (ctx: Ctx, w: number, h: number, t: number) => void;

export const telaReceita: Tela = (ctx, w, h, t) => {
  ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, w, h);
  // foto do bolo desenhada
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.4); g.addColorStop(0, '#ffd27d'); g.addColorStop(1, '#ff9d5c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h * 0.38);
  ctx.fillStyle = alfa('#ffffff', 0.35); elipse(ctx, w * 0.5, h * 0.33, w * 0.42, h * 0.045); ctx.fill();
  const bolo = (y: number, c: string) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(w * 0.18, y); ctx.lineTo(w * 0.18, y + h * 0.075); ctx.ellipse(w * 0.5, y + h * 0.075, w * 0.32, h * 0.03, 0, Math.PI, 0, true); ctx.lineTo(w * 0.82, y); ctx.closePath(); ctx.fill(); };
  bolo(h * 0.22, '#e8862e'); ctx.fillStyle = '#fff0d8'; ctx.fillRect(w * 0.18, h * 0.225, w * 0.64, h * 0.014); bolo(h * 0.155, '#f09a3e');
  ctx.fillStyle = '#5b2a17'; elipse(ctx, w * 0.5, h * 0.155, w * 0.32, h * 0.03); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w * 0.18, h * 0.155);
  for (let i = 0; i <= 6; i++) { const x0 = w * (0.18 + 0.64 * (i / 6)); ctx.quadraticCurveTo(x0 - w * 0.05, h * (0.19 + 0.02 * ((i * 7) % 3)), x0, h * 0.17); }
  ctx.lineTo(w * 0.82, h * 0.155); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a3d'; for (const i of [-1, 0, 1]) { elipse(ctx, w * (0.5 + i * 0.14), h * 0.135, w * 0.035, h * 0.02); ctx.fill(); }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#2b1c1c'; ctx.font = `800 ${w * 0.118}px Rubik`; ctx.fillText('Bolo de', w * 0.075, h * 0.45); ctx.fillText('cenoura', w * 0.075, h * 0.505);
  const passos = ['3 cenouras', '4 ovos', '2 xíc. de açúcar', '3 xíc. de farinha', '40 min no forno'];
  const ativo = Math.floor(limitar(t * 0.35, 0, 4));
  passos.forEach((s, i) => {
    const y = h * (0.575 + i * 0.078);
    ctx.fillStyle = i < ativo ? '#43b581' : i === ativo ? '#ffb02e' : '#e8ddca'; elipse(ctx, w * 0.115, y - h * 0.012, w * 0.04, w * 0.04); ctx.fill();
    if (i < ativo) { ctx.strokeStyle = '#fff'; ctx.lineWidth = w * 0.017; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(w * 0.097, y - h * 0.012); ctx.lineTo(w * 0.11, y - h * 0.005); ctx.lineTo(w * 0.135, y - h * 0.021); ctx.stroke(); }
    ctx.fillStyle = '#3f2f2c'; ctx.font = `${i === ativo ? 700 : 500} ${w * 0.079}px Rubik`; ctx.fillText(s, w * 0.19, y);
  });
};

const barra = (ctx: Ctx, w: number, h: number, titulo: string, cor: string) => { ctx.fillStyle = cor; ctx.fillRect(0, 0, w, h * 0.15); ctx.fillStyle = '#ffffff'; ctx.font = `700 ${w * 0.1}px Rubik`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(titulo, w * 0.08, h * 0.118); };
export const telaAula: Tela = (ctx, w, h, t) => {
  ctx.fillStyle = '#f4f7ff'; ctx.fillRect(0, 0, w, h); barra(ctx, w, h, 'Aula 3', '#4d63c9');
  ctx.fillStyle = '#21345c'; ctx.fillRect(w * 0.06, h * 0.19, w * 0.88, h * 0.3); ctx.strokeStyle = '#ffd45e'; ctx.lineWidth = w * 0.022; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i <= 20; i++) { const x = w * (0.12 + 0.76 * (i / 20)), y = h * (0.35 - Math.sin((i / 20) * 6 + t) * 0.08); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = `600 ${w * 0.075}px Rubik`; ctx.fillText('y = seno de x', w * 0.12, h * 0.245);
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i === Math.floor(t * 0.5) % 4 ? '#ffd45e' : '#d6def5'; retangulo(ctx, w * 0.06, h * (0.55 + i * 0.1), w * 0.88, h * 0.07, w * 0.03); ctx.fill(); }
};
export const telaChamada: Tela = (ctx, w, h, t) => {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffd8a8'); g.addColorStop(1, '#f7a98b'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const y = Math.sin(t * 2) * h * 0.006; ctx.fillStyle = '#6d5bb0'; elipse(ctx, w * 0.5, h * 0.98, w * 0.46, h * 0.28); ctx.fill(); ctx.fillStyle = '#d9d5de'; elipse(ctx, w * 0.5, h * 0.43 + y, w * 0.3, h * 0.17); ctx.fill(); ctx.fillStyle = '#e0a881'; elipse(ctx, w * 0.5, h * 0.5 + y, w * 0.25, h * 0.145); ctx.fill();
  ctx.fillStyle = '#2a1a2e'; for (const l of [-1, 1]) { elipse(ctx, w * (0.5 + l * 0.09), h * 0.485 + y, w * 0.024, w * 0.03); ctx.fill(); } ctx.strokeStyle = '#2a1a2e'; ctx.lineWidth = w * 0.022; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.53 + y, w * 0.085, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.fillStyle = '#e7604d'; elipse(ctx, w * 0.5, h * 0.9, w * 0.105, w * 0.105); ctx.fill(); ctx.fillStyle = 'rgba(30,20,40,.55)'; retangulo(ctx, w * 0.3, h * 0.1, w * 0.4, h * 0.05, w * 0.05); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `600 ${w * 0.075}px Rubik`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`04:${String(10 + Math.floor(t) % 50)}`, w * 0.5, h * 0.127);
};
export const telaTreino: Tela = (ctx, w, h, t) => {
  ctx.fillStyle = '#fff7e6'; ctx.fillRect(0, 0, w, h); barra(ctx, w, h, 'Treino', '#e7604d'); const k = (Math.sin(t * 3) + 1) / 2, cy = h * 0.42;
  ctx.fillStyle = '#ffd98a'; elipse(ctx, w * 0.5, cy, w * 0.36, w * 0.36); ctx.fill(); ctx.strokeStyle = '#2f3b6b'; ctx.lineWidth = w * 0.06; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(w * 0.5, cy - h * 0.04); ctx.lineTo(w * 0.5, cy + h * 0.06); ctx.lineTo(w * 0.4, cy + h * 0.14); ctx.moveTo(w * 0.5, cy + h * 0.06); ctx.lineTo(w * 0.6, cy + h * 0.14); ctx.moveTo(w * 0.32, cy - h * (0.02 + 0.09 * k)); ctx.lineTo(w * 0.5, cy - h * 0.03); ctx.lineTo(w * 0.68, cy - h * (0.02 + 0.09 * k)); ctx.stroke(); ctx.fillStyle = '#2f3b6b'; elipse(ctx, w * 0.5, cy - h * 0.085, w * 0.075, w * 0.075); ctx.fill();
  ctx.fillStyle = '#2b1c1c'; ctx.font = `800 ${w * 0.2}px Rubik`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(`0:${String(30 - (Math.floor(t) % 30)).padStart(2, '0')}`, w * 0.5, h * 0.78); ctx.fillStyle = '#f0dcc0'; ctx.fillRect(w * 0.1, h * 0.86, w * 0.8, h * 0.03); ctx.fillStyle = '#e7604d'; ctx.fillRect(w * 0.1, h * 0.86, w * 0.8 * ((t / 30) % 1), h * 0.03);
};
/** O que aparece na tela combina com o lugar da história. */
export const telaDo = (cenario?: string): Tela => ({ quarto: telaAula, escritorio: telaAula, academia: telaTreino, sala: telaChamada, varanda: telaChamada } as Record<string, Tela>)[cenario ?? ''] ?? telaReceita;

export interface Celular {
  /** Centro da borda de baixo, no espaço do objeto. */
  base: V3;
  /** 0 em pé, positivo deitado para trás (radianos). */
  recuo: number;
  /** Giro no plano da tela (escorregão). */
  tomba?: number;
  tela?: Tela;
  t: number;
  /** 0–1: intensidade do reflexo; posição 0–1 na tela. */
  reflexo?: number;
  reflexoPos?: number;
  escala?: number;
  cor?: string;
}
export const CELULAR = { w: 178, h: 352, esp: 15, raio: 26 };

/** Eixos do aparelho: direita, cima e frente. */
export function eixosCelular(c: Celular) {
  const k = c.escala ?? 1, to = c.tomba ?? 0;
  const cima0 = v3(0, Math.cos(c.recuo), -Math.sin(c.recuo)), frente = v3(0, Math.sin(c.recuo), Math.cos(c.recuo));
  const co = Math.cos(to), s = Math.sin(to), dir0 = v3(1, 0, 0);
  const dir = soma3(vezes(dir0, co), vezes(cima0, -s)), cima = soma3(vezes(dir0, s), vezes(cima0, co));
  return { dir: vezes(dir, CELULAR.w * k), cima: vezes(cima, CELULAR.h * k), frente: vezes(frente, CELULAR.esp * k) };
}
/** Ponto da tela (u,v de 0 a 1, v=0 em cima) no mundo. */
export function pontoCelular(vi: Vista, c: Celular, u: number, v: number, fora = 1): P {
  const e = eixosCelular(c);
  return projetar(vi, soma3(c.base, vezes(e.dir, u - 0.5), vezes(e.cima, 1 - v), vezes(e.frente, fora)));
}

export function desenharCelular(ctx: Ctx, tr: Traco, vi: Vista, c: Celular) {
  const { w, h, raio } = CELULAR, e = eixosCelular(c), cor = c.cor ?? '#2c2a3c';
  const face = (f: number, fn: () => void) => {
    const te = soma3(c.base, vezes(e.dir, -0.5), e.cima, vezes(e.frente, f));
    naFace(ctx, vi, te, soma3(te, e.dir), soma3(te, vezes(e.cima, -1)), w, h, fn);
  };
  const N = 6;
  if (tr.id === 'simples') for (const i of [0, N]) face(i / N, () => contornar(ctx, tr, () => retangulo(ctx, 0, 0, w, h, raio), tr.largura * 2));
  for (let i = 0; i <= N; i++) face(i / N, () => { retangulo(ctx, 0, 0, w, h, raio); ctx.fillStyle = i === N ? cor : clarear(cor, 0.16); ctx.fill(); });
  face(1, () => {
    const m = 9;
    ctx.save(); retangulo(ctx, m, m, w - m * 2, h - m * 2, raio - 8); ctx.clip();
    ctx.translate(m, m); (c.tela ?? telaReceita)(ctx, w - m * 2, h - m * 2, c.t);
    const W = w - m * 2, H = h - m * 2;
    const r = c.reflexo ?? 0;
    if (r > 0.01) {
      const y = mistura(-0.75, 1.3, c.reflexoPos ?? 0.45) * H;
      const g = ctx.createLinearGradient(0, y - H * 0.42, W * 0.5, y + H * 0.42);
      g.addColorStop(0, alfa('#ffffff', 0)); g.addColorStop(0.28, alfa('#ffffff', 0.9 * r)); g.addColorStop(0.72, alfa('#ffffff', 0.96 * r)); g.addColorStop(1, alfa('#ffffff', 0));
      ctx.fillStyle = g; ctx.fillRect(-4, -4, W + 8, H + 8);
      const lx = W * 0.55, ly = y; const l = ctx.createRadialGradient(lx, ly, 0, lx, ly, W * 0.5);
      l.addColorStop(0, alfa('#fff6c9', r)); l.addColorStop(0.4, alfa('#ffe48a', 0.75 * r)); l.addColorStop(1, alfa('#ffe48a', 0)); ctx.fillStyle = l; ctx.fillRect(-4, ly - W, W + 8, W * 2);
    } else { ctx.fillStyle = alfa('#ffffff', 0.13); ctx.beginPath(); ctx.moveTo(W * 0.62, 0); ctx.lineTo(W * 0.9, 0); ctx.lineTo(W * 0.3, H); ctx.lineTo(W * 0.02, H); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    retangulo(ctx, w * 0.38, m + 5, w * 0.24, 9, 5); ctx.fillStyle = cor; ctx.fill();
  });
}

// ---------- suporte dobrável ----------
export interface Suporte {
  /** 0 fechado, 1 aberto: gira a haste na dobradiça da base. */
  abre: number;
  /** Recuo do apoio em radianos quando aberto. */
  inclina: number;
  cor?: string;
}
export const SUPORTE = { base: 196, fundo: 176, esp: 15, haste: 138, apoioW: 150, apoioH: 176, pino: 40 };
const FECHADO = { haste: rad(3), apoio: rad(90) };
const ABERTO = { haste: rad(101) };

export function geometriaSuporte(s: Suporte) {
  const S = SUPORTE;
  const ah = mistura(FECHADO.haste, ABERTO.haste, s.abre);
  // o apoio só se levanta depois que a haste começou a subir
  const recuo = mistura(FECHADO.apoio, s.inclina, limitar(s.abre * 1.25 - 0.2));
  const eixoBase = v3(0, S.esp + 6, -S.fundo * 0.36);
  const dirHaste = v3(0, Math.sin(ah), Math.cos(ah)), costas = v3(0, Math.cos(ah), -Math.sin(ah));
  const eixoApoio = soma3(eixoBase, vezes(dirHaste, S.haste));
  const cima = v3(0, Math.cos(recuo), -Math.sin(recuo)), frente = v3(0, Math.sin(recuo), Math.cos(recuo));
  const peApoio = soma3(eixoApoio, vezes(cima, -S.pino), vezes(frente, 10));
  return { ah, recuo, eixoBase, dirHaste, costas, eixoApoio, cima, frente, peApoio };
}
/** Onde o celular se apoia. */
export function encaixeCelular(s: Suporte): { base: V3; recuo: number } {
  const g = geometriaSuporte(s);
  return { base: soma3(g.peApoio, vezes(g.frente, 13), vezes(g.cima, 9)), recuo: g.recuo };
}
/** Pontos de contato para as mãos. */
export function pontosSuporte(vi: Vista, s: Suporte) {
  const g = geometriaSuporte(s), S = SUPORTE;
  return {
    baseE: projetar(vi, v3(-S.base / 2, S.esp / 2, 10)), baseD: projetar(vi, v3(S.base / 2, S.esp / 2, 10)),
    apoioTopo: projetar(vi, soma3(g.peApoio, vezes(g.cima, S.apoioH), v3(0, 0, 0))),
    apoioD: projetar(vi, soma3(g.peApoio, vezes(g.cima, S.apoioH * 0.62), v3(S.apoioW / 2, 0, 0))),
    apoioE: projetar(vi, soma3(g.peApoio, vezes(g.cima, S.apoioH * 0.62), v3(-S.apoioW / 2, 0, 0))),
    dobradica: projetar(vi, g.eixoBase), dobradicaApoio: projetar(vi, g.eixoApoio),
  };
}

function pino(ctx: Ctx, tr: Traco, vi: Vista, c: V3, larg: number, r: number, cor: string) {
  const a = projetar(vi, soma3(c, v3(-larg / 2, 0, 0))), b = projetar(vi, soma3(c, v3(larg / 2, 0, 0)));
  const k = vi.escala; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
  ctx.lineWidth = r * 2 * k + (tr.id === 'simples' ? tr.largura * 1.6 : 3); ctx.strokeStyle = tr.id === 'simples' ? tr.contorno : escurecer(cor, 0.5); ctx.stroke();
  ctx.lineWidth = r * 2 * k; ctx.strokeStyle = cor; ctx.stroke();
  ctx.lineWidth = r * 0.6 * k; ctx.strokeStyle = clarear(cor, 0.45); ctx.save(); ctx.translate(0, -r * 0.5 * k); ctx.stroke(); ctx.restore();
}

/** `entre` é desenhado sobre o apoio e atrás dos ganchos (o celular). */
export function desenharSuporte(ctx: Ctx, tr: Traco, vi: Vista, s: Suporte, entre?: () => void) {
  const S = SUPORTE, cor = s.cor ?? '#3f4a7d', g = geometriaSuporte(s);
  const base = () => {
    desenharBloco(ctx, tr, vi, { canto: v3(-S.base / 2, 0, -S.fundo / 2), u: v3(S.base, 0, 0), v: v3(0, 0, S.fundo), w: v3(0, S.esp, 0), cor, raio: 15 * vi.escala });
    naFace(ctx, vi, v3(-S.base / 2, S.esp, -S.fundo / 2), v3(S.base / 2, S.esp, -S.fundo / 2), v3(-S.base / 2, S.esp, S.fundo / 2), S.base, S.fundo, () => { retangulo(ctx, 28, S.fundo - 54, S.base - 56, 30, 15); ctx.fillStyle = escurecer(cor, 0.3); ctx.fill(); });
  };
  const haste = () => {
    desenharBloco(ctx, tr, vi, { canto: soma3(g.eixoBase, v3(-44, 0, 0), vezes(g.costas, -7)), u: v3(88, 0, 0), v: vezes(g.dirHaste, S.haste), w: vezes(g.costas, 14), cor: clarear(cor, 0.1), raio: 7 * vi.escala });
    pino(ctx, tr, vi, g.eixoBase, 108, 11, '#c9cede');
  };
  const apoio = () => {
    desenharBloco(ctx, tr, vi, { canto: soma3(g.peApoio, v3(-S.apoioW / 2, 0, 0)), u: v3(S.apoioW, 0, 0), v: vezes(g.cima, S.apoioH), w: vezes(g.frente, 12), cor, raio: 14 * vi.escala });
    if (!entre || s.abre < 0.9) {
      const te = soma3(g.peApoio, v3(-S.apoioW / 2, 0, 0), vezes(g.cima, S.apoioH), vezes(g.frente, 12));
      naFace(ctx, vi, te, soma3(te, v3(S.apoioW, 0, 0)), soma3(te, vezes(g.cima, -S.apoioH)), S.apoioW, S.apoioH, () => { for (const y of [26, 104]) { retangulo(ctx, 26, y, S.apoioW - 52, 34, 14); ctx.fillStyle = escurecer(cor, 0.32); ctx.fill(); } });
    }
  };
  const ganchos = () => {
    for (const x of [-52, 20]) {
      const b0 = soma3(g.peApoio, v3(x, 0, 0), vezes(g.frente, 12), vezes(g.cima, -4));
      desenharBloco(ctx, tr, vi, { canto: b0, u: v3(32, 0, 0), v: vezes(g.cima, 11), w: vezes(g.frente, 30), cor: clarear(cor, 0.06), raio: 3 });
      desenharBloco(ctx, tr, vi, { canto: soma3(b0, vezes(g.frente, 28)), u: v3(32, 0, 0), v: vezes(g.cima, 27), w: vezes(g.frente, 9), cor: clarear(cor, 0.12), raio: 4 });
    }
  };
  base();
  haste();
  pino(ctx, tr, vi, soma3(g.eixoApoio, vezes(g.frente, -4)), 96, 10, '#c9cede');
  apoio();
  entre?.();
  ganchos();
}

// ---------- louça e ingredientes ----------
export function tigela(ctx: Ctx, tr: Traco, x: number, y: number, k: number, t: number, mexe: number, cor = '#5aa9d6') {
  comEstado(ctx, () => {
    ctx.translate(x, y); ctx.scale(k, k);
    const an = t * 9 * mexe;
    const bat = p(Math.cos(an) * 24 * Math.min(1, mexe), -92 + Math.sin(an) * 7 * Math.min(1, mexe));
    const corpo = () => { ctx.beginPath(); ctx.moveTo(-104, -96); ctx.bezierCurveTo(-98, -28, -58, 4, -34, 6); ctx.lineTo(34, 6); ctx.bezierCurveTo(58, 4, 98, -28, 104, -96); ctx.ellipse(0, -96, 104, 27, 0, 0, Math.PI); ctx.closePath(); };
    pintar(ctx, tr, corpo, cor, { corContorno: cc(tr, cor), dentro: () => { ctx.fillStyle = alfa('#ffffff', 0.9); for (let i = -4; i <= 4; i++) { elipse(ctx, i * 25, -50 + Math.abs(i) * -3, 7, 7); ctx.fill(); } const g = ctx.createLinearGradient(-104, 0, 104, 0); g.addColorStop(0.62, alfa('#1b1a4a', 0)); g.addColorStop(tr.id === 'simples' ? 0.625 : 1, alfa('#1b1a4a', 0.26)); ctx.fillStyle = g; ctx.fillRect(-120, -140, 240, 160); } });
    pintar(ctx, tr, () => elipse(ctx, 0, -96, 104, 27), clarear(cor, 0.3), { corContorno: cc(tr, cor), dentro: () => { ctx.fillStyle = '#f7a64a'; elipse(ctx, 0, -90, 92, 21); ctx.fill(); ctx.strokeStyle = '#ffca80'; ctx.lineWidth = 6; elipse(ctx, bat.x * 0.4, -88, 44, 9); ctx.stroke(); } });
  });
}
/** Ponta de cima do batedor, para a mão segurar. */
export const caboBatedor = (x: number, y: number, k: number, t: number, mexe: number): P => {
  const an = t * 9 * mexe; const m = Math.min(1, mexe);
  return p(x + (Math.cos(an) * 24 * m + 52) * k, y + (-92 + Math.sin(an) * 7 * m - 118) * k);
};
export function batedor(ctx: Ctx, tr: Traco, x: number, y: number, k: number, t: number, mexe: number) {
  const an = t * 9 * mexe, m = Math.min(1, mexe);
  const b = p(x + Math.cos(an) * 24 * m * k, y + (-92 + Math.sin(an) * 7 * m) * k), c = caboBatedor(x, y, k, t, mexe);
  const ang = Math.atan2(c.y - b.y, c.x - b.x);
  comEstado(ctx, () => {
    ctx.translate(b.x, b.y); ctx.rotate(ang + Math.PI / 2); ctx.scale(k, k); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.rect(-60, -300, 120, 296); ctx.clip();
    ctx.strokeStyle = tr.id === 'simples' ? tr.contorno : '#7d8597'; ctx.lineWidth = 9; for (const w of [22, 9]) { elipse(ctx, 0, -28, w, 42); ctx.stroke(); }
    ctx.strokeStyle = '#dfe4ee'; ctx.lineWidth = 4; for (const w of [22, 9]) { elipse(ctx, 0, -28, w, 42); ctx.stroke(); }
    pintar(ctx, tr, () => retangulo(ctx, -10, -158, 20, 94, 10), '#e7604d', { largura: tr.largura * 0.8, corContorno: cc(tr, '#e7604d') });
  });
}
export function ovo(ctx: Ctx, tr: Traco, x: number, y: number, k: number, cor = '#f3d3b0') {
  comEstado(ctx, () => { ctx.translate(x, y); ctx.scale(k, k); pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(0, -58); ctx.bezierCurveTo(26, -56, 34, -8, 20, 2); ctx.bezierCurveTo(12, 9, -12, 9, -20, 2); ctx.bezierCurveTo(-34, -8, -26, -56, 0, -58); ctx.closePath(); }, cor, { largura: tr.largura * 0.8, corContorno: cc(tr, cor), dentro: () => { ctx.fillStyle = alfa('#ffffff', 0.6); elipse(ctx, -8, -38, 6, 10, 0.4); ctx.fill(); } }); });
}
export function cenoura(ctx: Ctx, tr: Traco, x: number, y: number, k: number, giro: number) {
  comEstado(ctx, () => {
    ctx.translate(x, y); ctx.rotate(giro); ctx.scale(k, k);
    for (const a of [-0.45, 0, 0.45]) pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-2, 0); ctx.quadraticCurveTo(-30 + a * 10, -22 + a * 44, -62, a * 62); ctx.quadraticCurveTo(-30, 14 + a * 40, -2, 0); ctx.closePath(); }, '#4fa75a', { largura: tr.largura * 0.7, corContorno: cc(tr, '#4fa75a') });
    pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-4, -19); ctx.quadraticCurveTo(60, -20, 124, 3); ctx.quadraticCurveTo(60, 22, -4, 19); ctx.quadraticCurveTo(-14, 0, -4, -19); ctx.closePath(); }, '#ff8a3c', { largura: tr.largura * 0.8, corContorno: cc(tr, '#ff8a3c'), dentro: () => { ctx.strokeStyle = '#d9641c'; ctx.lineWidth = 4; for (const [a, b] of [[20, -14], [44, 6], [70, -8]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a + 12, b + 2); ctx.stroke(); } } });
  });
}

/** Risquinhos de impacto. */
export function impacto(ctx: Ctx, x: number, y: number, k: number, forca: number, cor = '#fff3c4', contorno = '#2a1a2e', n = 7, de = -Math.PI, ate = 0) {
  if (forca <= 0 || forca >= 1) return;
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round';
  for (const [w, c] of [[13, contorno], [6.5, cor]] as const) {
    ctx.strokeStyle = c; ctx.lineWidth = w * k * (1 - forca * 0.6);
    for (let i = 0; i < n; i++) { const a = mistura(de, ate, i / (n - 1)); const r0 = (34 + forca * 58) * k, r1 = r0 + (34 * (1 - forca) + 6) * k * (i % 2 ? 0.7 : 1); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
  }
  ctx.restore();
}
/** Brilho em cruz. */
export function cintilar(ctx: Ctx, x: number, y: number, r: number, a: number, cor = '#ffffff') {
  if (a <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= limitar(a); ctx.fillStyle = cor; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const an = (i / 8) * TAU, rr = i % 2 ? r * 0.2 : r; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
/** Gotas de susto ao lado da cabeça. */
export function gotas(ctx: Ctx, tr: Traco, x: number, y: number, k: number, prog: number, lado: number) {
  if (prog <= 0 || prog >= 1) return;
  for (const [i, a] of [[0, -0.3], [1, 0.25], [2, 0.75]]) comEstado(ctx, () => {
    const d = (20 + prog * 70 + i * 6) * k; ctx.translate(x + lado * d * Math.cos(a), y - d * Math.sin(a) * 0.9 - 10 * k); ctx.rotate(lado * (Math.PI / 2 - a)); ctx.scale(k * (1 - prog * 0.4), k * (1 - prog * 0.4)); ctx.globalAlpha *= 1 - prog * prog;
    pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(0, -22); ctx.bezierCurveTo(14, -2, 12, 14, 0, 14); ctx.bezierCurveTo(-12, 14, -14, -2, 0, -22); ctx.closePath(); }, '#9fe0f7', { largura: tr.largura * 0.7 });
  });
}
