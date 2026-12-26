// Conversa com o servidor local.
export class ErroApi extends Error { codigo: number; detalhe?: unknown; constructor(codigo: number, m: string, detalhe?: unknown) { super(m); this.codigo = codigo; this.detalhe = detalhe; } }
/** O código de acesso muda a cada abertura do programa; a página que ficou aberta no celular precisa do novo. */
export const SEM_CODIGO = 'O editor foi aberto de novo no computador. Digite o novo código para continuar.';
export const SEM_CONEXAO = 'O programa do editor foi fechado. Abra o INICIAR.bat outra vez; suas mudanças estão guardadas neste navegador.';

export async function api<T = unknown>(metodo: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, corpo?: unknown): Promise<T> {
  let r: Response;
  try { r = await fetch(url, { method: metodo, headers: corpo !== undefined ? { 'content-type': 'application/json' } : undefined, body: corpo === undefined ? undefined : JSON.stringify(corpo) }); } catch { throw new ErroApi(0, SEM_CONEXAO); }
  const ehJson = r.headers.get('content-type')?.includes('json'), dados = ehJson ? await r.json().catch(() => null) : null;
  if (!r.ok) { if (r.status === 401) throw new ErroApi(401, SEM_CODIGO); if (r.status === 502 || r.status === 504) throw new ErroApi(0, SEM_CONEXAO); throw new ErroApi(r.status, (dados as { erro?: string } | null)?.erro ?? `O editor respondeu com o código ${r.status}.`, (dados as { detalhe?: unknown } | null)?.detalhe); }
  return dados as T;
}
/** Envio com progresso contado em bytes. */
export function enviar<T>(url: string, corpo: Blob, aoAvancar: (k: number) => void, sinal?: AbortSignal): Promise<T> {
  return new Promise((ok, nao) => {
    const x = new XMLHttpRequest(); x.open('POST', url); x.responseType = 'json';
    x.upload.onprogress = (e) => { if (e.lengthComputable) aoAvancar(e.loaded / e.total); };
    x.onload = () => (x.status >= 200 && x.status < 300 ? ok(x.response as T) : nao(new ErroApi(x.status, x.status === 401 ? SEM_CODIGO : x.response?.erro ?? 'O arquivo não foi aceito.')));
    x.onerror = () => nao(new ErroApi(0, SEM_CONEXAO)); x.onabort = () => nao(new ErroApi(-1, 'Envio cancelado.'));
    sinal?.addEventListener('abort', () => x.abort()); x.send(corpo);
  });
}
export function baixar(url: string, nome?: string) { const a = document.createElement('a'); a.href = url; a.download = nome ?? ''; document.body.append(a); a.click(); a.remove(); }
