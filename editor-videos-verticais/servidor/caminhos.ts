// Pastas do aplicativo. Tudo fica dentro da pasta do editor, para ser fácil de achar e de copiar.
import fs from 'node:fs';
import path from 'node:path';

function acharRaiz(): string {
  if (process.env.EDITOR_RAIZ) return path.resolve(process.env.EDITOR_RAIZ);
  let d = import.meta.dirname;
  for (let i = 0; i < 5; i++) { if (fs.existsSync(path.join(d, 'recursos', 'fontes'))) return d; d = path.dirname(d); }
  return process.cwd();
}
export const RAIZ = acharRaiz();
export const RECURSOS = path.join(RAIZ, 'recursos');
export const DADOS = path.resolve(process.env.EDITOR_DADOS ?? RAIZ);
export const PROJETOS = path.join(DADOS, 'projetos');
export const PRONTOS = path.join(DADOS, 'videos-prontos');
export const VOZES = path.join(DADOS, 'vozes-locais');
export const PROGRAMAS = path.join(RAIZ, 'programas');
export const TEMP = path.join(DADOS, 'temporarios');

export function garantirPastas() { for (const p of [PROJETOS, PRONTOS, TEMP]) fs.mkdirSync(p, { recursive: true }); }

const RESERVADOS = /^(con|prn|aux|nul|com\d|lpt\d)$/i;
/** Nome aceito pelo Windows, com acentos preservados. */
export function nomeDeArquivo(nome: string, padrao = 'video'): string {
  const n = nome.normalize('NFC').replace(/[<>"?*\u0000-\u001f]/g, '').replace(/[:/\\|]/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '').slice(0, 80).trim();
  return !n || RESERVADOS.test(n) ? padrao : n;
}
/** Junta caminhos sem permitir sair da pasta base. */
export function dentro(base: string, ...partes: string[]): string {
  const alvo = path.resolve(base, ...partes);
  if (alvo !== path.resolve(base) && !alvo.startsWith(path.resolve(base) + path.sep)) throw new Error('Caminho fora da pasta permitida.');
  return alvo;
}
export function livre(pasta: string, nome: string, ext: string): string {
  for (let i = 1; ; i++) { const p = path.join(pasta, `${nome}${i > 1 ? ` (${i})` : ''}${ext}`); if (!fs.existsSync(p)) return p; }
}
