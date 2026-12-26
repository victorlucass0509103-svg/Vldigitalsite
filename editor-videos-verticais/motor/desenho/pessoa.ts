// Boneco articulado: tronco, cabeça, olhos, sobrancelhas, boca, braços e mãos em camadas separadas.
import {
  type Ctx, type P, type Traco, TAU, alfa, clarear, comEstado, contornar, curvaPor, elipse, escurecer, girar,
  limitar, membro, misturarCor, p, pintar, poligono, rad, retangulo, soma, sombraLua, sombraReta,
} from './base.ts';
import type { Modelo } from './elenco.ts';
import { type CamadaMao, type MaoId, type PartesMao, detalhesMao, passadaMao, pegaDaMao } from './mao.ts';
import { EXPRESSOES, type Expressao } from './expressao.ts';

export interface PoseBraco {
  /** Ponto do mundo onde a mão pega ou encosta. */
  alvo: P;
  mao: MaoId;
  /** Ângulo da mão; ausente = segue o antebraço. */
  giro?: number;
  /** Lado para onde o cotovelo dobra. */
  dobra?: 1 | -1;
  /** Vira a palma. */
  vira?: 1 | -1;
  /** Braço desenhado atrás do tronco. */
  atras?: boolean;
  /** Passa por cima da mesa (padrão: decide pela altura da mão). */
  plano?: 'corpo' | 'mesa';
}

export interface Pose {
  /** Base do quadril no mundo. */
  x: number; y: number; escala: number;
  inclina: number;
  /** Achata (positivo) ou estica (negativo) o corpo. */
  amassa: number;
  /** Cabeça: giro lateral -1..1, subida/descida -1..1, tombo em radianos. */
  giro: number; nuque: number; tomba: number;
  /** Desloca a cabeça em relação ao pescoço. */
  avanca: P;
  olhar: P;
  /** Ponto do mundo observado; tem prioridade sobre `olhar`. */
  olharPara?: P;
  expr: Expressao;
  /** Boca comandada pela fala. */
  fala?: { abre: number; larg: number } | null;
  /** 0 aberto, 1 fechado. */
  pisca: number;
  e: PoseBraco; d: PoseBraco;
  pernas?: { modo: 'pe' | 'anda' | 'senta'; fase?: number; base?: number };
  /** Balanço de cabelo e brincos. */
  balanco: number;
}

export const poseBase = (o: Partial<Pose> & { x: number; y: number }): Pose => ({
  escala: 1, inclina: 0, amassa: 0, giro: 0, nuque: 0, tomba: 0, avanca: p(0, 0), olhar: p(0, 0),
  expr: EXPRESSOES.neutra, fala: null, pisca: 0, balanco: 0,
  e: { alvo: p(o.x - 120, o.y - 20), mao: 'relaxada' },
  d: { alvo: p(o.x + 120, o.y - 20), mao: 'relaxada' },
  ...o,
});

export interface Braco { ombro: P; cotovelo: P; mao: PartesMao; pose: PoseBraco; larg: number }
export interface Esqueleto {
  m: Modelo; pose: Pose; k: number; quadril: P; pescoco: P; cabeca: P; angTronco: number; angCabeca: number;
  olhar: P; e: Braco; d: Braco;
}

function dobrar(s: P, m: P, l1: number, l2: number, lado: number): P {
  const dx = m.x - s.x, dy = m.y - s.y;
  const di = Math.max(1, Math.hypot(dx, dy));
  const max = (l1 + l2) * 0.998;
  if (di > max) { const f = di / max; l1 *= f; l2 *= f; }
  const a = (l1 * l1 - l2 * l2 + di * di) / (2 * di);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return p(s.x + (dx * a) / di - (lado * dy * h) / di, s.y + (dy * a) / di + (lado * dx * h) / di);
}

function resolverBraco(ombro: P, b: PoseBraco, k: number, esquerda: boolean, comp: number): Braco {
  const l1 = 176 * k * comp, l2 = 168 * k * comp;
  const pega = pegaDaMao(b.mao);
  let ang = b.giro ?? Math.atan2(b.alvo.y - ombro.y, b.alvo.x - ombro.x);
  const dobra = b.dobra ?? (esquerda ? 1 : -1);
  let lado: 1 | -1 = 1, pulso = b.alvo, cot = ombro;
  for (let i = 0; i < 5; i++) {
    lado = b.vira ?? (Math.abs(Math.cos(ang)) > 0.35 ? (Math.cos(ang) >= 0 ? 1 : -1) : esquerda ? 1 : -1);
    const o = girar(p(pega.x * k, pega.y * k * lado), ang);
    pulso = p(b.alvo.x - o.x, b.alvo.y - o.y);
    cot = dobrar(ombro, pulso, l1, l2, dobra);
    if (b.giro === undefined) ang = Math.atan2(pulso.y - cot.y, pulso.x - cot.x);
  }
  return { ombro, cotovelo: cot, pose: b, larg: 30 * k, mao: { pulso, angulo: ang, escala: k, lado, id: b.mao } };
}

export function resolver(m: Modelo, pose: Pose): Esqueleto {
  const k = pose.escala * m.escala;
  const T = m.corpo.tronco * (1 - pose.amassa * 0.5);
  const quadril = p(pose.x, pose.y);
  const pescoco = soma(quadril, girar(p(0, -T * k), pose.inclina));
  const angCab = pose.inclina * 0.45 + pose.tomba;
  const cab = soma(pescoco, girar(p(pose.avanca.x * k, (-(m.rosto.ry * 0.93 + 14) + pose.avanca.y + pose.nuque * 9) * k), pose.inclina * 0.7 + pose.tomba * 0.6));
  const om = (s: number) => soma(pescoco, girar(p(s * (m.corpo.ombro - 12) * k, 34 * k), pose.inclina));
  let olhar = pose.olhar;
  if (pose.olharPara) {
    const v = girar(p(pose.olharPara.x - cab.x, pose.olharPara.y - cab.y), -angCab);
    olhar = p(limitar(v.x / (230 * k), -1, 1), limitar(v.y / (300 * k), -1, 1));
  }
  const comp = m.corpo.tronco / 300;
  return {
    m, pose, k, quadril, pescoco, cabeca: cab, angTronco: pose.inclina, angCabeca: angCab, olhar,
    e: resolverBraco(om(-1), pose.e, k, true, comp), d: resolverBraco(om(1), pose.d, k, false, comp),
  };
}

// ---------- cabeça ----------
function caminhoCabeca(ctx: Ctx, m: Modelo, g: number, folga = 0) {
  const { rx: RX, ry: RY, queixo: q } = m.rosto;
  const rx = RX + folga, ry = RY + folga, cx = g * 7;
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.bezierCurveTo(rx * 0.62, -ry, rx, -ry * 0.6, rx, -ry * 0.02);
  ctx.bezierCurveTo(rx, ry * 0.52, rx * (0.42 + 0.34 * q) + cx, ry, cx, ry);
  ctx.bezierCurveTo(-rx * (0.42 + 0.34 * q) + cx, ry, -rx, ry * 0.52, -rx, -ry * 0.02);
  ctx.bezierCurveTo(-rx, -ry * 0.6, -rx * 0.62, -ry, 0, -ry);
  ctx.closePath();
}

type Bola = [x: number, y: number, r: number];
/** Massa de cachos: união de círculos com um contorno só. */
function nuvem(ctx: Ctx, tr: Traco, bolas: Bola[], cor: string) {
  const pas = (extra: number, c: string) => {
    ctx.fillStyle = c;
    for (const [x, y, r] of bolas) { ctx.beginPath(); ctx.arc(x, y, r + extra, 0, TAU); ctx.fill(); }
  };
  pas(tr.id === 'simples' ? tr.largura / 2 : 1.4, tr.id === 'simples' ? tr.contorno : escurecer(cor, 0.35));
  pas(-tr.largura / 2 + 1, cor);
  ctx.lineCap = 'round';
  for (const [x, y, r] of bolas) {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.58, rad(-150), rad(-60));
    ctx.strokeStyle = clarear(cor, tr.id === 'simples' ? 0.16 : 0.2);
    ctx.lineWidth = r * 0.13;
    ctx.stroke();
    if (tr.id === 'detalhado') {
      ctx.beginPath();
      ctx.arc(x + r * 0.1, y + r * 0.1, r * 0.72, rad(10), rad(110));
      ctx.strokeStyle = escurecer(cor, 0.35);
      ctx.lineWidth = r * 0.1;
      ctx.stroke();
    }
  }
}

