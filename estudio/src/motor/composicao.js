/* Composição: o documento do projeto. JSON puro, sem objetos do Three.js nem arquivos. */
import { novoId, limitar } from '../base/nucleo.js';
import { padraoMod } from './animador.js';

/* k: quanto da largura do 16:9 continua visível. A câmera e a quebra do texto usam o mesmo fator. */
export const FORMATOS = {
  h: { nome: 'Horizontal', prop: '16:9', W: 1920, H: 1080, k: 1, uso: 'YouTube, site, TV' },
  v: { nome: 'Vertical', prop: '9:16', W: 1080, H: 1920, k: 0.5, uso: 'Reels, Stories, TikTok' },
  q: { nome: 'Quadrado', prop: '1:1', W: 1080, H: 1080, k: 0.72, uso: 'Feed' },
  r: { nome: 'Retrato', prop: '4:5', W: 1080, H: 1350, k: 0.62, uso: 'Feed do Instagram' },
};
/* Paleta: a = principal, b = segunda, c = terceira, t = claro/texto, f = fundo, g = segundo tom do fundo. */
export const PALETA = { a: '#2fe0f5', b: '#8b5cf6', c: '#ff5fa2', t: '#f4f6fb', f: '#07080c', g: '#141826' };
export const NOMES_COR = { a: 'Principal', b: 'Secundária', c: 'Detalhe', t: 'Texto', f: 'Fundo', g: 'Fundo, 2º tom' };

export const ordenar = ks => ks.sort((a, b) => a.t - b.t);
export const paraTrilhas = (t = {}) => Object.fromEntries(Object.entries(t).map(([k, ks]) => [k, ordenar(ks.map(q => (Array.isArray(q) ? { t: q[0], v: q[1], e: q[2] || 'power2.out' } : { ...q })))]));
export function novaCamada(tipo, nome, props = {}, trilhas = {}, extra = {}) {
  const { mods = [], ...r } = extra, resto = Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined)); // um ajuste vazio não apaga o padrão
  return { id: novoId(), tipo, nome, ini: 0, fim: 0, visivel: true, trava: false, pai: null, props, trilhas: paraTrilhas(trilhas), layout: {}, ...resto,
    mods: mods.map(m => (Array.isArray(m) ? { id: novoId(), tipo: m[0], ...padraoMod(m[0]), ...m[1] } : m)) };
}
export function novaComposicao(o = {}) {
  return { v: 2, id: novoId(), nome: 'Sem título', formato: 'h', fps: 30, duracao: 6, paleta: { ...PALETA, ...o.paleta }, marca: null, musica: null, marcadores: [], camadas: [], criado: Date.now(), ...o, ...(o.paleta ? { paleta: { ...PALETA, ...o.paleta } } : {}) };
}

/** Atalho para escrever cenas e templates. As camadas entram na ordem da timeline; `pai` pode ser o nome de outra camada. */
export function montar(op, fn) {
  const c = novaComposicao(op), por = new Map();
  const poe = (tipo, nome, props, trilhas, extra = {}) => {
    const k = novaCamada(tipo, nome, props, trilhas, { ...extra, ini: extra.ini || 0, fim: extra.fim ?? c.duracao });
    if (typeof k.pai === 'string') k.pai = por.get(k.pai) || null;
    por.set(nome, k.id); c.camadas.push(k); return k;
  };
  fn({ comp: c, poe, amb: (p, t, e) => poe('ambiente', 'Ambiente e efeitos', p, t, e), cam: (p, t, e) => poe('camera', e?.nome || 'Câmera', p, t, e), luz: (n, p, t, e) => poe('luz', n, p, t, e) });
  return c;
}

export function duplicarCamada(c) { const n = structuredClone(c); n.id = novoId(); n.nome = c.nome + ' (cópia)'; n.mods.forEach(m => { m.id = novoId(); }); return n; }
export function duplicarComposicao(c, nome) { return { ...structuredClone(c), id: novoId(), nome: nome || c.nome + ' (cópia)', criado: Date.now() }; }

