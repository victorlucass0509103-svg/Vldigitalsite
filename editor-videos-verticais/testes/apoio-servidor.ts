// Sobe o editor de verdade em uma porta livre, com uma pasta de dados temporária.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { Midia } from '../motor/tipos.ts';

export const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'editor-teste-'));
process.env.EDITOR_DADOS = pasta;
export const { iniciar } = await import('../servidor/index.ts');
export const { caminhoFfmpeg, sondar, decodificar } = await import('../servidor/ffmpeg.ts');
export const ff = (...a: string[]) => { const r = spawnSync(caminhoFfmpeg()!, ['-v', 'error', '-y', ...a], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); };
export const novo = (n: string) => path.join(pasta, n);
export type Resposta<T> = { codigo: number; corpo: T; cab: Headers };
export function cliente(porta: number) {
  const base = `http://localhost:${porta}`;
  return {
    base,
    async pedir<T = any>(metodo: string, u: string, corpo?: unknown): Promise<Resposta<T>> { const bruto = Buffer.isBuffer(corpo); const r = await fetch(base + u, { method: metodo, body: corpo === undefined ? undefined : bruto ? new Uint8Array(corpo) : JSON.stringify(corpo) }); return { codigo: r.status, corpo: (r.headers.get('content-type')?.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer())) as T, cab: r.headers }; },
    async enviar(id: string, arquivo: string, extra = '', nome = path.basename(arquivo)): Promise<Midia> { const r = await this.pedir<Midia & { erro?: string }>('POST', `/api/projetos/${id}/midias?nome=${encodeURIComponent(nome)}${extra}`, fs.readFileSync(arquivo)); if (r.codigo !== 200) throw new Error(r.corpo.erro); return this.pronta(id, r.corpo); },
    async pronta(id: string, m: Midia): Promise<Midia> { for (let i = 0; i < 300 && m.estado === 'processando'; i++) { await new Promise((ok) => setTimeout(ok, 100)); m = (await this.pedir<Midia>('GET', `/api/projetos/${id}/midias/${m.id}`)).corpo; } return m; },
  };
}
/** Pedido cru, para testar cabeçalhos que o fetch não deixa mudar. */
export const cru = (porta: number, op: http.RequestOptions, corpo = ''): Promise<{ codigo: number; texto: string; cab: http.IncomingHttpHeaders }> => new Promise((ok, nao) => { const r = http.request({ host: '127.0.0.1', port: porta, ...op }, (s) => { let t = ''; s.on('data', (d) => { t += d; }); s.on('end', () => ok({ codigo: s.statusCode!, texto: t, cab: s.headers })); }); r.on('error', nao); r.end(corpo); });
export const limpar = () => fs.rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
