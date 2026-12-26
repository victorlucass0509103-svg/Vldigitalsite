import { useEffect, useMemo, useState } from 'react';
import { PECAS, pecaInfo } from '../../../motor/roteiro/categorias.ts';
import { PRECISA_MOVER, adicionarFuncao, criarProduto, interpretarPedido, mecanismoDe, juntarMidias, sugerirDemonstracao } from '../../../motor/roteiro/ficha.ts';
import { FORMATOS, MAX_VERSOES, gerarVersoes } from '../../../motor/roteiro/gerar.ts';
import { preencherTomadas } from '../../../motor/edicao.ts';
import { flexao } from '../../../motor/portugues.ts';
import type { Demonstracao, Funcao, Genero, ItemTexto, ModoVoz, Porte, Preferencias, Produto, Projeto, Versao } from '../../../motor/tipos.ts';
import { DEFINICOES } from '../../../motor/acoes/registro.ts';
import { cenaVazia, legendasDo, novoId, projetoVazio, trilhasDo } from '../../../motor/padroes.ts';
import { Quadro } from '../componentes/Quadro.tsx';
import { Icone } from '../componentes/icones.tsx';
import { Area, Botao, BotaoIcone, Campo, Deslizante, Entrada, Etiqueta, Interruptor, Segmentos, Selecao } from '../componentes/ui.tsx';
import { abrirJanela, anotar, avisar, copiaDeSeguranca, editar, editarProduto, irPara, loja, usar } from '../nucleo/estado.ts';
import { raso } from '../nucleo/loja.ts';
import { enderecoDaMidia } from '../nucleo/som.ts';
import { corDaFoto } from '../nucleo/cor.ts';
import { gerarVozes, haVoz, usarVozes } from '../nucleo/vozes.ts';
import { Materiais, Miniatura } from './Materiais.tsx';
import { EscolherFormato } from './Pedido.tsx';

/** Arquivos enviados que ainda não pertencem a um produto nem aparecem em uma cena. */
const soltas = (p: Projeto) => p.midias.filter((m) => m.estado === 'pronta' && m.origem === 'enviada' && m.tipo !== 'audio' && !p.produtos.some((d) => d.midias.includes(m.id) || d.recorteId === m.id) && !p.versoes.some((v) => v.cenas.some((c) => 'midiaId' in c.visual && c.visual.midiaId === m.id)));
/** Pelo celular, os vídeos demoram a chegar. A montagem espera, para não nascer sem eles. */
async function esperarEnvios() {
  if (!loja.estado.envios.length) return; avisar('Esperando seus arquivos terminarem de chegar. A criação continua sozinha.');
  await new Promise<void>((ok) => { const parar = loja.ouvir(() => { if (!loja.estado.envios.length) { parar(); ok(); } }); });
}

