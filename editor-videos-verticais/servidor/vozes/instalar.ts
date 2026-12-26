// Baixa e instala as vozes locais. Só recebe arquivos: nenhum texto ou mídia do projeto sai do computador.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { PACOTES, type PacoteDeVoz, VOZES_LOCAIS } from '../../motor/vozes.ts';
import { RAIZ, TEMP, VOZES, dentro } from '../caminhos.ts';
import unbzip2 from 'unbzip2-stream';
import { Falha } from '../projetos.ts';
import { extrairTar } from '../tar.ts';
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

/** O pacote da voz é um .tar.bz2 grande: descompacta em partes e conta o que já leu. */
export async function extrairTarBz2(origem: string, destino: string, sinal?: AbortSignal, aoLer: (bytes: number) => void = () => {}) {
  const entrada = fs.createReadStream(origem); let lidos = 0; entrada.on('data', (b) => { lidos += b.length; aoLer(lidos); });
  await extrairTar([entrada, unbzip2()], destino, { sinal });
}
