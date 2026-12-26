// O produto em cena: foto recortada da pessoa ou peça animada com mecanismo verdadeiro.
import type { Mecanismo } from '../tipos.ts';
import {
  type Ctx, type P, type Traco, TAU, alfa, brilho, clarear, comEstado, contornar, elipse, escurecer, faixa, girar, limitar, mistura, p, passa, pintar, poligono, quica, rad, retangulo, sombraChao,
} from './base.ts';
import { type Celular, type Tela, desenharCelular, desenharSuporte, encaixeCelular, pontoCelular, pontosSuporte, telaDo, telaReceita } from './objetos.ts';
import type { Desenhavel, Quadro } from './palco.ts';
import { type V3, type Vista, desenharBloco, naFace, profundidade, projetar, soma3, v3, vezes } from './volume.ts';

export interface EstadoProduto { abre: number; inclina: number; sobe: number; gira: number; liga: number; encaixa: number; guarda: number; /** Cor principal do desenho; ausente = a cor padrão da peça. */ cor?: string }
export const PRONTO: EstadoProduto = { abre: 1, inclina: 0.35, sobe: 0.4, gira: 0, liga: 1, encaixa: 1, guarda: 1 };
/** Estado antes da demonstração de cada mecanismo. */
export const ANTES: Record<Mecanismo, Partial<EstadoProduto>> = {
  abrir: { abre: 0, encaixa: 0, guarda: 0 }, inclinar: { inclina: 0 }, subir: { sobe: 0 }, girar: { gira: 0 }, ligar: { liga: 0 }, encaixar: { encaixa: 0 }, guardar: { guarda: 0 }, apertar: {}, mostrar: {},
};
const CAMPO: Partial<Record<Mecanismo, Exclude<keyof EstadoProduto, 'cor'>>> = { abrir: 'abre', inclinar: 'inclina', subir: 'sobe', girar: 'gira', ligar: 'liga', encaixar: 'encaixa', guardar: 'guarda' };
/** Estado durante a demonstração; k vai de 0 (antes) a 1 (feito). */
export function demonstrar(m: Mecanismo, k: number, base: EstadoProduto = PRONTO): EstadoProduto {
  const c = CAMPO[m]; if (!c) return base;
  const e = { ...base, ...ANTES[m] };
  return { ...e, [c]: k };
}

export interface Colocado { x: number; y: number; escala: number; giro?: number; e: EstadoProduto }
export interface PontosProduto { topo: P; base: P; esq: P; dir: P; centro: P; acao: Partial<Record<Mecanismo, P>>; larg: number; alto: number; assento?: P }
const cc = (tr: Traco, cor: string, k = 0.5) => (tr.id === 'detalhado' ? escurecer(cor, k) : undefined);

interface Peca { desenhar(ctx: Ctx, tr: Traco, e: EstadoProduto, t: number, tela?: Tela): void; pontos(e: EstadoProduto): PontosProduto; sombra: number }

// ---------- suporte de celular ----------
const vSup: Vista = { origem: p(0, 0), giro: rad(18), altura: rad(20), escala: 1 };
const incSup = (e: EstadoProduto) => mistura(rad(31), rad(8), e.inclina);
const supCel = (e: EstadoProduto, t: number, tela: Tela = telaReceita): { vi: Vista; cel: Celular } => {
  const s = { abre: 1, inclina: incSup(e) }, enc = encaixeCelular(s), k = limitar(e.encaixa);
  return { vi: vSup, cel: { ...enc, base: v3(mistura(150, 0, k), enc.base.y + (1 - k) * 90, enc.base.z), t: 6 + t * 0.2, tela } };
};
const suporte: Peca = {
  sombra: 150,
  desenhar(ctx, tr, e, t, tela) { const c = supCel(e, t, tela), mostra = e.encaixa > 0.02 && e.abre > 0.9; desenharSuporte(ctx, tr, vSup, { abre: e.abre, inclina: incSup(e), cor: e.cor }, mostra ? () => { ctx.save(); ctx.globalAlpha *= limitar(e.encaixa * 4); desenharCelular(ctx, tr, c.vi, c.cel); ctx.restore(); } : undefined); },
  pontos(e) {
    const s = { abre: e.abre, inclina: incSup(e) }, ps = pontosSuporte(vSup, s), c = supCel(e, 0), com = e.encaixa > 0.5 && e.abre > 0.9, topo = com ? pontoCelular(c.vi, c.cel, 0.5, 0) : ps.apoioTopo;
    return { topo, base: p(0, 20), esq: com ? pontoCelular(c.vi, c.cel, 0, 0.5) : ps.apoioE, dir: com ? pontoCelular(c.vi, c.cel, 1, 0.5) : ps.apoioD, centro: com ? pontoCelular(c.vi, c.cel, 0.5, 0.5) : p(0, -120), acao: { abrir: ps.apoioTopo, inclinar: com ? pontoCelular(c.vi, c.cel, 0, 0.5) : ps.apoioE, encaixar: pontoCelular(c.vi, c.cel, 1, 0.42), mostrar: ps.dobradicaApoio }, larg: 210, alto: Math.abs(topo.y) + 30 };
  },
};

