// O coração da interface: projeto aberto, desfazer e refazer, salvamento automático e avisos.
import type { Midia, Preferencias, Produto, Projeto, Versao } from '../../../motor/tipos.ts';
import type { Resultado } from '../../../motor/edicao.ts';
import { novoId, projetoVazio } from '../../../motor/padroes.ts';
import { ErroApi, SEM_CODIGO, api, ouvintesDeFalha } from './api.ts';
import { esquecer, guardar, recuperar } from './guardado.ts';
import { Loja, criarUso } from './loja.ts';

export type TelaId = 'pedido' | 'ficha' | 'versoes' | 'editor';
export type PainelId = 'cena' | 'falas' | 'legendas' | 'som' | 'pedir';
export type Gravacao = 'novo' | 'salvo' | 'pendente' | 'salvando' | 'offline' | 'codigo' | 'conflito';
export type Janela =
  | { tipo: 'projetos' } | { tipo: 'vozes' } | { tipo: 'copias' } | { tipo: 'fila' } | { tipo: 'comandos' }
  | { tipo: 'exportar'; versoes: string[] } | { tipo: 'assistir'; versaoId: string }
  | { tipo: 'gravar-voz'; falaId: string } | { tipo: 'gravar-video'; cenaId: string }
  | { tipo: 'recorte'; produtoId: string; midiaId: string } | { tipo: 'ponto'; produtoId: string; funcaoId: string }
  | { tipo: 'midias'; para: 'cena' | 'demonstracao'; cenaId?: string; produtoId?: string; funcaoId?: string }
  | { tipo: 'continuo'; midiaId: string; cenas: string[] };
export interface Aviso { id: string; texto: string; tipo: 'ok' | 'alerta' | 'erro'; acao?: { rotulo: string; fazer: () => void } }
export interface Envio { id: string; nome: string; progresso: number; etapa: 'enviando' | 'preparando' }
interface Nucleo { produtos: Produto[]; versoes: Versao[]; preferencias: Preferencias; versaoAberta: string | null }
interface Passo { rotulo: string; antes: Nucleo; depois: Nucleo; junta?: string; em: number }

export interface Estado {
  projeto: Projeto; revisao: number; noDisco: boolean; gravacao: Gravacao; carregando: boolean; tela: TelaId;
  passado: Passo[]; futuro: Passo[];
  cenaId: string | null; falaId: string | null; painel: PainelId; gaveta: boolean; guias: boolean; janela: Janela | null; vozDoSistema: boolean;
  avisos: Aviso[]; envios: Envio[];
}
const inicial = projetoVazio();
export const loja = new Loja<Estado>({ projeto: inicial, revisao: 0, noDisco: false, gravacao: 'novo', carregando: false, tela: 'pedido', passado: [], futuro: [], cenaId: null, falaId: null, painel: 'cena', gaveta: false, guias: false, janela: null, vozDoSistema: false, avisos: [], envios: [] });
export const usar = criarUso(loja);
export const versaoDe = (e: Estado, id = e.projeto.versaoAberta) => e.projeto.versoes.find((v) => v.id === id);
export const abrirJanela = (janela: Janela | null) => loja.mudar({ janela });

// ---------- avisos ----------
export function avisar(texto: string, tipo: Aviso['tipo'] = 'ok', acao?: Aviso['acao']) {
  const id = novoId('av'); loja.mudar((e) => ({ avisos: [...e.avisos.filter((a) => a.texto !== texto).slice(-2), { id, texto, tipo, acao }] }));
  setTimeout(() => tirarAviso(id), tipo === 'ok' ? 4200 : 8000);
}
export const tirarAviso = (id: string) => loja.mudar((e) => ({ avisos: e.avisos.filter((a) => a.id !== id) }));
export const falhou = (e: unknown) => avisar((e as Error).message || 'Algo deu errado.', 'erro');