function mechas(ctx: Ctx, tr: Traco, cor: string, linhas: number[][]) {
  ctx.lineCap = 'round';
  for (const l of linhas) {
    ctx.beginPath();
    ctx.moveTo(l[0], l[1]);
    ctx.quadraticCurveTo(l[2], l[3], l[4], l[5]);
    ctx.strokeStyle = l[6] ? clarear(cor, 0.24) : escurecer(cor, 0.32);
    ctx.lineWidth = tr.id === 'simples' ? 4.5 : 3;
    ctx.stroke();
  }
}

const tufo = (rx: number, l: number): Bola[] => [[l * (rx - 1), -44, 17], [l * (rx + 7), -20, 22], [l * (rx + 6), 8, 20], [l * (rx - 3), 28, 14]];

function cabeloAtras(ctx: Ctx, tr: Traco, m: Modelo, g: number, bal: number) {
  const { rx, ry } = m.rosto, c = m.cabelo.cor;
  const s = -g * 12;
  switch (m.cabelo.tipo) {
    case 'cachos':
      comEstado(ctx, () => {
        ctx.translate(s, bal * 3);
        ctx.rotate(bal * 0.03);
        nuvem(ctx, tr, [[0, -60, 120], [-120, -2, 40], [-134, -58, 50], [-104, -116, 56], [-48, -152, 58], [20, -158, 58], [82, -130, 56], [126, -76, 52], [126, -10, 42], [-112, 40, 32], [114, 38, 32]], c);
      });
      break;
    case 'chanel': {
      const f = () => curvaPor(ctx, [p(0, -ry - 24), p(rx + 6, -ry * 0.72), p(rx + 32, 6), p(rx + 40 + bal * 6, 92), p(rx + 2, 108), p(0, 70), p(-rx - 2, 108), p(-rx - 40 + bal * 6, 92), p(-rx - 32, 6), p(-rx - 6, -ry * 0.72)], true, 0.9);
      comEstado(ctx, () => { ctx.translate(s, 0); pintar(ctx, tr, f, escurecer(c, 0.18)); });
      break;
    }
    case 'marias':
      for (const l of [-1, 1]) {
        comEstado(ctx, () => {
          ctx.translate(l * (rx + 4) + s, -46);
          ctx.rotate(l * rad(6) + bal * 0.16);
          const f = () => curvaPor(ctx, [p(0, -14), p(l * 48, -40), p(l * 92, 0), p(l * 90, 66), p(l * 62, 118), p(l * 36, 72), p(l * 6, 26)], true, 1);
          pintar(ctx, tr, f, c, { dentro: () => mechas(ctx, tr, c, [[l * 20, 0, l * 70, 20, l * 64, 96, 1], [l * 10, 10, l * 44, 40, l * 52, 90, 0]]) });
          pintar(ctx, tr, () => elipse(ctx, l * 4, 2, 17, 21), m.cabelo.enfeite ?? '#36b5c9', { largura: tr.largura * 0.8 });
        });
      }
      break;
    case 'calvo-lados':
      for (const l of [-1, 1]) if (l * g >= 0.22) nuvem(ctx, tr, tufo(rx - 6, l), c);
      break;
    case 'coque':
      comEstado(ctx, () => {
        ctx.translate(s * 0.7, 0);
        const f = () => elipse(ctx, 4, -ry - 30 + bal * 2, 50, 44);
        pintar(ctx, tr, f, c, { dentro: () => mechas(ctx, tr, c, [[-34, -ry - 34, 0, -ry - 74, 40, -ry - 30, 0], [-22, -ry - 20, 4, -ry - 48, 28, -ry - 18, 0], [-30, -ry - 50, -6, -ry - 70, 20, -ry - 62, 1]]) });
      });
      break;
  }
}

function cabeloFrente(ctx: Ctx, tr: Traco, m: Modelo, g: number, bal: number) {
  const { rx, ry } = m.rosto, c = m.cabelo.cor, s = g * 9;
  const calota = (linha: P[], alto = 12) => () => {
    ctx.beginPath();
    ctx.moveTo(-rx - 5, linha[0].y);
    ctx.bezierCurveTo(-rx - 12, -ry * 0.72, -rx * 0.66, -ry - alto, 0, -ry - alto);
    ctx.bezierCurveTo(rx * 0.66, -ry - alto, rx + 12, -ry * 0.72, rx + 5, linha[linha.length - 1].y);
    for (let i = linha.length - 1; i > 0; i--) {
      const a = linha[i], b = linha[i - 1];
      ctx.quadraticCurveTo(a.x + s, a.y, (a.x + b.x) / 2 + s, (a.y + b.y) / 2);
    }
    ctx.lineTo(linha[0].x, linha[0].y);
    ctx.closePath();
  };
  switch (m.cabelo.tipo) {
    case 'cachos': {
      // raiz presa + faixa
      const raiz = calota([p(-rx, -28), p(-rx * 0.86, -70), p(-rx * 0.4, -96), p(0, -101), p(rx * 0.4, -96), p(rx * 0.86, -70), p(rx, -28)], 10);
      pintar(ctx, tr, raiz, c, { contorno: tr.id === 'simples', dentro: () => mechas(ctx, tr, c, [[-60, -84, -40, -110, -30, -140, 1], [50, -88, 44, -114, 30, -140, 1]]) });
      const faixaCor = m.cabelo.enfeite ?? '#ffc83d';
      const fx = () => {
        ctx.beginPath();
        ctx.moveTo(-rx - 4, -44);
        ctx.quadraticCurveTo(-rx * 0.7 + s, -ry * 0.98, s, -ry * 1.0);
        ctx.quadraticCurveTo(rx * 0.7 + s, -ry * 0.98, rx + 4, -44);
        ctx.lineTo(rx + 8, -74);
        ctx.quadraticCurveTo(rx * 0.72 + s, -ry * 1.26, s, -ry * 1.26);
        ctx.quadraticCurveTo(-rx * 0.72 + s, -ry * 1.26, -rx - 8, -74);
        ctx.closePath();
      };
      pintar(ctx, tr, fx, faixaCor, { dentro: () => { ctx.fillStyle = alfa('#ffffff', 0.35); elipse(ctx, -30 + s, -ry * 1.17, 44, 8, -0.14); ctx.fill(); } });
      for (const l of [-1, 1]) if (l * g < 0.22) nuvem(ctx, tr, [[l * (rx + 2) * Math.cos(g * 0.5), -16, 19], [l * (rx - 1) * Math.cos(g * 0.5), 14, 15]], c);
      break;
    }
    case 'curto': {
      const f = () => {
        ctx.beginPath();
        ctx.moveTo(-rx - 3, 4);
        ctx.bezierCurveTo(-rx - 14, -50, -rx - 4, -ry * 0.86, -rx * 0.66, -ry - 10);
        ctx.bezierCurveTo(-rx * 0.42, -ry - 34, -rx * 0.02, -ry - 52, rx * 0.34, -ry - 40);
        ctx.bezierCurveTo(rx * 0.52, -ry - 40, rx * 0.86, -ry - 14, rx * 0.94, -ry * 0.62);
        ctx.bezierCurveTo(rx + 12, -ry * 0.4, rx + 8, -20, rx + 3, 4);
        ctx.lineTo(rx * 0.9, 4);
        ctx.quadraticCurveTo(rx * 0.9, -40, rx * 0.72 + s, -58);
        ctx.quadraticCurveTo(rx * 0.3 + s, -56, rx * 0.08 + s, -84);
        ctx.quadraticCurveTo(-rx * 0.3 + s, -62, -rx * 0.72 + s, -60);
        ctx.quadraticCurveTo(-rx * 0.88, -40, -rx * 0.9, 4);
        ctx.closePath();
      };
      pintar(ctx, tr, f, c, { dentro: () => mechas(ctx, tr, c, [[-50 + s, -78, -30, -120, 24, -ry - 34, 1], [-78 + s, -76, -70, -112, -30, -ry - 18, 0], [28 + s, -84, 44, -112, 74, -ry - 8, 0], [58 + s, -70, 78, -90, 88, -106, 1]]) });
      break;
    }
    case 'coque':
      pintar(ctx, tr, calota([p(-rx + 2, 20), p(-rx * 0.84, -46), p(-rx * 0.3, -82), p(0, -98), p(rx * 0.3, -82), p(rx * 0.84, -46), p(rx - 2, 20)], 13), c, {
        dentro: () => mechas(ctx, tr, c, [[s, -98, -50, -100, -rx + 6, -30, 0], [s, -104, -56, -116, -rx + 2, -56, 1], [s, -98, 50, -100, rx - 6, -30, 0], [s, -104, 56, -116, rx - 2, -56, 1], [s, -98, 0, -118, 2, -ry - 10, 0]]),
      });
      break;
    case 'calvo-lados':
      for (const l of [-1, 1]) if (l * g < 0.22) nuvem(ctx, tr, tufo(rx * Math.cos(g * 0.55), l), c);
      comEstado(ctx, () => {
        ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.lineCap = 'round';
        for (const i of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(i * 13 + s, -ry + 3); ctx.quadraticCurveTo(i * 22 + s + bal * 8, -ry - 22, i * 30 + s + 10 + bal * 14, -ry - 26); ctx.stroke(); }
      });
      break;
    case 'marias':
      pintar(ctx, tr, calota([p(-rx + 1, 6), p(-rx * 0.86, -50), p(-rx * 0.52, -40), p(-rx * 0.1, -62), p(rx * 0.22, -40), p(rx * 0.62, -56), p(rx * 0.9, -44), p(rx - 1, 6)], 12), c, {
        dentro: () => mechas(ctx, tr, c, [[s, -ry - 10, 4, -100, -14 + s, -62, 0], [-40, -ry, -60, -90, -62 + s, -50, 1], [44, -ry, 64, -90, 60 + s, -56, 1]]),
      });
      break;
    case 'topete':
      // laterais raspadas
      comEstado(ctx, () => {
        caminhoCabeca(ctx, m, g); ctx.clip();
        ctx.fillStyle = alfa(c, 0.5);
        for (const l of [-1, 1]) { curvaPor(ctx, [p(l * (rx + 10), -96), p(l * (rx * 0.8) + s, -84), p(l * rx * 0.83 + s, -34), p(l * rx * 0.94, 8), p(l * (rx + 14), 10)], true, 0.8); ctx.fill(); }
      });
      contornar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-rx, -20); ctx.quadraticCurveTo(-rx, -70, -rx * 0.7, -100); }, tr.largura);
      nuvem(ctx, tr, [[0 + s * 0.5, -116, 54], [-66 + s, -98, 32], [-60, -136, 38], [-20, -166, 42], [30, -172, 44], [70, -140, 38], [74 + s, -100, 30], [-34 + s, -92, 26], [6 + s, -88, 26], [44 + s, -92, 25]].map(([x, y, r]) => [x + bal * 3 * ((-y - 90) / 80), y, r] as Bola), c);
      break;
    case 'chanel': {
      const f = calota([p(-rx + 3, -6), p(-rx * 0.8, -40), p(-rx * 0.4, -52), p(0, -48), p(rx * 0.4, -52), p(rx * 0.8, -40), p(rx - 3, -6)], 24);
      pintar(ctx, tr, f, c, { dentro: () => mechas(ctx, tr, c, [[-20 + s, -ry - 16, -44, -100, -46 + s, -52, 1], [22 + s, -ry - 16, 30, -100, 24 + s, -50, 0], [60 + s, -ry, 74, -90, 72 + s, -46, 1], [-64, -ry + 4, -84, -80, -84 + s, -42, 0]]) });
      for (const l of [-1, 1]) {
        const lado = () => curvaPor(ctx, [p(l * (rx - 14), -44), p(l * (rx + 22), -34), p(l * (rx + 30), 30), p(l * (rx + 30) + bal * 6, 92), p(l * (rx - 4) + bal * 6, 100), p(l * (rx - 6), 30)], true, 0.8);
        pintar(ctx, tr, lado, c, { dentro: () => mechas(ctx, tr, c, [[l * (rx + 8), -26, l * (rx + 14), 30, l * (rx + 8), 88, 1]]) });
      }
      break;
    }
    case 'careca':
      break;
  }
}

