// Baixa e instala as vozes locais. Só recebe arquivos: nenhum texto ou mídia do projeto sai do computador.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { PACOTES, type PacoteDeVoz, VOZES_LOCAIS } from '../../motor/vozes.ts';
import { RAIZ, TEMP, VOZES, dentro } from '../caminhos.ts';
import { Falha } from '../projetos.ts';
import { fecharNeural, pacoteInstalado } from './neural.ts';

export type EstadoPacote = 'ausente' | 'baixando' | 'instalando' | 'instalado' | 'erro';
export interface SituacaoPacote { id: string; estado: EstadoPacote; feito: number; total: number; erro?: string }
const andamento = new Map<string, SituacaoPacote & { parar?: AbortController }>();
const exigir = createRequire(path.join(RAIZ, 'package.json'));
let motor: boolean | undefined;
/** O programa de voz é opcional: sem ele, gravar e importar continuam funcionando. */
export function motorDisponivel(): boolean { if (motor === undefined) try { exigir.resolve('sherpa-onnx-node'); motor = true; } catch { motor = false; } return motor; }

export function situacao(id: string): SituacaoPacote {
  const p = PACOTES.find((x) => x.id === id); if (!p) throw new Falha(404, 'Pacote de voz desconhecido.');
  const a = andamento.get(id); if (a && a.estado !== 'instalado') { const { parar: _, ...r } = a; return r; }
  return { id, estado: pacoteInstalado(id) ? 'instalado' : 'ausente', feito: 0, total: p.bytes };
}
export const catalogo = () => ({ motor: motorDisponivel(), pacotes: PACOTES.map((p) => ({ nome: p.nome, resumo: p.resumo, licenca: p.licenca, baixaMB: p.baixaMB, ocupaMB: p.ocupaMB, ...situacao(p.id) })), vozes: VOZES_LOCAIS.map((v) => ({ ...v, instalada: motorDisponivel() && pacoteInstalado(v.pacote) })) });

