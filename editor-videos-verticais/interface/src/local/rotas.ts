// As chamadas que a interface faz ao programa do computador, respondidas aqui, no iPhone.
import { roteiroTxt } from '../../../motor/instrucoes.ts';
import { paraSrt } from '../../../motor/legenda.ts';
import { projetoVazio } from '../../../motor/padroes.ts';
import type { PedidoRecorte } from '../../../motor/recorte.ts';
import { montagem } from '../../../motor/tempo.ts';
import type { Midia, Projeto } from '../../../motor/tipos.ts';
import { ErroApi } from '../nucleo/erros.ts';
import { codificacaoDisponivel } from './exportar.ts';
import { iniciarImportacao, midiaEmAndamento, previaRecorte, recortarMidia } from './midias.ts';
import { adicionarNaFila, cancelarTrabalho, listarTrabalhos, nomeArquivo, removerTrabalho, repetirTrabalho, saidaDaFila } from './fila.ts';
import { criarCopia, criarProjeto, criarProjetoExemplo, excluirProjeto, exportarZip, importarZip, listarCopias, listarProjetos, lerProjeto, restaurarCopia, salvarProjeto } from './projetos.ts';

const semComputador = () => new ErroApi(400, 'Esta ação só existe no programa do computador.');
const semVozes = () => new ErroApi(503, 'As vozes automáticas ainda não funcionam neste iPhone. Grave pelo microfone ou importe um áudio.');
const dec = (s: string) => decodeURIComponent(s);

async function acharMidia(pid: string, mid: string): Promise<Midia> {
  const em = midiaEmAndamento(pid, mid); if (em) return em;
  const m = (await lerProjeto(pid)).midias.find((x) => x.id === mid); if (!m) throw new ErroApi(404, 'Mídia não encontrada.');
  return m;
}

type Manipulador = (p: string[], q: URLSearchParams, corpo: unknown) => Promise<unknown>;
const rotas: [string, RegExp, Manipulador][] = [
  ['GET', /^\/api\/estado$/, async () => ({ pronto: true, modo: 'navegador', ffmpeg: codificacaoDisponivel(), motorDeVoz: false, sistema: 'iphone' })],
  ['GET', /^\/api\/projetos$/, () => listarProjetos()],
  ['POST', /^\/api\/projetos$/, (_p, _q, c) => { const x = (c ?? {}) as Partial<Projeto>; return criarProjeto(x.esquema === 1 && x.id ? (x as Projeto) : projetoVazio(typeof x.nome === 'string' ? x.nome : '')); }],
  ['POST', /^\/api\/exemplo$/, () => criarProjetoExemplo()],
  ['GET', /^\/api\/projetos\/([^/]+)$/, (p) => lerProjeto(p[0])],
  ['PUT', /^\/api\/projetos\/([^/]+)$/, (p, q, c) => { const base = q.get('base'); return salvarProjeto(p[0], c as Projeto, base === null ? undefined : +base); }],
  ['DELETE', /^\/api\/projetos\/([^/]+)$/, async (p) => { await excluirProjeto(p[0]); return { ok: true }; }],
  ['GET', /^\/api\/projetos\/([^/]+)\/copias$/, (p) => listarCopias(p[0])],
  ['POST', /^\/api\/projetos\/([^/]+)\/copias$/, (p, _q, c) => { const x = (c ?? {}) as { motivo?: string; projeto?: Projeto }; return criarCopia(p[0], String(x.motivo || 'Cópia manual'), x.projeto?.id === p[0] ? x.projeto : undefined); }],
  ['POST', /^\/api\/projetos\/([^/]+)\/copias\/([^/]+)\/restaurar$/, (p) => restaurarCopia(p[0], dec(p[1]))],
  ['GET', /^\/api\/projetos\/([^/]+)\/midias\/([^/]+)$/, (p) => acharMidia(p[0], p[1])],
  ['POST', /^\/api\/projetos\/([^/]+)\/midias\/([^/]+)\/recorte$/, async (p, _q, c) => {
    const m = await acharMidia(p[0], p[1]); return recortarMidia(p[0], m, (c ?? {}) as PedidoRecorte);
  }],
  ['POST', /^\/api\/projetos\/([^/]+)\/voz$/, async () => { throw semVozes(); }],
  ['GET', /^\/api\/fila$/, () => listarTrabalhos()],
  ['POST', /^\/api\/fila$/, (_p, _q, c) => { const x = (c ?? {}) as { projetoId?: string; versoes?: string[] }; if (!Array.isArray(x.versoes) || !x.versoes.length) throw new ErroApi(400, 'Escolha pelo menos uma versão.'); return adicionarNaFila(String(x.projetoId), x.versoes.map(String)); }],
  ['POST', /^\/api\/fila\/([^/]+)\/cancelar$/, (p) => cancelarTrabalho(p[0])],
  ['POST', /^\/api\/fila\/([^/]+)\/repetir$/, (p) => repetirTrabalho(p[0])],
  ['DELETE', /^\/api\/fila\/([^/]+)$/, async (p) => { await removerTrabalho(p[0]); return { ok: true }; }],
  ['POST', /^\/api\/fila\/([^/]+)\/mostrar$/, async () => { throw semComputador(); }],
  ['POST', /^\/api\/pasta$/, async () => { throw semComputador(); }],
  ['GET', /^\/api\/vozes$/, async () => ({ motor: false, pacotes: [], vozes: [] })],
  ['POST', /^\/api\/vozes\/([^/]+)\/(instalar|cancelar)$/, async () => { throw semVozes(); }],
  ['DELETE', /^\/api\/vozes\/([^/]+)$/, async () => { throw semVozes(); }],
];