/** Cria as propostas. As cenas de cada produto usam só as mídias e as características dele. */
export async function criarVersoes(op: { substituir?: boolean; so?: string } = {}) {
  if (!loja.estado.projeto.produtos.some((x) => x.nome.trim())) { avisar('Dê um nome ao objeto antes de criar as versões.', 'alerta'); return; }
  const aberto = loja.estado.projeto.id; await esperarEnvios(); if (loja.estado.projeto.id !== aberto) return;
  const chegaram = soltas(loja.estado.projeto); if (loja.estado.projeto.produtos.length === 1 && !loja.estado.projeto.versoes.length && chegaram.length) anotar((x) => ({ ...x, produtos: x.produtos.map((d) => juntarMidias(d, chegaram)) }));
  const p = loja.estado.projeto, f = p.preferencias, validos = p.produtos.filter((x) => x.nome.trim() && (!op.so || x.id === op.so)); if (!validos.length) return; let gravacoes = 0;
  if (p.versoes.length) await copiaDeSeguranca(op.substituir ? 'Antes de substituir as versões' : 'Antes de criar mais versões');
  const avisos = new Set<string>(), novas: Versao[] = validos.flatMap((d) => {
    const usados = op.substituir ? [] : p.versoes.filter((v) => v.produtoId === d.id && v.formato === f.formato).map((v) => v.arco), semente = 1 + (usados.length * 3 + d.nome.length) % 6;
    const g = gerarVersoes({ produto: d, formato: f.formato, quantidade: Math.min(MAX_VERSOES, f.quantidade), modoVoz: f.modoVoz, duracao: f.duracao, legendas: f.legendas, semente, midias: p.midias.filter((m) => d.midias.includes(m.id) || m.id === d.recorteId), evitar: usados, variacao: usados.length >= MAX_VERSOES ? 1 : 0 });
    g.avisos.forEach((a) => avisos.add(a)); if (usados.length && usados.length + f.quantidade > MAX_VERSOES) avisos.add(`Este formato tem ${MAX_VERSOES} histórias diferentes no modo local; algumas voltaram com outro começo ou outro fim.`);
    // a primeira história recebe as gravações que já chegaram; as outras têm falas próprias e esperam as delas
    if (f.formato === 'C' && !usados.length && g.versoes[0]) { const r = preencherTomadas(g.versoes[0], p.midias.filter((m) => d.midias.includes(m.id))); g.versoes[0] = r.versao; gravacoes += r.usados; }
    return g.versoes.map((v) => ({ ...v, legendas: { ...v.legendas, ativas: f.legendas } }));
  });
  const nomes = new Set((op.substituir ? [] : p.versoes).map((v) => `${v.produtoId}|${v.nome}`)); for (const v of novas) { const base = v.nome; for (let n = 2; nomes.has(`${v.produtoId}|${v.nome}`); n++) v.nome = `${base} ${n}`; nomes.add(`${v.produtoId}|${v.nome}`); }
  editar(`${novas.length} versões criadas`, (x) => ({ ...x, versoes: op.substituir ? novas : [...x.versoes, ...novas], versaoAberta: novas[0]?.id ?? x.versaoAberta })); [...avisos].slice(0, 2).forEach((a) => avisar(a, 'alerta')); irPara('versoes');
  if (gravacoes) avisar(`${gravacoes === 1 ? 'Sua gravação entrou' : `Suas ${gravacoes} gravações entraram`} em “${novas[0].nome}”${gravacoes > 1 ? ', na ordem dos nomes' : ''}.${novas.length > validos.length ? ' As outras versões esperam gravações próprias.' : ''}`);
  if (f.vozes === 'automaticas' && haVoz() && f.formato !== 'C') void gerarVozes(novas.map((v) => v.id));
}

function Lista({ titulo, dica, itens, mudar, mover, rotuloMover, vazio }: { titulo: string; dica: string; itens: ItemTexto[]; mudar: (l: ItemTexto[], junta?: string) => void; mover: (i: ItemTexto) => void; rotuloMover: string; vazio: string }) {
  return <div className="ficha-lista"><h3>{titulo}</h3><p className="dica">{dica}</p><ul>{itens.map((x) => <li key={x.id}><Area rows={1} aria-label={titulo} value={x.texto} placeholder={vazio} onChange={(e) => mudar(itens.map((y) => (y.id === x.id ? { ...y, texto: e.target.value } : y)), x.id)} /><BotaoIcone icone="trocar" rotulo={rotuloMover} tam={17} onClick={() => mover(x)} /><BotaoIcone icone="fechar" rotulo="Remover" tam={17} onClick={() => mudar(itens.filter((y) => y.id !== x.id))} /></li>)}</ul><button type="button" className="acrescentar" onClick={() => mudar([...itens, { id: novoId('it'), texto: '' }])}><Icone nome="mais" tam={17} />Acrescentar</button></div>;
}

