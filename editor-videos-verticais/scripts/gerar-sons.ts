// Gera a biblioteca de sons do editor em recursos/sons (FLAC) e o catálogo em motor/sons.json.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { SR, type Onda, ale, aro, baixo, baque, bumbo, chocalho, corda, escreverWav, estalo, fades, filtrar, ganho, gerar, marimba, modal, normalizar, nova, palma, rms, ruido, sala, semear, sininho, somar, somarLaco, teclado } from './sintese.ts';

const raiz = path.resolve(import.meta.dirname, '..'), destino = path.join(raiz, 'recursos/sons');
fs.mkdirSync(destino, { recursive: true });
const TAU = Math.PI * 2;
interface Item { id: string; nome: string; tipo: 'efeito' | 'ambiente' | 'musica'; canais: Onda[] }
const itens: Item[] = [];
let semente = 1;
const efeito = (id: string, nome: string, f: () => Onda, pico = 0.7) => { semear(++semente * 977); itens.push({ id, nome, tipo: 'efeito', canais: [fades(normalizar(f(), pico), 0.0005, 0.02)] }); };
const env = (t: number, a: number, dur: number, s: number) => Math.min(1, t / a) * Math.min(1, Math.max(0, dur - t) / s);

// ---------- cliques e encaixes ----------
const cliquinho = (f: number, c = 0.011) => somar(modal(0.14, [[f, 1, c], [f * 1.83, 0.8, c * 0.7], [f * 2.9, 0.55, c * 0.5]], 0.0004), estalo(0.03, 0.0025, f * 2.2), 0, 1.3);
efeito('clique', 'Clique de encaixe', () => { const o = nova(0.42); somar(o, cliquinho(1500), 0, 0.55); somar(o, cliquinho(2150, 0.014), 0.036, 1); somar(o, baque(330, 210, 0.03, 0.2), 0.036, 0.9); return sala(o, 0.18, 0.16); }, 0.85);
efeito('trava', 'Trava de plástico', () => { const o = nova(0.3); somar(o, cliquinho(1080, 0.013)); somar(o, baque(240, 160, 0.03, 0.2), 0, 0.9); return sala(o, 0.15, 0.12); }, 0.7);
const dobradica = (dur: number, n: number, f0: number, f1: number) => { const o = nova(dur + 0.1); for (let i = 0; i < n; i++) { const k = i / (n - 1), t = dur * (k * 0.75 + k * k * 0.25); somar(o, cliquinho(1250 + k * 520 + ale() * 90, 0.005), t, 0.28 + 0.3 * Math.sin(k * Math.PI)); } let fa = 0; const r = gerar(dur, (t) => { const k = t / dur, f = f0 + (f1 - f0) * k + 14 * Math.sin(TAU * 7 * t); fa += f / SR; return ((fa % 1) * 2 - 1) * env(t, 0.05, dur, 0.09) * (0.6 + 0.4 * ruido()); }); somar(o, filtrar(filtrar(r, 'banda', (t) => 900 + 900 * (t / dur), 3), 'alta', 420), 0, 0.5); return sala(o, 0.16, 0.12); };
efeito('dobradica', 'Dobradiça abrindo', () => dobradica(0.86, 13, 96, 168), 0.5);
efeito('dobradica-curta', 'Dobradiça ajustando', () => dobradica(0.55, 8, 120, 92), 0.46);
efeito('interruptor', 'Interruptor', () => { const o = nova(0.2); somar(o, cliquinho(1900, 0.006)); somar(o, cliquinho(1350, 0.007), 0.045, 0.6); return sala(o, 0.14, 0.12); }, 0.65);

