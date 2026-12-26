// Armazenamento do modo iPhone: projetos, arquivos de mídia, cópias e exportações ficam no próprio navegador (IndexedDB).
const NOME = 'editor-de-videos-iphone', VERSAO = 1;
const LOJAS = ['projetos', 'copias', 'arquivos', 'trabalhos'] as const;
export type Loja = (typeof LOJAS)[number];
let aberto: Promise<IDBDatabase> | null = null;

export function abrirBanco(): Promise<IDBDatabase> {
  aberto ??= new Promise<IDBDatabase>((ok, nao) => {
    if (!('indexedDB' in self)) return nao(new Error('Este navegador não guarda projetos. Use o Safari do iPhone.'));
    const r = indexedDB.open(NOME, VERSAO);
    r.onupgradeneeded = () => { for (const n of LOJAS) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); };
    r.onsuccess = () => { const b = r.result; b.onversionchange = () => { b.close(); aberto = null; }; ok(b); };
    r.onerror = () => { aberto = null; nao(r.error ?? new Error('Não consegui abrir o armazenamento deste navegador.')); };
    r.onblocked = () => { aberto = null; nao(new Error('O editor está aberto em outra aba. Feche a outra aba e tente de novo.')); };
  });
  return aberto;
}
/** Pede ao Safari que não apague os dados por falta de espaço ou de uso. */
export function pedirPersistencia() { void navigator.storage?.persist?.().catch(() => false); }

const pedir = <T>(r: IDBRequest<T>): Promise<T> => new Promise((ok, nao) => { r.onsuccess = () => ok(r.result); r.onerror = (e) => { e.preventDefault(); nao(r.error ?? new Error('Falha ao ler o armazenamento.')); }; });
const espaco = (e: unknown): Error => ((e as DOMException)?.name === 'QuotaExceededError' ? new Error('Não há espaço suficiente neste iPhone. Apague vídeos prontos ou projetos antigos e tente de novo.') : e instanceof Error ? e : new Error(String(e)));

async function transacao<T>(loja: Loja, modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const b = await abrirBanco(), t = b.transaction(loja, modo);
  const fim = new Promise<void>((ok, nao) => { t.oncomplete = () => ok(); t.onerror = (e) => nao(((e.target as IDBRequest | null)?.error) ?? t.error ?? new Error('Falha ao gravar.')); t.onabort = () => nao(t.error ?? new Error('Gravação cancelada.')); });
  const v = await pedir(f(t.objectStore(loja)));
  await fim; return v;
}
export async function ler<T>(loja: Loja, chave: string): Promise<T | undefined> { return transacao<T | undefined>(loja, 'readonly', (s) => s.get(chave)); }
export async function gravar(loja: Loja, chave: string, valor: unknown): Promise<void> { try { await transacao(loja, 'readwrite', (s) => s.put(valor, chave)); } catch (e) { throw espaco(e); } }
export async function apagar(loja: Loja, chave: string): Promise<void> { await transacao(loja, 'readwrite', (s) => s.delete(chave)); }

/** Lê e altera um registro na mesma transação: duas janelas não sobrescrevem uma à outra. */
export function alterar<T>(loja: Loja, chave: string, f: (atual: unknown) => { novo?: unknown; resultado: T }): Promise<T> {
  return abrirBanco().then((b) => new Promise<T>((ok, nao) => {
    const t = b.transaction(loja, 'readwrite'), s = t.objectStore(loja), g = s.get(chave);
    let res: T | undefined, erro: unknown = null;
    g.onsuccess = () => { try { const r = f(g.result); res = r.resultado; if (r.novo !== undefined) s.put(r.novo, chave); } catch (e) { erro = e; t.abort(); } };
    g.onerror = () => { erro = g.error; t.abort(); };
    t.oncomplete = () => ok(res as T);
    t.onabort = () => nao(espaco(erro ?? t.error ?? new Error('Gravação cancelada.')));
  }));
}
/** Todos os registros cuja chave começa com o prefixo, em ordem. */
export async function listar<T>(loja: Loja, prefixo = ''): Promise<[string, T][]> {
  const b = await abrirBanco();
  return new Promise((ok, nao) => {
    const out: [string, T][] = [], t = b.transaction(loja, 'readonly'), r = t.objectStore(loja).openCursor(prefixo ? IDBKeyRange.bound(prefixo, `${prefixo}\uffff`) : undefined);
    r.onsuccess = () => { const c = r.result; if (c) { out.push([String(c.key), c.value as T]); c.continue(); } else ok(out); };
    r.onerror = () => nao(r.error); t.onabort = () => nao(t.error);
  });
}
export async function apagarPrefixo(loja: Loja, prefixo: string): Promise<void> {
  const b = await abrirBanco();
  await new Promise<void>((ok, nao) => {
    const t = b.transaction(loja, 'readwrite'), r = t.objectStore(loja).openCursor(IDBKeyRange.bound(prefixo, `${prefixo}\uffff`));
    r.onsuccess = () => { const c = r.result; if (c) { c.delete(); c.continue(); } };
    t.oncomplete = () => ok(); t.onerror = () => nao(t.error); t.onabort = () => nao(t.error);
  });
}
/** Arquivos entram no armazenamento como bytes e tipo: é a forma que todos os navegadores guardam com segurança. */
export async function gravarBlob(loja: Loja, chave: string, b: Blob): Promise<void> {
  await gravar(loja, chave, { tipo: b.type, bytes: await b.arrayBuffer() });
}
export async function lerBlob(loja: Loja, chave: string): Promise<Blob | undefined> {
  const r = await ler<{ tipo: string; bytes: ArrayBuffer }>(loja, chave);
  return r ? new Blob([r.bytes], { type: r.tipo }) : undefined;
}