// ---------- cadeira ----------
const COR_CADEIRA = '#e0594a';
const gCadeira = (e: EstadoProduto) => {
  const vi: Vista = { origem: p(0, 0), giro: rad(-26) + e.gira * TAU, altura: rad(14), escala: 1 }, assY = 206 + e.sobe * 104, th = rad(7) + e.inclina * rad(27);
  const cima = v3(0, Math.cos(th), -Math.sin(th)), frente = v3(0, Math.sin(th), Math.cos(th)), eixo = v3(0, assY + 28, -100);
  return { vi, assY, cima, frente, eixo };
};
const tubo = (ctx: Ctx, tr: Traco, vi: Vista, a: V3, b: V3, r: number, cor: string) => { const A = projetar(vi, a), B = projetar(vi, b); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineWidth = r * 2 + (tr.id === 'simples' ? tr.largura * 1.9 : 4); ctx.strokeStyle = cc(tr, cor) ?? tr.contorno; ctx.stroke(); ctx.lineWidth = r * 2; ctx.strokeStyle = cor; ctx.stroke(); ctx.save(); ctx.translate(-r * 0.35, 0); ctx.lineWidth = r * 0.5; ctx.strokeStyle = clarear(cor, 0.35); ctx.stroke(); ctx.restore(); };
const cadeira: Peca = {
  sombra: 210,
  desenhar(ctx, tr, e) {
    const { vi, assY, cima, frente, eixo } = gCadeira(e), esc = '#3a3850', COR = e.cor ?? COR_CADEIRA;
    const pes = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * TAU + 0.3; return v3(Math.cos(a) * 142, 20, Math.sin(a) * 142); }).sort((a, b) => profundidade(vi, a) - profundidade(vi, b));
    for (const q of pes) { const w = projetar(vi, v3(q.x, 8, q.z)); tubo(ctx, tr, vi, v3(0, 52, 0), q, 11, esc); pintar(ctx, tr, () => elipse(ctx, w.x, w.y, 15, 15), '#23212f', { largura: tr.largura * 0.7, dentro: () => { ctx.fillStyle = '#8c8aa3'; elipse(ctx, w.x, w.y, 5, 5); ctx.fill(); } }); }
    tubo(ctx, tr, vi, v3(0, 120, 0), v3(0, assY - 4, 0), 10, '#cfd3e2');
    tubo(ctx, tr, vi, v3(0, 46, 0), v3(0, 150, 0), 18, esc);
    const alav = projetar(vi, v3(168, assY - 12, 46)); tubo(ctx, tr, vi, v3(60, assY - 8, 30), v3(168, assY - 12, 46), 6, '#cfd3e2'); pintar(ctx, tr, () => elipse(ctx, alav.x, alav.y, 13, 10), '#ffd23f', { largura: tr.largura * 0.7 });
    const partes: { d: number; f: () => void }[] = [];
    const encosto = { canto: soma3(eixo, vezes(cima, 44), v3(-112, 0, 0)), u: v3(224, 0, 0), v: vezes(cima, 286), w: vezes(frente, 38), cor: COR, raio: 34 };
    partes.push({ d: profundidade(vi, soma3(eixo, vezes(cima, 180))), f: () => {
      desenharBloco(ctx, tr, vi, { canto: soma3(eixo, v3(-24, -30, 0)), u: v3(48, 0, 0), v: vezes(cima, 120), w: vezes(frente, 12), cor: esc, raio: 6 });
      desenharBloco(ctx, tr, vi, encosto);
      const te = soma3(encosto.canto, encosto.v, encosto.w); naFace(ctx, vi, te, soma3(te, encosto.u), soma3(te, vezes(encosto.v, -1)), 224, 286, () => { if (profundidade(vi, soma3(eixo, vezes(frente, 40))) < profundidade(vi, eixo)) return; ctx.strokeStyle = alfa(escurecer(COR, 0.5), 0.5); ctx.lineWidth = 5; for (const y of [96, 190]) { ctx.beginPath(); ctx.moveTo(26, y); ctx.quadraticCurveTo(112, y + 14, 198, y); ctx.stroke(); } });
      const h = projetar(vi, eixo); pintar(ctx, tr, () => elipse(ctx, h.x, h.y, 12, 12), '#cfd3e2', { largura: tr.largura * 0.7 });
    } });
    partes.push({ d: profundidade(vi, v3(0, assY, 10)), f: () => desenharBloco(ctx, tr, vi, { canto: v3(-124, assY, -104), u: v3(248, 0, 0), v: v3(0, 0, 226), w: v3(0, 46, 0), cor: COR, raio: 34 }) });
    for (const l of [-1, 1]) partes.push({ d: profundidade(vi, v3(l * 138, assY + 90, 10)) + 4, f: () => { tubo(ctx, tr, vi, v3(l * 134, assY + 16, -10), v3(l * 138, assY + 126, -10), 9, esc); desenharBloco(ctx, tr, vi, { canto: v3(l * 138 - 20, assY + 124, -74), u: v3(40, 0, 0), v: v3(0, 0, 140), w: v3(0, 20, 0), cor: esc, raio: 12 }); } });
    partes.sort((a, b) => a.d - b.d).forEach((x) => x.f());
  },
  pontos(e) {
    const { vi, assY, cima, eixo } = gCadeira(e), topo = projetar(vi, soma3(eixo, vezes(cima, 330)));
    return { topo, base: p(0, 0), esq: projetar(vi, v3(-150, assY + 140, 0)), dir: projetar(vi, v3(150, assY + 140, 0)), centro: projetar(vi, v3(0, assY + 90, 0)), assento: projetar(vi, v3(0, assY + 46, 20)), acao: { subir: projetar(vi, v3(168, assY - 12, 46)), inclinar: projetar(vi, soma3(eixo, vezes(cima, 300), v3(-96, 0, 0))), girar: projetar(vi, v3(-150, assY + 140, 40)), mostrar: projetar(vi, v3(0, assY + 40, 60)) }, larg: 330, alto: -topo.y };
  },
};