export function cancelarInstalacao(id: string) { andamento.get(id)?.parar?.abort(); }
export function removerPacote(id: string) { const p = PACOTES.find((x) => x.id === id); if (!p) throw new Falha(404, 'Pacote de voz desconhecido.'); cancelarInstalacao(id); fecharNeural(); fs.rmSync(dentro(VOZES, p.pasta), { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); andamento.delete(id); }

export function instalarPacote(id: string, url?: string): Promise<void> {
  const p = PACOTES.find((x) => x.id === id); if (!p) throw new Falha(404, 'Pacote de voz desconhecido.');
  const a = andamento.get(id); if (a?.estado === 'baixando' || a?.estado === 'instalando') return Promise.resolve();
  if (pacoteInstalado(id)) return Promise.resolve();
  const parar = new AbortController(), s = { id, estado: 'baixando' as EstadoPacote, feito: 0, total: p.bytes, parar, erro: undefined as string | undefined }; andamento.set(id, s);
  return baixarEInstalar(p, url ?? p.url, s, parar.signal).then(() => { s.estado = 'instalado'; }, (e: Error) => {
    if (parar.signal.aborted) { andamento.delete(id); return; }
    s.estado = 'erro'; s.erro = /fetch failed|network|ENOTFOUND|ECONN|terminated/i.test(`${e.message} ${(e.cause as Error | undefined)?.message ?? ''}`) ? 'Não consegui baixar. Confira a internet e tente de novo.' : e.message;
  });
}

async function baixarEInstalar(p: PacoteDeVoz, url: string, s: SituacaoPacote, sinal: AbortSignal) {
  fs.mkdirSync(TEMP, { recursive: true }); fs.mkdirSync(VOZES, { recursive: true });
  const pac = path.join(TEMP, `voz-${p.id}.parcial`), provisoria = path.join(VOZES, `.${p.pasta}.novo`), final = path.join(VOZES, p.pasta);
  try {
    const r = await fetch(url, { signal: sinal, redirect: 'follow' }); if (!r.ok || !r.body) throw new Error(`O endereço das vozes respondeu com o código ${r.status}.`);
    const h = createHash('sha256');
    await pipeline(Readable.fromWeb(r.body as never), new Transform({ transform(b: Buffer, _e, ok) { h.update(b); s.feito += b.length; ok(null, b); } }), fs.createWriteStream(pac), { signal: sinal });
    if (h.digest('hex') !== p.sha256) throw new Error('O arquivo baixado está diferente do original. Nada foi instalado; tente de novo.');
    Object.assign(s, { estado: 'instalando', feito: 0, total: fs.statSync(pac).size });
    fs.rmSync(provisoria, { recursive: true, force: true });
    await extrairTarBz2(pac, provisoria, sinal, (n) => { s.feito = n; });
    fs.rmSync(final, { recursive: true, force: true }); fs.renameSync(path.join(provisoria, p.pasta), final);
    if (!pacoteInstalado(p.id)) throw new Error('O pacote de voz veio incompleto.');
  } finally { fs.rmSync(pac, { force: true }); fs.rmSync(provisoria, { recursive: true, force: true }); }
}

/** Descompacta sem depender de programas do Windows. Só grava arquivos comuns dentro da pasta de destino. */
export async function extrairTarBz2(origem: string, destino: string, sinal?: AbortSignal, aoLer: (bytes: number) => void = () => {}) {
  const unbz2 = exigir('unbzip2-stream') as () => NodeJS.ReadWriteStream, entrada = fs.createReadStream(origem); let lidos = 0;
  entrada.on('data', (b) => { lidos += b.length; aoLer(lidos); });
  let sobra = Buffer.alloc(0), falta = 0, preenche = 0, fd: number | null = null, longo = '';
  const fechar = () => { if (fd !== null) fs.closeSync(fd); fd = null; };
  fs.mkdirSync(destino, { recursive: true });
  const saida = new Transform({
    transform(b: Buffer, _e, ok) {
      try {
        let d = sobra.length ? Buffer.concat([sobra, b]) : b;
        while (d.length) {
          if (falta > 0) { const n = Math.min(falta, d.length); if (fd !== null) fs.writeSync(fd, d, 0, n); falta -= n; d = d.subarray(n); if (!falta) fechar(); continue; }
          if (preenche > 0) { const n = Math.min(preenche, d.length); preenche -= n; d = d.subarray(n); continue; }
          if (d.length < 512) break;
          const c = d.subarray(0, 512); d = d.subarray(512); if (c.every((x) => x === 0)) continue;
          const txt = (a: number, n: number) => { const f = c.indexOf(0, a); return c.toString('utf8', a, f < 0 || f > a + n ? a + n : f); }, tam = Number.parseInt(txt(124, 12).trim() || '0', 8), tipo = String.fromCharCode(c[156] || 48), pre = txt(257, 5) === 'ustar' ? txt(345, 155) : '';
          let nome = longo || (pre ? `${pre}/${txt(0, 100)}` : txt(0, 100)); preenche = (512 - (tam % 512)) % 512; falta = tam;
          if (tipo === 'L') { if (d.length < tam + preenche) { sobra = Buffer.concat([c, d]); falta = preenche = 0; return ok(); } longo = d.toString('utf8', 0, tam).replace(/\0.*$/s, ''); d = d.subarray(tam + preenche); falta = preenche = 0; continue; }
          longo = ''; nome = nome.replace(/^(?:\.\/)+/, ''); if (!nome) continue;
          const alvo = dentro(destino, nome);
          if (tipo === '5') fs.mkdirSync(alvo, { recursive: true }); else if (tipo === '0') { fs.mkdirSync(path.dirname(alvo), { recursive: true }); fd = fs.openSync(alvo, 'w'); if (!tam) fechar(); }
        }
        sobra = Buffer.from(d); ok();
      } catch (e) { ok(e as Error); }
    },
  });
  try { saida.resume(); await pipeline(entrada, unbz2(), saida, { signal: sinal }); } finally { fechar(); }
  if (falta > 0) throw new Error('O arquivo da voz está incompleto.');
}
