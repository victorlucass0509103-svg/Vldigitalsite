import { useMemo, useState } from 'react';
import { duplicarVersao } from '../../../motor/edicao.ts';
import { FORMATOS } from '../../../motor/roteiro/gerar.ts';
import { montagem, relogio } from '../../../motor/tempo.ts';
import type { Projeto, Versao } from '../../../motor/tipos.ts';
import { Quadro } from '../componentes/Quadro.tsx';
import { Icone } from '../componentes/icones.tsx';
import { Botao, BotaoIcone, Etiqueta, Progresso, cx } from '../componentes/ui.tsx';
import { outraHistoria } from '../nucleo/acoes.ts';
import { abrirJanela, avisar, desfazer, editar, irPara, usar } from '../nucleo/estado.ts';
import { faltaVoz, gerarVozes, pararLote, usarVozes } from '../nucleo/vozes.ts';

const maiusc = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** Instantes que contam a proposta: a primeira imagem, o objeto em ação e a última cena. */
export function momentos(v: Versao) {
  const { cenas, duracao } = montagem(v); if (!cenas.length) return null;
  const c0 = cenas[0], u = cenas[cenas.length - 1], acao = cenas.find((c) => ['teste', 'demonstração'].includes(c.cena.papel)) ?? cenas.find((c) => c.cena.papel === 'detalhe') ?? cenas[Math.floor(cenas.length / 2)], f = cenas.flatMap((c) => c.cena.falas).find((x) => x.texto), m = acao.cena.marcas.mostra ?? acao.cena.marcas.passa ?? acao.cena.duracao * 0.62;
  return { inicio: c0.inicio + Math.min(0.9, c0.cena.duracao * 0.2), acao: acao.inicio + Math.min(acao.cena.duracao - 0.1, Math.max(acao.cena.duracao * 0.55, m)), fim: u.fim - Math.min(0.5, u.cena.duracao * 0.12), fala: f?.texto ?? 'Começa sem fala, só com a ação.', duracao, cenaFinal: u.cena.titulo };
}

function Proposta({ pr, v, marcada, marcar }: { pr: Projeto; v: Versao; marcada: boolean; marcar: () => void }) {
  const m = useMemo(() => momentos(v), [v]), lote = usarVozes((x) => x.lote), [ocupado, setOcupado] = useState(false), falta = faltaVoz(v), total = v.cenas.reduce((a, c) => a + c.falas.filter((f) => f.texto).length, 0), esperando = v.cenas.filter((c) => c.visual.tipo === 'aguardando').length, travadas = v.cenas.filter((c) => c.travada).length; if (!m) return null;
  return <article className={cx('proposta', marcada && 'marcada')} aria-label={v.nome}>
    <header><label className="marca"><input type="checkbox" checked={marcada} onChange={marcar} aria-label={`Selecionar ${v.nome}`} /><i aria-hidden="true"><Icone nome="certo" tam={16} /></i></label><h3>{v.nome}</h3><time>{relogio(m.duracao, 0)}</time></header>
    <div className="proposta-abre"><button type="button" className="quadro-botao" onClick={() => abrirJanela({ tipo: 'assistir', versaoId: v.id })} aria-label={`Assistir ${v.nome}`}><Quadro projeto={pr} versao={v} t={m.inicio} larg={150} legendas={false} /><span><Icone nome="tocar" tam={22} /></span></button><dl><dt>Quem</dt><dd>{v.resumo.quem}</dd><dt>Onde</dt><dd>{v.resumo.contexto}</dd></dl></div>
    <blockquote><small>Primeira fala</small>“{m.fala}”</blockquote>
    <div className="proposta-cena"><Quadro projeto={pr} versao={v} t={m.acao} larg={68} legendas={false} avisos={false} /><p><small>O objeto mostra</small>{maiusc(v.resumo.acao)}.</p></div>
    <div className="proposta-cena"><Quadro projeto={pr} versao={v} t={m.fim} larg={68} legendas={false} avisos={false} /><p><small>Última cena</small>{maiusc(v.resumo.desfecho).replace(/\.?$/, '.')}</p></div>
    <div className="proposta-estado">{esperando > 0 && <Etiqueta tom="alerta" icone="camera">{esperando === 1 ? 'Falta 1 clipe' : `Faltam ${esperando} clipes`}</Etiqueta>}{lote?.versaoId === v.id ? <div className="proposta-voz"><span>Gerando voz {lote.feito} de {lote.total}</span><Progresso valor={lote.feito / lote.total} rotulo="Geração das vozes" /></div> : v.formato === 'C' && esperando ? null : falta === 0 && total ? <Etiqueta tom="certo" icone="fala">Com voz</Etiqueta> : <Etiqueta icone="fala">{falta === total ? 'Sem voz ainda' : `${falta} falas sem voz`}</Etiqueta>}{travadas > 0 && <Etiqueta icone="travado">{travadas} {travadas === 1 ? 'cena travada' : 'cenas travadas'}</Etiqueta>}</div>
    <footer><Botao tom="cheio" onClick={() => irPara('editor', v.id)}>Editar</Botao><BotaoIcone icone="girar" rotulo={travadas ? 'Outra história, mantendo as cenas travadas' : 'Outra história'} disabled={ocupado} onClick={() => { setOcupado(true); void outraHistoria(v.id).finally(() => setOcupado(false)); }} /><BotaoIcone icone="duplicar" rotulo="Duplicar versão" onClick={() => editar('versão duplicada', (p) => ({ ...p, versoes: p.versoes.flatMap((x) => (x.id === v.id ? [x, duplicarVersao(x)] : [x])) }))} /><BotaoIcone icone="apagar" rotulo="Remover versão" onClick={() => { editar(`versão “${v.nome}” removida`, (p) => ({ ...p, versoes: p.versoes.filter((x) => x.id !== v.id), versaoAberta: p.versaoAberta === v.id ? null : p.versaoAberta })); avisar(`“${v.nome}” foi removida.`, 'ok', { rotulo: 'Desfazer', fazer: () => void desfazer() }); }} /></footer>
  </article>;
}