// ---------- luminária ----------
const gLum = (e: EstadoProduto) => {
  const a1 = mistura(rad(-172), mistura(rad(-128), rad(-104), e.sobe), e.abre), a2 = mistura(rad(4), mistura(rad(-58), rad(-34), e.sobe), e.abre), base = p(-30, -34);
  const j1 = p(base.x + Math.cos(a1) * 176, base.y + Math.sin(a1) * 176), j2 = p(j1.x + Math.cos(a2) * 188, j1.y + Math.sin(a2) * 188), ac = mistura(rad(8), mistura(rad(26), rad(82), e.inclina), e.abre);
  return { base, j1, j2, ac, boca: p(j2.x + Math.cos(ac) * 104, j2.y + Math.sin(ac) * 104) };
};
const luminariaP: Peca = {
  sombra: 120,
  desenhar(ctx, tr, e, t) {
    const g = gLum(e), cor = e.cor ?? '#2f8f8a', m = '#cfd3e2';
    const haste = (a: P, b: P) => { for (const o of [-7, 7]) { ctx.lineCap = 'round'; const an = Math.atan2(b.y - a.y, b.x - a.x), d = p(-Math.sin(an) * o, Math.cos(an) * o); ctx.beginPath(); ctx.moveTo(a.x + d.x, a.y + d.y); ctx.lineTo(b.x + d.x, b.y + d.y); ctx.lineWidth = 9 + (tr.id === 'simples' ? 11 : 4); ctx.strokeStyle = cc(tr, m) ?? tr.contorno; ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = m; ctx.stroke(); } };
    if (e.liga > 0.02) comEstado(ctx, () => { ctx.globalAlpha *= e.liga * (0.94 + 0.06 * Math.sin(t * 12)); const a = g.ac, d = girar(p(0, 88), a), f = girar(p(420, 250), a), h = girar(p(420, -250), a), gr = ctx.createRadialGradient(g.boca.x, g.boca.y, 20, g.boca.x, g.boca.y, 460); gr.addColorStop(0, alfa('#fff2a8', 0.75)); gr.addColorStop(1, alfa('#fff2a8', 0)); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(g.boca.x + d.x, g.boca.y + d.y); ctx.lineTo(g.boca.x + f.x, g.boca.y + f.y); ctx.lineTo(g.boca.x + h.x, g.boca.y + h.y); ctx.lineTo(g.boca.x - d.x, g.boca.y - d.y); ctx.closePath(); ctx.fill(); });
    pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-122, -8); ctx.bezierCurveTo(-120, -46, 60, -46, 62, -8); ctx.bezierCurveTo(60, 18, -120, 18, -122, -8); ctx.closePath(); }, cor, { corContorno: cc(tr, cor), dentro: () => { ctx.fillStyle = clarear(cor, 0.22); elipse(ctx, -30, -20, 74, 17); ctx.fill(); } });
    pintar(ctx, tr, () => elipse(ctx, 26, -14, 13, 8), e.liga > 0.5 ? '#ffd23f' : '#f3efe6', { largura: tr.largura * 0.7 });
    haste(g.base, g.j1); haste(g.j1, g.j2);
    for (const q of [g.base, g.j1, g.j2]) pintar(ctx, tr, () => elipse(ctx, q.x, q.y, 17, 17), cor, { corContorno: cc(tr, cor), largura: tr.largura * 0.8, dentro: () => { ctx.fillStyle = m; elipse(ctx, q.x, q.y, 6, 6); ctx.fill(); } });
    comEstado(ctx, () => {
      ctx.translate(g.j2.x, g.j2.y); ctx.rotate(g.ac);
      if (e.liga > 0.02) { ctx.save(); ctx.globalAlpha *= e.liga; brilho(ctx, 110, 0, 170, '#fff2a8', 0.95); ctx.restore(); }
      pintar(ctx, tr, () => elipse(ctx, 96, 0, 26, 30), e.liga > 0.5 ? '#fffbe0' : '#e9e6dc', { largura: tr.largura * 0.7 });
      pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-34, -26); ctx.quadraticCurveTo(-44, 0, -34, 26); ctx.lineTo(8, 34); ctx.bezierCurveTo(50, 44, 84, 70, 100, 92); ctx.quadraticCurveTo(116, 0, 100, -92); ctx.bezierCurveTo(84, -70, 50, -44, 8, -34); ctx.closePath(); }, cor, { corContorno: cc(tr, cor), dentro: () => { ctx.fillStyle = alfa('#ffffff', 0.26); elipse(ctx, 40, -34, 50, 12, -0.5); ctx.fill(); } });
    });
  },
  pontos(e) { const g = gLum(e); return { topo: p((g.j1.x + g.j2.x) / 2, Math.min(g.j1.y, g.j2.y) - 40), base: p(-30, 0), esq: g.j1, dir: g.boca, centro: p(20, -170), acao: { ligar: p(26, -18), inclinar: p(g.j2.x + Math.cos(g.ac) * -20, g.j2.y + Math.sin(g.ac) * -20 - 26), subir: g.j1, abrir: g.j2, girar: g.j2, mostrar: g.j2 }, larg: 420, alto: 360 }; },
};

