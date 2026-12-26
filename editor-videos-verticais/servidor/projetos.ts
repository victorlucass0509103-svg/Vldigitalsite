// Projetos em disco: um JSON por projeto, gravação atômica e cópias recuperáveis.
import fs from 'node:fs';
import path from 'node:path';
import type { Projeto } from '../motor/tipos.ts';
import { projetoVazio } from '../motor/padroes.ts';
import { PROJETOS, dentro } from './caminhos.ts';

export class Falha extends Error { codigo: number; extra?: unknown; constructor(codigo: number, m: string, extra?: unknown) { super(m); this.codigo = codigo; this.extra = extra; } }
const ID = /^[a-z0-9][a-z0-9-]{2,70}$/i;
export function pastaProjeto(id: string): string { if (!ID.test(id)) throw new Falha(400, 'Identificador de projeto inválido.'); return dentro(PROJETOS, id); }
const arquivo = (id: string) => path.join(pastaProjeto(id), 'projeto.json');
type Guardado = Projeto & { revisao?: number };

export function gravarAtomico(alvo: string, conteudo: string | Buffer) {
  const t = `${alvo}.${process.pid}.${Math.random().toString(36).slice(2, 8)}.novo`;
  fs.writeFileSync(t, conteudo);
  for (let i = 0; ; i++) { try { fs.renameSync(t, alvo); return; } catch (e) { if (i >= 8) { fs.rmSync(t, { force: true }); throw e; } const fim = Date.now() + 25 * (i + 1); while (Date.now() < fim) { /* antivírus do Windows pode segurar o arquivo por instantes */ } } }
}
export const existe = (id: string) => ID.test(id) && fs.existsSync(arquivo(id));

export function lerProjeto(id: string): Guardado {
  if (!existe(id)) throw new Falha(404, 'Projeto não encontrado.');
  try { return JSON.parse(fs.readFileSync(arquivo(id), 'utf8')) as Guardado; }
  catch { const c = listarCopias(id)[0]; if (c) return JSON.parse(fs.readFileSync(path.join(pastaProjeto(id), 'copias', c.arquivo), 'utf8')) as Guardado; throw new Falha(500, 'O arquivo do projeto está danificado e não há cópia de segurança.'); }
}
export function criarProjeto(p: Projeto = projetoVazio()): Guardado {
  if (existe(p.id)) throw new Falha(409, 'Este projeto já existe.', { revisao: lerProjeto(p.id).revisao });
  const d = pastaProjeto(p.id); fs.mkdirSync(path.join(d, 'midias'), { recursive: true }); fs.mkdirSync(path.join(d, 'copias'), { recursive: true });
  const g: Guardado = { ...p, revisao: 1 }; gravarAtomico(arquivo(p.id), JSON.stringify(g)); return g;
}
/** Grava só se ninguém gravou no meio do caminho (duas abas abertas, por exemplo). */
export function salvarProjeto(id: string, p: Projeto, base?: number): { revisao: number; atualizadoEm: string } {
  const atual = lerProjeto(id);
  if (!p || p.esquema !== 1 || p.id !== id || !Array.isArray(p.versoes) || !Array.isArray(p.midias) || !Array.isArray(p.produtos)) throw new Falha(400, 'Os dados do projeto estão incompletos; nada foi gravado.');
  if (base !== undefined && (atual.revisao ?? 0) !== base) throw new Falha(409, 'Este projeto foi alterado em outra janela.', { revisao: atual.revisao });
  const g: Guardado = { ...p, revisao: (atual.revisao ?? 0) + 1, atualizadoEm: new Date().toISOString() };
  gravarAtomico(arquivo(id), JSON.stringify(g)); return { revisao: g.revisao!, atualizadoEm: g.atualizadoEm };
}
export interface ResumoProjeto { id: string; nome: string; atualizadoEm: string; versoes: number; produtos: string[] }
export function listarProjetos(): ResumoProjeto[] {
  if (!fs.existsSync(PROJETOS)) return [];
  return fs.readdirSync(PROJETOS).filter(existe).flatMap((id) => { try { const p = lerProjeto(id); return [{ id, nome: p.nome, atualizadoEm: p.atualizadoEm, versoes: p.versoes.length, produtos: p.produtos.map((x) => x.curto).filter(Boolean) }]; } catch { return []; } }).sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
}
/** Excluir move para a lixeira do editor; nada é apagado de imediato. */
export function excluirProjeto(id: string) { if (!existe(id)) throw new Falha(404, 'Projeto não encontrado.'); const lixo = path.join(PROJETOS, '_lixeira'); fs.mkdirSync(lixo, { recursive: true }); fs.renameSync(pastaProjeto(id), path.join(lixo, `${id}-${Date.now()}`)); }

// ---------- cópias de segurança ----------
export interface Copia { arquivo: string; quando: string; motivo: string }
const MAX_COPIAS = 40;
export function listarCopias(id: string): Copia[] {
  const d = path.join(pastaProjeto(id), 'copias'); if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter((f) => /^\d{13}_.*\.json$/.test(f)).sort().reverse().map((f) => ({ arquivo: f, quando: new Date(+f.slice(0, 13)).toISOString(), motivo: decodeURIComponent(f.slice(14, -5).replace(/=/g, '%')).replace(/_/g, ' ') }));
}
export function criarCopia(id: string, motivo: string, p?: Projeto): Copia {
  const d = path.join(pastaProjeto(id), 'copias'), dados = p ?? lerProjeto(id); fs.mkdirSync(d, { recursive: true });
  let quando = Date.now(); while (fs.readdirSync(d).some((f) => f.startsWith(String(quando)))) quando++;
  const nome = `${quando}_${encodeURIComponent(motivo.slice(0, 60)).replace(/%20/g, '_').replace(/%/g, '=').replace(/[*'()!~.]/g, '')}.json`;
  gravarAtomico(path.join(d, nome), JSON.stringify(dados));
  for (const velha of listarCopias(id).slice(MAX_COPIAS)) fs.rmSync(path.join(d, velha.arquivo), { force: true });
  return listarCopias(id).find((c) => c.arquivo === nome)!;
}
export function restaurarCopia(id: string, nome: string): Guardado {
  if (!/^\d{13}_[\w=-]*\.json$/.test(nome)) throw new Falha(400, 'Cópia inválida.');
  const f = dentro(path.join(pastaProjeto(id), 'copias'), nome); if (!fs.existsSync(f)) throw new Falha(404, 'Cópia não encontrada.');
  const atual = lerProjeto(id); criarCopia(id, 'Antes de restaurar', atual);
  const p = JSON.parse(fs.readFileSync(f, 'utf8')) as Guardado, g = { ...p, id, revisao: (atual.revisao ?? 0) + 1, atualizadoEm: new Date().toISOString() };
  gravarAtomico(arquivo(id), JSON.stringify(g)); return g;
}
