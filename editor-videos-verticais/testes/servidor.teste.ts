import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { strFromU8, unzipSync, zipSync, strToU8 } from 'fflate';
import { createCanvas } from '@napi-rs/canvas';
import type { Projeto } from '../motor/tipos.ts';
import { cliente, cru, ff, iniciar, limpar, novo, pasta } from './apoio-servidor.ts';

let e: Awaited<ReturnType<typeof iniciar>>, c: ReturnType<typeof cliente>;
beforeAll(async () => { fs.mkdirSync(novo('tela'), { recursive: true }); fs.writeFileSync(novo('tela/index.html'), '<!doctype html><title>x</title>'); e = await iniciar({ porta: 0, interface: novo('tela') }); c = cliente(e.porta); });
afterAll(async () => { await e.fechar(); limpar(); });

describe('projetos em disco', () => {
  it('salva, reabre e recusa gravação por cima de outra janela', async () => {
    const p = (await c.pedir<Projeto & { revisao: number }>('POST', '/api/projetos', { nome: 'Feira de sábado' })).corpo;
    const a = await c.pedir('PUT', `/api/projetos/${p.id}?base=${p.revisao}`, { ...p, nome: 'Feira de domingo' }); expect(a.corpo.revisao).toBe(p.revisao + 1);
    expect((await c.pedir<Projeto>('GET', `/api/projetos/${p.id}`)).corpo.nome).toBe('Feira de domingo');
    const b = await c.pedir('PUT', `/api/projetos/${p.id}?base=${p.revisao}`, p); expect(b.codigo).toBe(409); expect(b.corpo.erro).toContain('outra janela');
    expect((await c.pedir<Projeto>('GET', `/api/projetos/${p.id}`)).corpo.nome).toBe('Feira de domingo');
    expect((await c.pedir('PUT', `/api/projetos/${p.id}`, { esquema: 1, id: p.id })).codigo).toBe(400);
  });
  it('guarda cópias recuperáveis com o motivo, e restaurar também é reversível', async () => {
    const p = (await c.pedir<Projeto & { revisao: number }>('POST', '/api/projetos', { nome: 'Original' })).corpo, u = `/api/projetos/${p.id}`;
    await c.pedir('POST', `${u}/copias`, { motivo: 'Antes de criar 5 versões (lote)' });
    await c.pedir('PUT', `${u}?base=1`, { ...p, nome: 'Mudado' });
    const l = (await c.pedir('GET', `${u}/copias`)).corpo; expect(l).toHaveLength(1); expect(l[0].motivo).toBe('Antes de criar 5 versões lote');
    const r = await c.pedir<Projeto>('POST', `${u}/copias/${l[0].arquivo}/restaurar`); expect(r.corpo.nome).toBe('Original');
    const l2 = (await c.pedir('GET', `${u}/copias`)).corpo; expect(l2).toHaveLength(2); expect(l2[0].motivo).toBe('Antes de restaurar');
  });
  it('recupera a última cópia quando o arquivo principal está danificado', async () => {
    const p = (await c.pedir<Projeto>('POST', '/api/projetos', { nome: 'Queda de luz' })).corpo; await c.pedir('POST', `/api/projetos/${p.id}/copias`, { motivo: 'teste' });
    fs.writeFileSync(path.join(pasta, 'projetos', p.id, 'projeto.json'), '{"esquema":1,"id'); expect((await c.pedir<Projeto>('GET', `/api/projetos/${p.id}`)).corpo.nome).toBe('Queda de luz');
  });
  it('excluir manda para a lixeira do editor', async () => { const p = (await c.pedir<Projeto>('POST', '/api/projetos', {})).corpo; await c.pedir('DELETE', `/api/projetos/${p.id}`); expect((await c.pedir('GET', `/api/projetos/${p.id}`)).codigo).toBe(404); expect(fs.readdirSync(path.join(pasta, 'projetos', '_lixeira')).some((f) => f.startsWith(p.id))).toBe(true); expect((await c.pedir('GET', '/api/projetos')).corpo.some((x: { id: string }) => x.id.startsWith('_'))).toBe(false); });
  it('cria o exemplo com vozes e abre os arquivos pelo navegador', async () => {
    const p = (await c.pedir<Projeto>('POST', '/api/exemplo')).corpo; expect(p.nome).toBe('A caneca pediu demissão'); expect(p.midias.length).toBe(5);
    for (const m of p.midias) { const r = await c.pedir<Buffer>('GET', `/api/projetos/${p.id}/arquivos/${m.audio ?? m.arquivo}`); expect(r.codigo).toBe(200); expect(r.corpo.length).toBeGreaterThan(2000); }
    const srt = (await c.pedir<Buffer>('GET', `/api/projetos/${p.id}/versoes/${p.versoes[0].id}/srt`)); expect(srt.corpo.toString()).toContain('00:00:'); expect(srt.cab.get('content-disposition')).toContain('.srt');
  });
});