// ---------- garrafa ----------
const garrafa: Peca = {
  sombra: 78,
  desenhar(ctx, tr, e) {
    const cor = e.cor ?? '#3f8fb5', W = 66, H = 292, ab = e.abre * (1 - 0) * rad(-128) * (e.encaixa < 1 && e.abre > 0 ? 1 : 1);
    pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-W, -H + 44); ctx.lineTo(-W, -16); ctx.bezierCurveTo(-W, 20, W, 20, W, -16); ctx.lineTo(W, -H + 44); ctx.bezierCurveTo(W, -H + 8, 38, -H, 38, -H - 8); ctx.lineTo(-38, -H - 8); ctx.bezierCurveTo(-38, -H, -W, -H + 8, -W, -H + 44); ctx.closePath(); }, cor, {
      corContorno: cc(tr, cor), dentro: () => { const g = ctx.createLinearGradient(-W, 0, W, 0), s = escurecer(cor, 0.5); g.addColorStop(0, alfa('#ffffff', 0.12)); g.addColorStop(0.62, alfa(s, 0)); g.addColorStop(tr.id === 'simples' ? 0.625 : 1, alfa(s, 0.4)); g.addColorStop(1, alfa(s, 0.4)); ctx.fillStyle = g; ctx.fillRect(-W, -H - 20, W * 2, H + 50); ctx.fillStyle = alfa('#ffffff', 0.5); retangulo(ctx, -W + 15, -H + 66, 13, 150, 7); ctx.fill(); ctx.fillStyle = clarear(cor, 0.28); ctx.fillRect(-W, -86, W * 2, 14); ctx.fillRect(-W, -62, W * 2, 6); },
    });
    pintar(ctx, tr, () => retangulo(ctx, -44, -H - 34, 88, 32, 8), '#e9ecf3', { corContorno: cc(tr, '#cfd3e2') });
    pintar(ctx, tr, () => retangulo(ctx, -15, -H - 62, 34, 32, 10), '#ffffff', { largura: tr.largura * 0.7, corContorno: cc(tr, '#cfd3e2') });
    comEstado(ctx, () => { ctx.translate(-42, -H - 34); ctx.rotate(ab); pintar(ctx, tr, () => { ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(-4, -34); ctx.quadraticCurveTo(0, -52, 22, -54); ctx.lineTo(66, -54); ctx.quadraticCurveTo(88, -52, 90, -34); ctx.lineTo(92, 4); ctx.closePath(); }, '#ff8f4f', { corContorno: cc(tr, '#ff8f4f'), dentro: () => { ctx.fillStyle = alfa('#ffffff', 0.3); retangulo(ctx, 8, -42, 40, 10, 5); ctx.fill(); } }); pintar(ctx, tr, () => elipse(ctx, 0, 0, 9, 9), '#cfd3e2', { largura: tr.largura * 0.6 }); });
  },
  pontos(e) { const o = girar(p(88, -20), e.abre * rad(-128)), t = p(-42 + o.x, -326 + o.y); return { topo: p(0, -384), base: p(0, 0), esq: p(-66, -150), dir: p(66, -150), centro: p(0, -160), acao: { abrir: t, encaixar: t, mostrar: p(0, -200) }, larg: 150, alto: 384 }; },
};