// ---------- louça, madeira e pano ----------
const louca = (f: number) => modal(0.5, [[f, 1, 0.13], [f * 1.62, 0.7, 0.08], [f * 2.31, 0.5, 0.06], [f * 3.17, 0.32, 0.035], [f * 4.02, 0.2, 0.02]], 0.0006);
efeito('louca-toque', 'Toque na louça', () => { const o = nova(0.6); somar(o, louca(1960), 0, 0.8); somar(o, louca(2240), 0.052, 0.34); return sala(o, 0.22, 0.14); }, 0.42);
efeito('louca-pousa', 'Caneca pousando', () => { const o = nova(0.55); somar(o, baque(210, 120, 0.05), 0, 1); somar(o, louca(1420), 0.002, 0.34); somar(o, estalo(0.05, 0.008, 900), 0, 0.7); somar(o, baque(200, 130, 0.03), 0.075, 0.3); return sala(o, 0.2, 0.14); }, 0.6);
efeito('pousa-suave', 'Objeto pousando na mesa', () => { const o = nova(0.4); somar(o, baque(170, 95, 0.05)); somar(o, estalo(0.08, 0.012, 620), 0, 0.8); return sala(o, 0.18, 0.14); }, 0.62);
efeito('tapa-mesa', 'Mão segurando firme', () => { const o = nova(0.4); somar(o, estalo(0.16, 0.022, 1300, 0.6), 0, 1.4); somar(o, baque(260, 110, 0.05), 0, 1); somar(o, estalo(0.06, 0.006, 3600, 0.7), 0, 0.6); return sala(o, 0.2, 0.16); }, 0.78);
efeito('escorrega', 'Objeto escorregando', () => { const d = 0.46; const r = gerar(d, (t) => ruido() * env(t, 0.03, d, 0.05) * (0.35 + 0.65 * t / d) * (0.62 + 0.38 * Math.sin(TAU * (52 + 46 * t / d) * t))); return sala(filtrar(filtrar(r, 'banda', (t) => 620 + 1900 * (t / d), 1.3), 'alta', 260), 0.15, 0.1); }, 0.56);
efeito('pano', 'Movimento de tecido', () => { const d = 0.42; const r = gerar(d, (t) => ruido() * (Math.exp(-(((t - 0.12) / 0.07) ** 2)) + 0.7 * Math.exp(-(((t - 0.28) / 0.06) ** 2)))); return filtrar(filtrar(r, 'banda', (t) => 1500 + 900 * Math.sin(t * 13), 0.7), 'alta', 500); }, 0.34);
efeito('cai', 'Queda de objetos', () => { const o = nova(1.1); for (const [t, f, g] of [[0, 180, 1], [0.13, 240, 0.7], [0.21, 150, 0.8], [0.34, 300, 0.45], [0.42, 210, 0.4], [0.58, 260, 0.25], [0.66, 330, 0.16]]) { somar(o, baque(f, f * 0.55, 0.045), t, g); somar(o, estalo(0.1, 0.014, 900 + f * 3), t, g * 1.1); if (f > 200) somar(o, cliquinho(900 + f), t + 0.01, g * 0.5); } return sala(o, 0.3, 0.2); }, 0.75);