describe('segurança do programa local', () => {
  it('recusa outro endereço no cabeçalho Host e pedidos vindos de outra página', async () => {
    expect((await cru(e.porta, { path: '/api/projetos', headers: { host: 'pagina-estranha.com' } })).codigo).toBe(403);
    expect((await cru(e.porta, { path: '/api/projetos', method: 'POST', headers: { host: `localhost:${e.porta}`, origin: 'https://pagina-estranha.com' } }, '{}')).codigo).toBe(403);
    expect((await cru(e.porta, { path: '/api/projetos', method: 'POST', headers: { host: `localhost:${e.porta}`, 'sec-fetch-site': 'cross-site' } }, '{}')).codigo).toBe(403);
    expect((await cru(e.porta, { path: '/api/projetos', headers: { host: `localhost:${e.porta}`, origin: `http://localhost:${e.porta}` } })).codigo).toBe(200);
  });
  it('não entrega arquivos fora das pastas', async () => {
    const p = (await c.pedir<Projeto>('POST', '/api/projetos', {})).corpo;
    for (const u of [`/api/projetos/${p.id}/arquivos/..%2Fprojeto.json`, `/api/projetos/${p.id}/arquivos/midias/..%2F..%2F..%2Fpackage.json`, '/recursos/..%2Fpackage.json', '/recursos/sons/..%2F..%2Fpackage.json', '/..%2F..%2Fetc%2Fpasswd', '/api/projetos/..%2F..%2Fx']) { const r = await cru(e.porta, { path: u, headers: { host: 'localhost' } }); expect([400, 404], u).toContain(r.codigo); expect(r.texto).not.toMatch(/"esquema"|root:|dependencies/); }
  });
  it('página com política de conteúdo e erros em português', async () => { const r = await c.pedir('GET', '/'); expect(r.cab.get('content-security-policy')).toContain("default-src 'self'"); const n = await c.pedir('GET', '/api/nada'); expect(n.codigo).toBe(404); expect(n.corpo.erro).toBe('Endereço não encontrado.'); expect((await c.pedir('POST', '/api/estado')).codigo).toBe(405); });
  it('no modo rede, outro aparelho só entra com o código', async () => {
    const ip = Object.values(os.networkInterfaces()).flat().find((i) => i && i.family === 'IPv4' && !i.internal)?.address; if (!ip) return;
    const n = await iniciar({ porta: 0, rede: true, codigo: '482913', interface: novo('tela') });
    try {
      const u = `http://${ip}:${n.porta}`; expect((await fetch(`${u}/api/projetos`)).status).toBe(401); expect((await fetch(`${u}/?codigo=000000`, { redirect: 'manual' })).status).toBe(401);
      const r = await fetch(`${u}/?codigo=482913`, { redirect: 'manual' }); expect(r.status).toBe(302); const b = r.headers.get('set-cookie')!; expect(b).toContain('HttpOnly');
      expect((await fetch(`${u}/api/projetos`, { headers: { cookie: b.split(';')[0] } })).status).toBe(200);
    } finally { await n.fechar(); }
  });
});