// ---------- edição com desfazer ----------
const nucleo = (p: Projeto): Nucleo => ({ produtos: p.produtos, versoes: p.versoes, preferencias: p.preferencias, versaoAberta: p.versaoAberta });
/** Muda o projeto e cria um passo de desfazer. `junta` agrupa ajustes seguidos do mesmo controle. */
export function editar(rotulo: string, f: (p: Projeto) => Projeto, op: { junta?: string } = {}) {
  const e = loja.estado, p = f(e.projeto); if (p === e.projeto) return;
  const agora = Date.now(), u = e.passado[e.passado.length - 1], une = !!op.junta && u?.junta === op.junta && agora - u.em < 1500 && !e.futuro.length;
  const passo: Passo = une ? { ...u, depois: nucleo(p), em: agora } : { rotulo, antes: nucleo(e.projeto), depois: nucleo(p), junta: op.junta, em: agora };
  loja.mudar({ projeto: p, passado: [...(une ? e.passado.slice(0, -1) : e.passado.slice(-199)), passo], futuro: [] }); agendar();
}
/** Mudanças que não entram no desfazer: texto do pedido, mídias que chegaram, versão aberta. */
export function anotar(f: (p: Projeto) => Projeto) { const p = f(loja.estado.projeto); if (p === loja.estado.projeto) return; loja.mudar({ projeto: p }); agendar(); }
/** Mudança que vale também para os passos do desfazer: a voz gerada continua lá quando a pessoa volta um ajuste. */
export function emTodaHistoria(versaoId: string, f: (v: Versao) => Versao) {
  const feito = new Map<Versao, Versao>(), v = (x: Versao) => { if (x.id !== versaoId) return x; let r = feito.get(x); if (!r) { r = f(x); feito.set(x, r); } return r; }, n = (x: Nucleo): Nucleo => ({ ...x, versoes: x.versoes.map(v) });
  loja.mudar((e) => ({ projeto: { ...e.projeto, versoes: e.projeto.versoes.map(v) }, passado: e.passado.map((p) => ({ ...p, antes: n(p.antes), depois: n(p.depois) })), futuro: e.futuro.map((p) => ({ ...p, antes: n(p.antes), depois: n(p.depois) })) })); agendar();
}
function voltarPara(n: Nucleo) { loja.mudar((e) => ({ projeto: { ...e.projeto, ...n, versaoAberta: n.versoes.some((v) => v.id === e.projeto.versaoAberta) ? e.projeto.versaoAberta : n.versoes.some((v) => v.id === n.versaoAberta) ? n.versaoAberta : n.versoes[0]?.id ?? null } })); const e = loja.estado; if (e.tela === 'editor' && !versaoDe(e)) loja.mudar({ tela: 'versoes' }); agendar(); }
export function desfazer(): boolean { const e = loja.estado, u = e.passado[e.passado.length - 1]; if (!u) return false; loja.mudar({ passado: e.passado.slice(0, -1), futuro: [...e.futuro, u] }); voltarPara(u.antes); avisar(`Desfeito: ${u.rotulo}`); return true; }
export function refazer(): boolean { const e = loja.estado, u = e.futuro[e.futuro.length - 1]; if (!u) return false; loja.mudar({ futuro: e.futuro.slice(0, -1), passado: [...e.passado, { ...u, junta: undefined }] }); voltarPara(u.depois); avisar(`Refeito: ${u.rotulo}`); return true; }

export const trocarVersao = (p: Projeto, v: Versao): Projeto => ({ ...p, versoes: p.versoes.map((x) => (x.id === v.id ? v : x)) });
/** Aplica uma operação na versão aberta. O aviso da operação aparece para a pessoa. */
export function naVersao(rotulo: string, f: (v: Versao) => Resultado, op: { junta?: string; versaoId?: string; calado?: boolean } = {}): Resultado | null {
  const v = versaoDe(loja.estado, op.versaoId ?? loja.estado.projeto.versaoAberta); if (!v) return null;
  const r = f(v); if (r.versao !== v) editar(rotulo, (p) => trocarVersao(p, r.versao), op);
  if (r.aviso && !op.calado) avisar(r.aviso, r.versao === v ? 'alerta' : 'ok');
  if (r.versao !== v || !r.aviso) { const m: Partial<Estado> = {}; if (r.cenaId) m.cenaId = r.cenaId; if (r.falaId) m.falaId = r.falaId; if (Object.keys(m).length) loja.mudar(m); }
  return r;
}
export const editarProduto = (id: string, rotulo: string, f: (p: Produto) => Produto, junta?: string) => editar(rotulo, (pr) => ({ ...pr, produtos: pr.produtos.map((x) => (x.id === id ? f(x) : x)) }), { junta });

