// Cenários originais. Todos têm a mesma mesa em primeiro plano, então objetos e mãos não mudam de lugar entre planos.
import { type Ctx, type Traco, alfa, brilho, clarear, comEstado, elipse, escurecer, p, pintar, poligono, retangulo, sombraChao } from '../base.ts';
import type { Camera, Quadro } from '../palco.ts';
import { MESA, cozinhaFundo, luminaria, mesaCozinha } from './cozinha.ts';
import { almofada, atmosfera, fino, janela, livrosEmPe, mesaFrente, parede, piso, planta, prateleira, quadro, relogioParede, sofa } from './moveis.ts';

export interface Cenario {
  id: string; nome: string; descricao: string; luz: string; ambiente: string;
  fundo(q: Quadro, cam: Camera): void;
  mesa(q: Quadro): void;
  /** Piso para objetos grandes: y em que tudo encosta. */
  chao(q: Quadro, cam: Camera): void;
}
/** Camada que se move menos (fundo) ou mais (frente) que a câmera. */
function camada(ctx: Ctx, cam: Camera, k: number, f: () => void) { ctx.save(); ctx.translate((cam.x - 540) * k, (cam.y - 960) * k * 0.6); f(); ctx.restore(); }
export const PISO = 1330;

const frenteFolhas = (ctx: Ctx, tr: Traco, cam: Camera, t: number, cor: string) => {
  if (tr.id !== 'detalhado') return;
  // primeiro plano: folhas grandes e escuras nos cantos
  camada(ctx, cam, -0.42, () => { ctx.save(); ctx.globalAlpha = 0.9; for (const [x, y, a, l] of [[-90, 1990, -0.34, 600], [70, 2030, 0.36, 430], [-20, 2010, 0.02, 560], [1170, 1990, 0.34, 600], [1010, 2030, -0.34, 420], [1100, 2010, -0.02, 540]]) comEstado(ctx, () => { ctx.translate(x, y); ctx.rotate(a + Math.sin(t * 0.7 + a) * 0.02); const g = ctx.createLinearGradient(-60, 0, 60, 0); g.addColorStop(0, escurecer(cor, 0.55)); g.addColorStop(1, escurecer(cor, 0.35)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 80); ctx.quadraticCurveTo(-96, -l * 0.5, 0, -l); ctx.quadraticCurveTo(96, -l * 0.5, 0, 80); ctx.fill(); }); ctx.restore(); });
};