/** Responde a uma chamada JSON da interface. */
export async function rotaLocal(metodo: string, url: string, corpo?: unknown): Promise<unknown> {
  const [caminho, busca] = url.split('?'), q = new URLSearchParams(busca ?? '');
  for (const [m, re, f] of rotas) { if (m !== metodo) continue; const r = re.exec(caminho); if (r) return f(r.slice(1) as string[], q, corpo); }
  throw new ErroApi(404, 'Endereço não encontrado.');
}

/** Envio de arquivo (fotos, vídeos, sons, cópia em ZIP). Devolve a mídia em andamento, como o computador. */
export async function enviarLocal<T>(url: string, corpo: Blob, aoAvancar: (k: number) => void): Promise<T> {
  const [caminho, busca] = url.split('?'), q = new URLSearchParams(busca ?? '');
  const arq = corpo instanceof File ? corpo : new File([corpo], q.get('nome') ?? 'gravação', { type: corpo.type });
  aoAvancar(0.5);
  let r: unknown;
  if (caminho === '/api/abrir-copia') r = await importarZip(arq);
  else {
    const m = /^\/api\/projetos\/([^/]+)\/midias$/.exec(caminho); if (!m) throw new ErroApi(404, 'Endereço não encontrado.');
    await lerProjeto(m[1]);
    r = await iniciarImportacao(m[1], arq, { nome: q.get('nome') ?? arq.name, origem: q.get('origem') === 'gravada' ? 'gravada' : 'enviada', papel: q.get('papel') === 'musica' ? 'musica' : 'voz', produtoId: q.get('produtoId') ?? undefined });
  }
  aoAvancar(1); return r as T;
}

function baixarBlob(b: Blob, nome: string) {
  const u = URL.createObjectURL(b), a = document.createElement('a');
  a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60_000);
}
/** Downloads: ZIP do projeto, SRT/TXT da versão e os arquivos prontos da fila. */
export async function baixarLocal(url: string, nome?: string): Promise<void> {
  const [caminho] = url.split('?'); let m: RegExpExecArray | null;
  if ((m = /^\/api\/projetos\/([^/]+)\/zip$/.exec(caminho))) {
    const p = await lerProjeto(m[1]); return baixarBlob(await exportarZip(m[1]), nome ?? `${nomeArquivo(p.nome, 'projeto')}.zip`);
  }
  if ((m = /^\/api\/projetos\/([^/]+)\/versoes\/([^/]+)\/(srt|txt)$/.exec(caminho))) {
    const p = await lerProjeto(m[1]), v = p.versoes.find((x) => x.id === m![2]); if (!v) throw new ErroApi(404, 'Versão não encontrada.');
    const texto = m[3] === 'srt' ? paraSrt(montagem(v).cenas.map((c) => ({ inicioCena: c.inicio, falas: c.cena.falas })), v.legendas.maxPalavras) : roteiroTxt(p, v);
    return baixarBlob(new Blob([`\ufeff${texto}`], { type: m[3] === 'srt' ? 'application/x-subrip' : 'text/plain' }), nome ?? `${nomeArquivo(v.nome)}.${m[3]}`);
  }
  if ((m = /^\/api\/fila\/([^/]+)\/(mp4|srt|txt)$/.exec(caminho))) {
    const tipo = m[2] as 'mp4' | 'srt' | 'txt', b = await saidaDaFila(m[1], tipo);
    return baixarBlob(b, nome ?? `${nomeArquivo((await listarTrabalhos()).find((t) => t.id === m![1])?.nome ?? '', 'Vídeo')}.${tipo}`);
  }
  throw new ErroApi(404, 'Endereço não encontrado.');
}

/** Como ficaria o recorte da foto, sem gravar nada. */
export async function previaRecorteLocal(pid: string, mid: string, corpo: unknown): Promise<{ blob: Blob; confianca: number; aviso: string }> {
  const r = await previaRecorte(pid, await acharMidia(pid, mid), (corpo ?? {}) as PedidoRecorte);
  return { blob: r.blob, confianca: r.confianca, aviso: r.aviso ?? '' };
}