// ---------- salvamento ----------
let relogio: ReturnType<typeof setTimeout> | undefined, gravando: Promise<void> | null = null, tentativa: ReturnType<typeof setTimeout> | undefined;
const temConteudo = (p: Projeto) => !!(p.nome.trim() || p.pedido?.trim() || p.midias.length || p.versoes.length || p.produtos.length);
function agendar() {
  const e = loja.estado; if (!e.noDisco && !temConteudo(e.projeto)) return;
  if (e.gravacao !== 'conflito') loja.mudar({ gravacao: e.gravacao === 'offline' || e.gravacao === 'codigo' ? e.gravacao : 'pendente' });
  void guardar({ id: e.projeto.id, projeto: loja.estado.projeto, revisao: e.revisao, pendente: true, em: Date.now() });
  clearTimeout(relogio); relogio = setTimeout(() => void gravar(), 450);
}
export async function gravar(): Promise<void> {
  clearTimeout(relogio); if (gravando) { await gravando; if (loja.estado.gravacao === 'pendente') return gravar(); return; }
  const e = loja.estado, p = e.projeto; if (e.gravacao === 'conflito' || (!e.noDisco && !temConteudo(p))) return;
  loja.mudar({ gravacao: 'salvando' });
  gravando = (async () => {
    try {
      const r = e.noDisco ? await api<{ revisao: number }>('PUT', `/api/projetos/${p.id}?base=${e.revisao}`, p) : await api<{ revisao: number }>('POST', '/api/projetos', p);
      const depois = loja.estado; if (depois.projeto.id !== p.id) return;
      const igual = depois.projeto === p; loja.mudar({ revisao: r.revisao, noDisco: true, gravacao: igual ? 'salvo' : 'pendente' });
      void guardar({ id: p.id, projeto: depois.projeto, revisao: r.revisao, pendente: !igual, em: Date.now() }); escreverEndereco();
    } catch (x) {
      if (loja.estado.projeto.id !== p.id) return; const c = (x as ErroApi).codigo;
      if (c === 409) loja.mudar({ gravacao: 'conflito' });
      else if (c === 401) loja.mudar({ gravacao: 'codigo' });
      else { if (loja.estado.gravacao !== 'offline' && c !== 0) falhou(x); loja.mudar({ gravacao: 'offline' }); clearTimeout(tentativa); tentativa = setTimeout(() => void gravar(), 3000); }
    }
  })();
  try { await gravando; } finally { gravando = null; }
  if (loja.estado.gravacao === 'pendente') { clearTimeout(relogio); relogio = setTimeout(() => void gravar(), 200); }
}
export async function garantirNoDisco() { if (!loja.estado.noDisco || loja.estado.gravacao !== 'salvo') await gravar(); if (!loja.estado.noDisco) { // projeto ainda sem conteúdo: cria a pasta para receber arquivos
    const p = loja.estado.projeto, r = await api<{ revisao: number }>('POST', '/api/projetos', p); loja.mudar({ revisao: r.revisao, noDisco: true, gravacao: 'salvo' }); escreverEndereco(); } if (loja.estado.gravacao === 'codigo') throw new ErroApi(401, SEM_CODIGO); if (loja.estado.gravacao === 'offline') throw new ErroApi(0, 'O programa do editor está fechado. Abra o INICIAR.bat outra vez.'); }
/** Guarda uma cópia recuperável antes de mudanças grandes. */
export async function copiaDeSeguranca(motivo: string) { const p = loja.estado.projeto; try { await garantirNoDisco(); await api('POST', `/api/projetos/${p.id}/copias`, { motivo, projeto: p }); } catch (e) { if ((e as ErroApi).codigo !== 0) falhou(e); } }
export async function resolverConflito(escolha: 'minha' | 'outra') {
  const e = loja.estado, id = e.projeto.id;
  try {
    if (escolha === 'outra') { await api('POST', `/api/projetos/${id}/copias`, { motivo: 'Mudanças descartadas desta janela', projeto: e.projeto }); await abrirProjeto(id, true); return; }
    const d = await api<Projeto & { revisao: number }>('GET', `/api/projetos/${id}`); await api('POST', `/api/projetos/${id}/copias`, { motivo: 'Mudanças da outra janela', projeto: d }); loja.mudar({ revisao: d.revisao, gravacao: 'pendente' }); await gravar();
  } catch (x) { falhou(x); }
}

