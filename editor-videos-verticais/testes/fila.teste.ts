import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { apararCena, duplicarVersao } from '../motor/edicao.ts';
import type { Projeto, Versao } from '../motor/tipos.ts';
import { montagem } from '../motor/tempo.ts';
import type { Trabalho } from '../servidor/fila.ts';
import { cliente, decodificar, iniciar, limpar, novo, pasta, sondar } from './apoio-servidor.ts';

let e: Awaited<ReturnType<typeof iniciar>>, c: ReturnType<typeof cliente>, p: Projeto;
/** Uma cena curta: começa a fala mais cedo para sobrar pouco vídeo. */
const curta = (v: Versao, nome: string, fala = 0): Versao => { const c = v.cenas.find((x) => x.falas.length === 1)!, n = duplicarVersao({ ...v, cenas: [{ ...c, falas: [{ ...c.falas[0], inicio: fala }] }] }, nome); return apararCena(n, n.cenas[0].id, 'fim', 60).versao; };
const lista = async () => (await c.pedir<Trabalho[]>('GET', '/api/fila')).corpo;
const ate = async (id: string, ok: (t: Trabalho) => boolean) => { for (let i = 0; i < 600; i++) { const t = (await lista()).find((x) => x.id === id)!; if (ok(t)) return t; await new Promise((r) => setTimeout(r, 60)); } throw new Error('demorou demais'); };
const fim = (id: string) => ate(id, (t) => ['pronto', 'erro', 'cancelado'].includes(t.estado));

beforeAll(async () => {
  fs.mkdirSync(novo('tela'), { recursive: true }); fs.writeFileSync(novo('tela/index.html'), 'x'); e = await iniciar({ porta: 0, interface: novo('tela') }); c = cliente(e.porta);
  p = (await c.pedir<Projeto>('POST', '/api/exemplo')).corpo; const v = p.versoes[0], boa = curta(v, 'Primeira: “começo?”'), longa = duplicarVersao(v, 'Longa'), ruim0 = curta(v, 'Com defeito'), ruim: Versao = { ...ruim0, cenas: ruim0.cenas.map((x) => ({ ...x, falas: x.falas.map((f) => ({ ...f, midiaId: 'm-sumiu' })) })) };
  p.midias.push({ id: 'm-sumiu', tipo: 'audio', nome: 'gravação apagada.wav', arquivo: 'midias/nao-existe.wav', audio: 'midias/nao-existe.wav', temAudio: true, duracao: 1, origem: 'gravada', estado: 'pronta' });
  p.versoes = [boa, ruim, curta(v, 'Terceira'), longa]; await c.pedir('PUT', `/api/projetos/${p.id}`, p);
});
afterAll(async () => { await e.fechar(); limpar(); });

describe('fila de exportação', () => {
  it('erro em uma versão não atrapalha as outras; o progresso conta quadros de verdade', async () => {
    const ts = (await c.pedir<Trabalho[]>('POST', '/api/fila', { projetoId: p.id, versoes: p.versoes.slice(0, 3).map((v) => v.id) })).corpo; expect(ts.map((t) => t.total)).toEqual(p.versoes.slice(0, 3).map((v) => Math.round(montagem(v).duracao * 30)));
    const vistos = new Set<string>(); let meio = false; const olho = setInterval(async () => { for (const t of await lista()) { vistos.add(t.estado); if (t.id === ts[0].id && t.estado === 'imagem' && t.feito > 0 && t.feito <= t.total) meio = true; } }, 25);
    const [a, b, d] = await Promise.all(ts.map((t) => fim(t.id))); clearInterval(olho);
    expect(a.estado).toBe('pronto'); expect(b.estado).toBe('erro'); expect(b.erro).toContain('gravação apagada.wav'); expect(d.estado).toBe('pronto'); expect(meio).toBe(true); expect(vistos.has('na-fila')).toBe(true);
    const f = path.join(pasta, 'videos-prontos', a.arquivo!); expect(path.basename(f)).toBe('Primeira “começo”.mp4'); expect(path.basename(path.dirname(f))).toBe('A caneca pediu demissão');
    const s = await sondar(f); expect(s).toMatchObject({ largura: 1080, altura: 1920, qps: 30, temAudio: true, codec: 'h264' }); expect(Math.abs(s.duracao - a.duracao)).toBeLessThan(0.04); expect((await decodificar(f, 1))[0].some((x) => Math.abs(x) > 0.02)).toBe(true);
    const irmaos = fs.readdirSync(path.dirname(f)); expect(irmaos.filter((x) => /parcial/.test(x))).toEqual([]); expect(irmaos).toContain('Primeira “começo”.srt'); expect(irmaos).toContain('Primeira “começo”.txt');
    const r = await c.pedir<Buffer>('GET', `/api/fila/${a.id}/mp4`); expect(r.corpo.length).toBe(a.bytes); expect(r.cab.get('content-disposition')).toContain('attachment');
  }, 60000);
  it('cancela o que está rodando, limpa o arquivo parcial e segue a fila; depois tenta de novo só aquele', async () => {
    const [l, k] = (await c.pedir<Trabalho[]>('POST', '/api/fila', { projetoId: p.id, versoes: [p.versoes[3].id, p.versoes[2].id] })).corpo;
    await ate(l.id, (t) => t.estado === 'imagem' && t.feito > 5); await c.pedir('POST', `/api/fila/${l.id}/cancelar`);
    expect((await fim(k.id)).estado).toBe('pronto'); const t = (await lista()).find((x) => x.id === l.id)!; expect(t.estado).toBe('cancelado'); expect(t.feito).toBeLessThan(t.total);
    expect(fs.readdirSync(path.join(pasta, 'videos-prontos', p.nome)).filter((x) => /parcial|Longa/.test(x))).toEqual([]);
    const r = (await c.pedir<Trabalho>('POST', `/api/fila/${l.id}/repetir`)).corpo; expect(r.tentativas).toBe(2); await ate(l.id, (x) => x.estado === 'imagem'); await c.pedir('POST', `/api/fila/${l.id}/cancelar`); expect((await fim(l.id)).estado).toBe('cancelado');
  }, 60000);
  it('depois de corrigir a gravação, a nova tentativa conclui; e nunca sobrescreve um vídeo pronto', async () => {
    const ruim = (await lista()).find((t) => t.estado === 'erro')!; fs.copyFileSync(path.join(pasta, 'projetos', p.id, p.midias[0].arquivo), path.join(pasta, 'projetos', p.id, 'midias', 'nao-existe.wav'));
    await c.pedir('POST', `/api/fila/${ruim.id}/repetir`); expect((await fim(ruim.id)).estado).toBe('pronto');
    const [n] = (await c.pedir<Trabalho[]>('POST', '/api/fila', { projetoId: p.id, versoes: [p.versoes[2].id] })).corpo; expect((await fim(n.id)).arquivo).toMatch(/Terceira \(3\)\.mp4$/);
  }, 60000);
  it('mudar o projeto depois não altera o que já está na fila', async () => {
    const [t] = (await c.pedir<Trabalho[]>('POST', '/api/fila', { projetoId: p.id, versoes: [p.versoes[2].id] })).corpo; await c.pedir('PUT', `/api/projetos/${p.id}`, { ...p, versoes: [] }); expect((await fim(t.id)).estado).toBe('pronto');
  }, 60000);
});