/** Mostra a peça animada fazendo a função, desenhada pelo mesmo motor do vídeo. */
function AmostraPeca({ p, f }: { p: Produto; f: Funcao }) {
  const dados = useMemo(() => { const params = { funcaoId: f.id }, duracao = 4, projeto = { ...projetoVazio(), produtos: [{ ...p, recorteId: undefined, midias: [] }] }, versao: Versao = { id: `am-${f.id}`, produtoId: p.id, nome: '', formato: 'B', modoVoz: 'narrador', arco: '', semente: 1, elenco: [], narrador: { id: '', velocidade: 1, tom: 1 }, legendas: { ...legendasDo('B'), ativas: false }, trilhas: trilhasDo('B'), musica: '', resumo: { quem: '', contexto: '', acao: '', desfecho: '' }, mostrarAvisoSimulacao: false, duracaoAlvo: duracao, cenas: [cenaVazia({ duracao, visual: { tipo: 'animacao', acao: 'claro', cenario: 'sala', params }, marcas: DEFINICOES.claro.marcas([[0.4, 1.4]], duracao, params) })] }; return { projeto, versao }; }, [p.peca, p.cor, p.id, f.id, f.mecanismo, f.demonstracao]);
  return <Quadro {...dados} t={3.2} larg={96} avisos={false} legendas={false} />;
}
const valorDe = (d: Demonstracao) => (d.tipo === 'peca' ? `peca:${d.peca}` : d.tipo === 'pendente' ? 'pendente' : `${d.tipo}:${d.midiaId}`);
function LinhaFuncao({ p, f }: { p: Produto; f: Funcao }) {
  const pid = usar((e) => e.projeto.id), midias = usar((e) => e.projeto.midias.filter((m) => m.estado === 'pronta' && (p.midias.includes(m.id) || m.id === p.recorteId) && m.tipo !== 'audio'), raso), d = f.demonstracao, m = midias.find((x) => x.id === d.midiaId), move = PRECISA_MOVER.has(f.mecanismo), peca = pecaInfo(p.peca);
  const mudar = (g: (x: Funcao) => Funcao, junta?: string) => editarProduto(p.id, 'função editada', (x) => ({ ...x, funcoes: x.funcoes.map((y) => (y.id === f.id ? g(y) : y)) }), junta), servePeca = peca && (peca.mecanismos.includes(f.mecanismo) || !move), fraca = d.tipo === 'foto' && move, foto = midias.find((x) => x.id === p.recorteId) ?? midias.find((x) => x.tipo === 'imagem');
  const estado = d.tipo === 'peca' ? <Etiqueta icone="cena">Simulação ilustrada</Etiqueta> : d.tipo === 'pendente' || fraca ? <Etiqueta tom="alerta" icone="alerta">Falta um clipe</Etiqueta> : <Etiqueta tom="certo" icone="certo">{d.tipo === 'clipe' ? 'Gravação real' : 'Foto real'}</Etiqueta>;
  return <li className="funcao">
    <span className="funcao-img">{m?.miniatura ? <img src={enderecoDaMidia(pid, m.miniatura)} alt="" /> : d.tipo === 'peca' ? <AmostraPeca p={p} f={f} /> : <Icone nome={d.tipo === 'pendente' ? 'camera' : 'foto'} tam={24} />}</span>
    <div className="funcao-corpo"><Entrada aria-label="O que o objeto faz" placeholder="abre pela dobradiça" value={f.texto} onChange={(e) => { const texto = e.target.value, mecanismo = mecanismoDe(texto); mudar((x) => ({ ...x, texto, mecanismo, demonstracao: x.mecanismo !== mecanismo ? sugerirDemonstracao(mecanismo, p.peca, midias) : x.demonstracao }), `fn-${f.id}`); }} />
      <Selecao aria-label="Como mostrar" value={valorDe(d)} onChange={(e) => { const [tipo, id] = e.target.value.split(':'); mudar((x) => ({ ...x, demonstracao: tipo === 'peca' ? { tipo: 'peca', peca: id } : tipo === 'pendente' ? { tipo: 'pendente' } : { tipo: tipo as 'foto' | 'clipe', midiaId: id, ponto: x.demonstracao.ponto } })); }}>
        {servePeca && <option value={`peca:${p.peca}`}>Peça animada: {peca.nome.toLowerCase()}</option>}{midias.filter((x) => x.tipo === 'video').map((x) => <option key={x.id} value={`clipe:${x.id}`}>Clipe: {x.nome}</option>)}{midias.filter((x) => x.tipo === 'imagem').map((x) => <option key={x.id} value={`foto:${x.id}`}>Foto: {x.nome}</option>)}{d.tipo === 'peca' && !servePeca && <option value={`peca:${d.peca}`}>Peça animada</option>}<option value="pendente">Vou gravar depois</option>
      </Selecao></div>
    <div className="funcao-estado">{estado}{foto && d.tipo !== 'peca' && d.tipo !== 'clipe' && <button type="button" className="elo" onClick={() => abrirJanela({ tipo: 'ponto', produtoId: p.id, funcaoId: f.id })}>{d.ponto ? 'Mudar o ponto na foto' : 'Marcar o ponto na foto'}</button>}{d.tipo === 'peca' && foto && <small>O desenho é genérico e não é o seu produto. Para mostrar o real, grave ou envie um clipe.</small>}{fraca && <small>Uma foto parada não prova este movimento. A cena fica pendente até você enviar um clipe{servePeca ? ' ou escolher a peça animada' : ''}.</small>}{d.tipo === 'pendente' && <small>Grave ou envie um vídeo que mostre: {f.texto || 'esta função'}.</small>}</div>
    <BotaoIcone icone="fechar" rotulo={`Remover função ${f.texto}`} tam={17} onClick={() => editarProduto(p.id, 'função removida', (x) => ({ ...x, funcoes: x.funcoes.filter((y) => y.id !== f.id) }))} />
  </li>;
}