// ---------- caixa organizadora ----------
const vCx: Vista = { origem: p(0, 0), giro: rad(-20), altura: rad(33), escala: 1 };
const ITENS: [number, string, 'bola' | 'rolo' | 'cubo'][] = [[-96, '#ffd23f', 'bola'], [-32, '#e7604d', 'cubo'], [36, '#5ec2b7', 'rolo'], [100, '#8a64b8', 'cubo']];
const organizador: Peca = {
  sombra: 200,
  desenhar(ctx, tr, e) {
    const c = '#f3e4c6', f = e.cor ?? '#e7a24b', L = 312, A = 172, F = 190, d = e.abre * 168, y0 = 92;
    desenharBloco(ctx, tr, vCx, { canto: v3(-L / 2, 0, -F / 2), u: v3(L, 0, 0), v: v3(0, 0, F), w: v3(0, A, 0), cor: c, raio: 10 });
    const frenteG = (y: number, z: number) => { desenharBloco(ctx, tr, vCx, { canto: v3(-L / 2 + 10, y, z), u: v3(L - 20, 0, 0), v: v3(0, 70, 0), w: v3(0, 0, 12), cor: f, raio: 9 }); const h = projetar(vCx, v3(0, y + 38, z + 20)); pintar(ctx, tr, () => retangulo(ctx, h.x - 34, h.y - 8, 68, 17, 8), '#fff6e2', { largura: tr.largura * 0.7 }); };
    frenteG(12, F / 2);
    if (d > 2) {
      const z = F / 2, q = (x: number, y: number, zz: number) => projetar(vCx, v3(x, y, zz)), x0 = -L / 2 + 14, x1 = L / 2 - 14;
      pintar(ctx, tr, () => poligono(ctx, [q(x0, y0 + 4, z), q(x1, y0 + 4, z), q(x1, y0 + 4, z + d), q(x0, y0 + 4, z + d)]), escurecer(c, 0.24), { largura: tr.largura * 0.6 });
      for (const x of [x0, x1]) pintar(ctx, tr, () => poligono(ctx, [q(x, y0, z), q(x, y0 + 58, z), q(x, y0 + 58, z + d), q(x, y0, z + d)]), escurecer(c, x === x0 ? 0.1 : 0.16), { largura: tr.largura * 0.6 });
      ctx.strokeStyle = alfa(tr.contorno, 0.5); ctx.lineWidth = 4; for (const x of [-64, 2, 68]) { const a = q(x, y0 + 30, z), b = q(x, y0 + 30, z + d); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      ITENS.forEach(([x, cor, tipo], i) => { const k = limitar(e.guarda * 4.4 - i); if (k <= 0) return; const s = q(x, y0 + 46, z + d * 0.5), yy = s.y - (1 - quica(k)) * 230; pintar(ctx, tr, () => (tipo === 'bola' ? elipse(ctx, s.x, yy, 22, 22) : tipo === 'rolo' ? retangulo(ctx, s.x - 24, yy - 14, 48, 28, 14) : retangulo(ctx, s.x - 20, yy - 20, 40, 40, 7)), cor, { corContorno: cc(tr, cor), largura: tr.largura * 0.8 }); });
    }
    frenteG(y0, F / 2 + d);
  },
  pontos(e) { const d = e.abre * 168, h = projetar(vCx, v3(0, 130, 115 + d)); return { topo: projetar(vCx, v3(0, 172, 0)), base: p(0, 40), esq: projetar(vCx, v3(-156, 90, 95)), dir: projetar(vCx, v3(156, 90, 95)), centro: projetar(vCx, v3(0, 90, 95)), acao: { abrir: h, guardar: projetar(vCx, v3(40, 200, 110 + d * 0.6)), mostrar: h }, larg: 380, alto: 220 }; },
};

const PECAS_DESENHO: Record<string, Peca> = { 'suporte-celular': suporte, cadeira, luminaria: luminariaP, garrafa, organizador };

// ---------- foto recortada ----------
const ALTURA_FOTO = { mao: 270, mesa: 350, chao: 640 } as const;
const contornadas = new WeakMap<object, { canvas: Desenhavel; m: number }>();
/** Contorno do mesmo traço do desenho, para o recorte pertencer à cena. */
function comContorno(q: Quadro, img: Desenhavel) {
  let r = contornadas.get(img);
  if (!r) {
    const k = Math.min(1, 900 / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k), m = Math.ceil(Math.max(w, h) * 0.02) + 2, s = q.recursos.tela(w + m * 2, h + m * 2), f = q.recursos.tela(w + m * 2, h + m * 2);
    s.ctx.drawImage(img, m, m, w, h); s.ctx.globalCompositeOperation = 'source-in'; s.ctx.fillStyle = q.tr.contorno; s.ctx.fillRect(0, 0, w + m * 2, h + m * 2);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; f.ctx.drawImage(s.canvas, Math.cos(a) * m * 0.72, Math.sin(a) * m * 0.72); }
    f.ctx.drawImage(img, m, m, w, h);
    r = { canvas: f.canvas, m: m / (h + m * 2) }; contornadas.set(img, r);
  }
  return r;
}

