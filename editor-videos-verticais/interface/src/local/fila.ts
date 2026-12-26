// Fila de exportação no iPhone: um vídeo por vez, dentro do navegador. Se a página fechar no meio, o item volta como interrompido.
import type { Trabalho } from '../../../servidor/fila.ts';
import { roteiroTxt } from '../../../motor/instrucoes.ts';
import { paraSrt } from '../../../motor/legenda.ts';
import { novoId } from '../../../motor/padroes.ts';
import { montagem } from '../../../motor/tempo.ts';
import { QPS, type Projeto } from '../../../motor/tipos.ts';
import { ErroApi } from '../nucleo/erros.ts';
import { enderecoGuardado } from './arquivos.ts';
import { apagar, gravar, gravarBlob, lerBlob, listar } from './banco.ts';
import { Cancelado, exportarMp4 } from './exportar.ts';
import { lerProjeto } from './projetos.ts';

const trabalhos: Trabalho[] = [];
const copias = new Map<string, Projeto>();
let atual: string | null = null, carregada: Promise<void> | null = null;
const LIMITE = 60;
const agora = () => new Date().toISOString();
const vivo = (t: Trabalho) => ['na-fila', 'som', 'imagem', 'final'].includes(t.estado);
const salvar = (t: Trabalho) => gravar('trabalhos', t.id, { ...t });
const achar = (id: string) => { const t = trabalhos.find((x) => x.id === id); if (!t) throw new ErroApi(404, 'Este item não está mais na fila.'); return t; };

/** Tira acentos e caracteres proibidos do nome que o Safari sugere ao salvar o arquivo. */
export function nomeArquivo(nome: string, padrao = 'video'): string {
  const limpo = nome.normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  return limpo || padrao;
}

/** Lê a fila guardada; o que estava em andamento quando a página fechou vira “interrompido”. */
export function carregarFila(): Promise<void> {
  carregada ??= (async () => {
    for (const [, t] of await listar<Trabalho>('trabalhos')) {
      const item = vivo(t) ? { ...t, estado: 'erro' as const, erro: 'O editor foi fechado durante a exportação. Tente de novo.', terminouEm: agora() } : t;
      trabalhos.push(item); if (item !== t) await salvar(item);
    }
    trabalhos.sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));
  })();
  return carregada;
}
/** Cópias: a tela compara a lista nova com a anterior, então nunca recebe o mesmo objeto que está sendo alterado. */
export async function listarTrabalhos(): Promise<Trabalho[]> { await carregarFila(); return trabalhos.map((t) => ({ ...t })); }

export async function adicionarNaFila(projetoId: string, versoes: string[]): Promise<Trabalho[]> {
  await carregarFila();
  const pr = await lerProjeto(projetoId);
  const novos = versoes.map((vid) => {
    const v = pr.versoes.find((x) => x.id === vid); if (!v) throw new ErroApi(404, 'Uma das versões não existe mais.');
    if (!v.cenas.length) throw new ErroApi(400, `A versão “${v.nome}” está sem cenas.`);
    const m = montagem(v), t: Trabalho = { id: novoId('t'), projetoId, versaoId: vid, projeto: pr.nome, nome: v.nome, estado: 'na-fila', feito: 0, total: Math.round(m.duracao * QPS), duracao: m.duracao, tentativas: 1, criadoEm: agora() };
    copias.set(t.id, structuredClone({ ...pr, versoes: [v] }));
    return t;
  });
  trabalhos.push(...novos);
  for (const t of novos) await salvar(t);
  await aparar();
  proximo(); return novos.map((t) => ({ ...t }));
}
/** Mantém só os últimos itens; os vídeos dos mais antigos saem do armazenamento. */
async function aparar() {
  const fim = trabalhos.filter((t) => !vivo(t));
  while (trabalhos.length > LIMITE && fim.length) {
    const velho = fim.shift()!, i = trabalhos.indexOf(velho); trabalhos.splice(i, 1);
    copias.delete(velho.id); await apagar('trabalhos', velho.id);
    for (const t of ['mp4', 'srt', 'txt'] as const) await apagar('arquivos', `saidas/${velho.id}.${t}`).catch(() => undefined);
  }
}