// ---------- casa ----------
efeito('gaveta-abre', 'Gaveta abrindo', () => { const d = 0.58; const o = nova(0.8); const r = gerar(d, (t) => ruido() * env(t, 0.05, d, 0.05) * (0.7 + 0.3 * Math.sin(TAU * 38 * t))); somar(o, filtrar(r, 'baixa', 620, 0.9), 0, 1.1); somar(o, filtrar(r, 'banda', 1900, 1.2), 0, 0.2); somar(o, baque(150, 88, 0.05), d - 0.02, 0.9); for (let i = 0; i < 4; i++) somar(o, louca(2300 + ale() * 900), d + 0.01 + ale() * 0.07, 0.1); return sala(o, 0.2, 0.14); }, 0.6);
efeito('gaveta-fecha', 'Gaveta fechando', () => { const d = 0.3; const o = nova(0.6); somar(o, filtrar(gerar(d, (t) => ruido() * env(t, 0.04, d, 0.01) * (0.4 + t / d)), 'baixa', 700), 0, 1); somar(o, baque(170, 80, 0.07), d, 1.1); somar(o, estalo(0.08, 0.01, 1100), d, 0.8); return sala(o, 0.24, 0.16); }, 0.68);
efeito('porta-range', 'Porta rangendo', () => { const d = 1.15; let fa = 0; const pul = gerar(d, (t) => { const k = t / d, f = 26 + 52 * k + 20 * Math.sin(TAU * 1.7 * t); fa += f / SR; const x = fa % 1; return Math.exp(-x * 13) * env(t, 0.08, d, 0.16) * (0.75 + 0.25 * ruido()); }); const o = nova(d + 0.05); for (const [f, g, q] of [[430, 1, 9], [960, 0.8, 11], [1680, 0.5, 12], [2650, 0.25, 12]]) somar(o, filtrar(pul, 'banda', (t) => f * (1 + 0.2 * (t / d)), q), 0, g); return sala(o, 0.5, 0.26); }, 0.5);
efeito('porta-fecha', 'Porta fechando', () => { const o = nova(0.6); somar(o, baque(120, 58, 0.09), 0, 1.2); somar(o, estalo(0.14, 0.02, 480), 0, 1); somar(o, cliquinho(980, 0.012), 0.028, 0.5); return sala(o, 0.4, 0.24); }, 0.75);
efeito('batidas-porta', 'Batidas na porta', () => { const o = nova(0.95); for (const [t, g] of [[0, 0.9], [0.2, 0.8], [0.4, 1]]) { somar(o, baque(260, 170, 0.035), t, g); somar(o, estalo(0.05, 0.008, 1200), t, g * 0.8); } return sala(o, 0.45, 0.26); }, 0.7);
efeito('passos', 'Passos chegando', () => { const o = nova(1.55); for (let i = 0; i < 4; i++) { const g = 0.45 + i * 0.18, t = 0.02 + i * 0.36; somar(o, baque(120, 70, 0.035), t, g); somar(o, estalo(0.07, 0.012, 700), t, g * 0.7); somar(o, estalo(0.06, 0.01, 1500), t + 0.055, g * 0.3); } return sala(o, 0.3, 0.2); }, 0.6);
efeito('rodinhas', 'Rodinhas rolando', () => { const d = 0.9; const r = gerar(d, (t) => ruido() * env(t, 0.1, d, 0.2) * (0.6 + 0.4 * Math.sin(TAU * 21 * t))); const o = filtrar(r, 'banda', 420, 0.8); somar(o, filtrar(r, 'banda', 1500, 2), 0, 0.3); return sala(o, 0.25, 0.16); }, 0.5);
efeito('ar', 'Ar comprimido', () => { const d = 0.75; const r = gerar(d, (t) => ruido() * Math.min(1, t / 0.02) * Math.exp(-Math.max(0, t - 0.36) / 0.09)); const o = filtrar(r, 'alta', (t) => 2600 - 900 * (t / d), 0.8); somar(o, baque(130, 80, 0.06), 0.4, 0.5); return sala(o, 0.2, 0.1); }, 0.42);
efeito('gota', 'Gota d’água', () => { let fa = 0; const g = gerar(0.14, (t) => { const f = 760 + 1500 * Math.min(1, t / 0.05); fa += (TAU * f) / SR; return Math.sin(fa) * Math.exp(-t / 0.026) * Math.min(1, t / 0.002); }); return sala(g, 0.6, 0.34); }, 0.5);
efeito('agua', 'Água sendo servida', () => { const d = 1.1, o = nova(d + 0.05); for (let i = 0; i < 90; i++) { const f = 420 + ale() * 900, t = ale() * d, c = 0.008 + ale() * 0.02; let fa = 0; somar(o, gerar(c * 6, (x) => { fa += (TAU * (f + 2600 * x)) / SR; return Math.sin(fa) * Math.exp(-x / c); }), t, 0.35 * ale()); } somar(o, filtrar(gerar(d, (t) => ruido() * env(t, 0.08, d, 0.2)), 'banda', 1300, 0.7), 0, 0.12); return sala(o, 0.2, 0.12); }, 0.45);
efeito('gole', 'Gole', () => { const d = 0.46, o = nova(0.86); const r = gerar(d, (t) => ruido() * env(t, 0.04, d, 0.05) * (0.55 + 0.45 * Math.sin(TAU * 27 * t + 3 * Math.sin(TAU * 5 * t)))); somar(o, filtrar(r, 'banda', (t) => 820 + 1900 * Math.pow(t / d, 1.4), 2.6), 0, 1); somar(o, filtrar(r, 'banda', (t) => 2900 + 900 * (t / d), 3), 0, 0.26); for (const [t, f, g] of [[0.56, 300, 0.8], [0.68, 240, 0.45]]) { let fa = 0; somar(o, gerar(0.1, (x) => { fa += (TAU * (f * (1 - 0.5 * Math.min(1, x / 0.06)))) / SR; return Math.sin(fa) * Math.exp(-x / 0.03) * Math.min(1, x / 0.005); }), t, g); } return o; }, 0.62);
efeito('mastiga', 'Mordida crocante', () => { const o = nova(0.5); for (const t0 of [0, 0.2, 0.33]) for (let i = 0; i < 12; i++) somar(o, estalo(0.02, 0.0025, 1500 + ale() * 3000), t0 + ale() * 0.07, 0.4 + ale() * 0.6); return o; }, 0.5);
efeito('ronco', 'Ronco leve', () => { const d = 1.4; let fa = 0; const r = gerar(d, (t) => { const f = 34 + 10 * Math.sin(TAU * 0.7 * t); fa += f / SR; return Math.exp(-(fa % 1) * 6) * ruido() * Math.pow(Math.sin(Math.PI * t / d), 1.4); }); const o = filtrar(r, 'banda', 340, 1.2); somar(o, filtrar(r, 'banda', 880, 2), 0, 0.4); return sala(o, 0.3, 0.2); }, 0.45);