function salaBase(q: Quadro, cam: Camera) {
  const { ctx, tr, t } = q;
  parede(ctx, tr, '#f6b78a', { y: 860, cor: '#d97a5e' });
  camada(ctx, cam, 0.12, () => janela(ctx, tr, 640, 210, 300, 380, t, { cortina: '#2f8f8a' }));
  camada(ctx, cam, 0.05, () => { quadro(ctx, tr, 96, 214, 220, 176, '#6b3f4e', ['#ffe2b0', '#ff7f5c', '#3d8b83']); quadro(ctx, tr, 350, 262, 132, 168, '#f4e3c3', ['#2f6f7e', '#ffd15c', '#ff8f70'], 'formas'); prateleira(ctx, tr, 70, 520, 400); livrosEmPe(ctx, tr, 92, 520, 7); planta(ctx, tr, 392, 520, 0.7, t, '#2f8f8a'); });
  atmosfera(ctx, tr, '#ffe9b3', 820);
}
function quartoBase(q: Quadro, cam: Camera) {
  const { ctx, tr, t } = q;
  parede(ctx, tr, '#b9b3e6', { y: 880, cor: '#8f87cf' });
  camada(ctx, cam, 0.12, () => janela(ctx, tr, 128, 220, 290, 360, t, { cortina: '#ffb86b' }));
  camada(ctx, cam, 0.05, () => {
    prateleira(ctx, tr, 560, 430, 420, '#f4e3c3'); livrosEmPe(ctx, tr, 590, 430, 6, 3);
    pintar(ctx, tr, () => elipse(ctx, 830, 392, 36, 36), '#ff7d8e', { ...fino(tr, '#ff7d8e'), dentro: () => { ctx.fillStyle = '#fff'; elipse(ctx, 818, 380, 12, 12); ctx.fill(); } });
    pintar(ctx, tr, () => poligono(ctx, [p(884, 430), p(900, 340), p(940, 340), p(956, 430)], 8), '#5ec2b7', fino(tr, '#5ec2b7'));
    // cartazes
    quadro(ctx, tr, 600, 180, 150, 196, '#fffdf4', ['#ffd45e', '#e7604d', '#2f6f9e'], 'formas'); quadro(ctx, tr, 780, 150, 178, 150, '#fffdf4', ['#27395f', '#ffe48a', '#5661b5']);
    // luzinhas
    ctx.strokeStyle = '#6c64a8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-60, 90); ctx.quadraticCurveTo(260, 190, 540, 96); ctx.quadraticCurveTo(820, 190, 1140, 90); ctx.stroke();
    for (let i = 0; i < 13; i++) { const x = -20 + i * 92, k = ((x + 60) % 600) / 600, y = 92 + Math.sin(k * Math.PI) * 48; ctx.fillStyle = ['#ffd45e', '#ff8f9c', '#8fe0d4'][i % 3]; elipse(ctx, x, y + 14, 11, 14); ctx.fill(); brilho(ctx, x, y + 14, 40, '#fff2b8', 0.4 + 0.2 * Math.sin(t * 2 + i)); }
  });
  atmosfera(ctx, tr, '#ffe2c2', 300);
}
function escritorioBase(q: Quadro, cam: Camera) {
  const { ctx, tr, t } = q;
  parede(ctx, tr, '#9fc9d9', { y: 900, cor: '#6fa3b8' });
  camada(ctx, cam, 0.12, () => { janela(ctx, tr, 360, 190, 360, 420, t); ctx.fillStyle = alfa('#fffaf0', 0.95); for (let i = 0; i < 7; i++) ctx.fillRect(352, 176 + i * 25, 376, 13); });
  camada(ctx, cam, 0.05, () => {
    // estante alta
    pintar(ctx, tr, () => retangulo(ctx, -70, 170, 350, 800, 10), '#e8c08a', fino(tr, '#c08a4a')); ctx.fillStyle = '#a56c3a'; for (const y of [196, 386, 576, 766]) ctx.fillRect(-52, y, 314, 168);
    livrosEmPe(ctx, tr, -40, 364, 8, 2); livrosEmPe(ctx, tr, 10, 554, 6, 5); planta(ctx, tr, 210, 554, 0.62, t, '#f7f1e3'); pintar(ctx, tr, () => retangulo(ctx, 20, 660, 120, 84, 8), '#ef8f70', fino(tr, '#ef8f70')); livrosEmPe(ctx, tr, 160, 744, 3, 1);
    // quadro de avisos
    pintar(ctx, tr, () => retangulo(ctx, 800, 200, 300, 250, 10), '#d9a066', fino(tr, '#a9713c')); for (const [x, y, c, a] of [[824, 224, '#fff3a8', -0.05], [930, 232, '#ffb3b3', 0.06], [838, 326, '#b8ecc7', 0.04], [946, 334, '#bcd7ff', -0.04]] as const) comEstado(ctx, () => { ctx.translate(x + 42, y + 42); ctx.rotate(a); ctx.fillStyle = c; ctx.fillRect(-42, -42, 84, 84); ctx.strokeStyle = alfa('#3a2434', 0.4); ctx.lineWidth = 4; for (const o of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(-26, o); ctx.lineTo(24 - Math.abs(o), o); ctx.stroke(); } ctx.fillStyle = '#e7604d'; elipse(ctx, 0, -36, 7, 7); ctx.fill(); });
    relogioParede(ctx, tr, 950, 560, 58, t, '#2f4858');
  });
  atmosfera(ctx, tr, '#fdf6d8', 700);
}
function academiaBase(q: Quadro, cam: Camera) {
  const { ctx, tr, t } = q;
  parede(ctx, tr, '#ffd98a', { y: 900, cor: '#f2a65a' });
  camada(ctx, cam, 0.1, () => {
    // espelho grande
    pintar(ctx, tr, () => retangulo(ctx, 90, 180, 470, 640, 14), '#f7f3ea', fino(tr, '#b9a27a')); comEstado(ctx, () => { retangulo(ctx, 112, 202, 426, 596, 6); ctx.clip(); const g = ctx.createLinearGradient(112, 202, 538, 798); g.addColorStop(0, '#d9f1f4'); g.addColorStop(1, '#a8d5de'); ctx.fillStyle = g; ctx.fillRect(112, 202, 426, 596); ctx.fillStyle = alfa('#ffffff', 0.5); for (const x of [160, 330]) { ctx.beginPath(); ctx.moveTo(x, 800); ctx.lineTo(x + 210, 200); ctx.lineTo(x + 270, 200); ctx.lineTo(x + 60, 800); ctx.closePath(); ctx.fill(); } });
    janela(ctx, tr, 690, 190, 280, 300, t);
  });
  camada(ctx, cam, 0.03, () => {
    // suporte de halteres
    for (const y of [640, 760]) { pintar(ctx, tr, () => retangulo(ctx, 650, y, 430, 22, 6), '#4b4a63', fino(tr, '#4b4a63')); for (let i = 0; i < 4; i++) { const x = 676 + i * 100, c = ['#e7604d', '#3f8fb5', '#5f9e63', '#8a64b8'][(i + (y > 700 ? 2 : 0)) % 4]; ctx.fillStyle = '#d9dbe6'; ctx.fillRect(x + 18, y - 26, 34, 12); for (const o of [0, 50]) pintar(ctx, tr, () => retangulo(ctx, x + o, y - 42, 24, 44, 7), c, fino(tr, c)); } }
    for (const [x, c] of [[640, '#4b4a63'], [1082, '#4b4a63']] as const) { ctx.fillStyle = c; ctx.fillRect(x, 600, 16, 330); }
    pintar(ctx, tr, () => elipse(ctx, 610, 860, 92, 92), '#5ec2b7', { ...fino(tr, '#5ec2b7'), dentro: () => { ctx.fillStyle = alfa('#ffffff', 0.4); elipse(ctx, 580, 822, 30, 18, -0.5); ctx.fill(); } });
  });
  atmosfera(ctx, tr, '#fff3c0', 860);
}
function varandaBase(q: Quadro, cam: Camera) {
  const { ctx, tr, t } = q, det = tr.id === 'detalhado';
  camada(ctx, cam, 0.28, () => {
    const g = ctx.createLinearGradient(0, -100, 0, 1000); g.addColorStop(0, '#7fd0ee'); g.addColorStop(0.7, '#ffe9c0'); g.addColorStop(1, '#ffd1a1'); ctx.fillStyle = g; ctx.fillRect(-900, -700, 2900, 2600);
    ctx.fillStyle = '#fff6d0'; elipse(ctx, 800, 250, 74, 74); ctx.fill(); if (det) brilho(ctx, 800, 250, 420, '#fff2b8', 0.75);
    for (const [x, w, h, c] of [[-120, 190, 420, '#e8a889'], [80, 150, 330, '#d98d77'], [250, 210, 470, '#f0bd9a'], [560, 160, 300, '#d98d77'], [740, 220, 400, '#e8a889'], [980, 200, 520, '#f0bd9a']] as const) { ctx.fillStyle = c; ctx.fillRect(x, 960 - h, w, h + 200); ctx.fillStyle = alfa('#fff6d0', 0.75); for (let i = 0; i < 3; i++) for (let j = 0; j < Math.floor(h / 80); j++) ctx.fillRect(x + 24 + i * (w / 3.4), 960 - h + 30 + j * 76, 24, 34); }
  });
  camada(ctx, cam, 0.05, () => {
    ctx.fillStyle = '#7a5a6b'; for (let x = -640; x < 1700; x += 74) ctx.fillRect(x, 740, 15, 420); pintar(ctx, tr, () => retangulo(ctx, -700, 716, 2500, 34, 8), '#7a5a6b', fino(tr, '#5d4152'));
    planta(ctx, tr, 70, 1010, 1.7, t, '#e7604d', '#3f9d6b', true); planta(ctx, tr, 1010, 1010, 1.45, t + 2, '#f2b134', '#4fae76', true);
    // vaso suspenso
    ctx.strokeStyle = '#7a5a6b'; ctx.lineWidth = 5; for (const o of [-40, 40]) { ctx.beginPath(); ctx.moveTo(420, -300); ctx.lineTo(420 + o, 210); ctx.stroke(); } planta(ctx, tr, 420, 280, 1, t + 1, '#2f8f8a', '#58b87a');
    pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-700, -60); ctx.lineTo(1800, -60); ctx.lineTo(1800, 86); for (let x = 1800; x > -700; x -= 120) ctx.quadraticCurveTo(x - 60, 146, x - 120, 86); ctx.closePath(); }, '#fff3df', { ...fino(tr, '#e7a06d'), dentro: () => { ctx.fillStyle = '#ff8f70'; for (let x = -700; x < 1800; x += 240) ctx.fillRect(x, -60, 120, 240); } });
  });
  atmosfera(ctx, tr, '#fff2c4', 860);
}