describe('mídias enviadas', () => {
  let id = ''; beforeAll(async () => { id = (await c.pedir<Projeto>('POST', '/api/projetos', { nome: 'Mídias' })).corpo.id; });
  const foto = (w: number, h: number, transp: boolean) => { const k = createCanvas(w, h), x = k.getContext('2d'); if (!transp) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); } x.fillStyle = '#d33'; x.fillRect(w * 0.1, h * 0.1, w * 0.3, h * 0.3); return k; };
  it('foto com fundo transparente mantém a transparência; foto grande é reduzida', async () => {
    fs.writeFileSync(novo('recorte.png'), foto(400, 300, true).toBuffer('image/png')); fs.writeFileSync(novo('grande.jpg'), foto(4000, 3000, false).toBuffer('image/jpeg'));
    const [a, b] = await Promise.all([c.enviar(id, novo('recorte.png')), c.enviar(id, novo('grande.jpg'))]);
    expect(a).toMatchObject({ tipo: 'imagem', temTransparencia: true, largura: 400, altura: 300, estado: 'pronta' }); expect(b.temTransparencia).toBe(false); expect(Math.max(b.largura!, b.altura!)).toBe(2160); expect(b.miniatura).toBeTruthy();
  });
  it('três clipes de 6, 7 e 6 s: duração exata, 30 qps, som, último quadro', async () => {
    const dur = [6, 7, 6], fontes = ['25', '30000/1001', '60'];
    dur.forEach((d, i) => ff('-f', 'lavfi', '-i', `testsrc2=size=${i ? '270x480' : '480x270'}:rate=${fontes[i]}:duration=${d}`, '-f', 'lavfi', '-i', `sine=frequency=${200 + i * 90}:duration=${d}`, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', novo(`Tomada ${i + 1}.mp4`)));
    const ms = await Promise.all(dur.map((_, i) => c.enviar(id, novo(`Tomada ${i + 1}.mp4`))));
    ms.forEach((m, i) => { expect(m.estado, m.erro).toBe('pronta'); expect(m).toMatchObject({ tipo: 'video', temAudio: true, nome: `Tomada ${i + 1}.mp4` }); expect(Math.abs(m.duracao! - dur[i])).toBeLessThan(0.05); expect(m.envelope!.length).toBeGreaterThan(dur[i] * 29); expect(m.ultimoQuadro).toMatch(/\.jpg$/); expect(m.tira).toMatchObject({ quadros: dur[i], arquivo: expect.stringMatching(/tira\.jpg$/) }); });
    const px = await c.pedir<Buffer>('GET', `/api/projetos/${id}/arquivos/${ms[0].proxy}`); expect(px.cab.get('content-type')).toBe('video/mp4');
    const r = await fetch(`${c.base}/api/projetos/${id}/arquivos/${ms[0].proxy}`, { headers: { range: 'bytes=0-99' } }); expect(r.status).toBe(206); expect((await r.arrayBuffer()).byteLength).toBe(100); expect(r.headers.get('content-range')).toBe(`bytes 0-99/${px.corpo.length}`);
  }, 40000);
  it('vídeo de celular: respeita a rotação e o áudio que começa depois da imagem', async () => {
    // clarão e bipe no segundo 1; o áudio só começa em 0,4 s no arquivo
    ff('-f', 'lavfi', '-i', "color=black:s=480x270:r=30:d=3,drawbox=color=white:t=fill:enable='between(t,1,1.2)'", '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', novo('v.mp4')); ff('-f', 'lavfi', '-i', "aevalsrc='if(between(t,0.6,0.9),0.6*sin(2*PI*440*t),0)':d=2.4:s=44100", '-c:a', 'aac', novo('a.m4a'));
    ff('-display_rotation', '90', '-i', novo('v.mp4'), '-itsoffset', '0.4', '-i', novo('a.m4a'), '-map', '0:v', '-map', '1:a', '-c', 'copy', novo('celular.mov'));
    const m = await c.enviar(id, novo('celular.mov')); expect(m.estado, m.erro).toBe('pronta'); expect(m.altura!).toBeGreaterThan(m.largura!); const w = (await c.pedir<Buffer>('GET', `/api/projetos/${id}/arquivos/${m.audio}`)).corpo, x = new Int16Array(w.buffer.slice(w.byteOffset + 44, w.byteOffset + (w.length & ~1))); let k = 0; while (k < x.length && Math.abs(x[k]) < 3000) k++; expect(Math.abs(k / 48000 - 1)).toBeLessThan(0.034);
    ff('-i', path.join(pasta, 'projetos', id, m.proxy!), '-vf', 'scale=4:4,format=gray', '-f', 'rawvideo', novo('luz.raw')); const luz = fs.readFileSync(novo('luz.raw')); let q = 0; while (q * 16 < luz.length && luz[q * 16] < 128) q++; expect(Math.abs(q / 30 - 1)).toBeLessThan(0.034);
  }, 30000);
  it('vídeo HDR do iPhone (HEVC de 10 bits, HLG): branco continua branco e a pele mantém a cor', async () => {
    const paraHlg = 'scale=out_color_matrix=bt709:out_range=tv,format=yuv444p16le,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv,zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt2020:t=arib-std-b67:m=bt2020nc:r=tv:npl=203,format=yuv420p10le';
    ff('-f', 'lavfi', '-i', 'color=white:s=270x480:r=30:d=0.6,format=rgb24,drawbox=y=240:h=240:color=0xE0AC8C:t=fill', '-vf', paraHlg, '-c:v', 'libx265', '-preset', 'ultrafast', '-crf', '12', '-x265-params', 'log-level=error:colorprim=bt2020:transfer=arib-std-b67:colormatrix=bt2020nc', '-color_primaries', 'bt2020', '-color_trc', 'arib-std-b67', '-colorspace', 'bt2020nc', '-tag:v', 'hvc1', novo('iphone.mov'));
    const m = await c.enviar(id, novo('iphone.mov')); expect(m.estado, m.erro).toBe('pronta'); ff('-i', path.join(pasta, 'projetos', id, m.proxy!), '-frames:v', '1', '-vf', 'scale=2:4:flags=area:in_color_matrix=bt709,format=rgb24', '-f', 'rawvideo', novo('cor.raw'));
    const b = fs.readFileSync(novo('cor.raw')), cor = (y: number) => [...b.subarray(y * 6, y * 6 + 3)]; for (const x of cor(0)) expect(x).toBeGreaterThan(238); [224, 172, 140].forEach((x, i) => expect(Math.abs(cor(3)[i] - x), `pele ${cor(3)}`).toBeLessThan(9));
  }, 30000);
  it('gravação do navegador (WebM sem duração no cabeçalho) entra como voz aparada', async () => {
    ff('-f', 'lavfi', '-i', "aevalsrc='if(between(t,0.8,1.9),0.3*sin(2*PI*220*t),0)':d=3:s=48000", '-c:a', 'libopus', '-f', 'webm', '-live', '1', novo('fala.webm'));
    const m = await c.enviar(id, novo('fala.webm'), '&origem=gravada'); expect(m).toMatchObject({ tipo: 'audio', origem: 'gravada', estado: 'pronta' }); expect(m.duracao!).toBeGreaterThan(1.05); expect(m.duracao!).toBeLessThan(1.6);
  });
  it('explica os arquivos que não servem', async () => {
    const erro = async (nome: string, b: Buffer) => { const r = await c.pedir('POST', `/api/projetos/${id}/midias?nome=${encodeURIComponent(nome)}`, b); return [r.codigo, r.corpo.erro]; };
    expect(await erro('lista.docx', Buffer.from('isto não é mídia, é um texto comum'))).toEqual([415, expect.stringContaining('Use JPG, PNG')]);
    expect(await erro('IMG_1.HEIC', Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypheic0000mif1heic')]))).toEqual([415, expect.stringContaining('HEIC')]);
    expect(await erro('foto.jpg', Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4]))).toEqual([415, expect.stringContaining('não é uma imagem válida')]);
    expect((await erro('vazio.mp4', Buffer.alloc(0)))[0]).toBe(400);
  });
  it('recorta o fundo liso da foto', async () => {
    const k = createCanvas(500, 700), x = k.getContext('2d'); x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 500, 700); x.fillStyle = '#1b5fa8'; x.fillRect(150, 200, 200, 350); fs.writeFileSync(novo('produto.jpg'), k.toBuffer('image/jpeg', 92));
    const m = await c.enviar(id, novo('produto.jpg')), r = (await c.pedir('POST', `/api/projetos/${id}/midias/${m.id}/recorte`, { tolerancia: 0.35 })).corpo; expect(r.midia).toMatchObject({ temTransparencia: true, origem: 'recorte' }); expect(r.midia.largura).toBeLessThan(260); expect(r.confianca).toBeGreaterThan(0.5);
  });
});