function CartaoProduto({ p, n, total }: { p: Produto; n: number; total: number }) {
  const imagens = usar((e) => e.projeto.midias.filter((m) => m.tipo === 'imagem' && m.estado === 'pronta' && p.midias.includes(m.id)), raso), x = flexao(p.genero, p.plural), [nova, setNova] = useState('');
  const usaPeca = !!p.peca && (p.funcoes.some((f) => f.demonstracao.tipo === 'peca') || (!p.recorteId && !imagens.length)), fonte = usar((e) => e.projeto.midias.find((m) => m.id === p.recorteId)) ?? imagens[0], pid = usar((e) => e.projeto.id);
  const mudar = (rot: string, f: (y: Produto) => Produto, junta?: string) => editarProduto(p.id, rot, f, junta), incluir = () => { if (nova.trim()) { mudar('função acrescentada', (y) => adicionarFuncao(y, nova, loja.estado.projeto.midias.filter((m) => y.midias.includes(m.id)))); setNova(''); } };
  return <section className="folha produto" aria-label={p.nome || `Produto ${n + 1}`}><h2 className="so-leitor">{p.nome || `Produto ${n + 1}`}</h2>
    <div className="produto-topo"><Campo rotulo={total > 1 ? `Produto ${n + 1}` : 'O objeto'}>{(id) => <Entrada id={id} className="produto-nome" value={p.nome} placeholder="suporte dobrável para celular" onChange={(e) => mudar('nome do objeto', (y) => { const nome = e.target.value; if (y.fatos.length || y.funcoes.length) return { ...y, nome, curto: y.curto || nome.split(' ')[0] }; const b = criarProduto({ nome }, y.pedido); return { ...b, id: y.id, midias: y.midias, ideias: y.ideias }; }, `nome-${p.id}`)} />}</Campo>{total > 1 && <BotaoIcone icone="apagar" rotulo="Remover este produto" onClick={() => editar('produto removido', (pr) => ({ ...pr, produtos: pr.produtos.filter((y) => y.id !== p.id) }))} />}</div>
    <div className="produto-jeito"><Campo rotulo="Na conversa, dizem">{(id) => <span className="junto"><Selecao aria-label="Artigo" value={`${p.genero}${p.plural ? 's' : ''}`} onChange={(e) => mudar('artigo', (y) => ({ ...y, genero: e.target.value[0] as Genero, plural: e.target.value.length > 1 }))}><option value="m">o</option><option value="f">a</option><option value="ms">os</option><option value="fs">as</option></Selecao><Entrada id={id} value={p.curto} onChange={(e) => mudar('nome na conversa', (y) => ({ ...y, curto: e.target.value }), `curto-${p.id}`)} /></span>}</Campo>
      <Campo rotulo="Tamanho">{(id) => <Selecao id={id} value={p.porte} onChange={(e) => mudar('tamanho', (y) => ({ ...y, porte: e.target.value as Porte }))}><option value="mao">Cabe na mão</option><option value="mesa">Fica na mesa</option><option value="chao">Fica no chão</option></Selecao>}</Campo>
      <Campo rotulo="Como aparece no desenho">{(id) => <Selecao id={id} value={p.recorteId ? 'recorte' : p.peca ? `peca:${p.peca}` : 'foto'} onChange={(e) => { const v = e.target.value; if (v === 'recorte') return; mudar('aparência do objeto', (y) => ({ ...y, recorteId: undefined, peca: v.startsWith('peca:') ? v.slice(5) : undefined })); }}>{p.recorteId && <option value="recorte">Foto recortada</option>}<option value="foto">{imagens.length ? 'Foto como enviada' : 'Só a minha foto (falta enviar)'}</option>{PECAS.map((c) => <option key={c.id} value={`peca:${c.id}`}>Desenho: {c.nome.toLowerCase()}</option>)}</Selecao>}</Campo></div>
    {usaPeca && <div className="junto junto-quebra cor-peca"><label><input type="color" value={p.cor ?? '#5a6b8f'} onChange={(e) => mudar('cor do desenho', (y) => ({ ...y, cor: e.target.value }), `cor-${p.id}`)} /><span>Cor do objeto no desenho</span></label>{fonte && <Botao tam="p" icone="foto" onClick={() => void corDaFoto(enderecoDaMidia(pid, fonte.proxy ?? fonte.arquivo), fonte.origem === 'recorte' || !!fonte.temTransparencia).then((cor) => (cor ? mudar('cor da foto', (y) => ({ ...y, cor })) : avisar('Não consegui ler a cor desta foto.', 'alerta')))}>Usar a cor da foto</Botao>}{p.cor && <Botao tam="p" tom="leve" onClick={() => mudar('cor padrão', (y) => ({ ...y, cor: undefined }))}>Cor padrão</Botao>}</div>}
    <div className="produto-colunas">
      <Lista titulo="O que você informou" dica="Só isto pode ser dito como característica." itens={p.fatos} vazio="tem 30 cm de altura" rotuloMover="Mover para as ideias" mudar={(l, j) => mudar('fato editado', (y) => ({ ...y, fatos: l }), j)} mover={(i) => mudar('item movido', (y) => ({ ...y, fatos: y.fatos.filter((z) => z.id !== i.id), ideias: [...y.ideias, i] }))} />
      <Lista titulo="Ideias para a história" dica={`Situações e piadas. Não viram promessa sobre ${x.o} ${p.curto || 'objeto'}.`} itens={p.ideias} vazio="alguém resolve pegar o café" rotuloMover="Mover para o que foi informado" mudar={(l, j) => mudar('ideia editada', (y) => ({ ...y, ideias: l }), j)} mover={(i) => mudar('item movido', (y) => ({ ...y, ideias: y.ideias.filter((z) => z.id !== i.id), fatos: [...y.fatos, i] }))} />
    </div>
    <div className="ficha-funcoes"><h3>O que mostrar</h3><p className="dica">Cada função aponta a foto, o clipe ou a peça animada que faz a demonstração.</p><ul>{p.funcoes.map((f) => <LinhaFuncao key={f.id} p={p} f={f} />)}</ul><form className="junto nova-funcao" onSubmit={(e) => { e.preventDefault(); incluir(); }}><Entrada aria-label="Nova função" placeholder="Acrescentar função: gira a base, acende a luz…" value={nova} onChange={(e) => setNova(e.target.value)} /><Botao type="submit" icone="mais" disabled={!nova.trim()}>Acrescentar</Botao></form></div>
    <div className="produto-materiais"><h3>Materiais {total > 1 ? 'deste produto' : ''}</h3><Materiais produtoId={p.id} rotulo="Fotos, vídeos ou áudio" />{imagens.length > 0 && <div className="junto junto-quebra">{imagens.filter((m) => m.origem !== 'recorte').slice(0, 3).map((m) => <Botao key={m.id} tam="p" icone="recorte" onClick={() => abrirJanela({ tipo: 'recorte', produtoId: p.id, midiaId: m.id })}>Recortar {imagens.length > 1 ? `“${m.nome.slice(0, 22)}”` : 'o fundo da foto'}</Botao>)}{p.recorteId && <Etiqueta tom="certo" icone="certo">Recorte em uso nas cenas</Etiqueta>}</div>}</div>
  </section>;
}

