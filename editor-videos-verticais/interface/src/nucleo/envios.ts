// Entrada de arquivos: envia, espera o preparo e coloca no projeto.
import { novoId } from '../../../motor/padroes.ts';
import type { Midia } from '../../../motor/tipos.ts';
import { ErroApi, api, enviar } from './api.ts';
import { avisar, falhou, garantirNoDisco, guardarMidia, loja } from './estado.ts';

export const ACEITA = 'image/*,video/*,audio/*,.mov,.mkv,.m4a,.heic';
export interface OpcoesEnvio { papel?: 'voz' | 'musica'; origem?: 'enviada' | 'gravada'; produtoId?: string; calado?: boolean }
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const etapa = (id: string, m: Partial<{ progresso: number; etapa: 'enviando' | 'preparando' }>) => loja.mudar((e) => ({ envios: e.envios.map((x) => (x.id === id ? { ...x, ...m } : x)) }));

export async function acompanhar(projetoId: string, m: Midia, aoAvancar: (k: number) => void = () => {}): Promise<Midia> {
  let falhas = 0;
  while (m.estado === 'processando') { await espera(250); try { m = await api<Midia>('GET', `/api/projetos/${projetoId}/midias/${m.id}`); falhas = 0; aoAvancar(m.progresso ?? 0); } catch (e) { if ((e as ErroApi).codigo === 404 || ++falhas > 40) return { ...m, estado: 'erro', erro: 'O preparo deste arquivo foi interrompido. Envie de novo.' }; } if (loja.estado.projeto.id !== projetoId) return m; }
  return m;
}
/** O iPhone guarda fotos em HEIC. Quando o navegador sabe abrir o formato (Safari), a foto segue em JPG; quando não sabe, o programa explica o que fazer. */
async function emJpg(foto: Blob & { name?: string }): Promise<Blob & { name?: string }> {
  if (!/^image\/hei[cf]/.test(foto.type) && !/\.hei[cf]$/i.test(foto.name ?? '')) return foto; const url = URL.createObjectURL(foto);
  try {
    const i = new Image(); i.src = url; await i.decode(); const k = Math.min(1, 3000 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height);
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.93)); return b ? new File([b], `${(foto.name ?? 'foto').replace(/\.hei[cf]$/i, '')}.jpg`, { type: 'image/jpeg' }) : foto;
  } catch { return foto; } finally { URL.revokeObjectURL(url); }
}
/** Envia um arquivo e só devolve quando estiver pronto para usar. */
export async function enviarArquivo(arquivo: Blob & { name?: string }, op: OpcoesEnvio = {}): Promise<Midia | null> {
  arquivo = await emJpg(arquivo); const id = novoId('en'), nome = arquivo.name || 'gravação'; loja.mudar((e) => ({ envios: [...e.envios, { id, nome, progresso: 0, etapa: 'enviando' }] }));
  try {
    await garantirNoDisco(); const pid = loja.estado.projeto.id, q = new URLSearchParams({ nome, ...(op.papel ? { papel: op.papel } : {}), ...(op.origem ? { origem: op.origem } : {}), ...(op.produtoId ? { produtoId: op.produtoId } : {}) });
    let m = await enviar<Midia>(`/api/projetos/${pid}/midias?${q}`, arquivo, (k) => etapa(id, { progresso: k * 0.5 }));
    if (loja.estado.projeto.id !== pid) return null; guardarMidia(m); etapa(id, { etapa: 'preparando', progresso: 0.5 });
    m = await acompanhar(pid, m, (k) => etapa(id, { progresso: 0.5 + k * 0.5 })); if (loja.estado.projeto.id !== pid) return null; guardarMidia(m);
    if (m.estado === 'erro') { avisar(m.erro ?? `Não consegui preparar “${nome}”.`, 'erro'); return null; } return m;
  } catch (e) { if (!op.calado) falhou(e); return null; } finally { loja.mudar((e) => ({ envios: e.envios.filter((x) => x.id !== id) })); }
}
/** Vários de uma vez, dois por vez, na ordem em que foram escolhidos. */
export async function enviarVarios(arquivos: File[], op: OpcoesEnvio = {}): Promise<Midia[]> {
  const r: (Midia | null)[] = new Array(arquivos.length).fill(null); let n = 0; await garantirNoDisco().catch(falhou);
  await Promise.all([0, 1].map(async () => { while (n < arquivos.length) { const i = n++; r[i] = await enviarArquivo(arquivos[i], op); } })); return r.filter((m): m is Midia => !!m);
}
/** Ao reabrir o projeto, volta a acompanhar o que ainda estava sendo preparado. */
export function retomarPreparos() { const p = loja.estado.projeto; for (const m of p.midias) if (m.estado === 'processando') void acompanhar(p.id, m).then((r) => { if (loja.estado.projeto.id === p.id) guardarMidia(r); }); }
/** Tomada 1, 2, 3… na ordem certa mesmo que a pessoa escolha fora de ordem. */
export const emOrdem = (fs: File[]) => [...fs].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true, sensitivity: 'base' }));
export function escolherArquivos(op: { aceita?: string; varios?: boolean; camera?: boolean } = {}): Promise<File[]> {
  return new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.accept = op.aceita ?? ACEITA; i.multiple = op.varios ?? false; if (op.camera) i.setAttribute('capture', 'user'); i.style.display = 'none'; document.body.append(i); const fim = (fs: File[]) => { i.remove(); ok(fs); }; i.onchange = () => fim([...(i.files ?? [])]); i.addEventListener('cancel', () => fim([])); i.click(); });
}
