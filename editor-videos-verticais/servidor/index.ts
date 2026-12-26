// Servidor local do editor. Por padrão só este computador consegue abrir.
import { spawn } from 'node:child_process';
import { randomInt, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { criarExemplo } from '../motor/exemplo/caneca.ts';
import type { Projeto } from '../motor/tipos.ts';
import { PRONTOS, PROJETOS, RAIZ, RECURSOS, TEMP, dentro, garantirPastas, nomeDeArquivo } from './caminhos.ts';
import { caminhoFfmpeg } from './ffmpeg.ts';
import { Fila, srtDaVersao } from './fila.ts';
import { Rotas, type Pedido, anexo, corpoJson, json, servirArquivo } from './http.ts';
import { importarMidia, lerMidia, midiaDeVoz, previaDoRecorte, recortarMidia } from './midias.ts';
import { Falha, criarCopia, criarProjeto, excluirProjeto, lerProjeto, listarCopias, listarProjetos, pastaProjeto, restaurarCopia, salvarProjeto } from './projetos.ts';
import type { PedidoRecorte } from './recorte.ts';
import { enderecosDaRede } from './rede.ts';
import { cancelarInstalacao, catalogo, instalarPacote, motorDisponivel, removerPacote } from './vozes/instalar.ts';
import { fecharNeural, sintetizarNeural } from './vozes/neural.ts';
import { exportarZip, importarZip } from './zip.ts';
import { projetoVazio } from '../motor/padroes.ts';
import { roteiroTxt } from '../motor/instrucoes.ts';

export interface Opcoes { porta?: number; rede?: boolean; codigo?: string; interface?: string }
export interface Editor { servidor: http.Server; porta: number; fila: Fila; codigo?: string; enderecos: string[]; fechar(): Promise<void> }

/** Cria o projeto do exemplo com as vozes e o desenho incluídos no programa. */
export function criarProjetoExemplo(): Projeto {
  const pasta = path.join(RECURSOS, 'exemplo'), arq = path.join(pasta, 'vozes.json'), vozes = fs.existsSync(arq) ? (JSON.parse(fs.readFileSync(arq, 'utf8')) as Record<string, { arquivo: string; duracao: number; envelope: number[] }>) : undefined;
  const p = criarExemplo(vozes), novo = projetoVazio(p.nome), pr = { ...p, id: novo.id, criadoEm: novo.criadoEm, atualizadoEm: novo.atualizadoEm };
  const g = criarProjeto({ ...pr, midias: [] }), dir = path.join(pastaProjeto(pr.id), 'midias');
  const midias = pr.midias.map((m) => { const nome = path.basename(m.arquivo), de = path.join(pasta, nome); if (fs.existsSync(de)) fs.copyFileSync(de, path.join(dir, nome)); return { ...m, arquivo: `midias/${nome}`, ...(m.audio ? { audio: `midias/${path.basename(m.audio)}` } : {}) }; });
  salvarProjeto(pr.id, { ...pr, midias }, g.revisao); return lerProjeto(pr.id);
}
function abrirNoSistema(alvo: string, selecionar = false) {
  const w = process.platform === 'win32', m = process.platform === 'darwin';
  const [cmd, args] = w ? ['explorer.exe', selecionar ? [`/select,"${alvo}"`] : [alvo]] as const : m ? ['open', selecionar ? ['-R', alvo] : [alvo]] as const : ['xdg-open', [selecionar ? path.dirname(alvo) : alvo]] as const;
  const p = spawn(cmd, [...args], { detached: true, stdio: 'ignore', windowsVerbatimArguments: w && selecionar }); p.on('error', () => {}); p.unref();
}

export function rotas(fila: Fila): Rotas {
  const r = new Rotas(), pid = (x: Pedido) => x.p.id;
  r.em('GET', '/api/estado', () => ({ pronto: true, ffmpeg: !!caminhoFfmpeg(), pastaVideos: PRONTOS, pastaProjetos: PROJETOS, motorDeVoz: motorDisponivel(), sistema: process.platform }));
  r.em('GET', '/api/projetos', () => listarProjetos());
  r.em('POST', '/api/projetos', async (x) => { const p = await corpoJson<Partial<Projeto>>(x.req); return criarProjeto(p.esquema === 1 && p.id ? (p as Projeto) : projetoVazio(typeof p.nome === 'string' ? p.nome : '')); });
  r.em('POST', '/api/exemplo', () => criarProjetoExemplo());
  r.em('GET', '/api/projetos/:id', (x) => lerProjeto(pid(x)));
  r.em('PUT', '/api/projetos/:id', async (x) => { const base = x.url.searchParams.get('base'); return salvarProjeto(pid(x), await corpoJson<Projeto>(x.req), base === null ? undefined : +base); });
  r.em('DELETE', '/api/projetos/:id', (x) => { excluirProjeto(pid(x)); return { ok: true }; });
  r.em('GET', '/api/projetos/:id/copias', (x) => listarCopias(pid(x)));
  r.em('POST', '/api/projetos/:id/copias', async (x) => { const c = await corpoJson<{ motivo?: string; projeto?: Projeto }>(x.req); return criarCopia(pid(x), String(c.motivo || 'Cópia manual'), c.projeto?.id === pid(x) ? c.projeto : undefined); });
  r.em('POST', '/api/projetos/:id/copias/:arquivo/restaurar', (x) => restaurarCopia(pid(x), x.p.arquivo));
  r.em('POST', '/api/projetos/:id/midias', (x) => { lerProjeto(pid(x)); const q = x.url.searchParams, papel = q.get('papel'), origem = q.get('origem'); return importarMidia(pid(x), x.req, { nome: q.get('nome') ?? 'arquivo', papel: papel === 'musica' ? 'musica' : 'voz', origem: origem === 'gravada' ? 'gravada' : 'enviada', produtoId: q.get('produtoId') ?? undefined }); });
  r.em('GET', '/api/projetos/:id/midias/:mid', (x) => lerMidia(pid(x), x.p.mid));
  r.em('POST', '/api/projetos/:id/midias/:mid/recorte', async (x) => {
    const o = await corpoJson<PedidoRecorte>(x.req); if (!x.url.searchParams.has('previa')) return recortarMidia(pid(x), x.p.mid, { ...o, inteiro: false });
    const q = await previaDoRecorte(pid(x), x.p.mid, o); x.res.writeHead(200, { 'content-type': 'image/png', 'content-length': q.png.length, 'cache-control': 'no-store', 'x-confianca': String(q.confianca), 'x-aviso': encodeURIComponent(q.aviso ?? '') }); x.res.end(q.png);
  });
  r.em('POST', '/api/projetos/:id/voz', async (x) => {
    lerProjeto(pid(x)); const c = await corpoJson<{ texto?: string; voz?: string; velocidade?: number; tom?: number }>(x.req), texto = String(c.texto ?? '').trim().slice(0, 600); if (!texto) throw new Falha(400, 'Escreva a fala antes de gerar a voz.');
    const lim = (n: unknown, a: number, b: number) => Math.max(a, Math.min(b, Number(n) || 1)), fala = { texto, voz: String(c.voz ?? ''), velocidade: lim(c.velocidade, 0.6, 1.6), tom: lim(c.tom, 0.75, 1.35) }, v = await sintetizarNeural(texto, fala.voz, fala.velocidade, fala.tom).catch((e: Error) => { throw new Falha(503, e.message); });
    return midiaDeVoz(pid(x), v.x, v.sr, fala);
  });
  r.em('GET', '/api/projetos/:id/arquivos/*caminho', (x) => servirArquivo(x, dentro(path.join(pastaProjeto(pid(x)), 'midias'), x.p.caminho.replace(/^midias\//, '')), { cache: 'private, max-age=31536000, immutable' }));
  r.em('GET', '/api/projetos/:id/zip', async (x) => { const p = lerProjeto(pid(x)); x.res.writeHead(200, { 'content-type': 'application/zip', 'content-disposition': anexo(`${nomeDeArquivo(p.nome, 'projeto')}.zip`), 'cache-control': 'no-store' }); await exportarZip(p.id, x.res); });
  r.em('GET', '/api/projetos/:id/versoes/:vid/:tipo', (x) => {
    const p = lerProjeto(pid(x)), v = p.versoes.find((y) => y.id === x.p.vid), t = x.p.tipo; if (!v || (t !== 'srt' && t !== 'txt')) throw new Falha(404, 'Versão não encontrada.');
    const s = `\ufeff${t === 'srt' ? srtDaVersao(v) : roteiroTxt(p, v)}`; x.res.writeHead(200, { 'content-type': t === 'srt' ? 'application/x-subrip; charset=utf-8' : 'text/plain; charset=utf-8', 'content-disposition': anexo(`${nomeDeArquivo(v.nome)}.${t}`), 'cache-control': 'no-store' }); x.res.end(s);
  });
  r.em('POST', '/api/abrir-copia', (x) => importarZip(x.req));
  r.em('GET', '/api/fila', () => fila.trabalhos);
  r.em('POST', '/api/fila', async (x) => { const c = await corpoJson<{ projetoId: string; versoes: string[] }>(x.req); if (!Array.isArray(c.versoes) || !c.versoes.length) throw new Falha(400, 'Escolha pelo menos uma versão.'); if (!caminhoFfmpeg()) throw new Falha(503, 'O FFmpeg não foi encontrado. Feche o editor e abra o INICIAR.bat de novo para baixá-lo.'); return fila.adicionar(String(c.projetoId), c.versoes.map(String)); });
  r.em('POST', '/api/fila/:id/cancelar', (x) => fila.cancelar(pid(x)));
  r.em('POST', '/api/fila/:id/repetir', (x) => fila.repetir(pid(x)));
  r.em('DELETE', '/api/fila/:id', (x) => { fila.remover(pid(x)); return { ok: true }; });
  r.em('GET', '/api/fila/:id/:tipo', (x) => { const t = x.p.tipo; if (t !== 'mp4' && t !== 'srt' && t !== 'txt') throw new Falha(404, 'Arquivo não encontrado.'); const f = fila.caminho(pid(x), t); servirArquivo(x, f, x.url.searchParams.has('ver') ? {} : { baixar: path.basename(f) }); });
  r.em('POST', '/api/fila/:id/mostrar', (x) => { abrirNoSistema(fila.caminho(pid(x), 'mp4'), true); return { ok: true }; });
  r.em('POST', '/api/pasta', () => { fs.mkdirSync(PRONTOS, { recursive: true }); abrirNoSistema(PRONTOS); return { ok: true }; });
  r.em('GET', '/api/vozes', () => catalogo());
  r.em('POST', '/api/vozes/:id/instalar', (x) => { void instalarPacote(pid(x)); return catalogo(); });
  r.em('POST', '/api/vozes/:id/cancelar', (x) => { cancelarInstalacao(pid(x)); return catalogo(); });
  r.em('DELETE', '/api/vozes/:id', (x) => { removerPacote(pid(x)); return catalogo(); });
  r.em('GET', '/recursos/*caminho', (x) => { const c = x.p.caminho; if (!/^(?:sons|fontes|exemplo)\//.test(c)) throw new Falha(404, 'Arquivo não encontrado.'); servirArquivo(x, dentro(RECURSOS, c), { cache: 'public, max-age=86400' }); });
  return r;
}

const CSP = "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; font-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
export async function iniciar(op: Opcoes = {}): Promise<Editor> {
  garantirPastas(); for (const f of fs.existsSync(TEMP) ? fs.readdirSync(TEMP) : []) if (/\.parcial/.test(f)) fs.rmSync(path.join(TEMP, f), { force: true });
  const fila = new Fila(), r = rotas(fila), telas = op.interface ?? [path.join(RAIZ, 'programa', 'interface'), path.join(import.meta.dirname, 'interface')].find((d) => fs.existsSync(path.join(d, 'index.html'))) ?? '', codigo = op.rede ? op.codigo ?? String(randomInt(100000, 1000000)) : undefined, ips = op.rede ? enderecosDaRede() : [];
  const igual = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
  let erros = 0, soltar = 0;
  const servidor = http.createServer(async (req, res) => {
    const x: Pedido = { req, res, url: new URL('http://local/'), p: {} };
    try {
      res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'no-referrer'); res.setHeader('cross-origin-resource-policy', 'same-origin');
      const host = String(req.headers.host ?? '').replace(/:\d+$/, '').toLowerCase(), local = ['localhost', '127.0.0.1', '[::1]'].includes(host), remoto = req.socket.remoteAddress ?? '', deCasa = /^(?:::ffff:)?127\.|^::1$/.test(remoto);
      // nomes desconhecidos indicam uma página externa tentando falar com o editor
      if (!local && !ips.includes(host)) throw new Falha(403, 'Endereço não permitido.');
      const origem = req.headers.origin; if (origem && new URL(origem).host !== req.headers.host) throw new Falha(403, 'Pedido de outra página recusado.');
      if (req.method !== 'GET' && req.method !== 'HEAD' && req.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(String(req.headers['sec-fetch-site']))) throw new Falha(403, 'Pedido de outra página recusado.');
      x.url = new URL(req.url ?? '/', 'http://local'); const caminho = x.url.pathname;
      if (codigo && !deCasa) {
        const dado = x.url.searchParams.get('codigo'), bolacha = req.headers.cookie?.match(/(?:^|;\s*)acesso=(\d{6})/)?.[1];
        if (Date.now() < soltar) throw new Falha(429, 'Muitas tentativas. Espere um minuto.');
        if (dado && igual(dado, codigo)) { erros = 0; res.writeHead(302, { 'set-cookie': `acesso=${codigo}; Path=/; HttpOnly; SameSite=Strict`, location: '/' }); res.end(); return; }
        if (!bolacha || !igual(bolacha, codigo)) { if (dado && ++erros >= 8) { erros = 0; soltar = Date.now() + 60000; } res.writeHead(401, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'" }); res.end(`<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Código de acesso</title><body style="font:18px system-ui;padding:32px;max-width:420px;margin:auto"><h1 style="font-size:24px">Código de acesso</h1><p>Digite o número que aparece na janela do editor no computador.</p><form><input name="codigo" inputmode="numeric" maxlength="6" autofocus style="font-size:28px;width:180px;padding:8px"><button style="font-size:20px;padding:10px 18px;margin-left:8px">Entrar</button></form>${dado ? '<p>Código incorreto.</p>' : ''}`); return; }
      }
      const a = r.achar(req.method === 'HEAD' ? 'GET' : req.method ?? 'GET', caminho);
      if (a === 'metodo') throw new Falha(405, 'Operação não permitida neste endereço.');
      if (a) { x.p = a.p; const v = await a.fazer(x); if (!res.headersSent && !res.writableEnded) json(res, v ?? { ok: true }); return; }
      if (caminho.startsWith('/api/') || caminho.startsWith('/recursos/')) throw new Falha(404, 'Endereço não encontrado.');
      if (!telas) throw new Falha(503, 'A interface ainda não foi construída. Rode “npm run build”.');
      let f: string; try { f = dentro(telas, `.${decodeURIComponent(caminho)}`); } catch { throw new Falha(404, 'Arquivo não encontrado.'); }
      const existe = caminho !== '/' && fs.existsSync(f) && fs.statSync(f).isFile(); if (!existe && path.extname(caminho)) throw new Falha(404, 'Arquivo não encontrado.');
      res.setHeader('content-security-policy', CSP); res.setHeader('permissions-policy', 'camera=(self), microphone=(self)'); servirArquivo(x, existe ? f : path.join(telas, 'index.html'), { cache: caminho.startsWith('/partes/') ? 'public, max-age=31536000, immutable' : 'no-cache' });
    } catch (e) {
      const f = e instanceof Falha ? e : null; if (!f) console.error(`[erro] ${req.method} ${x.url.pathname}: ${(e as Error).stack ?? e}`);
      if (!req.complete) req.resume();
      if (res.headersSent) { res.destroy(); return; }
      json(res, { erro: f ? f.message : /fora da pasta/.test((e as Error).message) ? 'Endereço inválido.' : (e as Error).message || 'Algo deu errado no editor.', detalhe: f?.extra }, f?.codigo ?? (/fora da pasta/.test((e as Error).message) ? 400 : 500));
    }
  });
  servidor.requestTimeout = 0; servidor.headersTimeout = 60000;
  const pedida = op.porta ?? 4580, porta = await new Promise<number>((ok, nao) => {
    let tent = 0; const tentar = (p: number) => { servidor.once('error', (e: NodeJS.ErrnoException) => { if (e.code === 'EADDRINUSE' && pedida !== 0 && tent < 20) { tent++; tentar(p + 1); } else nao(e); }); servidor.listen(p, op.rede ? '0.0.0.0' : '127.0.0.1', () => { servidor.removeAllListeners('error'); ok((servidor.address() as { port: number }).port); }); }; tentar(pedida);
  });
  return { servidor, porta, fila, codigo, enderecos: [`http://localhost:${porta}`, ...ips.map((i) => `http://${i}:${porta}`)], fechar: () => new Promise((ok) => { fila.encerrar(); fecharNeural(); servidor.closeAllConnections(); servidor.close(() => ok()); }) };
}

/** Se o editor já está aberto, mostra a janela existente em vez de abrir outro. */
async function jaAberto(porta: number): Promise<boolean> { try { const r = await fetch(`http://localhost:${porta}/api/estado`, { signal: AbortSignal.timeout(700) }), j = (await r.json()) as { pronto?: boolean; pastaProjetos?: string }; return !!j.pronto && j.pastaProjetos === PROJETOS; } catch { return false; } }
const abrirNavegador = (u: string) => { const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', u]] as const : process.platform === 'darwin' ? ['open', [u]] as const : ['xdg-open', [u]] as const, p = spawn(c, [...a], { detached: true, stdio: 'ignore', windowsHide: true }); p.on('error', () => {}); p.unref(); };

async function principal() {
  const arg = (n: string) => process.argv.find((a) => a === `--${n}` || a.startsWith(`--${n}=`)), valor = (n: string) => arg(n)?.split('=')[1], porta = Number(valor('porta') ?? process.env.EDITOR_PORTA ?? 4580), abrir = !arg('sem-abrir'), rede = !!arg('rede');
  if (!rede && (await jaAberto(porta))) { console.log(`O editor já está aberto em http://localhost:${porta}`); if (abrir) abrirNavegador(`http://localhost:${porta}`); return; }
  const e = await iniciar({ porta, rede });
  console.log(`\n  Editor aberto em ${e.enderecos[0]}\n  Vídeos prontos em ${PRONTOS}`);
  if (!caminhoFfmpeg()) console.log('  Atenção: o FFmpeg não foi encontrado; sem ele não dá para exportar nem importar vídeos.');
  if (e.codigo) {
    const [certo, ...outros] = e.enderecos.slice(1);
    if (!certo) console.log('\n  Este computador está sem rede. Conecte ao Wi-Fi e abra de novo para usar no celular.');
    else { console.log(`\n  No celular, na mesma rede Wi-Fi, abra o navegador e digite:\n\n    ${certo}\n\n  Código de acesso: ${e.codigo}`); if (outros.length) console.log(`  Se não abrir, tente: ${outros.join('  ou  ')}`); }
  }
  console.log('\n  Para fechar o editor, feche esta janela.\n');
  if (abrir) abrirNavegador(e.enderecos[0]);
  const sair = () => { void e.fechar().then(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); }; process.on('SIGINT', sair); process.on('SIGTERM', sair); process.on('SIGHUP', sair);
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) void principal();