// ---------- desenho animado ----------
efeito('susto', 'Susto', () => { const o = nova(0.7); somar(o, corda(76, 0.5, 0.8, 0.985, 0.12), 0, 0.8); somar(o, corda(82, 0.5, 0.8, 0.985, 0.12), 0.008, 0.8); somar(o, corda(70, 0.5, 0.7, 0.985, 0.14), 0.004, 0.6); return sala(o, 0.3, 0.2); }, 0.55);
efeito('vupt', 'Passagem rápida', () => { const d = 0.36; const r = gerar(d, (t) => ruido() * Math.pow(Math.sin(Math.PI * t / d), 1.6)); return filtrar(r, 'banda', (t) => 360 + 2300 * Math.pow(Math.sin(Math.PI * Math.min(1, t / d * 0.85)), 1.5), 1.1); }, 0.5);
efeito('vupt-curto', 'Movimento curto', () => { const d = 0.19; const r = gerar(d, (t) => ruido() * Math.pow(Math.sin(Math.PI * t / d), 1.4)); return filtrar(r, 'banda', (t) => 700 + 2600 * (t / d), 1.1); }, 0.42);
efeito('pop', 'Ícone aparecendo', () => { let fa = 0; return gerar(0.14, (t) => { const f = 330 + 780 * Math.min(1, t / 0.045); fa += (TAU * f) / SR; return Math.sin(fa) * Math.exp(-t / 0.028) * Math.min(1, t / 0.002); }); }, 0.55);
efeito('mola', 'Mola', () => { let fa = 0; const o = gerar(0.85, (t) => { const f = 190 * (1 + 0.55 * Math.exp(-3.4 * t) * Math.sin(TAU * (9 + 5 * t) * t)); fa += (TAU * f) / SR; return (Math.sin(fa) + 0.4 * Math.sin(2 * fa) + 0.2 * Math.sin(3 * fa)) * Math.exp(-t / 0.24) * Math.min(1, t / 0.003); }); return sala(o, 0.2, 0.12); }, 0.55);
efeito('brilho', 'Brilho', () => { const o = nova(1.3); [84, 88, 91, 96].forEach((n, i) => somar(o, sininho(n, 1, 0.8 - i * 0.12), i * 0.048)); return sala(o, 0.7, 0.3); }, 0.4);
efeito('reflexo', 'Luz forte', () => { const o = gerar(0.7, (t) => { let s = 0; for (const [f, v] of [[2637, 7], [3136, 9], [3951, 11], [5274, 13]]) s += Math.sin(TAU * f * (1 + 0.012 * t) * t) * (0.6 + 0.4 * Math.sin(TAU * v * t)); return s * env(t, 0.07, 0.7, 0.45) * 0.25; }); return sala(o, 0.5, 0.3); }, 0.3);
efeito('tim', 'Triângulo', () => sala(modal(1.5, [[2520, 1, 0.6], [4170, 0.6, 0.42], [6890, 0.35, 0.24], [9100, 0.15, 0.1]], 0.0006), 0.6, 0.2), 0.42);
efeito('acerto', 'Acerto', () => { const o = nova(0.9); somar(o, sininho(79, 0.7, 0.8)); somar(o, sininho(84, 0.8, 1), 0.1); return sala(o, 0.4, 0.2); }, 0.45);
efeito('erro', 'Resposta errada', () => { const o = nova(0.6); for (const t0 of [0, 0.2]) somar(o, filtrar(gerar(0.15, (t) => (((t * 165) % 1) * 2 - 1) * env(t, 0.005, 0.15, 0.03)), 'baixa', 1100), t0); return o; }, 0.4);
efeito('trombone', 'Trombone triste', () => { const o = nova(2.5); const n = [[58, 0, 0.36], [57, 0.42, 0.36], [56, 0.84, 0.36], [55, 1.26, 1.0]]; for (const [m, em, d] of n) { const f = 440 * 2 ** ((m - 69) / 12); let fa = 0; const x = gerar(d, (t) => { const vib = d > 0.5 ? 1 + 0.022 * Math.sin(TAU * 5.6 * t) * Math.min(1, t / 0.2) - 0.03 * (t / d) : 1; fa += (f * vib * (1 - 0.05 * Math.exp(-t / 0.03))) / SR; return ((fa % 1) * 2 - 1) * env(t, 0.03, d, 0.1); }); somar(o, filtrar(x, 'baixa', (t) => 500 + 1500 * Math.min(1, t / 0.07) * Math.exp(-t / 1.2), 1.4), em); } return sala(o, 0.4, 0.2); }, 0.5);
efeito('ba-dum-tss', 'Fim de piada', () => { const o = nova(1.6); somar(o, baque(230, 150, 0.09), 0, 1); somar(o, baque(170, 105, 0.11), 0.17, 1); somar(o, bumbo(), 0.38, 0.9); somar(o, filtrar(gerar(1.1, (t) => ruido() * Math.exp(-t / 0.3)), 'alta', 5200), 0.38, 0.8); return sala(o, 0.35, 0.16); }, 0.62);
efeito('grilos', 'Silêncio com grilos', () => { const o = nova(2.2); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) somar(o, gerar(0.04, (t) => Math.sin(TAU * 4350 * t) * Math.sin(Math.PI * t / 0.04)), 0.1 + r * 0.72 + i * 0.062, 0.8); return sala(o, 0.6, 0.3); }, 0.24);
efeito('risca', 'Parada brusca', () => { const d = 0.42; let fa = 0; const o = gerar(d, (t) => { const f = 900 * Math.sin(TAU * 3.1 * t + 0.6) + 1000; fa += f / SR; return (((fa % 1) * 2 - 1) * 0.5 + ruido() * 0.5) * env(t, 0.01, d, 0.08); }); return filtrar(o, 'banda', (t) => 1500 + 1100 * Math.sin(TAU * 3.1 * t), 1.1); }, 0.45);
efeito('aviso-celular', 'Aviso do celular', () => { const o = nova(0.8); somar(o, marimba(84, 0.4, 0.8)); somar(o, marimba(88, 0.5, 1), 0.12); return sala(o, 0.25, 0.14); }, 0.42);
efeito('digitar', 'Teclas do celular', () => { const o = nova(0.7); for (let i = 0; i < 7; i++) somar(o, cliquinho(2300 + ale() * 500, 0.004), i * 0.088 + ale() * 0.02, 0.6 + ale() * 0.4); return o; }, 0.34);
efeito('tensao', 'Subida de tensão', () => { const d = 1.5; const o = gerar(d, (t) => { let s = 0; for (const f of [110, 110.7, 164.8]) s += ((f * (1 + 0.35 * (t / d) ** 2) * t) % 1) * 2 - 1; return s * 0.3 * (t / d) ** 1.6; }); return filtrar(o, 'baixa', (t) => 200 + 2100 * (t / d) ** 2, 1.2); }, 0.45);

