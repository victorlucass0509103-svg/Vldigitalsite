// O plano de áudio diz o que toca, quando e com que volume. A prévia agenda este plano; a exportação soma este plano.
import type { Cena, Projeto, TrilhaId, Versao } from './tipos.ts';
import { limitar1 } from './audio.ts';
import { mapaMidias } from './quadro-midias.ts';
import { montagem, tempoDoEfeito } from './tempo.ts';

export type Fonte = { tipo: 'midia'; id: string } | { tipo: 'som'; id: string };
export interface EventoAudio {
  fonte: Fonte;
  trilha: TrilhaId;
  /** Início no vídeo, em segundos. */
  em: number;
  /** Ponto do arquivo em que começa. */
  corteDe: number;
  duracao: number;
  laco: boolean;
  /** Ganho ao longo do evento: pares [segundos desde o início, ganho]. */
  pontos: [number, number][];
  entrada: number;
  saida: number;
}
export interface PlanoAudio { duracao: number; eventos: EventoAudio[] }

/** Cauda da voz depois do fim marcado: garante a última sílaba. */
export const CAUDA_VOZ = 0.12;
/** Ganho geral antes do limitador, igual na prévia e no arquivo. */
export const MESTRE = 1.3;
const ABAIXA = 0.42, RAMPA = 0.18;

export function ganhoEm(e: EventoAudio, t: number): number {
  const p = e.pontos, x = t - e.em;
  let g = p[0]?.[1] ?? 0;
  for (let i = 1; i < p.length; i++) { if (x <= p[i][0]) { const [t0, g0] = p[i - 1], [t1, g1] = p[i]; return t1 > t0 ? g0 + ((g1 - g0) * Math.max(0, x - t0)) / (t1 - t0) : g1; } g = p[i][1]; }
  return g;
}

/** O som do clipe se cala só enquanto toca uma fala regravada por cima dele. */
function calar(c: Cena, g: number, d: number): [number, number][] {
  const pontos: [number, number][] = [[0, g]], R = 0.05;
  for (const f of [...c.falas].sort((a, b) => a.inicio - b.inicio)) {
    if (f.origem === 'clipe' || !f.midiaId || f.inicio >= d) continue;
    const a = Math.max(0, f.inicio - 0.04), b = Math.min(d, f.inicio + f.duracao + CAUDA_VOZ), u = pontos[pontos.length - 1];
    if (pontos.length > 1 && a - u[0] < R * 2) pontos.splice(-2, 2); else if (a > 0) pontos.push([Math.max(0, a - R), g], [a, 0]); else pontos[0] = [0, 0];
    pontos.push([b, 0], [b + R, g]);
  }
  return pontos;
}