// ---------- abrir ----------
function usarProjeto(p: Projeto & { revisao?: number }, op: { tela?: TelaId; noDisco: boolean; gravacao: Gravacao }) {
  const { revisao = 0, ...limpo } = p, v = limpo.versoes.find((x) => x.id === limpo.versaoAberta) ?? limpo.versoes[0];
  loja.mudar({ projeto: { ...limpo, versaoAberta: v?.id ?? null }, revisao, noDisco: op.noDisco, gravacao: op.gravacao, passado: [], futuro: [], cenaId: v?.cenas[0]?.id ?? null, falaId: null, janela: null, gaveta: false, carregando: false, tela: op.tela ?? (limpo.versoes.length ? 'versoes' : limpo.produtos.length ? 'ficha' : 'pedido') });
  escreverEndereco(); aoAbrir.forEach((f) => f());
}
export const aoAbrir: (() => void)[] = [];
export async function sairDoAtual() { if (['pendente', 'salvando'].includes(loja.estado.gravacao)) await gravar(); }
export async function abrirVazio() { await sairDoAtual(); usarProjeto(projetoVazio(), { noDisco: false, gravacao: 'novo', tela: 'pedido' }); }
export async function abrirProjeto(id: string, descartarLocal = false, tela?: TelaId) {
  await (descartarLocal ? Promise.resolve() : sairDoAtual()); loja.mudar({ carregando: true });
  try {
    const local = descartarLocal ? undefined : await recuperar(id); let p: (Projeto & { revisao: number }) | null = null;
    try { p = await api<Projeto & { revisao: number }>('GET', `/api/projetos/${id}`); } catch (e) { if (!local || ![0, 404].includes((e as ErroApi).codigo)) throw e; }
    if (local?.pendente && (!p || p.revisao === local.revisao)) { usarProjeto({ ...local.projeto, revisao: local.revisao } as Projeto, { noDisco: !!p, gravacao: 'pendente', tela }); avisar('Recuperei mudanças que ainda não tinham sido gravadas.'); void gravar(); return; }
    if (!p) throw new ErroApi(404, 'Projeto não encontrado.'); if (descartarLocal) void esquecer(id); usarProjeto(p, { noDisco: true, gravacao: 'salvo', tela });
  } catch (e) { loja.mudar({ carregando: false }); throw e; }
}
export async function abrirExemplo() { await sairDoAtual(); loja.mudar({ carregando: true }); try { usarProjeto(await api<Projeto & { revisao: number }>('POST', '/api/exemplo'), { noDisco: true, gravacao: 'salvo', tela: 'editor' }); } catch (e) { loja.mudar({ carregando: false }); falhou(e); } }
export function abrirImportado(p: Projeto) { usarProjeto(p, { noDisco: true, gravacao: 'salvo' }); }
export function irPara(tela: TelaId, versaoId?: string) {
  const e = loja.estado, v = versaoId ? e.projeto.versoes.find((x) => x.id === versaoId) : versaoDe(e);
  if (versaoId && versaoId !== e.projeto.versaoAberta) anotar((p) => ({ ...p, versaoAberta: versaoId }));
  loja.mudar({ tela, gaveta: false, ...(versaoId ? { cenaId: v?.cenas[0]?.id ?? null, falaId: null } : {}) }); escreverEndereco(); if (tela !== e.tela) window.scrollTo(0, 0);
}
export function escreverEndereco() { const e = loja.estado, a = e.noDisco ? `#/${e.projeto.id}/${e.tela}` : '#/'; if (location.hash !== a) history.replaceState(null, '', a); document.title = e.projeto.nome.trim() || 'Novo vídeo'; }
export async function abrirDoEndereco() { const m = location.hash.match(/^#\/([\w-]{4,})(?:\/(\w+))?/); if (!m) return; try { await abrirProjeto(m[1], false, (['pedido', 'ficha', 'versoes', 'editor'] as const).find((t) => t === m[2])); if (loja.estado.tela === 'editor' && !versaoDe(loja.estado)) irPara('versoes'); } catch (e) { history.replaceState(null, '', '#/'); falhou(e); } }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && loja.estado.gravacao === 'pendente') void gravar(); });

export const guardarMidia = (m: Midia) => anotar((p) => ({ ...p, midias: p.midias.some((x) => x.id === m.id) ? p.midias.map((x) => (x.id === m.id ? m : x)) : [...p.midias, m] }));
ouvintesDeFalha.push((e) => falhou(e));
