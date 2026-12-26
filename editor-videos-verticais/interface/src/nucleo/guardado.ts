// Cópia no navegador: protege o trabalho se o programa for fechado antes de gravar.
import type { Projeto } from '../../../motor/tipos.ts';
export interface Guardado { id: string; projeto: Projeto; revisao: number; pendente: boolean; em: number }
const abrir = (): Promise<IDBDatabase> => new Promise((ok, nao) => { const r = indexedDB.open('editor-de-videos', 1); r.onupgradeneeded = () => { r.result.createObjectStore('projetos', { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => nao(r.error); });
async function em<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> { try { const db = await abrir(); return await new Promise<T>((ok, nao) => { const t = db.transaction('projetos', modo), r = f(t.objectStore('projetos')); t.oncomplete = () => { db.close(); ok(r.result); }; t.onerror = () => nao(t.error); }); } catch { return undefined; } }
export const guardar = (g: Guardado) => em('readwrite', (s) => s.put(g));
export const recuperar = (id: string) => em<Guardado>('readonly', (s) => s.get(id));
export const esquecer = (id: string) => em('readwrite', (s) => s.delete(id));