export function Versoes() {
  const pr = usar((e) => e.projeto), lote = usarVozes((v) => v.lote), [sel, setSel] = useState<Set<string>>(new Set()), vivas = pr.versoes.filter((v) => sel.has(v.id)), trocar = (id: string) => setSel((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; }), grupos = pr.produtos.map((p) => ({ p, vs: pr.versoes.filter((v) => v.produtoId === p.id) })).filter((g) => g.vs.length), soltas = pr.versoes.filter((v) => !pr.produtos.some((p) => p.id === v.produtoId)); if (soltas.length) grupos.push({ p: { ...pr.produtos[0], id: 'soltas', nome: 'Produto removido da ficha' }, vs: soltas });
  const todas = pr.versoes.length > 0 && vivas.length === pr.versoes.length;
  return <main className="versoes">
    <div className="versoes-topo"><h1>Versões</h1><div className="junto junto-quebra"><Botao tom="leve" onClick={() => setSel(todas ? new Set() : new Set(pr.versoes.map((v) => v.id)))}>{todas ? 'Limpar seleção' : 'Selecionar todas'}</Botao><Botao icone="mais" onClick={() => irPara('ficha')}>Criar mais</Botao></div></div>
    {grupos.map(({ p, vs }) => <section key={p.id} className="grupo" aria-label={p.nome}>{(grupos.length > 1 || p.nome) && <h2>{maiusc(p.nome) || 'Exemplo'} <small>{vs.length} {vs.length === 1 ? 'versão' : 'versões'}{new Set(vs.map((v) => v.formato)).size === 1 ? `, ${FORMATOS[vs[0].formato].curto.toLowerCase()}` : ''}</small></h2>}<div className="propostas" tabIndex={0} role="group" aria-label={`Propostas de ${p.nome}`}>{vs.map((v) => <Proposta key={v.id} pr={pr} v={v} marcada={sel.has(v.id)} marcar={() => trocar(v.id)} />)}</div></section>)}
    {(vivas.length > 0 || lote) && <div className="versoes-barra" role="region" aria-label="Versões selecionadas">{lote ? <><p><b>Gerando vozes</b> {lote.feito} de {lote.total}</p><Progresso valor={lote.feito / Math.max(1, lote.total)} rotulo="Geração das vozes" /><Botao tam="p" onClick={pararLote}>Parar</Botao></> : <p><b>{vivas.length}</b> {vivas.length === 1 ? 'selecionada' : 'selecionadas'}</p>}{vivas.length > 0 && <div className="junto">{!lote && vivas.some((v) => faltaVoz(v) > 0) && <Botao icone="fala" onClick={() => void gerarVozes(vivas.map((v) => v.id))}>Gerar vozes</Botao>}<Botao tom="agora" icone="baixar" onClick={() => abrirJanela({ tipo: 'exportar', versoes: vivas.map((v) => v.id) })}>{vivas.length === 1 ? 'Exportar' : `Exportar ${vivas.length}`}</Botao></div>}</div>}
  </main>;
}