const comum = (tr: Traco) => ({ F: MESA.fundo, R: MESA.frente, B: MESA.borda, tr });
export const CENARIOS: Cenario[] = [
  {
    id: 'cozinha', nome: 'Cozinha', ambiente: 'ambiente-cozinha', luz: 'luz de dia pela janela ao fundo e luz quente de uma luminária sobre a mesa', descricao: 'cozinha de casa com parede verde-água, azulejo creme, janela com cortina coral e mesa de madeira com toalha quadriculada clara',
    fundo: (q) => { cozinhaFundo(q.ctx, q.tr, q.t); luminaria(q.ctx, q.tr, q.t); atmosfera(q.ctx, q.tr, '#fff3c4', 760); }, mesa: (q) => mesaCozinha(q.ctx, q.tr),
    chao: (q) => { cozinhaFundo(q.ctx, q.tr, q.t); piso(q.ctx, q.tr, PISO, '#e9c9a0'); },
  },
  {
    id: 'sala', nome: 'Sala', ambiente: 'ambiente-sala', luz: 'luz de fim de tarde entrando pela janela à direita', descricao: 'sala de estar com parede cor de pêssego, quadros coloridos, prateleira com livros, janela com cortina verde-petróleo e aparador de madeira em primeiro plano',
    fundo: (q, c) => { salaBase(q, c); camada(q.ctx, c, 0.02, () => { sofa(q.ctx, q.tr, 210, 1080, 660, '#3f8fb5'); almofada(q.ctx, q.tr, 330, 880, 0.8, -0.2, '#ffd15c'); almofada(q.ctx, q.tr, 760, 884, 0.8, 0.22, '#ff8f70'); }); }, mesa: (q) => { mesaFrente(q.ctx, q.tr, MESA.fundo, MESA.frente, MESA.borda, { tampo: '#b9693c', frente: '#8b4a35', tipo: 'gavetas' }); },
    chao: (q, c) => { salaBase(q, c); piso(q.ctx, q.tr, PISO, '#c98a5c'); q.ctx.fillStyle = alfa('#2f8f8a', 0.9); elipse(q.ctx, 540, 1640, 560, 150); q.ctx.fill(); q.ctx.strokeStyle = '#f6e7c4'; q.ctx.lineWidth = 12; elipse(q.ctx, 540, 1640, 500, 126); q.ctx.stroke(); },
  },
  {
    id: 'quarto', nome: 'Quarto', ambiente: 'ambiente-quarto', luz: 'luz suave da janela à esquerda e um cordão de luzinhas quentes na parede', descricao: 'quarto com parede lilás, cartazes, prateleira com livros, cordão de luzinhas e bancada clara em primeiro plano',
    fundo: (q, c) => quartoBase(q, c), mesa: (q) => mesaFrente(q.ctx, q.tr, MESA.fundo, MESA.frente, MESA.borda, { tampo: '#f3dcb8', frente: '#6d66a8', tipo: 'gavetas' }),
    chao: (q, c) => { quartoBase(q, c); piso(q.ctx, q.tr, PISO, '#d8a878'); q.ctx.fillStyle = '#ffcf8a'; elipse(q.ctx, 540, 1650, 540, 144); q.ctx.fill(); q.ctx.fillStyle = '#ff9f7a'; elipse(q.ctx, 540, 1650, 400, 104); q.ctx.fill(); },
  },
  {
    id: 'escritorio', nome: 'Escritório em casa', ambiente: 'ambiente-escritorio', luz: 'luz branca de dia pela persiana da janela central', descricao: 'escritório em casa com parede azul-acinzentada, estante de livros à esquerda, janela com persiana, quadro de avisos à direita e mesa de trabalho clara em primeiro plano',
    fundo: (q, c) => escritorioBase(q, c), mesa: (q) => mesaFrente(q.ctx, q.tr, MESA.fundo, MESA.frente, MESA.borda, { tampo: '#e6bd86', frente: '#4d7185', tipo: 'pes' }),
    chao: (q, c) => { escritorioBase(q, c); piso(q.ctx, q.tr, PISO, '#c9a27c'); q.ctx.fillStyle = '#5d8fa6'; elipse(q.ctx, 540, 1640, 560, 148); q.ctx.fill(); q.ctx.strokeStyle = '#e4f0ee'; q.ctx.lineWidth = 9; elipse(q.ctx, 540, 1640, 510, 128); q.ctx.stroke(); },
  },
  {
    id: 'academia', nome: 'Academia', ambiente: 'ambiente-academia', luz: 'luz clara e uniforme, com reflexo no espelho', descricao: 'academia pequena de bairro com parede amarela, espelho grande, suporte com halteres coloridos, bola de exercício e bancada em primeiro plano',
    fundo: (q, c) => academiaBase(q, c), mesa: (q) => mesaFrente(q.ctx, q.tr, MESA.fundo, MESA.frente, MESA.borda, { tampo: '#6b6a8a', frente: '#3e3d58', tipo: 'liso' }),
    chao: (q, c) => { academiaBase(q, c); piso(q.ctx, q.tr, PISO, '#5a5978', false); q.ctx.fillStyle = '#e7604d'; poligono(q.ctx, [p(150, 1560), p(930, 1560), p(1010, 1760), p(70, 1760)], 24); q.ctx.fill(); },
  },
  {
    id: 'varanda', nome: 'Varanda', ambiente: 'ambiente-varanda', luz: 'luz dourada de fim de tarde vinda da direita', descricao: 'varanda de apartamento com plantas grandes, grade, toldo listrado, prédios ao longe e mesa rústica em primeiro plano',
    fundo: (q, c) => varandaBase(q, c), mesa: (q) => mesaFrente(q.ctx, q.tr, MESA.fundo, MESA.frente, MESA.borda, { tampo: '#cf9058', frente: '#96603c', tipo: 'tabuas' }),
    chao: (q, c) => { varandaBase(q, c); piso(q.ctx, q.tr, PISO, '#d99c74'); },
  },
];
export const cenario = (id: string): Cenario => CENARIOS.find((c) => c.id === id) ?? CENARIOS[0];
export { frenteFolhas };
void clarear; void sombraChao;