const THETA = rad(25), GIRO_MAX = rad(34);
/** Projeta um ponto do rosto como se a cabeça fosse uma esfera. */
const esfera = (rx: number, ang: number, g: number) => {
  const a = ang + g * GIRO_MAX;
  return { x: rx * Math.sin(a), f: limitar(Math.cos(a) / Math.cos(ang), 0.42, 1.06) };
};

function desenharOlho(ctx: Ctx, tr: Traco, m: Modelo, cx: number, cy: number, f: number, ab: number, inf: number, olhar: P, lado: number, feliz: boolean) {
  const rx = 26 * m.rosto.olho * f, ry = 32 * m.rosto.olho;
  const pele = m.pele;
  if (ab < 0.13) {
    ctx.beginPath();
    if (feliz) { ctx.moveTo(cx - rx, cy + 7); ctx.quadraticCurveTo(cx, cy - 17, cx + rx, cy + 7); }
    else { ctx.moveTo(cx - rx, cy + 1); ctx.quadraticCurveTo(cx, cy + 14, cx + rx, cy + 1); }
    ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.strokeStyle = tr.contorno; ctx.stroke();
    if (m.rosto.cilios) cilios(ctx, tr, cx, cy + (feliz ? 2 : 6), rx, lado, 0);
    return;
  }
  const grande = Math.max(1, ab);
  const RY = ry * grande;
  const f0 = () => elipse(ctx, cx, cy, rx * (1 + (grande - 1) * 0.35), RY);
  f0(); ctx.fillStyle = '#fffdf8'; ctx.fill();
  comEstado(ctx, () => {
    f0(); ctx.clip();
    ctx.fillStyle = alfa('#8d7ba8', 0.28); ctx.fillRect(cx - rx * 2, cy - RY, rx * 4, RY * 0.42);
    const ix = cx + olhar.x * rx * 0.5, iy = cy + olhar.y * RY * 0.42 + 1;
    const ri = (tr.id === 'detalhado' ? 18.5 : 16) * m.rosto.olho * (ab > 1.12 ? 0.86 : 1);
    if (tr.id === 'detalhado') {
      const gr = ctx.createRadialGradient(ix, iy + 4, 2, ix, iy, ri);
      gr.addColorStop(0, clarear(m.rosto.iris, 0.38)); gr.addColorStop(0.75, m.rosto.iris); gr.addColorStop(1, escurecer(m.rosto.iris, 0.6));
      elipse(ctx, ix, iy, ri * Math.max(0.72, f), ri); ctx.fillStyle = gr; ctx.fill();
      elipse(ctx, ix, iy, ri * 0.5 * Math.max(0.72, f), ri * 0.5); ctx.fillStyle = '#150c16'; ctx.fill();
    } else { elipse(ctx, ix, iy, ri * Math.max(0.74, f), ri); ctx.fillStyle = '#1d1220'; ctx.fill(); }
    ctx.fillStyle = '#ffffff';
    elipse(ctx, ix - 5, iy - 6.5, 5.2, 5.8); ctx.fill();
    if (tr.id === 'detalhado') { elipse(ctx, ix + 6, iy + 6, 2.6, 2.6); ctx.fill(); }
    // pálpebras
    const topo = cy - RY + 2 * RY * limitar(1 - ab, 0, 1);
    ctx.fillStyle = escurecer(pele, 0.1);
    ctx.beginPath(); ctx.moveTo(cx - rx * 2, cy - RY * 2); ctx.lineTo(cx + rx * 2, cy - RY * 2); ctx.lineTo(cx + rx * 2, topo + 5);
    ctx.quadraticCurveTo(cx, topo - 5, cx - rx * 2, topo + 5); ctx.closePath(); if (ab < 0.985) ctx.fill();
    if (inf > 0.02) {
      const b = cy + RY - 2 * RY * inf * 0.5;
      ctx.fillStyle = pele;
      ctx.beginPath(); ctx.moveTo(cx - rx * 2, cy + RY * 2); ctx.lineTo(cx + rx * 2, cy + RY * 2); ctx.lineTo(cx + rx * 2, b + 10);
      ctx.quadraticCurveTo(cx, b - 7, cx - rx * 2, b + 10); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 3.4; ctx.strokeStyle = escurecer(pele, 0.45);
      ctx.beginPath(); ctx.moveTo(cx - rx * 1.3, b + 5); ctx.quadraticCurveTo(cx, b - 7, cx + rx * 1.3, b + 5); ctx.stroke();
    }
    if (ab < 0.985) {
      ctx.lineWidth = tr.id === 'simples' ? 7 : 6; ctx.strokeStyle = tr.contorno;
      ctx.beginPath(); ctx.moveTo(cx - rx * 1.4, topo + 3); ctx.quadraticCurveTo(cx, topo - 5, cx + rx * 1.4, topo + 3); ctx.stroke();
    }
  });
  contornar(ctx, tr, f0, tr.id === 'simples' ? 5.5 : 2.4, tr.id === 'simples' ? tr.contorno : escurecer(pele, 0.6));
  if (tr.id === 'detalhado') {
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * (1 + (grande - 1) * 0.35) + 1, RY + 1, 0, rad(196), rad(344)); ctx.lineWidth = 6; ctx.strokeStyle = tr.contorno; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy - 4, rx + 5, RY + 8, 0, rad(212), rad(328)); ctx.lineWidth = 2.4; ctx.strokeStyle = escurecer(pele, 0.38); ctx.stroke();
  }
  if (m.rosto.cilios) cilios(ctx, tr, cx, cy - RY + 2 * RY * limitar(1 - ab, 0, 1) + (ab < 0.985 ? 2 : 6), rx, lado, 1);
}

