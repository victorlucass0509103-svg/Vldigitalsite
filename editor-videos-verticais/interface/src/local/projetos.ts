// Projetos no iPhone: o que o computador guarda em pastas fica no armazenamento do navegador.
import { strToU8, unzipSync, zipSync } from 'fflate';
import { criarExemplo, type VozDoExemplo } from '../../../motor/exemplo/caneca.ts';
import type { Midia, Projeto } from '../../../motor/tipos.ts';
import { novoId, projetoVazio } from '../../../motor/padroes.ts';
import { ErroApi } from '../nucleo/erros.ts';
import { recurso } from '../nucleo/modo.ts';
import { soltarArquivos } from './arquivos.ts';
import { alterar, apagar, apagarPrefixo, gravar, ler, listar } from './banco.ts';
import { apagarArquivos, guardarArquivo, lerArquivo } from './midias.ts';

export type Guardado = Projeto & { revisao?: number };
export interface ResumoProjeto { id: string; nome: string; atualizadoEm: string; versoes: number; produtos: string[] }
export interface Copia { arquivo: string; quando: string; motivo: string }
const ID = /^[a-z0-9][a-z0-9-]{2,70}$/i, MAX_COPIAS = 40;
const LEIA = 'Cópia editável de um projeto de vídeo.\r\n\r\nPara abrir: no editor, vá em “Projetos”, escolha “Abrir cópia (.zip)” e selecione este arquivo.\r\nNão é preciso descompactar.\r\n';
const CAMPOS = ['arquivo', 'proxy', 'audio', 'miniatura', 'ultimoQuadro'] as const;
const NOME_DE_MIDIA = /^midias\/[\w\u00c0-\u017f][\w\u00c0-\u017f .()-]{0,150}$/;
const caminhoSeguro = (r: unknown): r is string => typeof r === 'string' && NOME_DE_MIDIA.test(r) && !r.includes('..');

function conferir(id: string, p: Projeto) {
  if (!p || p.esquema !== 1 || p.id !== id || !Array.isArray(p.versoes) || !Array.isArray(p.midias) || !Array.isArray(p.produtos)) throw new ErroApi(400, 'Os dados do projeto estão incompletos; nada foi gravado.');
}

export async function listarProjetos(): Promise<ResumoProjeto[]> {
  return (await listar<Guardado>('projetos')).map(([id, p]) => ({ id, nome: p.nome, atualizadoEm: p.atualizadoEm, versoes: p.versoes.length, produtos: p.produtos.map((x) => x.curto).filter(Boolean) })).sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
}
export async function lerProjeto(id: string): Promise<Guardado> {
  if (!ID.test(id)) throw new ErroApi(400, 'Identificador de projeto inválido.');
  const p = await ler<Guardado>('projetos', id); if (!p) throw new ErroApi(404, 'Projeto não encontrado.');
  return p;
}
export async function criarProjeto(p: Projeto = projetoVazio()): Promise<Guardado> {
  if (!ID.test(p.id)) throw new ErroApi(400, 'Identificador de projeto inválido.');
  if (await ler('projetos', p.id)) throw new ErroApi(409, 'Este projeto já existe.', { revisao: (await lerProjeto(p.id)).revisao });
  const g: Guardado = { ...p, revisao: 1 }; await gravar('projetos', p.id, g); return g;
}
/** Grava só se ninguém gravou no meio do caminho (duas abas abertas, por exemplo). */
export async function salvarProjeto(id: string, p: Projeto, base?: number): Promise<{ revisao: number; atualizadoEm: string }> {
  conferir(id, p);
  return alterar<{ revisao: number; atualizadoEm: string }>('projetos', id, (atual) => {
    const a = atual as Guardado | undefined; if (!a) throw new ErroApi(404, 'Projeto não encontrado.');
    if (base !== undefined && (a.revisao ?? 0) !== base) throw new ErroApi(409, 'Este projeto foi alterado em outra janela.', { revisao: a.revisao });
    const g: Guardado = { ...p, revisao: (a.revisao ?? 0) + 1, atualizadoEm: new Date().toISOString() };
    return { novo: g, resultado: { revisao: g.revisao!, atualizadoEm: g.atualizadoEm } };
  });
}
/** No iPhone não há pasta de lixeira: o projeto e as mídias são apagados de vez. */
export async function excluirProjeto(id: string): Promise<void> {
  if (!(await ler('projetos', id))) throw new ErroApi(404, 'Projeto não encontrado.');
  await apagar('projetos', id); await apagarPrefixo('copias', `${id}/`); await apagarArquivos(id); soltarArquivos(`${id}/`);
}

