import { useState } from 'react';
import { Botao, BotaoIcone, Entrada, cx } from '../componentes/ui.tsx';
import { Icone } from '../componentes/icones.tsx';
import { abrirJanela, abrirVazio, anotar, gravar, irPara, resolverConflito, usar, versaoDe, type TelaId } from '../nucleo/estado.ts';
import { usarFila, vivo } from '../nucleo/fila.ts';

const TEXTO = { novo: '', salvo: 'Salvo', pendente: 'Salvando…', salvando: 'Salvando…', offline: 'Sem conexão com o programa', codigo: 'Falta o novo código', conflito: 'Alterado em outra janela' } as const;
export function Situacao() { const g = usar((e) => e.gravacao); return TEXTO[g] ? <span className={cx('situacao', `situacao-${g}`)} role="status" title={g === 'offline' ? 'As mudanças estão guardadas neste navegador e serão gravadas quando o programa voltar.' : undefined}><Icone nome={g === 'salvo' ? 'certo' : g === 'offline' || g === 'codigo' || g === 'conflito' ? 'alerta' : 'relogio'} tam={16} /><span>{TEXTO[g]}</span></span> : null; }
export function BotaoFila() { const n = usarFila((e) => e.itens.filter(vivo).length), ha = usarFila((e) => e.itens.length > 0); return <button type="button" className="barra-botao" onClick={() => abrirJanela({ tipo: 'fila' })} aria-label={n ? `Vídeos: ${n} em andamento` : 'Vídeos'}><Icone nome="lista" /><span>Vídeos</span>{n > 0 ? <b className="conta">{n}</b> : ha ? null : null}</button>; }

export function Cabecalho() {
  const tela = usar((e) => e.tela), nome = usar((e) => e.projeto.nome), temFicha = usar((e) => e.projeto.produtos.length > 0), n = usar((e) => e.projeto.versoes.length), versao = usar((e) => versaoDe(e)?.nome), [menu, setMenu] = useState(false);
  const etapas: { id: TelaId; nome: string; pode: boolean }[] = [{ id: 'pedido', nome: 'Pedido', pode: true }, { id: 'ficha', nome: 'Ficha', pode: temFicha }, { id: 'versoes', nome: n ? `Versões (${n})` : 'Versões', pode: n > 0 }, { id: 'editor', nome: 'Editor', pode: !!versao }];
  const acao = (f: () => void) => () => { setMenu(false); f(); };
  return <header className="barra">
    {tela !== 'pedido' && <Entrada className="barra-nome" aria-label="Nome do projeto" placeholder="Projeto sem nome" value={nome} maxLength={80} onChange={(e) => anotar((p) => ({ ...p, nome: e.target.value }))} />}
    <nav className="etapas" aria-label="Etapas do projeto">{etapas.map((e) => <button key={e.id} type="button" disabled={!e.pode} aria-current={tela === e.id ? 'step' : undefined} onClick={() => irPara(e.id)}>{e.nome}</button>)}</nav>
    <Situacao />
    <div className={cx('barra-lado', menu && 'aberto')}>
      <BotaoFila />
      <button type="button" className="barra-botao" onClick={acao(() => abrirJanela({ tipo: 'projetos' }))}><Icone nome="pasta" /><span>Projetos</span></button>
      <button type="button" className="barra-botao" onClick={acao(() => abrirJanela({ tipo: 'vozes' }))}><Icone nome="fala" /><span>Vozes</span></button>
      <button type="button" className="barra-botao" onClick={acao(() => void abrirVazio())}><Icone nome="mais" /><span>Novo</span></button>
    </div>
    <BotaoIcone icone={menu ? 'fechar' : 'ajuste'} rotulo="Menu" className="barra-menu" aria-expanded={menu} onClick={() => setMenu(!menu)} />
  </header>;
}
export function FaixaConflito() {
  const g = usar((e) => e.gravacao); if (g === 'conflito') return <div className="faixa" role="alert"><p><b>Este projeto foi alterado em outra janela.</b> Escolha qual versão continua. A outra fica guardada nas cópias de segurança.</p><Botao tam="p" onClick={() => void resolverConflito('outra')}>Usar a da outra janela</Botao><Botao tam="p" tom="cheio" onClick={() => void resolverConflito('minha')}>Manter a desta janela</Botao></div>;
  if (g === 'offline') return <div className="faixa" role="alert"><p><b>O programa do editor está fechado.</b> Suas mudanças estão guardadas neste navegador. Abra o INICIAR.bat de novo para gravar e exportar.</p><Botao tam="p" onClick={() => void gravar()}>Tentar agora</Botao></div>;
  if (g === 'codigo') return <div className="faixa" role="alert"><p><b>O editor foi aberto de novo no computador.</b> Digite o novo código para continuar. Suas mudanças estão guardadas neste navegador.</p><Botao tam="p" tom="cheio" onClick={() => location.reload()}>Digitar o código</Botao></div>;
  return null;
}
