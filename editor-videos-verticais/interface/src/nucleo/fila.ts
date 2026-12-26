import type { Trabalho } from '../../../servidor/fila.ts';
import { api } from './api.ts';
import { avisar, falhou, gravar, loja } from './estado.ts';
import { Loja, criarUso } from './loja.ts';
export type { Trabalho };
export const lojaFila = new Loja<{ itens: Trabalho[] }>({ itens: [] });
export const usarFila = criarUso(lojaFila);
export const vivo = (t: Trabalho) => ['na-fila', 'som', 'imagem', 'final'].includes(t.estado);
let olhando: ReturnType<typeof setTimeout> | undefined; const avisados = new Set<string>();
export async function lerFila() {
  clearTimeout(olhando);
  try {
    const antes = lojaFila.estado.itens, itens = await api<Trabalho[]>('GET', '/api/fila'); if (JSON.stringify(antes) !== JSON.stringify(itens)) lojaFila.mudar({ itens });
    for (const t of itens) { const a = antes.find((x) => x.id === t.id), k = `${t.id}/${t.tentativas}`; if (a && vivo(a) && !vivo(t) && !avisados.has(k)) { avisados.add(k); if (t.estado === 'pronto') avisar(`“${t.nome}” está pronto.`, 'ok', { rotulo: 'Ver', fazer: () => loja.mudar({ janela: { tipo: 'fila' } }) }); if (t.estado === 'erro') avisar(`“${t.nome}” não foi exportado: ${t.erro}`, 'erro', { rotulo: 'Abrir fila', fazer: () => loja.mudar({ janela: { tipo: 'fila' } }) }); } }
    if (itens.some(vivo)) olhando = setTimeout(() => void lerFila(), 400);
  } catch { olhando = setTimeout(() => void lerFila(), 3000); }
}
export async function porNaFila(versoes: string[]) { try { await gravar(); await api('POST', '/api/fila', { projetoId: loja.estado.projeto.id, versoes }); await lerFila(); loja.mudar({ janela: { tipo: 'fila' } }); return true; } catch (e) { falhou(e); return false; } }
export async function naFila(id: string, acao: 'cancelar' | 'repetir' | 'mostrar' | 'remover') { try { await (acao === 'remover' ? api('DELETE', `/api/fila/${id}`) : api('POST', `/api/fila/${id}/${acao}`)); } catch (e) { falhou(e); } await lerFila(); }
