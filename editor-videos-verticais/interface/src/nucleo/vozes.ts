// Vozes instaladas neste computador e geração em lote.
import { definirAudio } from '../../../motor/edicao.ts';
import type { Fala, Midia, Versao, VozEscolhida } from '../../../motor/tipos.ts';
import { type ErroApi, api } from './api.ts';
import { avisar, copiaDeSeguranca, editar, emTodaHistoria, falhou, guardarMidia, loja, trocarVersao } from './estado.ts';
import { Loja, criarUso } from './loja.ts';

export interface Pacote { id: string; nome: string; resumo: string; licenca: string; baixaMB: number; ocupaMB: number; estado: 'ausente' | 'baixando' | 'instalando' | 'instalado' | 'erro'; feito: number; total: number; erro?: string }
export interface VozInstalada { id: string; pacote: string; nome: string; genero: 'm' | 'f'; descricao: string; instalada: boolean }
interface EstadoVozes { motor: boolean; pacotes: Pacote[]; vozes: VozInstalada[]; lido: boolean; lote: { feito: number; total: number; versaoId: string } | null }
export const lojaVozes = new Loja<EstadoVozes>({ motor: false, pacotes: [], vozes: [], lido: false, lote: null });
export const usarVozes = criarUso(lojaVozes);
let olhando: ReturnType<typeof setTimeout> | undefined;
export async function lerVozes() { try { const c = await api<Omit<EstadoVozes, 'lido' | 'lote'>>('GET', '/api/vozes'); lojaVozes.mudar({ ...c, lido: true }); clearTimeout(olhando); if (c.pacotes.some((p) => p.estado === 'baixando' || p.estado === 'instalando')) olhando = setTimeout(() => void lerVozes(), 600); } catch { clearTimeout(olhando); olhando = setTimeout(() => void lerVozes(), 4000); } }
export async function pacote(id: string, acao: 'instalar' | 'cancelar' | 'remover') { try { await (acao === 'remover' ? api('DELETE', `/api/vozes/${id}`) : api('POST', `/api/vozes/${id}/${acao}`)); } catch (e) { falhou(e); } await lerVozes(); }
export const haVoz = () => lojaVozes.estado.vozes.some((v) => v.instalada);

/** A voz da pessoa, ou a mais parecida entre as instaladas. */
export function vozPara(v: Versao, f: Fala): VozEscolhida | null {
  const quer = f.quem === 'narrador' ? v.narrador : v.elenco.find((e) => e.id === f.quem)?.voz ?? v.narrador, vs = lojaVozes.estado.vozes.filter((x) => x.instalada); if (!vs.length) return null;
  if (vs.some((x) => x.id === quer.id)) return quer; const g = lojaVozes.estado.vozes.find((x) => x.id === quer.id)?.genero, igual = vs.filter((x) => x.genero === g), lista = igual.length ? igual : vs;
  const n = Math.max(0, v.elenco.findIndex((e) => e.id === f.quem)); return { ...quer, id: lista[n % lista.length].id };
}
/** Reaproveita a mesma fala com a mesma voz, se ela já foi gerada neste projeto. */
export async function pedirVoz(texto: string, z: VozEscolhida): Promise<Midia> {
  const p = loja.estado.projeto, igual = p.midias.find((m) => m.estado === 'pronta' && m.fala && m.fala.texto === texto.trim() && m.fala.voz === z.id && Math.abs(m.fala.velocidade - z.velocidade) < 1e-6 && Math.abs(m.fala.tom - z.tom) < 1e-6);
  return igual ?? api<Midia>('POST', `/api/projetos/${p.id}/voz`, { texto, voz: z.id, velocidade: z.velocidade, tom: z.tom });
}
const semVoz = (f: Fala, op: { ids?: string[]; todas?: boolean }) => !!f.texto.trim() && (op.ids ? op.ids.includes(f.id) : op.todas ? f.origem === 'sintese' || f.origem === 'sem-voz' : f.origem === 'sem-voz');
export const faltaVoz = (v: Versao) => v.cenas.reduce((a, c) => a + c.falas.filter((f) => f.texto.trim() && f.origem === 'sem-voz').length, 0);
let parar = false;
export const pararLote = () => { parar = true; };
/** Gera as falas que faltam (ou todas) de uma ou mais versões. Cada fala pronta já entra na montagem. */
export async function gerarVozes(versoes: string | string[], op: { ids?: string[]; todas?: boolean } = {}): Promise<boolean> {
  const ids = [versoes].flat(), pid = loja.estado.projeto.id, achar = (id: string) => loja.estado.projeto.versoes.find((x) => x.id === id); if (lojaVozes.estado.lote) { avisar('Já há vozes sendo geradas. Espere terminar.', 'alerta'); return false; }
  const alvo = ids.flatMap((id) => { const v = achar(id); return v ? v.cenas.flatMap((c) => (c.travada ? [] : c.falas.filter((f) => semVoz(f, op)))).map((f) => ({ v, f })) : []; }); if (!alvo.length) { avisar('As falas livres já têm voz.'); return true; }
  if (!haVoz()) { loja.mudar({ janela: { tipo: 'vozes' } }); avisar('Instale uma voz local ou grave as falas pelo microfone.', 'alerta'); return false; }
  const uma = alvo.length === 1; parar = false; lojaVozes.mudar({ lote: { feito: 0, total: alvo.length, versaoId: alvo[0].v.id } }); if (!uma) await copiaDeSeguranca('Antes de gerar vozes'); let n = 0;
  try {
    for (const { v, f } of alvo) {
      if (parar) break; const m = await pedirVoz(f.texto, vozPara(v, f)!); if (loja.estado.projeto.id !== pid) return false; guardarMidia(m);
      const por = (x: Versao) => { const c = x.cenas.find((y) => y.falas.some((g) => g.id === f.id && g.texto === f.texto)); return c && !c.travada ? definirAudio(x, f.id, m, 'sintese').versao : x; };
      if (uma) editar('voz gerada', (p) => { const a = p.versoes.find((x) => x.id === v.id); return a ? trocarVersao(p, por(a)) : p; }); else emTodaHistoria(v.id, por);
      lojaVozes.mudar({ lote: { feito: ++n, total: alvo.length, versaoId: v.id } });
    }
    if (!parar && !uma) avisar(`${n} falas com voz.`); return !parar;
  } catch (e) { falhou(e as ErroApi); return false; } finally { lojaVozes.mudar({ lote: null }); }
}