function cilios(ctx: Ctx, tr: Traco, cx: number, y: number, rx: number, lado: number, aberto: number) {
  ctx.strokeStyle = tr.contorno; ctx.lineCap = 'round'; ctx.lineWidth = tr.id === 'simples' ? 5 : 4;
  for (const [i, dy] of [[0.72, 0], [1, 9]] as const) {
    ctx.beginPath();
    ctx.moveTo(cx + lado * rx * i, y + dy * aberto + (aberto ? 0 : -3));
    ctx.lineTo(cx + lado * (rx * i + 11), y + dy * aberto - (aberto ? 9 : -5));
    ctx.stroke();
  }
}

function desenharBoca(ctx: Ctx, tr: Traco, m: Modelo, cx: number, cy: number, f: number, e: { curva: number; larg: number; abre: number; torta: number }) {
  const w = (18 + 34 * e.larg) * Math.max(0.75, f);
  const h = e.abre * 54;
  const c = e.curva * 13;
  const tE = e.torta * 9, tD = -e.torta * 9;
  const lx = cx - w, rxx = cx + w, ly = cy - c + tE, ry = cy - c + tD;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (h < 5) {
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.quadraticCurveTo(cx, cy + c * 1.35, rxx, ry);
    ctx.lineWidth = tr.id === 'simples' ? 7.5 : 5; ctx.strokeStyle = tr.id === 'simples' ? tr.contorno : escurecer(misturarCor(m.pele, '#a02840', 0.5), 0.42); ctx.stroke();
    // cantinhos
    ctx.lineWidth = tr.id === 'simples' ? 5 : 3;
    ctx.beginPath(); ctx.moveTo(lx - 5, ly - e.curva * 3 - 3); ctx.lineTo(lx + 1, ly + e.curva * 2 + 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rxx + 5, ry - e.curva * 3 - 3); ctx.lineTo(rxx - 1, ry + e.curva * 2 + 2); ctx.stroke();
    if (tr.id === 'detalhado') {
      ctx.beginPath(); ctx.moveTo(cx - w * 0.36, cy + c + 14); ctx.quadraticCurveTo(cx, cy + c + 21, cx + w * 0.36, cy + c + 14);
      ctx.lineWidth = 3.4; ctx.strokeStyle = alfa(escurecer(m.pele, 0.5), 0.45); ctx.stroke();
    }
    return;
  }
  const f0 = () => {
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.bezierCurveTo(cx - w * 0.5, cy + c * 0.5 - h * 0.3, cx + w * 0.5, cy + c * 0.5 - h * 0.3, rxx, ry);
    ctx.bezierCurveTo(cx + w * 0.86, cy + c * 0.6 + h * 1.06, cx - w * 0.86, cy + c * 0.6 + h * 1.06, lx, ly);
    ctx.closePath();
  };
  pintar(ctx, tr, f0, '#7d1e34', {
    largura: tr.id === 'simples' ? 6.5 : 4,
    corContorno: tr.id === 'simples' ? tr.contorno : escurecer(misturarCor(m.pele, '#b02a48', 0.6), 0.3),
    dentro: () => {
      ctx.fillStyle = '#4b0f23'; ctx.fillRect(cx - w, cy - 40, w * 2, 40 + h * 0.4);
      ctx.fillStyle = '#ee6f7c'; elipse(ctx, cx + 2, cy + c * 0.5 + h * 0.92, w * 0.6, h * 0.44); ctx.fill();
      ctx.fillStyle = '#fffdf6';
      ctx.beginPath(); ctx.moveTo(lx, ly - 30); ctx.lineTo(rxx, ry - 30); ctx.lineTo(rxx, ry); ctx.quadraticCurveTo(cx, cy + c * 0.5 + h * 0.08, lx, ly); ctx.closePath(); ctx.fill();
    },
  });
}

