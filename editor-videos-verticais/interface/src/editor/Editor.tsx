import { useEffect, useMemo, useRef } from 'react';
import * as Ed from '../../../motor/edicao.ts';
import { cenaEm, montagem } from '../../../motor/tempo.ts';
import type { Projeto, Versao } from '../../../motor/tipos.ts';
import { Previa } from '../componentes/Quadro.tsx';
import { Icone, type IconeId } from '../componentes/icones.tsx';
import { Botao, BotaoIcone, Entrada, cx } from '../componentes/ui.tsx';
import { cenaAtual, distribuirClipes, usarNaCena } from '../nucleo/acoes.ts';
import { abrirJanela, desfazer, editar, irPara, loja, naVersao, refazer, trocarVersao, usar, versaoDe, type PainelId } from '../nucleo/estado.ts';
import { enviarVarios } from '../nucleo/envios.ts';
import { tocador } from '../nucleo/tocador.ts';
import { ESTREITA, usarMedia } from '../nucleo/loja.ts';
import { Situacao } from '../telas/Cabecalho.tsx';
import { useSoltar } from '../telas/Materiais.tsx';
import { arrastar } from './arrastar.ts';
import { LinhaDoTempo, fazer } from './LinhaDoTempo.tsx';
import { PainelCena } from './PainelCena.tsx';
import { PainelFalas } from './PainelFalas.tsx';
import { PainelLegendas } from './PainelLegendas.tsx';
import { PainelSom } from './PainelSom.tsx';
import { BarraPedir, RespostaPedido } from './Pedir.tsx';
import { Transporte, usarTocando } from './Transporte.tsx';

const ABAS: { id: PainelId; nome: string; icone: IconeId }[] = [{ id: 'cena', nome: 'Cena', icone: 'cena' }, { id: 'falas', nome: 'Falas', icone: 'fala' }, { id: 'legendas', nome: 'Legendas', icone: 'legenda' }, { id: 'som', nome: 'Som', icone: 'som' }, { id: 'pedir', nome: 'Pedir', icone: 'pedir' }];

