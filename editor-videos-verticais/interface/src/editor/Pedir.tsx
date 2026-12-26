import { type FormEvent, useRef, useState } from 'react';
import { COMANDOS, type AcaoEditor, type Entendimento } from '../../../motor/comandos.ts';
import { Icone } from '../componentes/icones.tsx';
import { Botao, BotaoIcone, Dialogo, cx, fecharJanela } from '../componentes/ui.tsx';
import { entender, executar } from '../nucleo/acoes.ts';
import { abrirJanela, loja } from '../nucleo/estado.ts';
import { Loja, criarUso } from '../nucleo/loja.ts';

type Resposta = { tipo: 'feito'; texto: string; outras?: { falaId: string; textos: string[] } } | { tipo: 'aviso'; texto: string } | Exclude<Entendimento, { tipo: 'acao' }>;
const lojaPedir = new Loja<{ texto: string; resposta: Resposta | null; historico: string[] }>({ texto: '', resposta: null, historico: [] }); const usarPedir = criarUso(lojaPedir);
async function rodar(a: AcaoEditor, resumo: string) { const m = await executar(a); lojaPedir.mudar({ resposta: m ? { tipo: 'aviso', texto: m } : { tipo: 'feito', texto: resumo, outras: a.tipo === 'trocar-fala' && a.alternativas?.length ? { falaId: a.falaId, textos: a.alternativas.slice(0, 4) } : undefined }, texto: m ? lojaPedir.estado.texto : '' }); }
export async function pedir(texto: string) {
  if (!texto.trim()) return; const r = entender(texto); lojaPedir.mudar((e) => ({ texto, historico: [texto, ...e.historico.filter((x) => x !== texto)].slice(0, 20) }));
  if (r.tipo === 'acao') await rodar(r.acao, r.resumo); else lojaPedir.mudar({ resposta: r });
}
export function RespostaPedido() {
  const r = usarPedir((e) => e.resposta); if (!r) return null; const fechar = <BotaoIcone icone="fechar" rotulo="Fechar resposta" tam={16} onClick={() => lojaPedir.mudar({ resposta: null })} />;
  if (r.tipo === 'feito') return <div className="resposta resposta-ok" role="status"><Icone nome="certo" tam={18} /><div><p>{r.texto}</p>{r.outras && <div className="junto junto-quebra"><small>Outras opções:</small>{r.outras.textos.map((t) => <Botao key={t} tam="p" onClick={() => void rodar({ tipo: 'trocar-fala', falaId: r.outras!.falaId, texto: t, alternativas: r.outras!.textos.filter((x) => x !== t) }, `Nova fala: “${t}”`)}>{t}</Botao>)}</div>}</div>{fechar}</div>;
  if (r.tipo === 'aviso') return <div className="resposta" role="alert"><Icone nome="alerta" tam={18} /><div><p>{r.texto}</p></div>{fechar}</div>;
  if (r.tipo === 'escolha') return <div className="resposta" role="status"><Icone nome="pedir" tam={18} /><div><p>{r.pergunta}</p><div className="junto junto-quebra">{r.opcoes.map((o) => <Botao key={o.rotulo} tam="p" onClick={() => void rodar(o.acao, `Feito: ${o.rotulo.toLowerCase()}.`)}>{o.rotulo}</Botao>)}</div></div>{fechar}</div>;
  return <div className="resposta" role="status"><Icone nome="alerta" tam={18} /><div><p>{r.motivo}</p><div className="junto junto-quebra">{r.sugestoes.slice(0, 3).map((s) => <Botao key={s} tam="p" onClick={() => { lojaPedir.mudar({ texto: s, resposta: null }); }}>{s}</Botao>)}<Botao tam="p" tom="leve" onClick={() => abrirJanela({ tipo: 'comandos' })}>Ver todos os comandos</Botao></div></div>{fechar}</div>;
}
export function BarraPedir({ painel }: { painel?: boolean }) {
  const texto = usarPedir((e) => e.texto), n = useRef(-1), enviar = (e: FormEvent) => { e.preventDefault(); n.current = -1; void pedir(texto); };
  return <div className={cx('pedir', painel && 'pedir-painel')}><RespostaPedido /><form onSubmit={enviar}><Icone nome="pedir" /><input aria-label="Peça uma mudança por escrito" placeholder="Peça uma mudança: “Deixe meio segundo de silêncio antes da piada.”" value={texto} onChange={(e) => lojaPedir.mudar({ texto: e.target.value })} onKeyDown={(e) => { const h = lojaPedir.estado.historico; if (e.key === 'ArrowUp' && h.length && (!texto || n.current >= 0)) { e.preventDefault(); n.current = Math.min(h.length - 1, n.current + 1); lojaPedir.mudar({ texto: h[n.current] }); } }} /><Botao tam="p" tom="leve" onClick={() => abrirJanela({ tipo: 'comandos' })}>Comandos</Botao><Botao tam="p" tom="cheio" type="submit" disabled={!texto.trim()}>Fazer</Botao></form>{painel && <ListaComandos />}</div>;
}
export function ListaComandos({ escolher }: { escolher?: () => void }) { return <div className="comandos">{COMANDOS.map((g) => <section key={g.grupo}><h3>{g.grupo}</h3><ul>{g.exemplos.map((x) => <li key={x}><button type="button" onClick={() => { lojaPedir.mudar({ texto: x, resposta: null }); escolher?.(); requestAnimationFrame(() => document.querySelector<HTMLInputElement>('.pedir input')?.focus()); }}>{x}</button></li>)}</ul></section>)}</div>; }
export function JanelaComandos() { return <Dialogo largo titulo="O que dá para pedir por escrito" fechar={fecharJanela}><p>Estes comandos funcionam sem internet. Toque em um para usar como modelo e troque os números, as falas ou os nomes. Se o pedido servir para mais de uma coisa, o editor mostra as opções.</p><ListaComandos escolher={() => { fecharJanela(); if (matchMedia('(max-width: 899px)').matches) loja.mudar({ painel: 'pedir', gaveta: true }); }} /></Dialogo>; }