function desenharCabeca(ctx: Ctx, tr: Traco, s: Esqueleto) {
  const { m, pose } = s, { rx, ry } = m.rosto, g = limitar(pose.giro, -1, 1), n = limitar(pose.nuque, -1, 1);
  const pele = m.pele, sombra = escurecer(pele, 0.34);
  const e = pose.expr;
  // orelhas
  const orelha = (l: number) => {
    const perto = l * g < 0;
    const x = perto ? l * rx * Math.cos(g * 0.75) * 1.0 : l * rx * 0.94, y = 12 + n * 6;
    const f = () => elipse(ctx, x, y, 20 * (perto ? 1 : 0.8), 27);
    pintar(ctx, tr, f, pele, { largura: tr.largura * 0.86, corContorno: tr.id === 'detalhado' ? escurecer(pele, 0.5) : undefined });
    ctx.beginPath(); ctx.arc(x + l * 1, y, 9, rad(l > 0 ? -70 : 110), rad(l > 0 ? 110 : 290)); ctx.lineWidth = 4; ctx.strokeStyle = sombra; ctx.stroke();
    if (m.brinco && !(l * g > 0.5)) {
      comEstado(ctx, () => {
        ctx.translate(x + l * 3, y + 25); ctx.rotate(pose.balanco * 0.3);
        const grande = m.cabelo.tipo === 'chanel';
        pintar(ctx, tr, () => elipse(ctx, 0, grande ? 20 : 8, grande ? 15 : 9, grande ? 19 : 9), m.brinco!, { largura: tr.largura * 0.62 });
      });
    }
  };
  orelha(g >= 0 ? 1 : -1);
  if (Math.abs(g) < 0.12) orelha(g >= 0 ? -1 : 1);

  const cor = tr.id === 'detalhado' ? (() => {
    const gr = ctx.createLinearGradient(-rx, -ry, rx, ry);
    gr.addColorStop(0, clarear(pele, 0.14)); gr.addColorStop(0.45, pele); gr.addColorStop(1, escurecer(pele, 0.16));
    return gr;
  })() : pele;
  pintar(ctx, tr, () => caminhoCabeca(ctx, m, g), cor, {
    corContorno: tr.id === 'detalhado' ? escurecer(pele, 0.52) : undefined,
    dentro: () => {
      sombraLua(ctx, tr, 0, 0, rx * 1.32, -rx * 0.3, -ry * 0.24, sombra, tr.id === 'simples' ? 0.42 : 0.6);
      // sombra do cabelo na testa
      ctx.fillStyle = alfa(sombra, 0.3);
      if (m.cabelo.tipo !== 'careca' && m.cabelo.tipo !== 'calvo-lados') { elipse(ctx, g * 9, -ry * 0.82 + n * 4, rx * 0.98, ry * 0.34); ctx.fill(); }
      if (m.rosto.barba === 'rala') {
        ctx.fillStyle = alfa(m.cabelo.cor, 0.2);
        ctx.beginPath(); ctx.moveTo(-rx - 6, 2); ctx.quadraticCurveTo(-rx * 0.72 + g * 26, 40, -rx * 0.5 + g * 30, 44); ctx.quadraticCurveTo(g * 38, 26, rx * 0.5 + g * 30, 44);
        ctx.quadraticCurveTo(rx * 0.72 + g * 26, 40, rx + 6, 2); ctx.lineTo(rx + 6, ry + 8); ctx.lineTo(-rx - 6, ry + 8); ctx.closePath(); ctx.fill();
      }
      if (m.cabelo.tipo === 'careca' || m.cabelo.tipo === 'calvo-lados') { ctx.fillStyle = alfa('#ffffff', 0.32); elipse(ctx, -rx * 0.32 + g * 14, -ry * 0.72, 30, 13, -0.4); ctx.fill(); }
    },
  });
  if (Math.abs(g) >= 0.12) orelha(g >= 0 ? -1 : 1);

  // bochechas
  const ru = e.rubor;
  for (const l of [-1, 1]) {
    const q = esfera(rx * 0.96, l * rad(37), g);
    if (q.f < 0.45) continue;
    const y = 44 + n * 18;
    if (tr.id === 'simples') { ctx.fillStyle = alfa('#ff5b5b', 0.12 + 0.24 * ru); elipse(ctx, q.x, y, 25 * q.f, 16); ctx.fill(); }
    else {
      comEstado(ctx, () => { ctx.translate(q.x, y); ctx.scale(q.f, 0.72); const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 36); gr.addColorStop(0, alfa('#f2475a', 0.16 + 0.26 * ru)); gr.addColorStop(1, alfa('#f2475a', 0)); ctx.fillStyle = gr; ctx.fillRect(-36, -36, 72, 72); });
    }
    if (m.rosto.sardas) { ctx.fillStyle = alfa(escurecer(pele, 0.5), 0.6); for (const [a, b] of [[-10, -4], [2, 3], [12, -5]]) { elipse(ctx, q.x + a * q.f, y - 8 + b, 2.8, 2.8); ctx.fill(); } }
  }

  // olhos
  const yo = -14 + n * 20;
  const ab = (v: number) => v * (1 - pose.pisca);
  const feliz = e.curva > 0.55 && e.pe < 0.2;
  const olhos = [-1, 1].map((l) => ({ l, ...esfera(rx * 0.99, l * THETA, g), a: ab(l < 0 ? e.pe : e.pd) }));
  for (const o of olhos) desenharOlho(ctx, tr, m, o.x, yo, o.f, o.a, e.inf, s.olhar, o.l, feliz);

  // nariz
  const nx = esfera(rx, 0, g * 1.2).x + g * 5, ny = 26 + n * 22, tn = m.rosto.nariz;
  if (tr.id === 'simples') {
    ctx.beginPath(); const vn = g < -0.1 ? -1 : 1;
    ctx.moveTo(nx - 8 * tn * vn, ny - 13 * tn); ctx.bezierCurveTo(nx + 17 * tn * vn, ny - 5, nx + 19 * tn * vn, ny + 11 * tn, nx - 7 * tn * vn, ny + 9 * tn);
    ctx.fillStyle = clarear(pele, 0.1); ctx.fill(); ctx.lineWidth = 5.6; ctx.lineCap = 'round'; ctx.strokeStyle = tr.contorno; ctx.stroke();
  } else {
    ctx.fillStyle = alfa(escurecer(pele, 0.4), 0.26); elipse(ctx, nx + 7, ny + 1, 14 * tn, 15 * tn); ctx.fill();
    ctx.fillStyle = clarear(pele, 0.13); elipse(ctx, nx, ny - 1, 14 * tn, 14 * tn); ctx.fill();
    ctx.fillStyle = alfa('#ffffff', 0.4); elipse(ctx, nx - 4, ny - 6, 5, 4); ctx.fill();
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = escurecer(pele, 0.45);
    ctx.beginPath(); ctx.ellipse(nx, ny, 15 * tn, 13 * tn, 0, rad(18), rad(162)); ctx.stroke();
  }

  // barba cheia antes da boca
  const by = 72 + n * 19, bq = esfera(rx * 0.98, 0, g);
  if (m.rosto.barba === 'cheia') {
    const c = m.cabelo.cor;
    const f = () => {
      ctx.beginPath(); ctx.moveTo(-rx - 3, 4);
      ctx.bezierCurveTo(-rx - 8, 66, -rx * 0.8, ry + 34, g * 8, ry + 42);
      ctx.bezierCurveTo(rx * 0.8, ry + 34, rx + 8, 66, rx + 3, 4);
      ctx.quadraticCurveTo(rx * 0.86, 34, rx * 0.56 + g * 34, 42 + n * 10);
      ctx.quadraticCurveTo(bq.x, 34 + n * 14, -rx * 0.56 + g * 34, 42 + n * 10);
      ctx.quadraticCurveTo(-rx * 0.86, 34, -rx - 3, 4); ctx.closePath();
    };
    pintar(ctx, tr, f, c, { dentro: () => mechas(ctx, tr, c, [[-70, 60, -56, 100, -40, 128, 1], [-20, 116, -14, 136, -4, 152, 0], [40, 112, 34, 136, 22, 150, 1], [74, 56, 66, 96, 54, 122, 0]]) });
    ctx.fillStyle = pele; elipse(ctx, bq.x, by, 48 * bq.f, 27); ctx.fill();
  }

  // boca: a fala comanda abertura e largura; a expressão mantém a curva
  const fl = pose.fala;
  const boca = fl ? { curva: e.curva * 0.62, larg: limitar(e.larg * 0.3 + fl.larg * 0.7), abre: Math.max(fl.abre, 0.02), torta: e.torta * 0.5 } : e;
  desenharBoca(ctx, tr, m, bq.x + g * 3, by, bq.f, boca);
  if (m.rosto.bigode) {
    const c = m.cabelo.cor, bx = bq.x + g * 6, yy = 50 + n * 20 - (fl ? fl.abre * 4 : 0);
    const f = () => {
      ctx.beginPath(); ctx.moveTo(bx, yy - 9);
      ctx.bezierCurveTo(bx + 24, yy - 17, bx + 54, yy - 2, bx + 66, yy + 21); ctx.bezierCurveTo(bx + 44, yy + 27, bx + 18, yy + 21, bx, yy + 12);
      ctx.bezierCurveTo(bx - 18, yy + 21, bx - 44, yy + 27, bx - 66, yy + 21); ctx.bezierCurveTo(bx - 54, yy - 2, bx - 24, yy - 17, bx, yy - 9); ctx.closePath();
    };
    pintar(ctx, tr, f, c, { dentro: () => mechas(ctx, tr, c, [[bx - 6, yy - 2, bx - 28, yy, bx - 46, yy + 16, 1], [bx + 6, yy - 2, bx + 28, yy, bx + 46, yy + 16, 1]]) });
  }
  if (m.rosto.rugas) {
    ctx.strokeStyle = alfa(escurecer(pele, 0.5), tr.id === 'simples' ? 0.75 : 0.5); ctx.lineWidth = tr.id === 'simples' ? 4 : 3; ctx.lineCap = 'round';
    for (const o of olhos) { ctx.beginPath(); ctx.moveTo(o.x - 16 * o.f, yo + 41); ctx.quadraticCurveTo(o.x, yo + 48, o.x + 18 * o.f, yo + 40); ctx.stroke(); }
  }

  cabeloFrente(ctx, tr, m, g, pose.balanco);

  // sobrancelhas por cima do cabelo: precisam ser lidas sempre
  for (const o of olhos) {
    const alt = o.l < 0 ? e.seA : e.sdA, ang = o.l < 0 ? e.seG : e.sdG;
    const esp = m.rosto.espessura, cp = 33 * o.f;
    comEstado(ctx, () => {
      ctx.translate(o.x + o.l * 2, yo - 32 * m.rosto.olho - 17 - alt * 25);
      ctx.rotate(-o.l * ang * rad(27));
      const f = () => {
        ctx.beginPath();
        ctx.moveTo(-o.l * cp, esp * 0.5); ctx.quadraticCurveTo(-o.l * cp - o.l * 5, -esp * 0.1, -o.l * cp, -esp * 0.5);
        ctx.quadraticCurveTo(o.l * 2, -esp * 1.05, o.l * cp, -esp * 0.05 + 3); ctx.quadraticCurveTo(o.l * cp + o.l * 5, 6, o.l * cp - o.l * 2, 8);
        ctx.quadraticCurveTo(o.l * 2, -esp * 0.02 + 1, -o.l * cp, esp * 0.5); ctx.closePath();
      };
      f(); ctx.fillStyle = m.rosto.sobrancelha; ctx.fill();
      ctx.lineJoin = 'round'; ctx.lineWidth = tr.id === 'simples' ? 5 : 2; ctx.strokeStyle = m.rosto.sobrancelha; ctx.stroke();
      if (tr.id === 'simples' && m.cabelo.cor === '#d9d5de') contornar(ctx, tr, f, 3.5);
    });
  }

  if (m.rosto.oculos) {
    const cor2 = m.rosto.oculos === 'reto' ? '#22202b' : '#b5703a';
    ctx.strokeStyle = cor2; ctx.lineWidth = m.rosto.oculos === 'reto' ? 9 : 6.5; ctx.lineJoin = 'round';
    const lentes = olhos.map((o) => {
      const w = 43 * m.rosto.olho * o.f, h = 42 * m.rosto.olho;
      const f = () => (m.rosto.oculos === 'redondo' ? elipse(ctx, o.x, yo + 3, w, h) : retangulo(ctx, o.x - w, yo - h * 0.72, w * 2, h * 1.5, 13));
      f(); ctx.fillStyle = alfa('#dff3ff', 0.16); ctx.fill(); f(); ctx.stroke();
      ctx.save(); f(); ctx.clip(); ctx.beginPath(); ctx.moveTo(o.x - w * 0.7, yo - h * 0.1); ctx.lineTo(o.x - w * 0.1, yo - h * 0.75); ctx.lineWidth = 7; ctx.strokeStyle = alfa('#ffffff', 0.5); ctx.stroke(); ctx.restore();
      ctx.strokeStyle = cor2; ctx.lineWidth = m.rosto.oculos === 'reto' ? 9 : 6.5;
      return { x: o.x, w };
    });
    ctx.beginPath(); ctx.moveTo(lentes[0].x + lentes[0].w, yo); ctx.quadraticCurveTo((lentes[0].x + lentes[0].w + lentes[1].x - lentes[1].w) / 2, yo - 11, lentes[1].x - lentes[1].w, yo); ctx.stroke();
    for (const l of [0, 1]) { const sg = l ? 1 : -1; const de = lentes[l].x + sg * lentes[l].w; if (sg * g < 0.55) { ctx.beginPath(); ctx.moveTo(de, yo - 3); ctx.lineTo(sg * rx * 0.99, yo + 2); ctx.stroke(); } }
  }
}

