// O que ainda falta para uma versão virar vídeo final.
import type { Projeto, Versao } from './tipos.ts';
import { mapaMidias } from './quadro-midias.ts';

export function midiasUsadas(pr: Projeto, v: Versao): Set<string> {
  const ids = new Set<string>(), produto = pr.produtos.find((p) => p.id === v.produtoId);
  if (produto?.recorteId) ids.add(produto.recorteId);
  for (const id of produto?.midias ?? []) ids.add(id);
  for (const c of v.cenas) {
    if (c.visual.tipo === 'clipe' || c.visual.tipo === 'foto') ids.add(c.visual.midiaId);
    else for (const x of Object.values(c.visual.params)) if (typeof x === 'string' && pr.midias.some((m) => m.id === x)) ids.add(x);
    for (const f of c.falas) if (f.midiaId) ids.add(f.midiaId);
  }
  return ids;
}

export interface Pendencia { cenaId?: string; falaId?: string; tipo: 'clipe' | 'midia' | 'voz' | 'arquivo'; texto: string }
export function pendencias(pr: Projeto, v: Versao): Pendencia[] {
  const r: Pendencia[] = [], ms = mapaMidias(pr.midias);
  v.cenas.forEach((c, i) => {
    if (c.visual.tipo === 'aguardando') r.push({ cenaId: c.id, tipo: 'clipe', texto: `Cena ${i + 1}: ${c.visual.motivo || 'aguardando clipe'}` });
    if ((c.visual.tipo === 'clipe' || c.visual.tipo === 'foto') && ms.get(c.visual.midiaId)?.estado !== 'pronta') r.push({ cenaId: c.id, tipo: 'arquivo', texto: `Cena ${i + 1}: a mídia não está disponível` });
    for (const f of c.falas) if (f.texto.trim() && f.origem === 'sem-voz') r.push({ cenaId: c.id, falaId: f.id, tipo: 'voz', texto: `Cena ${i + 1}: “${f.texto}” ainda não tem voz` });
  });
  return r;
}
