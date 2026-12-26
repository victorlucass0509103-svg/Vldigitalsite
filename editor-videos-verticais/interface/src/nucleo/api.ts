// Conversa com o editor. No computador, com o programa local; no iPhone, com o próprio navegador (pasta local/).
import { enderecoSaida } from '../local/fila.ts';
import { baixarLocal, enviarLocal, previaRecorteLocal, rotaLocal } from '../local/rotas.ts';
import { ErroApi, SEM_CODIGO, SEM_CONEXAO } from './erros.ts';
import { NAVEGADOR } from './modo.ts';

export { ErroApi, SEM_CODIGO, SEM_CONEXAO } from './erros.ts';
/** Quem quiser saber de falhas de download (a tela mostra o aviso). */
export const ouvintesDeFalha: ((e: unknown) => void)[] = [];
const falhou = (e: unknown) => ouvintesDeFalha.forEach((f) => f(e));

export async function api<T = unknown>(metodo: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, corpo?: unknown): Promise<T> {
  if (NAVEGADOR) return rotaLocal(metodo, url, corpo) as Promise<T>;
  let r: Response;
  try { r = await fetch(url, { method: metodo, headers: corpo !== undefined ? { 'content-type': 'application/json' } : undefined, body: corpo === undefined ? undefined : JSON.stringify(corpo) }); } catch { throw new ErroApi(0, SEM_CONEXAO); }
  const ehJson = r.headers.get('content-type')?.includes('json'), dados = ehJson ? await r.json().catch(() => null) : null;
  if (!r.ok) {
    if (r.status === 401) throw new ErroApi(401, SEM_CODIGO);
    if (r.status === 502 || r.status === 504) throw new ErroApi(0, SEM_CONEXAO);
    throw new ErroApi(r.status, (dados as { erro?: string } | null)?.erro ?? `O editor respondeu com o código ${r.status}.`, (dados as { detalhe?: unknown } | null)?.detalhe);
  }
  return dados as T;
}

/** Envio com progresso contado em bytes. */
export function enviar<T>(url: string, corpo: Blob, aoAvancar: (k: number) => void, sinal?: AbortSignal): Promise<T> {
  if (NAVEGADOR) return enviarLocal<T>(url, corpo, aoAvancar);
  return new Promise((ok, nao) => {
    const x = new XMLHttpRequest(); x.open('POST', url); x.responseType = 'json';
    x.upload.onprogress = (e) => { if (e.lengthComputable) aoAvancar(e.loaded / e.total); };
    x.onload = () => (x.status >= 200 && x.status < 300 ? ok(x.response as T) : nao(new ErroApi(x.status, x.status === 401 ? SEM_CODIGO : x.response?.erro ?? 'O arquivo não foi aceito.')));
    x.onerror = () => nao(new ErroApi(0, SEM_CONEXAO)); x.onabort = () => nao(new ErroApi(-1, 'Envio cancelado.'));
    sinal?.addEventListener('abort', () => x.abort()); x.send(corpo);
  });
}

export function baixar(url: string, nome?: string) {
  if (NAVEGADOR) { void baixarLocal(url, nome).catch(falhou); return; }
  const a = document.createElement('a'); a.href = url; a.download = nome ?? ''; document.body.append(a); a.click(); a.remove();
}

/** Prévia do recorte: uma imagem PNG que a tela mostra (quem chama libera o endereço com URL.revokeObjectURL). */
export async function previaRecorteApi(pid: string, midiaId: string, corpo: unknown): Promise<{ url: string; aviso: string; confianca: number }> {
  if (NAVEGADOR) { const r = await previaRecorteLocal(pid, midiaId, corpo); return { url: URL.createObjectURL(r.blob), aviso: r.aviso, confianca: r.confianca }; }
  const x = await fetch(`/api/projetos/${pid}/midias/${midiaId}/recorte?previa`, { method: 'POST', body: JSON.stringify(corpo) });
  if (!x.ok) throw new Error('Não consegui preparar o recorte desta foto.');
  return { url: URL.createObjectURL(await x.blob()), aviso: decodeURIComponent(x.headers.get('x-aviso') ?? ''), confianca: Number(x.headers.get('x-confianca') ?? 1) };
}

/** Endereço do MP4 pronto, para assistir dentro da página (vazio enquanto o iPhone ainda o lê). */
export function enderecoDaSaida(id: string): string { return NAVEGADOR ? enderecoSaida(id) : `/api/fila/${id}/mp4?ver`; }