// ---------- tronco ----------
function caminhoTronco(ctx: Ctx, m: Modelo) {
  const { tronco: T, ombro: O, quadril: Q, barriga: B } = m.corpo;
  ctx.beginPath();
  ctx.moveTo(-30, -T - 6);
  ctx.quadraticCurveTo(-O * 0.86, -T + 2, -O, -T + 42);
  ctx.bezierCurveTo(-O - 4, -T * 0.6, -Q - B, -T * 0.42, -Q - B * 0.75, 6);
  ctx.quadraticCurveTo(0, 20, Q + B * 0.75, 6);
  ctx.bezierCurveTo(Q + B, -T * 0.42, O + 4, -T * 0.6, O, -T + 42);
  ctx.quadraticCurveTo(O * 0.86, -T + 2, 30, -T - 6);
  ctx.quadraticCurveTo(0, -T + 16, -30, -T - 6);
  ctx.closePath();
}

function roupa(ctx: Ctx, tr: Traco, m: Modelo) {
  const { tronco: T, ombro: O, quadril: Q, barriga: B } = m.corpo, r = m.roupa;
  const lin = (cor: string, w: number) => { ctx.strokeStyle = cor; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; };
  const dobra = () => {
    lin(alfa(escurecer(r.cor, 0.5), 0.5), tr.id === 'simples' ? 5 : 3);
    for (const l of [[-Q * 0.8, -T * 0.2, -Q * 0.5, -T * 0.16, -Q * 0.3, -T * 0.05], [Q * 0.85, -T * 0.3, Q * 0.55, -T * 0.2, Q * 0.36, -T * 0.06]]) { ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.quadraticCurveTo(l[2], l[3], l[4], l[5]); ctx.stroke(); }
  };
  switch (r.tipo) {
    case 'avental': {
      dobra();
      lin(r.cor2, 13); for (const l of [-1, 1]) { ctx.beginPath(); ctx.moveTo(l * 26, -T - 4); ctx.quadraticCurveTo(l * 40, -T + 40, l * 45, -T + 92); ctx.stroke(); }
      const f = () => { ctx.beginPath(); ctx.moveTo(-52, -T + 88); ctx.quadraticCurveTo(0, -T + 100, 52, -T + 88); ctx.quadraticCurveTo(58, -T * 0.44, Q + 16, -T * 0.38); ctx.lineTo(Q + 22, 30); ctx.lineTo(-Q - 22, 30); ctx.lineTo(-Q - 16, -T * 0.38); ctx.quadraticCurveTo(-58, -T * 0.44, -52, -T + 88); ctx.closePath(); };
      pintar(ctx, tr, f, r.cor2, { largura: tr.largura * 0.8, corContorno: tr.id === 'detalhado' ? escurecer(r.cor2, 0.4) : undefined, dentro: () => sombraReta(ctx, tr, p(-20, 0), p(110, 20), escurecer(r.cor2, 0.4), 0.28) });
      pintar(ctx, tr, () => retangulo(ctx, -38, -T * 0.36, 76, 52, [4, 4, 18, 18]), clarear(r.cor2, 0.25), { largura: tr.largura * 0.6, corContorno: tr.id === 'detalhado' ? escurecer(r.cor2, 0.4) : undefined });
      break;
    }
    case 'moletom': {
      dobra();
      pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-54, -T + 4); ctx.quadraticCurveTo(-34, -T + 62, 0, -T + 66); ctx.quadraticCurveTo(34, -T + 62, 54, -T + 4); ctx.quadraticCurveTo(28, -T + 26, 0, -T + 28); ctx.quadraticCurveTo(-28, -T + 26, -54, -T + 4); ctx.closePath(); }, r.cor2, { largura: tr.largura * 0.75, corContorno: tr.id === 'detalhado' ? escurecer(r.cor2, 0.4) : undefined });
      for (const l of [-1, 1]) { lin(tr.id === 'simples' ? tr.contorno : escurecer(r.cor2, 0.4), 9); ctx.beginPath(); ctx.moveTo(l * 20, -T + 58); ctx.quadraticCurveTo(l * 26, -T + 92, l * 20, -T + 122); ctx.stroke(); lin('#fff7e6', 5); ctx.beginPath(); ctx.moveTo(l * 20, -T + 58); ctx.quadraticCurveTo(l * 26, -T + 92, l * 20, -T + 122); ctx.stroke(); }
      pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-46, -T * 0.4); ctx.lineTo(46, -T * 0.4); ctx.lineTo(70, -T * 0.12); ctx.lineTo(62, -10); ctx.lineTo(-62, -10); ctx.lineTo(-70, -T * 0.12); ctx.closePath(); }, r.cor, { largura: tr.largura * 0.7, corContorno: tr.id === 'detalhado' ? escurecer(r.cor, 0.4) : undefined });
      break;
    }
    case 'cardiga': {
      ctx.fillStyle = r.cor2; ctx.beginPath(); ctx.moveTo(-34, -T - 10); ctx.quadraticCurveTo(-30, -T * 0.5, -22, 30); ctx.lineTo(22, 30); ctx.quadraticCurveTo(30, -T * 0.5, 34, -T - 10); ctx.closePath(); ctx.fill();
      lin(tr.id === 'simples' ? tr.contorno : escurecer(r.cor, 0.45), tr.largura * 0.8);
      for (const l of [-1, 1]) { ctx.beginPath(); ctx.moveTo(l * 36, -T - 6); ctx.quadraticCurveTo(l * 30, -T * 0.5, l * 22, 30); ctx.stroke(); }
      ctx.fillStyle = '#ffe9a8'; for (let i = 0; i < 4; i++) { elipse(ctx, 36, -T * 0.66 + i * 50, 7, 7); ctx.fill(); lin(tr.id === 'simples' ? tr.contorno : escurecer(r.cor, 0.45), 3); ctx.stroke(); }
      lin(alfa(escurecer(r.cor, 0.4), 0.4), 3); for (let i = -4; i < 5; i++) if (Math.abs(i) > 0) { ctx.beginPath(); ctx.moveTo(i * 26, 4); ctx.lineTo(i * 26, -20); ctx.stroke(); }
      break;
    }
    case 'polo': {
      ctx.fillStyle = r.cor2; for (let i = 0; i < 4; i++) { const y = -T * 0.72 + i * 66; ctx.beginPath(); ctx.moveTo(-O - 60, y); ctx.quadraticCurveTo(0, y + 22, O + 60, y); ctx.lineTo(O + 60, y + 17); ctx.quadraticCurveTo(0, y + 39, -O - 60, y + 17); ctx.closePath(); ctx.fill(); }
      pintar(ctx, tr, () => retangulo(ctx, -11, -T + 10, 22, 72, 6), r.cor, { largura: tr.largura * 0.6, corContorno: tr.id === 'detalhado' ? escurecer(r.cor, 0.45) : undefined });
      for (const l of [-1, 1]) pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(0, -T + 18); ctx.lineTo(l * 34, -T - 10); ctx.lineTo(l * 56, -T + 16); ctx.lineTo(l * 28, -T + 48); ctx.closePath(); }, r.cor2, { largura: tr.largura * 0.75, corContorno: tr.id === 'detalhado' ? escurecer(r.cor2, 0.5) : undefined });
      ctx.fillStyle = '#fff'; for (const y of [48, 68]) { elipse(ctx, 0, -T + y, 4.5, 4.5); ctx.fill(); }
      break;
    }
    case 'jardineira': {
      const c = tr.id === 'detalhado' ? escurecer(r.cor2, 0.45) : undefined;
      for (const l of [-1, 1]) pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(l * 34, -T - 2); ctx.lineTo(l * 58, -T + 4); ctx.lineTo(l * 50, -T * 0.58); ctx.lineTo(l * 28, -T * 0.58); ctx.closePath(); }, r.cor2, { largura: tr.largura * 0.7, corContorno: c });
      pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-52, -T * 0.62); ctx.lineTo(52, -T * 0.62); ctx.lineTo(60, -T * 0.34); ctx.lineTo(Q + 24, -T * 0.28); ctx.lineTo(Q + 24, 40); ctx.lineTo(-Q - 24, 40); ctx.lineTo(-Q - 24, -T * 0.28); ctx.lineTo(-60, -T * 0.34); ctx.closePath(); }, r.cor2, { largura: tr.largura * 0.75, corContorno: c });
      ctx.fillStyle = '#ffd23f'; for (const l of [-1, 1]) { elipse(ctx, l * 38, -T * 0.55, 8, 8); ctx.fill(); lin(tr.contorno, 3); ctx.stroke(); }
      pintar(ctx, tr, () => retangulo(ctx, -26, -T * 0.48, 52, 40, [3, 3, 14, 14]), clarear(r.cor2, 0.14), { largura: tr.largura * 0.55, corContorno: c });
      break;
    }
    case 'xadrez': {
      ctx.fillStyle = alfa(r.cor2, 0.62); for (let i = -4; i <= 4; i++) ctx.fillRect(i * 46 - 9, -T - 20, 18, T + 60);
      for (let i = 0; i < 8; i++) ctx.fillRect(-O - 60, -T + 14 + i * 46, (O + 60) * 2, 18);
      ctx.fillStyle = alfa('#ffe9c9', 0.55); for (let i = -4; i <= 4; i++) ctx.fillRect(i * 46 + 14, -T - 20, 4, T + 60);
      lin(tr.id === 'simples' ? tr.contorno : escurecer(r.cor2, 0.4), tr.largura * 0.7); ctx.beginPath(); ctx.moveTo(0, -T + 20); ctx.lineTo(0, 30); ctx.stroke();
      ctx.fillStyle = '#fff3df'; for (let i = 0; i < 5; i++) { elipse(ctx, 9, -T + 62 + i * 50, 5, 5); ctx.fill(); }
      for (const l of [-1, 1]) pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(0, -T + 26); ctx.lineTo(l * 34, -T - 10); ctx.lineTo(l * 60, -T + 14); ctx.lineTo(l * 30, -T + 58); ctx.closePath(); }, clarear(r.cor, 0.08), { largura: tr.largura * 0.75, corContorno: tr.id === 'detalhado' ? escurecer(r.cor, 0.5) : undefined });
      break;
    }
    case 'blusa': {
      dobra();
      ctx.fillStyle = r.cor2; const pts = [[-60, 60], [-20, 92], [34, 76], [68, 120], [-74, 140], [-6, 160], [48, 186], [-48, 214], [12, 236], [82, 230], [-84, 262]];
      for (const [x, y] of pts) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; elipse(ctx, x + Math.cos(a) * 8, -T + y + Math.sin(a) * 8, 6, 6); ctx.fill(); } ctx.save(); ctx.fillStyle = '#e8663c'; elipse(ctx, x, -T + y, 4.5, 4.5); ctx.fill(); ctx.restore(); }
      break;
    }
    default: dobra();
  }
}

