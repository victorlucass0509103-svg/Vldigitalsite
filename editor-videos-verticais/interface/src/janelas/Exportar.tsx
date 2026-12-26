import { useState } from 'react';
import { pendencias } from '../../../motor/pendencias.ts';
import { montagem, relogio } from '../../../motor/tempo.ts';
import type { Versao } from '../../../motor/tipos.ts';
import { Icone } from '../componentes/icones.tsx';
import { Botao, BotaoIcone, Dialogo, Etiqueta, Progresso, cx, fecharJanela } from '../componentes/ui.tsx';
import { baixarTexto } from '../nucleo/acoes.ts';
import { baixar, api, enderecoDaSaida } from '../nucleo/api.ts';
import { avisar, falhou, garantirNoDisco, gravar, irPara, loja, usar } from '../nucleo/estado.ts';
import { type Trabalho, naFila, porNaFila, usarFila, vivo } from '../nucleo/fila.ts';
import { faltaVoz, gerarVozes, pararLote, usarVozes } from '../nucleo/vozes.ts';

export async function baixarCopia() { try { await garantirNoDisco(); await gravar(); baixar(`/api/projetos/${loja.estado.projeto.id}/zip`); } catch (e) { falhou(e); } }
function Conferencia({ v }: { v: Versao }) {
  const pr = usar((e) => e.projeto), ps = pendencias(pr, v), clipes = ps.filter((p) => p.tipo === 'clipe'), arquivos = ps.filter((p) => p.tipo === 'arquivo'), vozes = ps.filter((p) => p.tipo === 'voz'), sim = v.mostrarAvisoSimulacao ? [] : v.cenas.filter((c) => c.simulacao && c.visual.tipo === 'animacao');
  return <li className="conferencia"><p><b>{v.nome}</b> <span className="num">{relogio(montagem(v).duracao, 0)}</span>{!ps.length && <Etiqueta tom="certo" icone="certo">Pronta</Etiqueta>}</p>
    <ul>{clipes.length > 0 && <li><Icone nome="camera" tam={16} />{clipes.length === 1 ? 'Uma cena ainda espera gravação' : `${clipes.length} cenas ainda esperam gravação`} e sairá com o guia ilustrado e o aviso “Aguardando clipe”. <button type="button" className="elo" onClick={() => { irPara('editor', v.id); loja.mudar({ janela: null, cenaId: clipes[0].cenaId ?? null, painel: 'cena', gaveta: true }); }}>Abrir a cena</button></li>}{arquivos.map((a) => <li key={a.texto}><Icone nome="alerta" tam={16} />{a.texto}.</li>)}{vozes.length > 0 && <li><Icone nome="fala" tam={16} />{vozes.length === 1 ? 'Uma fala está sem voz' : `${vozes.length} falas estão sem voz`}: no arquivo, {v.legendas.ativas ? 'elas aparecem só como legenda, com efeitos e música' : 'elas ficam mudas e a legenda está desligada'}. A voz do sistema serve só para a prévia.</li>}{sim.length > 0 && <li><Icone nome="alerta" tam={16} />O aviso “Simulação ilustrada” está desligado em {sim.length === 1 ? 'uma cena' : `${sim.length} cenas`}. Ligue se o desenho puder ser confundido com o produto real.</li>}</ul></li>;
}
export function JanelaExportar({ ids }: { ids: string[] }) {
  const vs = usar((e) => e.projeto.versoes).filter((v) => ids.includes(v.id)), lote = usarVozes((v) => v.lote), ha = usarVozes((v) => v.vozes.some((x) => x.instalada)), [oc, setOc] = useState(false), falta = vs.reduce((a, v) => a + faltaVoz(v), 0), uma = vs.length === 1;
  const por = async () => { setOc(true); await porNaFila(vs.map((v) => v.id)); setOc(false); };
  return <Dialogo titulo={uma ? 'Exportar vídeo' : `Exportar ${vs.length} vídeos`} fechar={fecharJanela} rodape={<><Botao tom="cheio" icone="baixar" ocupado={oc} disabled={!!lote || !vs.length} onClick={() => void por()}>{uma ? 'Exportar MP4' : `Pôr ${vs.length} na fila`}</Botao></>}>
    <ul className="conferencias">{vs.map((v) => <Conferencia key={v.id} v={v} />)}</ul>
    {lote ? <div className="lote"><p>Gerando voz {lote.feito} de {lote.total}</p><Progresso valor={lote.feito / lote.total} rotulo="Geração das vozes" /><Botao tam="p" onClick={pararLote}>Parar</Botao></div> : falta > 0 && <div className="junto junto-quebra"><Botao icone="fala" onClick={() => void gerarVozes(vs.map((v) => v.id))}>{ha ? `Gerar ${falta === 1 ? 'a voz que falta' : `as ${falta} vozes que faltam`}` : 'Instalar vozes grátis'}</Botao>{uma && <Botao icone="microfone" onClick={() => { loja.mudar({ janela: null, painel: 'falas', gaveta: true }); irPara('editor', vs[0].id); loja.mudar({ gaveta: true }); }}>Gravar ou importar</Botao>}</div>}
    <dl className="especificacoes"><div><dt>Imagem</dt><dd>1080 × 1920, 30 quadros por segundo</dd></div><div><dt>Formato</dt><dd>MP4 com H.264 e AAC</dd></div><div><dt>Marca d’água</dt><dd>Nenhuma</dd></div></dl>
    <section className="outros-arquivos"><h3>Outros arquivos</h3><div className="junto junto-quebra">{uma && <><Botao tam="p" icone="baixar" onClick={() => baixarTexto('txt', vs[0].id)}>Roteiro (TXT)</Botao><Botao tam="p" icone="baixar" onClick={() => baixarTexto('srt', vs[0].id)}>Legendas (SRT)</Botao></>}<Botao tam="p" icone="pasta" onClick={() => void baixarCopia()}>Projeto editável com mídias (ZIP)</Botao></div>{!uma && <p className="dica">O roteiro e as legendas de cada vídeo são gravados ao lado do MP4.</p>}</section>
  </Dialogo>;
}