// ---------- cópias de segurança ----------
const slug = (motivo: string) => encodeURIComponent(motivo.slice(0, 60)).replace(/%20/g, '_').replace(/%/g, '=').replace(/[*'()!~.]/g, '');
export async function listarCopias(id: string): Promise<Copia[]> {
  return (await listar<{ quando: string; motivo: string }>('copias', `${id}/`)).map(([k, c]) => ({ arquivo: k.slice(id.length + 1), quando: c.quando, motivo: c.motivo })).reverse();
}
export async function criarCopia(id: string, motivo: string, p?: Projeto): Promise<Copia> {
  const dados = p ?? (await lerProjeto(id)); let quando = Date.now();
  while (await ler('copias', `${id}/${quando}_${slug(motivo)}.json`)) quando++;
  const arquivo = `${quando}_${slug(motivo)}.json`;
  await gravar('copias', `${id}/${arquivo}`, { quando: new Date(quando).toISOString(), motivo, projeto: dados });
  for (const velha of (await listarCopias(id)).slice(MAX_COPIAS)) await apagar('copias', `${id}/${velha.arquivo}`);
  return (await listarCopias(id)).find((c) => c.arquivo === arquivo)!;
}
export async function restaurarCopia(id: string, nome: string): Promise<Guardado> {
  if (!/^\d{13}_[\w=-]*\.json$/.test(nome)) throw new ErroApi(400, 'Cópia inválida.');
  const c = await ler<{ projeto: Guardado }>('copias', `${id}/${nome}`); if (!c) throw new ErroApi(404, 'Cópia não encontrada.');
  const atual = await lerProjeto(id); await criarCopia(id, 'Antes de restaurar', atual);
  const g: Guardado = { ...c.projeto, id, revisao: (atual.revisao ?? 0) + 1, atualizadoEm: new Date().toISOString() };
  await gravar('projetos', id, g); return g;
}

// ---------- exemplo ----------
export async function criarProjetoExemplo(): Promise<Guardado> {
  const vozes = (await (await fetch(recurso('exemplo/vozes.json'))).json()) as Record<string, VozDoExemplo>;
  const p = criarExemplo(vozes), novo = projetoVazio(p.nome), pr = { ...p, id: novo.id, criadoEm: novo.criadoEm, atualizadoEm: novo.atualizadoEm };
  const midias: Midia[] = await Promise.all(pr.midias.map(async (m) => {
    const nome = m.arquivo.split('/').pop()!, r = await fetch(recurso(`exemplo/${nome}`));
    if (!r.ok) throw new ErroApi(500, 'Não consegui abrir o exemplo. Atualize a página e tente de novo.');
    await guardarArquivo(pr.id, `midias/${nome}`, await r.blob());
    return { ...m, arquivo: `midias/${nome}`, ...(m.audio ? { audio: `midias/${m.audio.split('/').pop()}` } : {}) };
  }));
  const g: Guardado = { ...pr, midias, revisao: 1 }; await gravar('projetos', pr.id, g); return g;
}

// ---------- cópia em ZIP ----------
function arquivosDo(p: Projeto): string[] {
  const s = new Set<string>(); for (const m of p.midias) { for (const c of CAMPOS) if (m[c]) s.add(m[c]!); if (m.tira) s.add(m.tira.arquivo); }
  return [...s];
}
/** Um ZIP com o projeto e as mídias que ele usa, igual ao do computador. */
export async function exportarZip(id: string): Promise<Blob> {
  const p = await lerProjeto(id), { revisao: _r, ...limpo } = p, ficheiros: Record<string, Uint8Array> = { 'LEIA-ME.txt': strToU8(LEIA), 'projeto.json': strToU8(JSON.stringify(limpo, null, 1)) };
  for (const r of arquivosDo(p)) { const b = await lerArquivo(id, r); if (b) ficheiros[r] = new Uint8Array(await b.arrayBuffer()); }
  return new Blob([zipSync(ficheiros, { level: 0 }) as BlobPart], { type: 'application/zip' });
}
/** Abre uma cópia. Só entram o projeto e arquivos da pasta de mídias; o conteúdo é conferido. */
export async function importarZip(arq: File): Promise<Projeto> {
  const dados = new Uint8Array(await arq.arrayBuffer());
  if (dados[0] !== 0x50 || dados[1] !== 0x4b) throw new ErroApi(415, 'Este arquivo não é uma cópia de projeto (.zip).');
  const id = novoId('p');
  const itens = unzipSync(dados, { filter: (f) => f.name.replaceAll('\\', '/') === 'projeto.json' || caminhoSeguro(f.name.replaceAll('\\', '/')) });
  const json = itens['projeto.json']; if (!json) throw new ErroApi(415, 'Este ZIP não tem um projeto do editor.');
  let p: Projeto; try { p = JSON.parse(new TextDecoder().decode(json)) as Projeto; } catch { throw new ErroApi(415, 'O projeto dentro do ZIP está danificado.'); }
  if (p?.esquema !== 1 || !Array.isArray(p.versoes) || !Array.isArray(p.produtos) || !Array.isArray(p.midias) || !p.preferencias) throw new ErroApi(415, 'O projeto dentro do ZIP é de outra versão ou está incompleto.');
  for (const [nome, bytes] of Object.entries(itens)) { const caminho = nome.replaceAll('\\', '/'); if (caminho !== 'projeto.json' && caminhoSeguro(caminho)) await guardarArquivo(id, caminho, new Blob([bytes as BlobPart])); }
  const midias = p.midias.filter((m) => m && typeof m.id === 'string' && caminhoSeguro(m.arquivo)).map((m): Midia => {
    const r = { ...m };
    for (const c of CAMPOS) if (r[c] !== undefined && (!caminhoSeguro(r[c]) || !itens[r[c]!.replaceAll('\\', '/')])) { if (c === 'arquivo' || c === 'proxy' || c === 'audio') { r.estado = 'erro'; r.erro = 'O arquivo não veio na cópia.'; } if (c !== 'arquivo') delete r[c]; }
    if (r.tira && !(caminhoSeguro(r.tira.arquivo) && itens[r.tira.arquivo])) delete r.tira;
    return r;
  });
  const novo: Guardado = { ...p, id, nome: String(p.nome ?? '').slice(0, 120), midias, atualizadoEm: new Date().toISOString(), revisao: 1 };
  await gravar('projetos', id, novo); return novo;
}
