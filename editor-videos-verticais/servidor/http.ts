// O mínimo de HTTP para um programa local: rotas, corpo, arquivos com faixa e respostas de erro em português.
import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { Falha } from './projetos.ts';

const TIPOS: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.wav': 'audio/wav', '.flac': 'audio/flac', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.srt': 'application/x-subrip; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.zip': 'application/zip', '.webmanifest': 'application/manifest+json' };

export interface Pedido { req: IncomingMessage; res: ServerResponse; url: URL; p: Record<string, string> }
type Acao = (x: Pedido) => unknown | Promise<unknown>;
export class Rotas {
  private lista: { metodo: string; re: RegExp; nomes: string[]; fazer: Acao }[] = [];
  em(metodo: string, molde: string, fazer: Acao) { const nomes: string[] = []; const re = new RegExp(`^${molde.replace(/\*(\w+)|:(\w+)/g, (_m, a: string, b: string) => { nomes.push(a ?? b); return a ? '(.+)' : '([^/]+)'; })}$`); this.lista.push({ metodo, re, nomes, fazer }); return this; }
  achar(metodo: string, caminho: string): { fazer: Acao; p: Record<string, string> } | 'metodo' | null {
    let outro = false;
    for (const r of this.lista) { const m = caminho.match(r.re); if (!m) continue; if (r.metodo !== metodo) { outro = true; continue; } try { return { fazer: r.fazer, p: Object.fromEntries(r.nomes.map((n, i) => [n, decodeURIComponent(m[i + 1])])) }; } catch { throw new Falha(400, 'Endereço inválido.'); } }
    return outro ? 'metodo' : null;
  }
}
export function json(res: ServerResponse, dados: unknown, codigo = 200) { const b = JSON.stringify(dados ?? null); res.writeHead(codigo, { 'content-type': TIPOS['.json'], 'content-length': Buffer.byteLength(b), 'cache-control': 'no-store' }); res.end(b); }
export async function corpoJson<T>(req: IncomingMessage, max = 80e6): Promise<T> {
  const ps: Buffer[] = []; let n = 0; for await (const b of req) { n += (b as Buffer).length; if (n > max) throw new Falha(413, 'Os dados enviados são grandes demais.'); ps.push(b as Buffer); }
  if (!n) return {} as T; try { return JSON.parse(Buffer.concat(ps).toString('utf8')) as T; } catch { throw new Falha(400, 'Os dados enviados estão incompletos.'); }
}
/** Nome de download aceito por todos os navegadores, com acentos. */
export const anexo = (nome: string) => `attachment; filename="${nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w .()-]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(nome).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`;

export function servirArquivo(x: Pedido, arquivo: string, op: { cache?: string; baixar?: string } = {}) {
  let st: fs.Stats; try { st = fs.statSync(arquivo); } catch { throw new Falha(404, 'Arquivo não encontrado.'); }
  if (!st.isFile()) throw new Falha(404, 'Arquivo não encontrado.');
  const { req, res } = x, etag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`, cab: Record<string, string | number> = { 'content-type': TIPOS[path.extname(arquivo).toLowerCase()] ?? 'application/octet-stream', 'accept-ranges': 'bytes', etag, 'cache-control': op.cache ?? 'no-cache', ...(op.baixar ? { 'content-disposition': anexo(op.baixar) } : {}) };
  if (req.headers['if-none-match'] === etag && !req.headers.range) { res.writeHead(304, cab); res.end(); return; }
  let de = 0, ate = st.size - 1, codigo = 200; const f = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
  if (f && (f[1] || f[2])) { if (f[1]) { de = +f[1]; if (f[2]) ate = Math.min(ate, +f[2]); } else de = Math.max(0, st.size - +f[2]); if (de > ate || de >= st.size) { res.writeHead(416, { 'content-range': `bytes */${st.size}` }); res.end(); return; } codigo = 206; cab['content-range'] = `bytes ${de}-${ate}/${st.size}`; }
  cab['content-length'] = Math.max(0, ate - de + 1); res.writeHead(codigo, cab);
  if (req.method === 'HEAD' || !st.size) { res.end(); return; }
  const s = fs.createReadStream(arquivo, { start: de, end: ate }); s.on('error', () => res.destroy()); res.on('close', () => s.destroy()); s.pipe(res);
}