export interface Aparencia { tipo: 'peca' | 'foto' | 'falta'; peca?: string; imagem?: Desenhavel; transparente?: boolean }
/** Escolhe a representação honesta do produto: recorte, foto, peça ou aviso de que falta mídia. */
export function aparencia(q: Quadro, op: { preferirPeca?: boolean } = {}): Aparencia {
  const pr = q.produto; if (!pr) return { tipo: 'falta' };
  if (op.preferirPeca && pr.peca && PECAS_DESENHO[pr.peca]) return { tipo: 'peca', peca: pr.peca };
  if (pr.recorteId) { const i = q.recursos.imagem(pr.recorteId); if (i) return { tipo: 'foto', imagem: i, transparente: true }; }
  for (const id of pr.midias) { const m = q.midias.get(id); if (m?.tipo === 'imagem') { const i = q.recursos.imagem(id); if (i) return { tipo: 'foto', imagem: i, transparente: m.temTransparencia }; } }
  return pr.peca && PECAS_DESENHO[pr.peca] ? { tipo: 'peca', peca: pr.peca } : { tipo: 'falta' };
}
function tamanhoFoto(q: Quadro, a: Aparencia) { const alvo = ALTURA_FOTO[q.produto?.porte ?? 'mesa'], i = a.imagem!, r = i.width / i.height, h = Math.min(alvo, 480 / r); return { w: h * r, h }; }