// ---------- ambientes em laço ----------
const laco = (seg: number, f: (o: Onda) => void) => { const o = nova(seg); f(o); return o; };
function chiado(seg: number, corte: number, q = 0.6) { const extra = 1; const r = filtrar(gerar(seg + extra, () => ruido()), 'baixa', corte, q), n = Math.round(seg * SR), x = Math.round(extra * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = r[i + x]; for (let i = 0; i < x; i++) { const k = i / x; o[n - x + i] = o[n - x + i] * Math.sqrt(1 - k) + r[i] * Math.sqrt(k); } return o; }
const passaro = (f: number) => { const o = nova(0.5); let fa = 0; const n = 2 + Math.floor(ale() * 3); for (let i = 0; i < n; i++) { const g = f * (0.9 + ale() * 0.3); fa = 0; somar(o, gerar(0.09, (t) => { fa += (TAU * (g + 900 * Math.sin(Math.PI * t / 0.09))) / SR; return Math.sin(fa) * Math.sin(Math.PI * t / 0.09); }), i * 0.12); } return sala(o, 0.8, 0.5); };
const ambiente = (id: string, nome: string, seg: number, f: (o: Onda) => void, nivel: number) => { semear(++semente * 977); const o = laco(seg, f); ganho(o, nivel / rms(o)); itens.push({ id, nome, tipo: 'ambiente', canais: [o] }); };
ambiente('ambiente-cozinha', 'Cozinha de dia', 14, (o) => { somarLaco(o, chiado(14, 240), 0, 1); somarLaco(o, gerar(14, (t) => 0.02 * Math.sin(TAU * 60 * t) + 0.012 * Math.sin(TAU * 120 * t))); for (const t of [1.2, 4.6, 8.1, 11.4]) somarLaco(o, passaro(3100 + ale() * 700), t, 0.02); for (const t of [6.4, 12.7]) somarLaco(o, sala(louca(2500), 0.4, 0.5), t, 0.012); }, 0.016);
ambiente('ambiente-sala', 'Sala de estar', 14, (o) => { somarLaco(o, chiado(14, 200), 0, 1); for (let i = 0; i < 14; i++) somarLaco(o, sala(cliquinho(i % 2 ? 1700 : 1450, 0.004), 0.3, 0.4), i, 0.018); }, 0.014);
ambiente('ambiente-quarto', 'Quarto tranquilo', 14, (o) => { somarLaco(o, chiado(14, 170), 0, 1); for (const t of [2.4, 9.3]) somarLaco(o, passaro(2700), t, 0.012); }, 0.011);
ambiente('ambiente-escritorio', 'Escritório em casa', 14, (o) => { somarLaco(o, chiado(14, 420), 0, 0.8); somarLaco(o, gerar(14, (t) => 0.015 * Math.sin(TAU * 100 * t))); for (let i = 0; i < 26; i++) somarLaco(o, cliquinho(1500 + ale() * 500, 0.004), 3 + ale() * 3 + (i % 2) * 5, 0.012); }, 0.014);
ambiente('ambiente-academia', 'Academia', 14, (o) => { somarLaco(o, chiado(14, 520), 0, 0.7); for (let i = 0; i < 28; i++) somarLaco(o, filtrar(bumbo(), 'baixa', 180), i * 0.5, 0.05); for (const t of [3.1, 8.8]) somarLaco(o, sala(modal(0.6, [[640, 1, 0.12], [1130, 0.6, 0.09], [1890, 0.4, 0.05]]), 0.7, 0.5), t, 0.03); }, 0.018);
ambiente('ambiente-varanda', 'Varanda', 14, (o) => { const v = chiado(14, 520); for (let i = 0; i < v.length; i++) v[i] *= 0.7 + 0.3 * Math.sin((TAU * i) / v.length * 2); somarLaco(o, v); for (let i = 0; i < 9; i++) somarLaco(o, passaro(2600 + ale() * 1600), ale() * 14, 0.03); }, 0.017);

// ---------- músicas em laço ----------
type Marca = [bat: number, midi: number | number[], v?: number, dur?: number];
function musica(id: string, nome: string, bpm: number, compassos: number, f: (tocar: (inst: (m: number, v: number, d: number) => Onda, notas: Marca[], pan?: number, g?: number) => void, percussao: (som: () => Onda, bats: number[], pan?: number, g?: number) => void, repetir: (ns: Marca[], de: number, ate: number, passo: number) => Marca[]) => void, suingue = 0) {
  semear(++semente * 977);
  const bat = 60 / bpm, seg = compassos * 4 * bat, E = nova(seg), D = nova(seg);
  const em = (b: number) => { const fr = b % 1; return (Math.floor(b) + (fr > 0.45 && fr < 0.55 ? 0.5 + suingue : fr)) * bat; };
  const por = (x: Onda, b: number, pan: number, g: number) => { const a = (pan + 1) * Math.PI / 4; somarLaco(E, x, em(b), Math.cos(a) * g); somarLaco(D, x, em(b) + 0.0004, Math.sin(a) * g); };
  f((inst, ns, pan = 0, g = 1) => { for (const [b, m, v = 1, d = 0.5] of ns) (Array.isArray(m) ? m : [m]).forEach((n, i) => por(inst(n, v, d * bat), b + i * 0.012, pan, g)); },
    (som, bats, pan = 0, g = 1) => { for (const b of bats) por(som(), b, pan, g); },
    (ns, de, ate, passo) => { const r: Marca[] = []; for (let o = de; o < ate; o += passo) for (const [b, ...x] of ns) r.push([b + o, ...x]); return r; });
  const laco2 = (x: Onda) => { const d = nova(x.length * 2 / SR); d.set(x); d.set(x, x.length); const w = sala(d, 0.7, 0.2, 0); return w.slice(x.length, x.length * 2) as Onda; };
  const L = laco2(E), R = laco2(D), n = 0.1 / Math.max(rms(L), rms(R)); ganho(L, n); ganho(R, n);
  const pk = Math.max(...[L, R].map((c) => c.reduce((a, v) => Math.max(a, Math.abs(v)), 0))); if (pk > 0.9) { ganho(L, 0.9 / pk); ganho(R, 0.9 / pk); }
  itens.push({ id, nome, tipo: 'musica', canais: [L, R] });
}
const uke = (m: number, v: number, d: number) => ganho(corda(m, 0.9, 0.62, 0.9955, d), v), pizz = (m: number, v: number, d: number) => ganho(corda(m, 0.6, 0.35, 0.982, Math.min(d, 0.22)), v);
const mar = (m: number, v: number) => marimba(m, 0.7, v), sin = (m: number, v: number) => sininho(m, 1, v), bx = (m: number, v: number) => baixo(m, 0.5, v), tec = (m: number, v: number, d: number) => { const x = teclado(m, Math.max(0.5, d + 0.5), v); return x; };
const C = [60, 64, 67, 72], Am = [57, 64, 69, 72], F = [57, 60, 65, 69], G = [59, 62, 67, 71], Dm = [57, 62, 65, 69], Em = [59, 64, 67, 71];
musica('musica-cozinha', 'Cozinha animada', 104, 8, (tocar, bate, rep) => {
  [C, Am, F, G, C, Am, Dm, G].forEach((a, i) => { const o = i * 4; tocar(uke, [[o + 0.5, a, 0.5, 0.3], [o + 1.5, a, 0.62, 0.3], [o + 2.5, a, 0.5, 0.3], [o + 3.5, a, 0.62, 0.3]], -0.35, 0.34); const b = [48, 45, 41, 43, 48, 45, 50, 43][i]; tocar(bx, [[o, b, 1], [o + 2, b + 7 > 52 ? b - 5 : b + 7, 0.8], [o + 3.5, b, 0.5]], 0, 0.62); });
  tocar(mar, [[0, 76], [0.5, 79, 0.7], [1.5, 76], [2.5, 72, 0.8], [4, 76], [4.5, 74, 0.7], [5.5, 72], [7, 69, 0.8], [8, 77], [8.5, 76, 0.7], [9.5, 72], [10.5, 69, 0.8], [12, 71], [12.5, 74, 0.7], [13.5, 79], [15, 74, 0.8], [16, 76], [16.5, 79, 0.7], [17.5, 84], [18.5, 79, 0.8], [20, 81], [20.5, 79, 0.7], [21.5, 76], [23, 72, 0.8], [24, 74], [24.5, 77, 0.7], [25.5, 74], [26.5, 69, 0.8], [28, 71], [28.5, 74, 0.7], [29.5, 71], [30.5, 67, 0.8]], 0.3, 0.42);
  bate(() => chocalho(0.5), Array.from({ length: 64 }, (_, i) => i / 2), 0.5, 0.24); bate(() => aro(0.7), Array.from({ length: 16 }, (_, i) => i * 2 + 1), -0.2, 0.16); void rep;
}, 0.07);
musica('musica-curiosa', 'Pé ante pé', 96, 8, (tocar, bate) => {
  const linhas = [[45, 52, 57, 52], [45, 52, 56, 52], [43, 50, 55, 50], [40, 47, 52, 56], [45, 52, 57, 52], [41, 48, 53, 48], [38, 45, 50, 53], [40, 47, 52, 56]];
  linhas.forEach((l, i) => tocar(pizz, l.map((m, j) => [i * 4 + j, m, j ? 0.75 : 1, 0.3] as Marca), -0.2, 0.8));
  tocar(pizz, [[0.5, 72, 0.8], [1, 76, 0.7], [2.5, 75, 0.8], [3, 76, 0.9], [4.5, 71, 0.8], [5, 76, 0.7], [6.5, 74, 0.8], [8.5, 71, 0.8], [9, 74, 0.7], [10.5, 73, 0.8], [11, 74, 0.9], [12.5, 68, 0.9], [13.5, 71, 0.8], [14.5, 74, 0.8], [16.5, 72, 0.8], [17, 76, 0.7], [18.5, 81, 0.9], [20.5, 77, 0.8], [21, 76, 0.7], [22.5, 72, 0.8], [24.5, 74, 0.8], [25, 77, 0.7], [26.5, 76, 0.8], [28.5, 71, 0.9], [29.5, 68, 0.8], [30.5, 64, 0.8]], 0.35, 0.6);
  bate(() => aro(0.6), Array.from({ length: 8 }, (_, i) => i * 4 + 3), 0.4, 0.2); bate(() => chocalho(0.4), Array.from({ length: 32 }, (_, i) => i + 0.5), 0.5, 0.16);
}, 0.05);
musica('musica-leve', 'Tarde leve', 84, 8, (tocar, bate) => {
  [[53, 60, 64, 69], [52, 59, 62, 67], [50, 57, 60, 65], [55, 59, 65, 69], [53, 60, 64, 69], [52, 59, 62, 67], [50, 57, 65, 69], [48, 55, 64, 67]].forEach((a, i) => { const o = i * 4; tocar(tec, [[o, a, 0.7, 2.6], [o + 2.5, a.slice(1), 0.42, 1.2]], -0.15, 0.3); tocar(bx, [[o, a[0] - 12, 0.9], [o + 2.5, a[0] - 12, 0.6]], 0, 0.6); });
  tocar(tec, [[1, 76, 0.6, 1], [2, 74, 0.5, 0.5], [2.5, 72, 0.6, 1], [5, 71, 0.6, 1], [6.5, 67, 0.5, 1], [9, 72, 0.6, 1], [10, 74, 0.5, 0.5], [10.5, 77, 0.6, 1], [13, 74, 0.6, 1], [14.5, 71, 0.5, 1], [17, 76, 0.6, 1], [18.5, 79, 0.6, 1], [21, 74, 0.6, 1], [22.5, 71, 0.5, 1], [25, 72, 0.6, 1], [26.5, 69, 0.5, 1], [29, 67, 0.6, 2]], 0.3, 0.32);
  bate(() => bumbo(0.8), Array.from({ length: 16 }, (_, i) => i * 2 + (i % 2 ? 0.5 : 0)), 0, 0.34); bate(() => aro(0.6), Array.from({ length: 8 }, (_, i) => [i * 4 + 1, i * 4 + 3]).flat(), 0.1, 0.16); bate(() => chocalho(0.45), Array.from({ length: 64 }, (_, i) => i / 2), 0.4, 0.15);
}, 0.08);
musica('musica-animada', 'Passo rápido', 118, 8, (tocar, bate) => {
  [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62], [57, 60, 64], [57, 60, 64], [50, 53, 57], [52, 56, 59]].forEach((a, i) => { const o = i * 4, r = a[0] - 12; tocar(uke, [[o + 0.5, a.map((n) => n + 12), 0.6, 0.18], [o + 1.5, a.map((n) => n + 12), 0.7, 0.18], [o + 2.75, a.map((n) => n + 12), 0.5, 0.14], [o + 3.5, a.map((n) => n + 12), 0.7, 0.18]], 0.3, 0.3); tocar(bx, [[o, r], [o + 0.75, r, 0.6], [o + 1.5, r + 12, 0.7], [o + 2.5, r, 0.9], [o + 3.25, r + 7, 0.6], [o + 3.5, r + 10, 0.6]], 0, 0.62); });
  tocar(mar, [[0, 81], [0.75, 79, 0.7], [1.5, 76], [4, 81], [4.75, 84, 0.8], [5.5, 81], [8, 77], [8.75, 76, 0.7], [9.5, 72], [12, 79], [12.75, 77, 0.7], [13.5, 74], [14.5, 71, 0.8], [16, 81], [16.75, 79, 0.7], [17.5, 76], [20, 84], [20.75, 81, 0.8], [21.5, 79], [24, 77], [24.75, 74, 0.7], [25.5, 77], [28, 76], [28.75, 74, 0.7], [29.5, 71], [30.5, 68, 0.8]], -0.3, 0.4);
  bate(() => bumbo(), Array.from({ length: 32 }, (_, i) => i), 0, 0.5); bate(() => palma(0.8), Array.from({ length: 16 }, (_, i) => i * 2 + 1), 0.1, 0.26); bate(() => chocalho(0.5), Array.from({ length: 64 }, (_, i) => i / 2 + 0.25), 0.5, 0.18);
});
musica('musica-caixinha', 'Fundo delicado', 90, 8, (tocar) => {
  [C, Em, F, G, Am, Em, Dm, G].forEach((a, i) => { const o = i * 4; tocar(sin, [[o, a[0] + 12, 0.6], [o + 0.5, a[2] + 12, 0.45], [o + 1, a[1] + 12, 0.45], [o + 1.5, a[3] + 12, 0.5], [o + 2, a[2] + 12, 0.45], [o + 2.5, a[1] + 12, 0.4], [o + 3, a[3] + 12, 0.45], [o + 3.5, a[2] + 12, 0.4]], i % 2 ? 0.25 : -0.25, 0.42); tocar(tec, [[o, a.slice(0, 3), 0.5, 3.4]], 0, 0.26); tocar(bx, [[o, a[0] - 12, 0.7]], 0, 0.45); });
});

// ---------- gravação ----------
const catalogo = itens.map((it) => {
  const arq = `${it.id}.flac`;
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'wav', '-i', 'pipe:0', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-compression_level', '12', path.join(destino, arq)], { input: escreverWav(it.canais) });
  if (r.status) throw new Error(`${it.id}: ${r.stderr}`);
  return { id: it.id, nome: it.nome, tipo: it.tipo, arquivo: arq, duracao: +(it.canais[0].length / SR).toFixed(3) };
});
fs.writeFileSync(path.join(raiz, 'motor/sons.json'), `${JSON.stringify(catalogo, null, 1)}\n`);
const tot = fs.readdirSync(destino).reduce((a, f) => a + fs.statSync(path.join(destino, f)).size, 0);
console.log(`${catalogo.length} sons, ${(tot / 1e6).toFixed(1)} MB`);