function decote(ctx: Ctx, tr: Traco, m: Modelo) {
  const T = m.corpo.tronco;
  if (m.roupa.tipo === 'blusa') {
    ctx.fillStyle = m.pele; ctx.beginPath(); ctx.moveTo(-32, -T - 8); ctx.lineTo(0, -T + 48); ctx.lineTo(32, -T - 8); ctx.closePath(); ctx.fill();
    ctx.lineWidth = tr.largura * 0.8; ctx.strokeStyle = tr.id === 'simples' ? tr.contorno : escurecer(m.roupa.cor, 0.4); ctx.beginPath(); ctx.moveTo(-34, -T - 6); ctx.lineTo(0, -T + 50); ctx.lineTo(34, -T - 6); ctx.stroke();
  }
}

export function desenharTronco(ctx: Ctx, tr: Traco, s: Esqueleto) {
  const { m, pose, k } = s, T = m.corpo.tronco;
  comEstado(ctx, () => {
    ctx.translate(s.quadril.x, s.quadril.y); ctx.rotate(s.angTronco); ctx.scale(k * (1 + pose.amassa * 0.28), k * (1 - pose.amassa * 0.5));
    if (m.roupa.tipo === 'moletom') pintar(ctx, tr, () => { ctx.beginPath(); ctx.ellipse(0, -T + 6, 74, 40, 0, Math.PI * 0.98, TAU + 0.06); ctx.closePath(); }, m.roupa.cor2, { corContorno: tr.id === 'detalhado' ? escurecer(m.roupa.cor2, 0.4) : undefined });
    // pescoço
    pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-27, -T - 46); ctx.lineTo(-29, -T + 6); ctx.quadraticCurveTo(0, -T + 26, 29, -T + 6); ctx.lineTo(27, -T - 46); ctx.closePath(); }, m.pele, {
      corContorno: tr.id === 'detalhado' ? escurecer(m.pele, 0.5) : undefined,
      dentro: () => { ctx.fillStyle = alfa(escurecer(m.pele, 0.45), 0.55); ctx.fillRect(-40, -T - 60, 80, 42); },
    });
    const cor = m.roupa.cor;
    pintar(ctx, tr, () => caminhoTronco(ctx, m), cor, {
      corContorno: tr.id === 'detalhado' ? escurecer(cor, 0.45) : undefined,
      dentro: () => { roupa(ctx, tr, m); sombraReta(ctx, tr, p(-m.corpo.ombro * 0.35, -T * 0.55), p(m.corpo.ombro * 1.55, -T * 0.42), escurecer(cor, 0.5), tr.id === 'simples' ? 0.2 : 0.4); },
    });
    decote(ctx, tr, m);
  });
}

function pernas(ctx: Ctx, tr: Traco, s: Esqueleto) {
  const pn = s.pose.pernas;
  if (!pn) return;
  const { m, k } = s, base = pn.base ?? s.quadril.y + 330 * k;
  for (const l of [-1, 1]) {
    const q = p(s.quadril.x + l * m.corpo.quadril * 0.44 * k, s.quadril.y - 6 * k);
    let pe = p(s.quadril.x + l * 46 * k, base);
    if (pn.modo === 'anda') { const f = (pn.fase ?? 0) * TAU + (l > 0 ? Math.PI : 0); pe = p(s.quadril.x + Math.cos(f) * 88 * k, base - Math.max(0, Math.sin(f)) * 44 * k); }
    if (pn.modo === 'senta') pe = p(q.x + l * 60 * k, base);
    const j = pn.modo === 'senta' ? dobrar(q, pe, 124 * k, 176 * k, -l) : dobrar(q, pe, 172 * k, 172 * k, -1);
    const f = () => membro(ctx, q, j, p(pe.x, pe.y - 34 * k), 60 * k);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    f(); ctx.lineWidth = 60 * k + (tr.id === 'simples' ? tr.largura * 2 * 0.9 : 4); ctx.strokeStyle = tr.id === 'simples' ? tr.contorno : escurecer(m.roupa.calca, 0.5); ctx.stroke();
    f(); ctx.lineWidth = 60 * k; ctx.strokeStyle = l > 0 ? escurecer(m.roupa.calca, 0.12) : m.roupa.calca; ctx.stroke();
    const vir = pn.modo === 'anda' ? (s.pose.giro >= 0 ? 1 : -1) : l;
    comEstado(ctx, () => { ctx.translate(pe.x, pe.y); ctx.scale(k * vir, k); pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-36, 8); ctx.bezierCurveTo(-44, -46, 14, -48, 24, -26); ctx.bezierCurveTo(50, -20, 64, -8, 63, 8); ctx.closePath(); }, m.roupa.sapato, { corContorno: tr.id === 'detalhado' ? escurecer(m.roupa.sapato, 0.5) : undefined }); });
  }
}