describe('cópia editável em ZIP', () => {
  it('leva o projeto e as mídias e abre em outro computador', async () => {
    const p = (await c.pedir<Projeto>('POST', '/api/exemplo')).corpo, z = (await c.pedir<Buffer>('GET', `/api/projetos/${p.id}/zip`)); expect(z.cab.get('content-disposition')).toContain('A%20caneca%20pediu%20demiss%C3%A3o.zip');
    const u = unzipSync(new Uint8Array(z.corpo)); expect(Object.keys(u).filter((n) => n.startsWith('midias/')).length).toBe(5); expect(JSON.parse(strFromU8(u['projeto.json'])).nome).toBe(p.nome);
    const n = (await c.pedir<Projeto>('POST', '/api/abrir-copia', z.corpo)).corpo; expect(n.id).not.toBe(p.id); expect(n.versoes).toEqual(p.versoes);
    for (const m of n.midias) { expect(m.estado).toBe('pronta'); expect((await c.pedir('GET', `/api/projetos/${n.id}/arquivos/${m.arquivo}`)).codigo).toBe(200); }
  });
  it('ignora caminhos maliciosos e recusa ZIP que não é projeto', async () => {
    const p = (await c.pedir<Projeto>('POST', '/api/projetos', { nome: 'x' })).corpo, mal = zipSync({ 'projeto.json': strToU8(JSON.stringify({ ...p, midias: [{ id: 'm1', tipo: 'imagem', nome: 'a', arquivo: '../../../segredo.txt', origem: 'enviada', estado: 'pronta' }, { id: 'm2', tipo: 'audio', nome: 'b', arquivo: 'midias/b.wav', audio: '..\\..\\x', origem: 'enviada', estado: 'pronta' }] })), '../../fora.txt': strToU8('x'), 'midias/../../fora2.txt': strToU8('x'), 'midias/b.wav': strToU8('RIFF') });
    const r = await c.pedir<Projeto>('POST', '/api/abrir-copia', Buffer.from(mal)); expect(r.codigo).toBe(200); expect(r.corpo.midias.map((m) => m.id)).toEqual(['m2']); expect(r.corpo.midias[0].audio).toBeUndefined();
    expect(fs.existsSync(path.join(pasta, 'fora.txt'))).toBe(false); expect(fs.existsSync(path.join(pasta, 'projetos', 'fora2.txt'))).toBe(false);
    const antes = fs.readdirSync(path.join(pasta, 'projetos')).length; expect((await c.pedir('POST', '/api/abrir-copia', Buffer.from(zipSync({ 'a.txt': strToU8('oi') })))).codigo).toBe(415); expect((await c.pedir('POST', '/api/abrir-copia', Buffer.from('texto qualquer'))).codigo).toBe(415); expect(fs.readdirSync(path.join(pasta, 'projetos')).length).toBe(antes);
  });
});