const ESTADO: Record<Trabalho['estado'], string> = { 'na-fila': 'Na fila', som: 'Montando o som', imagem: 'Desenhando', final: 'Fechando o arquivo', pronto: 'Pronto', erro: 'Não concluído', cancelado: 'Cancelado' };
const tamanho = (b = 0) => `${(b / 1e6).toFixed(1).replace('.', ',')} MB`;
function Item({ t }: { t: Trabalho }) {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname), [ver, setVer] = useState(false);
  return <li className={cx('item-fila', `item-${t.estado}`)}><div className="item-topo"><p><b>{t.nome}</b><small>{t.projeto || 'Projeto sem nome'} · {relogio(t.duracao, 0)}{t.bytes ? ` · ${tamanho(t.bytes)}` : ''}</small></p><span className="num item-estado" role="status">{ESTADO[t.estado]}{t.estado === 'imagem' ? ` ${t.feito} de ${t.total} quadros` : ''}</span></div>
    {vivo(t) && <Progresso valor={t.estado === 'na-fila' ? 0 : t.estado === 'som' ? 0.01 : 0.02 + (0.96 * t.feito) / Math.max(1, t.total)} rotulo={`Exportação de ${t.nome}`} />}{t.erro && t.estado === 'erro' && <p className="dica-erro">{t.erro}</p>}{ver && <video src={enderecoDaSaida(t.id)} controls autoPlay playsInline className="item-video" />}
    <div className="junto junto-quebra">{t.estado === 'pronto' && <><Botao tam="p" tom="agora" icone="baixar" onClick={() => baixar(`/api/fila/${t.id}/mp4`)}>Baixar MP4</Botao><Botao tam="p" icone={ver ? 'fechar' : 'tocar'} onClick={() => setVer(!ver)}>{ver ? 'Fechar' : 'Assistir'}</Botao>{t.srt && <Botao tam="p" tom="leve" onClick={() => baixar(`/api/fila/${t.id}/srt`)}>SRT</Botao>}{t.txt && <Botao tam="p" tom="leve" onClick={() => baixar(`/api/fila/${t.id}/txt`)}>TXT</Botao>}{local && <Botao tam="p" tom="leve" icone="pasta" onClick={() => void naFila(t.id, 'mostrar')}>Mostrar na pasta</Botao>}</>}{vivo(t) && <Botao tam="p" icone="parar" onClick={() => void naFila(t.id, 'cancelar')}>Cancelar</Botao>}{(t.estado === 'erro' || t.estado === 'cancelado') && <Botao tam="p" icone="girar" onClick={() => void naFila(t.id, 'repetir')}>Tentar de novo</Botao>}{!vivo(t) && <BotaoIcone icone="fechar" rotulo="Tirar da lista (o arquivo continua na pasta)" tam={16} className="item-x" onClick={() => void naFila(t.id, 'remover')} />}</div></li>;
}
export function JanelaFila() {
  const itens = usarFila((e) => e.itens), n = itens.filter(vivo).length, local = ['localhost', '127.0.0.1'].includes(location.hostname);
  return <Dialogo largo titulo="Vídeos" fechar={fecharJanela} rodape={local ? <Botao icone="pasta" onClick={() => void api('POST', '/api/pasta').then(() => avisar('A pasta “videos-prontos” foi aberta.')).catch(falhou)}>Abrir a pasta dos vídeos</Botao> : undefined}>{itens.length ? <><p className="dica">{n ? 'Um vídeo por vez. Pode fechar esta janela e continuar editando.' : 'Os arquivos ficam na pasta “videos-prontos”, dentro da pasta do editor.'}</p><ul className="fila">{[...itens].reverse().sort((a, b) => Number(vivo(b)) - Number(vivo(a))).map((t) => <Item key={t.id} t={t} />)}</ul></> : <p>Nenhum vídeo exportado ainda. Abra uma versão e toque em Exportar.</p>}</Dialogo>;
}
