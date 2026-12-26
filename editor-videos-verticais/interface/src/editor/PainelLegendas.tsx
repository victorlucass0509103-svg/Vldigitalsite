import * as Ed from '../../../motor/edicao.ts';
import type { EstiloLegenda, PosicaoLegenda, Versao } from '../../../motor/tipos.ts';
import { Botao, Deslizante, Interruptor, Segmentos, cx } from '../componentes/ui.tsx';
import { baixarTexto } from '../nucleo/acoes.ts';
import { naVersao, usar } from '../nucleo/estado.ts';

const CORES = [['#ffd23f', 'Amarelo'], ['#ff4d4d', 'Vermelho'], ['#5ee07a', 'Verde'], ['#58b8ff', 'Azul'], ['#ff7ab8', 'Rosa'], ['#ff9a3d', 'Laranja'], ['#ffffff', 'Branco']] as const;
const POS: [PosicaoLegenda, string, number][] = [['topo', 'Em cima', 300], ['centro', 'Centro', 1010], ['base', 'Embaixo', 1408]];
export function PainelLegendas({ v }: { v: Versao }) {
  const L = v.legendas, falaId = usar((e) => e.falaId), a = falaId ? Ed.acharFala(v, falaId) : undefined, mudar = (m: Partial<EstiloLegenda>, j?: string) => naVersao('legendas', (x) => Ed.mudarLegendas(x, m), { junta: j && `leg-${j}` });
  return <div className="painel-colunas">
    <section className="grade-campos"><Interruptor rotulo="Legendas no vídeo" dica={v.formato === 'C' ? 'Neste formato são opcionais.' : 'Blocos curtos, com uma palavra acesa por vez.'} ligado={L.ativas} mudar={(ativas) => mudar({ ativas })} />
      <Segmentos visivel rotulo="Posição" valor={L.posicao} opcoes={POS.map(([id, nome]) => ({ id, nome }))} mudar={(posicao) => mudar({ posicao, y: POS.find((p) => p[0] === posicao)![2] })} />
      <Deslizante rotulo="Altura na tela" valor={L.y} de={200} ate={1700} passo={5} mostrar={(y) => `${Math.round((y / 1920) * 100)}%`} mudar={(y) => mudar({ y, posicao: 'livre' }, 'y')} /><p className="dica">Também dá para arrastar a legenda direto na prévia.</p></section>
    <section className="grade-campos"><Deslizante rotulo="Tamanho" valor={L.tamanho} de={44} ate={120} passo={2} mostrar={(x) => `${x}`} mudar={(tamanho) => mudar({ tamanho }, 'tam')} /><Segmentos visivel rotulo="Palavras por bloco" valor={String(L.maxPalavras)} opcoes={[2, 3, 4, 5].map((n) => ({ id: String(n), nome: `até ${n}` }))} mudar={(n) => mudar({ maxPalavras: +n })} />
      <Interruptor rotulo="Destacar a palavra falada" ligado={L.destacarPalavra} mudar={(destacarPalavra) => mudar({ destacarPalavra })} /><Interruptor rotulo="Tudo em maiúsculas" ligado={L.caixaAlta} mudar={(caixaAlta) => mudar({ caixaAlta })} /></section>
    <section className="grade-campos"><fieldset className="cores"><legend>Cor do destaque</legend><div>{CORES.map(([c, n]) => <label key={c} title={n}><input type="radio" name="destaque" checked={L.destaque === c} onChange={() => mudar({ destaque: c, destacarPalavra: true })} aria-label={n} /><i style={{ background: c }} /></label>)}</div></fieldset>
      {a && <div className={cx('grade-campos')}><h3>Tempos da fala selecionada</h3><p className="dica">“{a.fala.texto}”. Arraste as bordas dos blocos amarelos na linha do tempo para corrigir.</p>{a.fala.blocos && <Botao tam="p" icone="girar" onClick={() => naVersao('tempos automáticos', (x) => Ed.definirBlocos(x, a.fala.id, undefined))}>Voltar aos tempos automáticos</Botao>}</div>}
      <div><Botao icone="baixar" onClick={() => baixarTexto('srt')}>Baixar legendas (SRT)</Botao></div></section>
  </div>;
}