export function planoDeAudio(pr: Projeto, v: Versao): PlanoAudio {
  const { cenas, duracao } = montagem(v), ms = mapaMidias(pr.midias), eventos: EventoAudio[] = [];
  const vol = (t: TrilhaId) => (v.trilhas[t].mudo ? 0 : v.trilhas[t].volume);
  const falas: [number, number][] = [];
  const ambientes: { id: string; de: number; ate: number }[] = [];
  for (const c of cenas) {
    const { cena } = c;
    if (cena.visual.tipo === 'clipe') {
      const m = ms.get(cena.visual.midiaId), g = cena.visual.volume * vol('voz');
      if (m?.temAudio && g > 0) {
        const d = Math.min(cena.duracao, Math.max(0, (m.duracao ?? cena.duracao) - cena.visual.de));
        eventos.push({ fonte: { tipo: 'midia', id: m.id }, trilha: 'voz', em: c.inicio, corteDe: cena.visual.de, duracao: d, laco: false, pontos: calar(cena, g, d), entrada: 0.012, saida: 0.012 });
        falas.push([c.inicio, c.inicio + d]);
      }
    }
    for (const f of cena.falas) {
      const g = f.volume * vol('voz'), m = f.midiaId ? ms.get(f.midiaId) : undefined;
      if (!m || f.origem === 'clipe' || g <= 0) continue;
      const de = f.corteDe ?? 0, em = c.inicio + f.inicio, sobra = Math.max(0, (m.duracao ?? de + f.duracao) - de - f.duracao);
      eventos.push({ fonte: { tipo: 'midia', id: m.id }, trilha: 'voz', em, corteDe: de, duracao: f.duracao + (f.continua ? 0 : Math.min(CAUDA_VOZ, sobra)), laco: false, pontos: [[0, g]], entrada: 0.004, saida: f.continua ? 0 : 0.03 });
      falas.push([em, em + f.duracao]);
    }
    for (const e of cena.efeitos) {
      const g = e.volume * vol('efeitos'), em = tempoDoEfeito(cena, e); if (g <= 0 || em < 0 || em > cena.duracao) continue;
      eventos.push({ fonte: { tipo: 'som', id: e.som }, trilha: 'efeitos', em: c.inicio + em, corteDe: 0, duracao: Infinity, laco: false, pontos: [[0, g]], entrada: 0, saida: 0 });
    }
    const u = ambientes[ambientes.length - 1];
    if (cena.ambiente && cena.visual.tipo !== 'clipe') { if (u && u.id === cena.ambiente && Math.abs(u.ate - c.inicio) < 1e-6) u.ate = c.fim; else ambientes.push({ id: cena.ambiente, de: c.inicio, ate: c.fim }); }
  }
  // frase dividida entre duas cenas: a emenda não pode ter rampa nem repetição
  const vz = eventos.filter((e) => e.trilha === 'voz').sort((x, y) => x.em - y.em);
  for (let i = 1; i < vz.length; i++) { const p = vz[i - 1], q = vz[i]; if (p.fonte.id === q.fonte.id && Math.abs(p.em + p.duracao - q.em) < 1e-3 && Math.abs(p.corteDe + p.duracao - q.corteDe) < 1e-3) { p.saida = 0; q.entrada = 0; } }
  // a gravação ambiente já vem baixa; o volume da trilha é relativo a ela
  if (vol('ambiente') > 0) for (const a of ambientes) eventos.push({ fonte: { tipo: 'som', id: a.id }, trilha: 'ambiente', em: a.de, corteDe: 0, duracao: a.ate - a.de, laco: true, pontos: [[0, vol('ambiente') * 2]], entrada: 0.2, saida: 0.2 });
  if (v.musica && vol('musica') > 0 && duracao > 0) {
    const g = vol('musica'), juntas: [number, number][] = [];
    for (const [a, b] of falas.sort((x, y) => x[0] - y[0])) { const u = juntas[juntas.length - 1]; if (u && a - u[1] < 0.55) u[1] = Math.max(u[1], b); else juntas.push([a, b]); }
    const pontos: [number, number][] = [[0, juntas[0]?.[0] < RAMPA ? g * ABAIXA : g]];
    for (const [a, b] of juntas) pontos.push([Math.max(0, a - RAMPA), g], [a, g * ABAIXA], [b, g * ABAIXA], [b + RAMPA * 1.8, g]);
    pontos.sort((x, y) => x[0] - y[0]);
    eventos.push({ fonte: v.musica.startsWith('midia:') ? { tipo: 'midia', id: v.musica.slice(6) } : { tipo: 'som', id: v.musica }, trilha: 'musica', em: 0, corteDe: 0, duracao, laco: true, pontos, entrada: 0.12, saida: Math.min(0.9, duracao / 4) });
  }
  return { duracao, eventos };
}

/** Soma o plano em estéreo. `carregar` devolve um ou dois canais na taxa pedida. */
export function mixar(plano: PlanoAudio, carregar: (f: Fonte) => Float32Array[] | null, sr: number): [Float32Array, Float32Array] {
  const N = Math.round(plano.duracao * sr), L = new Float32Array(N), R = new Float32Array(N);
  for (const e of plano.eventos) {
    const canais = carregar(e.fonte);
    if (!canais?.length || !canais[0].length) continue;
    const a = canais[0], b = canais[1] ?? a, ini = Math.round(e.em * sr), c0 = Math.round(e.corteDe * sr);
    const dispon = e.laco ? Infinity : a.length - c0, n = Math.min(N - ini, Math.round(Math.min(e.duracao, 1e6) * sr), dispon);
    const ent = Math.round(e.entrada * sr), sai = Math.round(e.saida * sr);
    let p = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      while (p < e.pontos.length - 1 && e.pontos[p + 1][0] <= t) p++;
      const q = e.pontos[p + 1], [t0, g0] = e.pontos[p];
      let g = q && q[0] > t0 ? g0 + ((q[1] - g0) * Math.max(0, t - t0)) / (q[0] - t0) : g0;
      if (i < ent) g *= i / ent;
      if (n - i <= sai) g *= (n - i) / sai;
      const k = e.laco ? (c0 + i) % a.length : c0 + i, j = ini + i;
      if (j < 0) continue;
      L[j] += a[k] * g; R[j] += b[k] * g;
    }
  }
  for (let i = 0; i < N; i++) { L[i] = limitar1(L[i] * MESTRE); R[i] = limitar1(R[i] * MESTRE); }
  return [L, R];
}