/** Aplica f(tempo absoluto) a trechos, keyframes e marcadores. */
export function remapear(c, f) {
  for (const k of c.camadas) {
    const ini = k.ini;
    for (const ks of Object.values(k.trilhas)) ks.forEach(q => { q.t = +(f(ini + q.t) - f(ini)).toFixed(4); });
    k.ini = +f(ini).toFixed(4); k.fim = +Math.max(k.ini + 0.05, f(k.fim)).toFixed(4);
  }
  c.marcadores.forEach(m => { m.t = +f(m.t).toFixed(4); });
}
/** Muda a duração preservando a entrada e a saída: só o meio estica. Se ficar curto demais, comprime tudo por igual. */
export function mudarDuracao(c, nova) {
  const D = c.duracao, p = c.protegido || { ini: Math.min(2, D * 0.35), fim: Math.min(1, D * 0.15) };
  if (Math.abs(nova - D) < 1e-6) return;
  if (nova <= p.ini + p.fim + 0.2) { remapear(c, t => t * nova / D); if (c.protegido) c.protegido = { ini: p.ini * nova / D, fim: p.fim * nova / D }; }
  else { const a = p.ini, z = D - p.fim, e = (nova - p.ini - p.fim) / Math.max(0.01, z - a); remapear(c, t => (t <= a ? t : t >= z ? t + nova - D : a + (t - a) * e)); }
  c.duracao = +nova.toFixed(4);
}
/** Acelera ou desacelera tudo, inclusive o movimento contínuo. */
export function mudarVelocidade(c, fator) {
  remapear(c, t => t / fator); c.duracao = +(c.duracao / fator).toFixed(4);
  if (c.protegido) c.protegido = { ini: c.protegido.ini / fator, fim: c.protegido.fim / fator };
  c.ritmo = +((c.ritmo || 1) * fator).toFixed(4);
}
/** Acrescenta ou troca um keyframe. Keyframes a menos de meio quadro são o mesmo. */
export function porChave(camada, prop, t, v, e, fps = 30) {
  const ks = camada.trilhas[prop] || (camada.trilhas[prop] = []), i = ks.findIndex(k => Math.abs(k.t - t) < 0.5 / fps);
  if (i >= 0) { ks[i].v = v; if (e) ks[i].e = e; } else { ks.push({ t: +Math.max(0, t).toFixed(4), v, e: e || 'power2.inOut' }); ordenar(ks); }
}
export function tirarChave(camada, prop, i) { const ks = camada.trilhas[prop]; if (!ks) return; ks.splice(i, 1); if (!ks.length) delete camada.trilhas[prop]; }

/* Só arquivos guardados no navegador, exemplos e imagens embutidas: um projeto recebido de fora não pode buscar nada na internet. */
const midiaSegura = v => typeof v === 'string' && /^(m:[\w-]+|demo:[\w-]+|data:image\/[\w+.-]+[;,].*)?$/s.test(v);
/** O valor serve para o campo? Quem não serve volta ao padrão. */
function serve(f, v) {
  if (!f) return false; if (f.tipo === 'num') return Number.isFinite(v); if (f.tipo === 'cor') return typeof v === 'string' && /^(#[0-9a-f]{6}|@[abctfg]([+-]\d+)?)$/i.test(v); if (f.tipo === 'sim') return typeof v === 'boolean'; if (f.tipo === 'opcao') return f.op.some(o => o[0] === v); if (f.tipo === 'midia') return midiaSegura(v);
  if (f.tipo === 'cena2d') return v === null || (typeof v === 'object' && typeof v.tipo === 'string' && !JSON.stringify(v).match(/"(https?:)?\/\//i)); return typeof v === 'string';
}
/** Confere e corrige um projeto vindo de arquivo ou de versão anterior. Lança erro se não for um projeto. */
export function validar(d, tipos) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.camadas)) throw new Error('Este arquivo não é um projeto do Motion Studio X.');
  const c = novaComposicao(d), ids = new Set();
  c.formato = FORMATOS[c.formato] ? c.formato : 'h'; c.fps = [24, 25, 30, 50, 60].includes(+c.fps) ? +c.fps : 30; c.duracao = limitar(+c.duracao || 6, 0.5, 600);
  c.marcadores = Array.isArray(c.marcadores) ? c.marcadores.filter(m => Number.isFinite(m.t)) : [];
  c.camadas = d.camadas.filter(k => k && tipos[k.tipo]).map(k => {
    const n = { ...novaCamada(k.tipo, String(k.nome || k.tipo)), ...k, props: Object.fromEntries(Object.entries(k.props || {}).filter(([p, v]) => serve(tipos[k.tipo].porId.get(p), v))), trilhas: {}, mods: (Array.isArray(k.mods) ? k.mods : []).filter(m => m && typeof m.tipo === 'string' && Object.values(m).every(v => typeof v !== 'number' || Number.isFinite(v))), layout: k.layout && typeof k.layout === 'object' ? k.layout : {} };
    if (!n.id || ids.has(n.id)) n.id = novoId(); ids.add(n.id);
    n.ini = limitar(+n.ini || 0, 0, c.duracao); n.fim = Number.isFinite(+n.fim) && +n.fim > n.ini ? +n.fim : c.duracao;
    for (const [p, ks] of Object.entries(k.trilhas || {})) { const f = tipos[k.tipo].porId.get(p); if (!f || f.fixo) continue; const ok = (Array.isArray(ks) ? ks : []).filter(q => q && Number.isFinite(q.t) && serve(f, q.v)); if (ok.length) n.trilhas[p] = ordenar(ok.map(q => ({ t: q.t, v: q.v, e: q.e || 'power2.out' }))); }
    return n;
  });
  for (const [q, v] of Object.entries(PALETA)) if (!/^#[0-9a-f]{6}$/i.test(c.paleta[q])) c.paleta[q] = v; if (c.marca && !midiaSegura(c.marca.logo || '')) c.marca = { ...c.marca, logo: '' }; if (c.musica && !/^m:/.test(c.musica.ref || '')) c.musica = null; c.nome = String(c.nome || 'Sem título').slice(0, 200);
  c.camadas.forEach(k => { if (k.pai && (!ids.has(k.pai) || k.pai === k.id)) k.pai = null; });
  return c;
}