function OutroProduto() {
  const [aberto, setAberto] = useState(false), [t, setT] = useState('');
  if (!aberto) return <Botao icone="mais" className="outro-produto" onClick={() => setAberto(true)}>Adicionar outro produto</Botao>;
  return <form className="folha outro-form" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; const novos = interpretarPedido(t).produtos.map((x) => ({ ...x, midias: [] })); editar('produto acrescentado', (p) => ({ ...p, produtos: [...p.produtos, ...novos] })); setT(''); setAberto(false); }}><Campo rotulo="Descreva o outro produto em uma ou duas frases" dica="As características e os arquivos dele ficam separados.">{(id, d) => <Area id={id} aria-describedby={d} rows={2} autoFocus placeholder="Uma luminária de mesa que acende e gira." value={t} onChange={(e) => setT(e.target.value)} />}</Campo><div className="junto"><Botao type="submit" tom="cheio" disabled={!t.trim()}>Adicionar</Botao><Botao tom="leve" onClick={() => setAberto(false)}>Cancelar</Botao></div></form>;
}

function Ajustes() {
  const f = usar((e) => e.projeto.preferencias), nomes = usar((e) => e.projeto.produtos.filter((p) => p.nome.trim()).length), n = usar((e) => e.projeto.versoes.length), ha = usarVozes((v) => v.vozes.some((x) => x.instalada)), lido = usarVozes((v) => v.lido), [ocupado, setOcupado] = useState(false);
  const mudar = (m: Partial<Preferencias>, j?: string) => editar('ajustes do vídeo', (p) => ({ ...p, preferencias: { ...p.preferencias, ...m } }), { junta: j }), F = FORMATOS[f.formato], q = Math.min(MAX_VERSOES, f.quantidade), total = q * Math.max(1, nomes), C = f.formato === 'C', ok = f.duracao >= F.faixa[0] - 0.2 && f.duracao <= F.faixa[1] + 0.2;
  const criar = async (substituir?: boolean) => { setOcupado(true); try { await criarVersoes({ substituir }); } finally { setOcupado(false); } };
  return <aside className="folha ajustes" aria-label="Como vai ser o vídeo"><h2>Como vai ser o vídeo</h2>
    <EscolherFormato compacto valor={f.formato} mudar={(x) => { const d = FORMATOS[x]; mudar({ formato: x, duracao: d.duracao, modoVoz: d.modoVoz, legendas: x !== 'C' }); }} />
    <div><Deslizante rotulo="Duração" valor={f.duracao} de={C ? 12 : 20} ate={C ? 30 : 100} passo={1} mostrar={(v) => `${v} s`} mudar={(duracao) => mudar({ duracao }, 'duracao')} /><p className="dica">{ok ? `Dentro do sugerido para este formato.` : `Sugerido para este formato: ${C ? '19 s' : `${F.faixa[0]} a ${F.faixa[1]} s`}. Fora disso, cenas podem sair ou esticar.`}</p></div>
    <Segmentos visivel rotulo={nomes > 1 ? 'Versões de cada produto' : 'Quantas versões'} valor={String(q)} opcoes={Array.from({ length: MAX_VERSOES }, (_, i) => ({ id: String(i + 1), nome: i + 1 }))} mudar={(v) => mudar({ quantidade: +v })} />
    <Segmentos<ModoVoz> visivel rotulo="Quem fala" valor={C ? 'direta' : f.modoVoz === 'direta' ? 'narrador' : f.modoVoz} desligado={C} opcoes={C ? [{ id: 'direta', nome: 'Fala direta para a câmera' }] : [{ id: 'dialogo', nome: 'Diálogo' }, { id: 'narrador', nome: 'Narrador único' }]} mudar={(modoVoz) => mudar({ modoVoz })} />
    {!C && <div className="campo"><Segmentos visivel rotulo="De onde vem a voz" valor={f.vozes === 'gravar' ? 'gravar' : 'automaticas'} opcoes={[{ id: 'automaticas', nome: 'Gerar no computador' }, { id: 'gravar', nome: 'Gravar ou importar' }]} mudar={(vozes) => mudar({ vozes })} />{f.vozes !== 'gravar' && lido && !ha && <p className="dica">Nenhuma voz instalada ainda. <button type="button" className="elo" onClick={() => abrirJanela({ tipo: 'vozes' })}>Instalar vozes grátis</button> Sem isso, as falas saem como legenda.</p>}</div>}
    <Interruptor rotulo="Legendas na tela" dica={C ? 'Neste formato começam desligadas.' : f.formato === 'B' ? 'Na parte superior, palavra a palavra.' : 'Abaixo do centro, palavra a palavra.'} ligado={f.legendas} mudar={(legendas) => mudar({ legendas })} />
    <div className="ajustes-criar"><Botao tom="cheio" tam="g" ocupado={ocupado} disabled={!nomes} onClick={() => void criar()}>{n ? `Criar mais ${total} ${total === 1 ? 'versão' : 'versões'}` : total === 1 ? 'Criar versão' : 'Criar versões'}</Botao>{n > 0 ? <Botao tom="leve" disabled={ocupado || !nomes} onClick={() => void criar(true)}>Substituir as {n} atuais</Botao> : <p className="dica">{nomes ? `${total} ${total === 1 ? 'proposta' : 'propostas'}${nomes > 1 ? ` (${q} de cada produto)` : ''} para comparar lado a lado.` : 'Dê um nome ao objeto para continuar.'}</p>}</div>
  </aside>;
}
/** Arquivos enviados antes de a ficha separar os produtos. */
function SemDono() {
  const produtos = usar((e) => e.projeto.produtos), ms = usar((e) => soltas(e.projeto), raso), um = produtos.length === 1 ? produtos[0].id : null;
  const dar = (id: string, l: typeof ms) => anotar((p) => ({ ...p, produtos: p.produtos.map((d) => (d.id === id ? juntarMidias(d, l) : d)) })); useEffect(() => { if (um && ms.length && !loja.estado.projeto.versoes.length) dar(um, ms); }, [um, ms]); if (!ms.length || um) return null;
  return <section className="folha sem-dono"><h3>De qual produto é cada arquivo?</h3><p className="dica">Assim um produto nunca usa a foto do outro.</p><div className="materiais-lista grande">{ms.map((m) => <Miniatura key={m.id} m={m}><Selecao aria-label={`Produto de ${m.nome}`} value="" onChange={(e) => dar(e.target.value, [m])}><option value="" disabled>Escolher</option>{produtos.map((p, i) => <option key={p.id} value={p.id}>{p.curto || p.nome || `Produto ${i + 1}`}</option>)}</Selecao></Miniatura>)}</div></section>;
}
export function Ficha() {
  const produtos = usar((e) => e.projeto.produtos), lista = produtos.length ? produtos : [];
  return <main className="ficha"><div className="ficha-titulo"><h1>Ficha</h1><p>Confira antes de criar. O que está em “informou” pode ser dito no vídeo; o que está em “ideias” só inspira a cena.</p></div><div className="ficha-produtos"><SemDono />{lista.map((p, i) => <CartaoProduto key={p.id} p={p} n={i} total={lista.length} />)}{!lista.length && <Botao onClick={() => anotar((p) => ({ ...p, produtos: [criarProduto({ nome: '' }, '')] }))}>Começar uma ficha em branco</Botao>}<OutroProduto /></div><Ajustes /></main>;
}
