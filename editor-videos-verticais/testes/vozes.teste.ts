import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { limpar, pasta } from './apoio-servidor.ts';
const { cancelarInstalacao, catalogo, instalarPacote, situacao } = await import('../servidor/vozes/instalar.ts');
let s: http.Server, base = '';
beforeAll(async () => { s = http.createServer((q, r) => { if (q.url === '/404') { r.writeHead(404); r.end(); } else if (q.url === '/lento') { r.write('x'.repeat(1000)); const t = setInterval(() => r.write('x'.repeat(1000)), 20); r.on('close', () => clearInterval(t)); } else r.end('conteúdo trocado no caminho'); }); await new Promise<void>((ok) => { s.listen(0, '127.0.0.1', ok); }); base = `http://127.0.0.1:${(s.address() as { port: number }).port}`; });
afterAll(() => { s.closeAllConnections(); s.close(); limpar(); });
describe('instalação das vozes', () => {
  it('confere o arquivo baixado e não instala nada diferente do original', async () => { await instalarPacote('faber', `${base}/trocado`); expect(situacao('faber')).toMatchObject({ estado: 'erro', erro: expect.stringContaining('diferente do original') }); expect(catalogo().vozes.find((v) => v.id === 'piper:faber')!.instalada).toBe(false); });
  it('avisa quando o endereço falha e quando não há internet', async () => { await instalarPacote('cadu', `${base}/404`); expect(situacao('cadu').erro).toContain('404'); await instalarPacote('cadu', 'http://127.0.0.1:9/nada'); expect(situacao('cadu').erro).toContain('internet'); });
  it('cancelar volta ao estado inicial', async () => { const p = instalarPacote('kokoro', `${base}/lento`); await new Promise((r) => setTimeout(r, 120)); expect(situacao('kokoro')).toMatchObject({ estado: 'baixando' }); expect(situacao('kokoro').feito).toBeGreaterThan(0); cancelarInstalacao('kokoro'); await p; expect(situacao('kokoro').estado).toBe('ausente'); });
  it('todas as vozes do catálogo têm licença que permite uso comercial', () => { for (const p of catalogo().pacotes) expect(p.licenca).toMatch(/Apache 2\.0|CC0/); expect(pasta).toBeTruthy(); });
});