/** Faixa invisível sobre a legenda: arrastar muda a altura do texto. */
function AlcaLegenda({ v }: { v: Versao }) {
  const r = useRef<HTMLDivElement>(null), L = v.legendas; if (!L.ativas) return null; const alt = (L.tamanho * 1.7) / 1920;
  return <div ref={r} className="alca-legenda" style={{ top: `${(L.y / 1920 - alt / 2) * 100}%`, height: `${alt * 100}%` }} title="Arraste para mudar a altura da legenda" onPointerDown={(e) => { const h = r.current!.parentElement!.clientHeight, base = v, junta = `leg-arrasta-${Date.now()}`; loja.mudar({ painel: 'legendas' }); arrastar(e, { mover: (_dx, _e, dy) => naVersao('altura da legenda', () => Ed.mudarLegendas(base, { posicao: 'livre', y: Math.round(Math.max(200, Math.min(1700, L.y + (dy / h) * 1920))) }), { junta }) }); }}><i /></div>;
}
const digitando = (e: KeyboardEvent) => { const t = e.target as HTMLElement; return !!t.closest?.('input:not([type=range]):not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable]'); };
function useAtalhos() {
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), t = e.target as HTMLElement, tempo = !!t.closest?.('.tempo');
      if (c && k === 'z' && !digitando(e)) { e.preventDefault(); if (e.shiftKey) refazer(); else desfazer(); return; } if (c && k === 'y' && !digitando(e)) { e.preventDefault(); refazer(); return; }
      if (digitando(e)) return; const id = loja.estado.cenaId, v = versaoDe(loja.estado), cena = v?.cenas.find((x) => x.id === id);
      if (c && k === 'd' && id) { e.preventDefault(); fazer({ tipo: 'duplicar-cena', cenaId: id }); return; } if (c || e.altKey) return;
      if (k === ' ' && (tempo || !t.closest?.('button, label, a, input'))) { e.preventDefault(); tocador.alternar(); }
      else if ((k === 'arrowleft' || k === 'arrowright') && !t.closest?.('input, [role=radiogroup], fieldset')) { e.preventDefault(); tocador.quadroA((k === 'arrowleft' ? -1 : 1) * (e.shiftKey ? 30 : 1)); }
      else if (k === 'home') tocador.irPara(0); else if (k === 'end') tocador.irPara(tocador.duracao);
      else if (k === 's') { const a = cenaAtual(); if (a) fazer({ tipo: 'dividir', cenaId: a.cena.id, em: tocador.tempo - a.inicio }); }
      else if (k === 't' && cena) fazer({ tipo: 'travar', cenaId: cena.id, sim: !cena.travada });
      else if ((k === 'delete' || (k === 'backspace' && tempo)) && cena) { e.preventDefault(); fazer({ tipo: 'remover-cena', cenaId: cena.id }); }
    };
    // na linha do tempo, espaço toca o vídeo em vez de acionar o botão focado
    const solta = (e: KeyboardEvent) => { if (e.key === ' ' && (e.target as HTMLElement).closest?.('.tempo button') && !digitando(e)) e.preventDefault(); };
    window.addEventListener('keydown', f); window.addEventListener('keyup', solta, true); return () => { window.removeEventListener('keydown', f); window.removeEventListener('keyup', solta, true); };
  }, []);
}
function Topo({ pr, v }: { pr: Projeto; v: Versao }) {
  const pode = usar((e) => e.passado[e.passado.length - 1]?.rotulo), volta = usar((e) => e.futuro[e.futuro.length - 1]?.rotulo);
  return <div className="editor-topo"><BotaoIcone icone="esquerda" rotulo="Voltar para as versões" className="so-estreita" onClick={() => irPara('versoes')} />{pr.versoes.length > 1 ? <span className="editor-versao"><Entrada aria-label="Nome da versão" value={v.nome} maxLength={80} onChange={(e) => editar('nome da versão', (p) => trocarVersao(p, { ...v, nome: e.target.value }), { junta: `nome-${v.id}` })} /><span className="troca-versao"><Icone nome="baixo" tam={17} /><select aria-label="Abrir outra versão" value={v.id} onChange={(e) => irPara('editor', e.target.value)}>{pr.versoes.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></span></span> : <Entrada className="editor-nome" aria-label="Nome da versão" value={v.nome} maxLength={80} onChange={(e) => editar('nome da versão', (p) => trocarVersao(p, { ...v, nome: e.target.value }), { junta: `nome-${v.id}` })} />}<span className="so-estreita editor-situacao"><Situacao /></span><BotaoIcone icone="desfazer" rotulo={pode ? `Desfazer: ${pode}` : 'Nada para desfazer'} disabled={!pode} onClick={() => desfazer()} /><BotaoIcone icone="refazer" rotulo={volta ? `Refazer: ${volta}` : 'Nada para refazer'} disabled={!volta} onClick={() => refazer()} /><Botao tom="agora" icone="baixar" onClick={() => { tocador.pausar(); abrirJanela({ tipo: 'exportar', versoes: [v.id] }); }}>Exportar</Botao></div>;
}
export function Editor() {
  const pr = usar((e) => e.projeto), v = usar((e) => versaoDe(e)), painel = usar((e) => e.painel), gaveta = usar((e) => e.gaveta), guias = usar((e) => e.guias), tocando = usarTocando(), estreita = usarMedia(ESTREITA), total = useMemo(() => (v ? montagem(v).duracao : 0), [v]);
  useAtalhos();
  // parado, a cena aberta é sempre a que aparece na prévia
  useEffect(() => { const sincronizar = () => { const a = versaoDe(loja.estado); if (tocador.tocando || !a) return; const c = cenaEm(montagem(a), tocador.tempo); if (c && c.cena.id !== loja.estado.cenaId) loja.mudar({ cenaId: c.cena.id, ...(loja.estado.falaId && !c.cena.falas.some((f) => f.id === loja.estado.falaId) ? { falaId: null } : {}) }); }; const s = tocador.ouvir(sincronizar), u = tocador.ouvirEstado(sincronizar); return () => { s(); u(); }; }, []);
  const { sobre, eventos } = useSoltar((fs) => void enviarVarios(fs).then((ms) => { const id = loja.estado.cenaId; if (!ms.length || distribuirClipes(ms, id)) return; if (id && ms[0].tipo === 'imagem') usarNaCena(id, ms[0]); }));
  if (!v) return null; const aba = !estreita && painel === 'pedir' ? 'cena' : painel;
  return <main aria-labelledby="titulo-editor" className={cx('editor', gaveta && 'com-gaveta', sobre && 'sobre')} {...eventos}>
    <h1 id="titulo-editor" className="so-leitor">{`Editor: ${v.nome}`}</h1>
    <Topo pr={pr} v={v} />
    <section className="palco" aria-label="Prévia"><div className="palco-tela"><div className="palco-quadro"><Previa projeto={pr} versao={v} guias={guias} /><AlcaLegenda v={v} />{!tocando && <button type="button" className="palco-tocar" aria-label="Reproduzir a prévia" onClick={() => tocador.alternar()} tabIndex={-1} />}</div></div><Transporte total={total} /></section>
    <section className="ferramentas" aria-label="Ferramentas"><nav className="abas" aria-label="Ferramentas do editor">{ABAS.map((a) => <button key={a.id} type="button" className={`aba-${a.id}`} aria-current={aba === a.id ? 'true' : undefined} aria-expanded={aba === a.id && gaveta} onClick={() => loja.mudar({ painel: a.id, gaveta: !(aba === a.id && gaveta) || !estreita })}><Icone nome={a.icone} /><span>{a.nome}</span></button>)}</nav>
      <div className="painel" key={`${v.id}-${aba}`}><h2 className="so-leitor">{ABAS.find((a) => a.id === aba)?.nome}</h2>{aba === 'cena' && <PainelCena pr={pr} v={v} />}{aba === 'falas' && <PainelFalas pr={pr} v={v} />}{aba === 'legendas' && <PainelLegendas v={v} />}{aba === 'som' && <PainelSom pr={pr} v={v} />}{aba === 'pedir' && <BarraPedir painel />}</div></section>
    {estreita ? !(gaveta && aba === 'pedir') && <div className="resposta-solta"><RespostaPedido /></div> : <div className="editor-pedir"><BarraPedir /></div>}
    <LinhaDoTempo key={v.id} pr={pr} v={v} />
    {sobre && <div className="solte" aria-hidden="true"><Icone nome="importar" tam={34} />Solte os arquivos para colocar na montagem</div>}
  </main>;
}