function proximo(): void {
  if (atual) return;
  const t = trabalhos.find((x) => x.estado === 'na-fila'); if (!t) return;
  atual = t.id; Object.assign(t, { estado: 'som', comecouEm: agora() }); void salvar(t);
  void executar(t).finally(() => { atual = null; proximo(); });
}
async function executar(t: Trabalho): Promise<void> {
  const pr = copias.get(t.id);
  try {
    if (!pr) throw new Error('Os dados desta versão se perderam. Coloque-a na fila de novo.');
    const v = pr.versoes[0];
    const blob = await exportarMp4(pr, v, {
      aoAvancar: (p) => { if (t.estado !== 'cancelado') Object.assign(t, { estado: p.etapa, ...(p.etapa === 'som' ? {} : { feito: p.feito, total: p.total }) }); },
      cancelado: () => t.estado === 'cancelado',
    });
    if (t.estado === 'cancelado') throw new Cancelado('Cancelado.');
    const m = montagem(v), cenas = m.cenas.map((c) => ({ inicioCena: c.inicio, falas: c.cena.falas }));
    await gravarBlob('arquivos', `saidas/${t.id}.mp4`, blob);
    await gravarBlob('arquivos', `saidas/${t.id}.srt`, new Blob([`\ufeff${paraSrt(cenas, v.legendas.maxPalavras)}`], { type: 'text/plain' }));
    await gravarBlob('arquivos', `saidas/${t.id}.txt`, new Blob([`\ufeff${roteiroTxt(pr, v)}`], { type: 'text/plain' }));
    Object.assign(t, { estado: 'pronto', feito: t.total, arquivo: `saidas/${t.id}.mp4`, srt: `saidas/${t.id}.srt`, txt: `saidas/${t.id}.txt`, bytes: blob.size, duracao: m.duracao, terminouEm: agora() });
  } catch (e) {
    if (e instanceof Cancelado || t.estado === 'cancelado') Object.assign(t, { estado: 'cancelado', terminouEm: agora() });
    else Object.assign(t, { estado: 'erro', erro: e instanceof Error ? e.message : 'A exportação não terminou.', terminouEm: agora() });
  }
  await salvar(t).catch(() => undefined);
}

export async function cancelarTrabalho(id: string): Promise<Trabalho> {
  const t = achar(id); if (!vivo(t)) return t;
  Object.assign(t, { estado: 'cancelado', terminouEm: agora() });
  if (atual !== id) await salvar(t);
  return { ...t };
}
export async function repetirTrabalho(id: string): Promise<Trabalho> {
  const t = achar(id); if (vivo(t)) return t;
  if (!copias.has(id)) {
    const pr = await lerProjeto(t.projetoId).catch(() => null), v = pr?.versoes.find((x) => x.id === t.versaoId);
    if (!pr || !v) throw new ErroApi(404, 'A versão não existe mais no projeto. Coloque outra na fila.');
    copias.set(id, structuredClone({ ...pr, versoes: [v] }));
    const m = montagem(v); Object.assign(t, { nome: v.nome, projeto: pr.nome, duracao: m.duracao, total: Math.round(m.duracao * QPS) });
  }
  Object.assign(t, { estado: 'na-fila', feito: 0, erro: undefined, arquivo: undefined, srt: undefined, txt: undefined, bytes: undefined, comecouEm: undefined, terminouEm: undefined, tentativas: t.tentativas + 1 });
  await salvar(t); proximo(); return { ...t };
}
export async function removerTrabalho(id: string): Promise<void> {
  const t = achar(id); if (vivo(t)) await cancelarTrabalho(id);
  trabalhos.splice(trabalhos.indexOf(t), 1); copias.delete(id);
  await apagar('trabalhos', id);
  for (const x of ['mp4', 'srt', 'txt'] as const) await apagar('arquivos', `saidas/${id}.${x}`).catch(() => undefined);
}

/** O arquivo pronto (MP4, SRT ou TXT), para baixar ou assistir. */
export async function saidaDaFila(id: string, tipo: 'mp4' | 'srt' | 'txt'): Promise<Blob> {
  const t = achar(id), chave = tipo === 'mp4' ? t.arquivo : tipo === 'srt' ? t.srt : t.txt;
  if (!chave) throw new ErroApi(404, 'O arquivo ainda não está pronto.');
  const b = await lerBlob('arquivos', chave); if (!b) throw new ErroApi(404, 'O arquivo foi apagado deste iPhone.');
  return b;
}
export const nomeDaSaida = (id: string, tipo: string) => `${nomeArquivo(achar(id).nome, 'Vídeo')}.${tipo}`;
/** Endereço para assistir ao MP4 dentro da página; vazio enquanto ele é lido. */
export function enderecoSaida(id: string): string { const t = trabalhos.find((x) => x.id === id); return t?.arquivo ? enderecoGuardado('arquivos', t.arquivo) : ''; }
