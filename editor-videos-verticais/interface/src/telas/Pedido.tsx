import { useMemo, useState } from 'react';
import { interpretarPedido } from '../../../motor/roteiro/ficha.ts';
import { FORMATOS } from '../../../motor/roteiro/gerar.ts';
import type { FormatoId } from '../../../motor/tipos.ts';
import { MiniAnimacao } from '../componentes/Quadro.tsx';
import { Area, Botao, Campo, Entrada, cx } from '../componentes/ui.tsx';
import { amostras } from '../nucleo/demonstracao.ts';
import { abrirExemplo, anotar, avisar, copiaDeSeguranca, editar, irPara, usar } from '../nucleo/estado.ts';
import { Materiais } from './Materiais.tsx';

const FAIXA: Record<FormatoId, string> = { A: '60 a 66 s', B: '75 a 85 s', C: '19 s' };
const IDEIA = 'Tenho um suporte dobrável para celular. Quero cinco histórias diferentes, com humor de família. Mostre como o suporte abre e como dá para mudar a inclinação.';

export function EscolherFormato({ valor, mudar, compacto }: { valor: FormatoId; mudar: (f: FormatoId) => void; compacto?: boolean }) {
  const a = useMemo(amostras, []);
  return <div className={cx('formatos', compacto && 'formatos-compacto')} role="radiogroup" aria-label="Como contar a história">{(['A', 'B', 'C'] as const).map((f) => <label key={f} className={cx('formato', valor === f && 'escolhido')}><input type="radio" name="formato" checked={valor === f} onChange={() => mudar(f)} /><span className="formato-tela"><MiniAnimacao {...a[f]} rotulo={`Prévia animada: ${FORMATOS[f].curto}`} /></span><span className="formato-texto"><b><span>{FORMATOS[f].curto}</span></b><i>{FAIXA[f]}</i><small>{FORMATOS[f].descricao}</small></span></label>)}</div>;
}
export function Pedido() {
  const p = usar((e) => e.projeto), carregando = usar((e) => e.carregando), [tocou, setTocou] = useState(p.produtos.length > 0), [erro, setErro] = useState('');
  const pedido = p.pedido ?? '', temFicha = p.produtos.length > 0, mudou = temFicha && p.produtos[0].pedido !== pedido.trim();
  const formato = (f: FormatoId) => { setTocou(true); const d = FORMATOS[f]; anotar((x) => ({ ...x, preferencias: { ...x.preferencias, formato: f, duracao: d.duracao, modoVoz: d.modoVoz, legendas: f !== 'C' } })); };
  async function montar() {
    if (temFicha && !mudou) { irPara('ficha'); return; }
    const prontas = p.midias.filter((m) => m.estado === 'pronta' && m.origem !== 'sintese'); if (!pedido.trim() && !prontas.length) { setErro('Conte o que é o objeto e o que ele faz. Uma frase já serve.'); document.querySelector<HTMLTextAreaElement>('.pedido-area')?.focus(); return; }
    if (temFicha) await copiaDeSeguranca('Antes de refazer a ficha');
    const f = interpretarPedido(pedido, prontas), escolhido = tocou ? p.preferencias.formato : f.preferencias.formato, base = FORMATOS[escolhido], falou = f.preferencias.duracao !== 62 && f.preferencias.formato === escolhido;
    editar('ficha montada', (x) => ({ ...x, produtos: f.produtos, preferencias: { ...f.preferencias, formato: escolhido, duracao: falou ? f.preferencias.duracao : base.duracao, modoVoz: escolhido === 'C' ? 'direta' : f.preferencias.modoVoz === 'direta' ? base.modoVoz : escolhido === 'B' && f.preferencias.modoVoz === 'dialogo' ? base.modoVoz : f.preferencias.modoVoz, legendas: escolhido !== 'C' } }));
    if (!f.produtos[0].nome) avisar('Não reconheci o objeto no texto. Preencha o nome na ficha.', 'alerta'); irPara('ficha');
  }
  return <main className="pedido">
    <div className="pedido-titulo"><h1>Novo vídeo</h1><Entrada className="pedido-nome" aria-label="Nome do projeto" placeholder="Dê um nome ao projeto" value={p.nome} maxLength={80} onChange={(e) => anotar((x) => ({ ...x, nome: e.target.value }))} /></div>
    <section className="pedido-folha">
      <Campo rotulo="O que deve acontecer no vídeo?" dica={<>Diga o que é o objeto, o que ele faz e, se quiser, uma cena. {!pedido && <button type="button" className="elo" onClick={() => { setErro(''); anotar((x) => ({ ...x, pedido: IDEIA })); }}>Usar um pedido pronto</button>}</>} erro={erro}>{(id, d) => <Area id={id} aria-describedby={d} aria-invalid={!!erro} className="pedido-area" rows={5} placeholder="Tenho um suporte dobrável para celular. Quero cinco histórias com humor de família. Mostre como ele abre." value={pedido} onChange={(e) => { setErro(''); anotar((x) => ({ ...x, pedido: e.target.value })); }} />}</Campo>
      <Materiais />
    </section>
    <section className="pedido-formatos"><h2>Como contar a história</h2><EscolherFormato valor={p.preferencias.formato} mudar={formato} /></section>
    <div className="pedido-acoes"><Botao tom="cheio" tam="g" onClick={() => void montar()}>{!temFicha ? 'Montar a ficha' : mudou ? 'Refazer a ficha com este pedido' : 'Continuar para a ficha'}</Botao><Botao tam="g" ocupado={carregando} onClick={() => void abrirExemplo()}>Experimentar com um exemplo</Botao></div>
  </main>;
}