// ---------- braços ----------
export function desenharBraco(ctx: Ctx, tr: Traco, s: Esqueleto, qual: 'e' | 'd', camada: CamadaMao = 'tudo') {
  const b = s[qual], { m, k } = s, pele = m.pele, r = m.roupa;
  const pulso = b.mao.pulso;
  const osso = () => {
    membro(ctx, b.ombro, b.cotovelo, pulso, 104 * k);
    const a = b.mao.angulo; ctx.lineTo(pulso.x + Math.cos(a) * 6 * k, pulso.y + Math.sin(a) * 6 * k);
  };
  const cont = tr.id === 'simples' ? tr.contorno : escurecer(pele, 0.5);
  const ex = (tr.id === 'simples' ? tr.largura * 2 : 4);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (camada !== 'frente') {
    // contorno de tudo, depois a cor de tudo: sem linha entre o braço e a mão
    ctx.strokeStyle = cont; osso(); ctx.lineWidth = b.larg + ex * 0.95; ctx.stroke();
    passadaMao(ctx, b.mao, camada, cont, ex / k * 0.95);
    ctx.strokeStyle = pele; osso(); ctx.lineWidth = b.larg; ctx.stroke();
    passadaMao(ctx, b.mao, camada, pele, 0);
    if (tr.id === 'detalhado') { ctx.save(); ctx.globalAlpha = 0.3; ctx.translate(3 * k, 7 * k); osso(); ctx.lineWidth = b.larg * 0.34; ctx.strokeStyle = escurecer(pele, 0.35); ctx.stroke(); ctx.restore(); }
    detalhesMao(ctx, b.mao, camada, pele, tr);
    // manga
    const cm = r.tipo === 'jardineira' ? r.cor : r.cor;
    const contM = tr.id === 'simples' ? tr.contorno : escurecer(cm, 0.45);
    if (r.manga === 'curta') {
      const fim = p(b.ombro.x + (b.cotovelo.x - b.ombro.x) * 0.5, b.ombro.y + (b.cotovelo.y - b.ombro.y) * 0.5);
      const f = () => { ctx.beginPath(); ctx.moveTo(b.ombro.x, b.ombro.y); ctx.lineTo(fim.x, fim.y); };
      ctx.lineCap = 'butt';
      const an = Math.atan2(fim.y - b.ombro.y, fim.x - b.ombro.x), nx = -Math.sin(an), ny = Math.cos(an);
      const w0 = 27 * k, w1 = 30 * k;
      const manga = () => poligono(ctx, [p(b.ombro.x + nx * w0 - Math.cos(an) * 12 * k, b.ombro.y + ny * w0 - Math.sin(an) * 12 * k), p(fim.x + nx * w1, fim.y + ny * w1), p(fim.x - nx * w1, fim.y - ny * w1), p(b.ombro.x - nx * w0 - Math.cos(an) * 12 * k, b.ombro.y - ny * w0 - Math.sin(an) * 12 * k)], 16 * k);
      void f;
      pintar(ctx, tr, manga, cm, { corContorno: contM, dentro: () => { if (r.tipo === 'polo') { ctx.strokeStyle = r.cor2; ctx.lineWidth = 12 * k; ctx.beginPath(); ctx.moveTo(fim.x + nx * 40 * k, fim.y + ny * 40 * k); ctx.lineTo(fim.x - nx * 40 * k, fim.y - ny * 40 * k); ctx.stroke(); } } });
    } else {
      const ang = Math.atan2(pulso.y - b.cotovelo.y, pulso.x - b.cotovelo.x);
      const fim = p(pulso.x - Math.cos(ang) * 12 * k, pulso.y - Math.sin(ang) * 12 * k);
      const f = () => membro(ctx, b.ombro, b.cotovelo, fim, 104 * k);
      ctx.lineCap = 'butt';
      f(); ctx.lineWidth = 46 * k + ex * 0.9; ctx.strokeStyle = contM; ctx.stroke();
      // ombro arredondado
      ctx.beginPath(); ctx.arc(b.ombro.x, b.ombro.y, (46 * k + ex * 0.9) / 2, 0, TAU); ctx.fillStyle = contM; ctx.fill();
      f(); ctx.lineWidth = 46 * k; ctx.strokeStyle = cm; ctx.stroke();
      ctx.beginPath(); ctx.arc(b.ombro.x, b.ombro.y, 23 * k, 0, TAU); ctx.fillStyle = cm; ctx.fill();
      if (r.tipo === 'xadrez') { ctx.save(); f(); ctx.setLineDash([12 * k, 24 * k]); ctx.lineWidth = 46 * k; ctx.strokeStyle = alfa(r.cor2, 0.62); ctx.stroke(); ctx.restore(); }
      if (tr.id === 'detalhado') { ctx.save(); ctx.globalAlpha = 0.28; ctx.translate(3 * k, 9 * k); f(); ctx.lineWidth = 16 * k; ctx.strokeStyle = escurecer(cm, 0.4); ctx.stroke(); ctx.restore(); }
      // punho
      comEstado(ctx, () => { ctx.translate(fim.x, fim.y); ctx.rotate(ang); pintar(ctx, tr, () => retangulo(ctx, -12 * k, -25 * k, 20 * k, 50 * k, 7 * k), r.cor2, { largura: tr.largura * 0.85, corContorno: tr.id === 'detalhado' ? escurecer(r.cor2, 0.45) : undefined }); });
    }
    // costura do ombro: apaga o contorno onde o braço nasce do tronco
    const dentro = girar(p((qual === 'e' ? 1 : -1) * 15 * k, 5 * k), s.angTronco);
    if (!b.pose.atras) { ctx.beginPath(); ctx.arc(b.ombro.x + dentro.x, b.ombro.y + dentro.y, 18 * k, 0, TAU); ctx.fillStyle = cm; ctx.fill(); }
  } else {
    passadaMao(ctx, b.mao, 'frente', cont, ex / k * 0.95);
    passadaMao(ctx, b.mao, 'frente', pele, 0);
    detalhesMao(ctx, b.mao, 'frente', pele, tr);
  }
  ctx.restore();
}

/** Corpo inteiro menos os braços da frente. */
export function desenharCorpo(ctx: Ctx, tr: Traco, s: Esqueleto) {
  const { m, pose, k } = s;
  const cab = (f: () => void) => comEstado(ctx, () => { ctx.translate(s.cabeca.x, s.cabeca.y); ctx.rotate(s.angCabeca); ctx.scale(k * (1 + pose.amassa * 0.3), k * (1 - pose.amassa * 0.4)); f(); });
  cab(() => cabeloAtras(ctx, tr, m, limitar(pose.giro, -1, 1), pose.balanco));
  pernas(ctx, tr, s);
  if (pose.e.atras) desenharBraco(ctx, tr, s, 'e');
  if (pose.d.atras) desenharBraco(ctx, tr, s, 'd');
  desenharTronco(ctx, tr, s);
  cab(() => desenharCabeca(ctx, tr, s));
}

export function desenharBracosFrente(ctx: Ctx, tr: Traco, s: Esqueleto, camada: CamadaMao = 'tudo') {
  if (!s.pose.e.atras) desenharBraco(ctx, tr, s, 'e', camada);
  if (!s.pose.d.atras) desenharBraco(ctx, tr, s, 'd', camada);
}

/** Ponto da boca no mundo (para levar a caneca até ela). */
export const pontoBoca = (s: Esqueleto): P => {
  const g = limitar(s.pose.giro, -1, 1);
  const v = girar(p((esfera(s.m.rosto.rx, 0, g).x + g * 3) * s.k, (72 + s.pose.nuque * 19) * s.k), s.angCabeca);
  return p(s.cabeca.x + v.x, s.cabeca.y + v.y);
};