export function pontosDoProduto(q: Quadro, c: Colocado, a: Aparencia): PontosProduto {
  let r: PontosProduto;
  if (a.tipo === 'peca') r = PECAS_DESENHO[a.peca!].pontos(c.e);
  else { const { w, h } = a.tipo === 'foto' ? tamanhoFoto(q, a) : { w: 250, h: 270 }, m = p(w * 0.42, -h * 0.55); r = { topo: p(0, -h), base: p(0, 0), esq: p(-w / 2 + 8, -h * 0.5), dir: p(w / 2 - 8, -h * 0.5), centro: p(0, -h / 2), acao: { abrir: m, inclinar: m, subir: m, girar: m, ligar: m, encaixar: m, guardar: m, apertar: m, mostrar: m }, larg: w, alto: h };
    // a pessoa marcou na foto onde fica cada detalhe
    if (a.tipo === 'foto') for (const f of q.produto?.funcoes ?? []) { const o = f.demonstracao.ponto; if (o) r.acao[f.mecanismo] = p((o.x - 0.5) * w, (o.y - 1) * h); } }
  const T = (v: P) => { const g = girar(p(v.x * c.escala, v.y * c.escala), c.giro ?? 0); return p(c.x + g.x, c.y + g.y); };
  return { topo: T(r.topo), base: T(r.base), esq: T(r.esq), dir: T(r.dir), centro: T(r.centro), assento: r.assento && T(r.assento), larg: r.larg * c.escala, alto: r.alto * c.escala, acao: Object.fromEntries(Object.entries(r.acao).map(([k, v]) => [k, T(v)])) };
}

export function desenharProduto(q: Quadro, c: Colocado, a: Aparencia, op: { sombra?: number } = {}) {
  const { ctx, tr } = q, so = op.sombra ?? 1;
  if (so > 0) { const w = a.tipo === 'peca' ? PECAS_DESENHO[a.peca!].sombra : a.tipo === 'foto' ? tamanhoFoto(q, a).w * 0.56 : 130; sombraChao(ctx, c.x + w * 0.1 * c.escala, c.y + 6 * c.escala, w * c.escala, w * 0.27 * c.escala, 0.38 * so, '#4a1f2a'); }
  comEstado(ctx, () => {
    ctx.translate(c.x, c.y); ctx.rotate(c.giro ?? 0); ctx.scale(c.escala, c.escala);
    if (a.tipo === 'peca') { const vis = q.cena?.visual; PECAS_DESENHO[a.peca!].desenhar(ctx, tr, q.produto?.cor ? { ...c.e, cor: q.produto.cor } : c.e, q.t, telaDo(vis && 'cenario' in vis ? vis.cenario : undefined)); return; }
    if (a.tipo === 'foto') {
      const { w, h } = tamanhoFoto(q, a);
      if (a.transparente) { const o = comContorno(q, a.imagem!), H = h / (1 - o.m * 2), W = H * (o.canvas.width / o.canvas.height); ctx.transform(1, 0, -0.03, 1, 0, 0); ctx.drawImage(o.canvas, -W / 2, -H + H * o.m, W, H); }
      else { pintar(ctx, tr, () => retangulo(ctx, -w / 2 - 14, -h - 14, w + 28, h + 28, 14), '#fffdf6', {}); ctx.save(); retangulo(ctx, -w / 2, -h, w, h, 6); ctx.clip(); ctx.drawImage(a.imagem!, -w / 2, -h, w, h); ctx.restore(); }
      return;
    }
    // sem foto e sem peça: não inventar o objeto
    ctx.fillStyle = alfa('#fffdf6', 0.92); retangulo(ctx, -125, -270, 250, 270, 26); ctx.fill(); ctx.setLineDash([22, 15]); ctx.lineWidth = 7; ctx.strokeStyle = tr.contorno; ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = tr.contorno; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 31px Rubik'; ctx.fillText('Foto do', 0, -156); ctx.fillText('produto', 0, -118);
  });
}

/** Luz circular atrás do objeto quando algo funciona. */
export function aura(ctx: Ctx, x: number, y: number, r: number, k: number, cor = '#fff2a8') { if (k > 0) { ctx.save(); ctx.globalAlpha *= limitar(k); brilho(ctx, x, y, r * passa(limitar(k)), cor, 0.8); ctx.restore(); } }
void contornar; void faixa;
