import { type DragEvent, useState } from 'react';
import { midiasUsadas } from '../../../motor/pendencias.ts';
import type { Midia } from '../../../motor/tipos.ts';
import { Icone } from '../componentes/icones.tsx';
import { BotaoIcone, Progresso, cx, seg } from '../componentes/ui.tsx';
import { anotar, avisar, loja, usar } from '../nucleo/estado.ts';
import { ACEITA, emOrdem, enviarVarios, escolherArquivos } from '../nucleo/envios.ts';
import { raso } from '../nucleo/loja.ts';
import { enderecoDaMidia, ouvirSom } from '../nucleo/som.ts';

export function removerMidia(m: Midia) {
  const p = loja.estado.projeto, onde = p.versoes.filter((v) => { const s = midiasUsadas({ ...p, produtos: [] }, v); return s.has(m.id) || v.musica === `midia:${m.id}`; });
  if (onde.length) { avisar(`“${m.nome}” está em uso em “${onde[0].nome}”. Troque a mídia da cena antes de remover.`, 'alerta'); return; }
  anotar((x) => ({ ...x, midias: x.midias.filter((y) => y.id !== m.id), produtos: x.produtos.map((d) => ({ ...d, midias: d.midias.filter((i) => i !== m.id), recorteId: d.recorteId === m.id ? undefined : d.recorteId, funcoes: d.funcoes.map((f) => (f.demonstracao.midiaId === m.id ? { ...f, demonstracao: { tipo: 'pendente' as const } } : f)) })) }));
}
export function Miniatura({ m, remover, children, escolhida, escolher }: { m: Midia; remover?: () => void; children?: React.ReactNode; escolhida?: boolean; escolher?: () => void }) {
  const pid = usar((e) => e.projeto.id), img = m.miniatura ? enderecoDaMidia(pid, m.miniatura) : null, tipo = m.tipo === 'imagem' ? 'Foto' : m.tipo === 'video' ? 'Vídeo' : 'Áudio';
  const corpo = <><span className={cx('mini-midia-img', m.temTransparencia && 'xadrez')}>{img ? <img src={img} alt="" loading="lazy" /> : <Icone nome={m.tipo === 'audio' ? 'som' : m.estado === 'erro' ? 'alerta' : 'relogio'} tam={26} />}{m.tipo !== 'imagem' && m.duracao ? <b>{seg(m.duracao)}</b> : null}</span><span className="mini-midia-nome" title={m.nome}>{m.nome}</span></>;
  return <div className={cx('mini-midia', escolhida && 'escolhida', m.estado === 'erro' && 'com-erro')}>{escolher ? <button type="button" className="mini-midia-corpo" onClick={escolher} aria-pressed={escolhida} aria-label={`${tipo}: ${m.nome}`}>{corpo}</button> : m.tipo === 'audio' && m.estado === 'pronta' ? <button type="button" className="mini-midia-corpo" aria-label={`Ouvir ${m.nome}`} onClick={() => void ouvirSom(enderecoDaMidia(pid, m.audio ?? m.arquivo))}>{corpo}</button> : <div className="mini-midia-corpo">{corpo}</div>}{m.estado === 'erro' && <small>{m.erro ?? 'Não foi possível preparar.'}</small>}{children}{remover && <BotaoIcone icone="fechar" rotulo={`Remover ${m.nome}`} className="mini-midia-x" tam={15} onClick={remover} />}</div>;
}
export function useSoltar(aoReceber: (fs: File[]) => void) {
  const [sobre, setSobre] = useState(false);
  return { sobre, eventos: { onDragOver: (e: DragEvent) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setSobre(true); } }, onDragLeave: (e: DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSobre(false); }, onDrop: (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); setSobre(false); const fs = [...e.dataTransfer.files]; if (fs.length) aoReceber(emOrdem(fs)); } } };
}
export function Materiais({ produtoId, rotulo = 'Fotos, vídeos ou áudio' }: { produtoId?: string; rotulo?: string }) {
  const midias = usar((e) => e.projeto.midias.filter((m) => m.origem !== 'sintese' && m.origem !== 'exemplo' && (!produtoId || e.projeto.produtos.find((p) => p.id === produtoId)?.midias.includes(m.id))), raso), envios = usar((e) => e.envios);
  const receber = async (fs: File[]) => { if (!fs.length) return; const ms = await enviarVarios(fs, { produtoId }); if (produtoId && ms.length) anotar((p) => ({ ...p, produtos: p.produtos.map((d) => (d.id === produtoId ? { ...d, midias: [...d.midias, ...ms.map((m) => m.id).filter((i) => !d.midias.includes(i))] } : d)) })); };
  const { sobre, eventos } = useSoltar((fs) => void receber(fs));
  return <div className={cx('materiais', sobre && 'sobre', !!(midias.length || envios.length) && 'com-itens')} {...eventos}>
    <button type="button" className="materiais-area" onClick={() => void escolherArquivos({ aceita: ACEITA, varios: true }).then((f) => receber(emOrdem(f)))}><Icone nome="importar" tam={24} /><span><b>{rotulo}</b><small>Arraste para cá ou toque para escolher. Os arquivos ficam neste computador.</small></span></button>
    {(midias.length > 0 || envios.length > 0) && <div className="materiais-lista">{midias.map((m) => <Miniatura key={m.id} m={m} remover={() => removerMidia(m)} />)}{envios.filter((e) => !midias.some((m) => m.nome === e.nome && m.estado === 'processando')).map((e) => <div key={e.id} className="mini-midia"><div className="mini-midia-corpo"><span className="mini-midia-img"><Icone nome="importar" tam={24} /></span><span className="mini-midia-nome">{e.nome}</span></div><Progresso valor={e.progresso} rotulo={`${e.etapa === 'enviando' ? 'Copiando' : 'Preparando'} ${e.nome}`} /></div>)}</div>}
  </div>;
}
